// No "server-only" marker: the seed script uses this module too. It only runs on the server.
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { approvalsLog, auditLog, briefLines, briefs, issueSources, issues, outbox, pipelineRuns, seats, sources, users } from "@/db/schema";
import type { Role } from "@/lib/auth/roles";
import { getCampaignConfig } from "@/lib/campaign";
import type { StepState } from "@/lib/pipeline/context";
import { BRIEF_SECTIONS, type BriefSection } from "@/lib/ai/types";
import { approvalProblems, checkLineProblem, isEditable, submitProblems, watermarkText, type BriefStatus, type Problem } from "./rules";

export type Actor = { id: string; role: Role; name: string };

export class BriefError extends Error {
  constructor(
    message: string,
    public problems: Problem[] = [],
    public status = 422,
  ) {
    super(message);
  }
}

export const SECTION_LABELS: Record<BriefSection, { en: string; hi: string }> = {
  top_issue: { en: "Top issues", hi: "मुख्य मुद्दे" },
  answer_today: { en: "Our answer today", hi: "आज हमारा जवाब" },
  booths_to_visit: { en: "Booths to visit", hi: "किन बूथों पर जाएं" },
  screens: { en: "Screens", hi: "स्क्रीन" },
  watch: { en: "Watch: next 3 to 5 days", hi: "अगले 3 से 5 दिन" },
};

const sectionRank = (s: string) => BRIEF_SECTIONS.indexOf(s as BriefSection);

type HistoryEntry = { at: string; by: string; action: string; before?: string; after?: string };

// ---------- reading ----------

export async function briefWithLines(briefId: string) {
  const [row] = await db
    .select({ brief: briefs, seat: seats, approver: users.name })
    .from(briefs)
    .leftJoin(seats, eq(seats.id, briefs.seat_id))
    .leftJoin(users, eq(users.id, briefs.approved_by))
    .where(eq(briefs.id, briefId));
  if (!row) return null;
  const lines = (
    await db
      .select({ line: briefLines, checker: users.name })
      .from(briefLines)
      .leftJoin(users, eq(users.id, briefLines.checked_by))
      .where(eq(briefLines.brief_id, briefId))
  )
    .map((x) => ({ ...x.line, checker: x.checker }))
    .sort((a, b) => sectionRank(a.section) - sectionRank(b.section) || a.position - b.position);
  return { ...row.brief, seat: row.seat, approver: row.approver, lines };
}
export type BriefFull = NonNullable<Awaited<ReturnType<typeof briefWithLines>>>;

/** Sources an analyst can link: those behind tonight's issues for this seat, plus any already on a line. */
export async function candidateSources(b: BriefFull) {
  const used = [...new Set(b.lines.flatMap((l) => l.source_ids))];
  const issueRows = await db
    .select({ id: issues.id })
    .from(issues)
    .where(and(eq(issues.campaign_id, b.campaign_id), eq(issues.run_date, b.brief_date), b.seat_id ? eq(issues.seat_id, b.seat_id) : isNull(issues.seat_id)));
  const linked = issueRows.length
    ? (await db.select({ id: issueSources.source_id }).from(issueSources).where(inArray(issueSources.issue_id, issueRows.map((i) => i.id)))).map((x) => x.id)
    : [];
  const ids = [...new Set([...used, ...linked])];
  if (!ids.length) return [];
  const rows = await db.select().from(sources).where(inArray(sources.id, ids)).orderBy(desc(sources.published_at));
  // Sources already used come first, then the newest.
  return rows.sort((a, b2) => Number(used.includes(b2.id)) - Number(used.includes(a.id)));
}

export async function briefHistory(briefId: string) {
  return db
    .select({ id: auditLog.id, at: auditLog.at, action: auditLog.action, user: users.name, role: auditLog.role, before: auditLog.before, after: auditLog.after })
    .from(auditLog)
    .leftJoin(users, eq(users.id, auditLog.user_id))
    .where(and(eq(auditLog.object_type, "brief"), eq(auditLog.object_id, briefId)))
    .orderBy(desc(auditLog.at))
    .limit(60);
}

// ---------- helpers ----------

async function loadForChange(briefId: string) {
  const b = await briefWithLines(briefId);
  if (!b) throw new BriefError("Brief not found.", [], 404);
  return b;
}

async function lineAndBrief(lineId: string) {
  const [line] = await db.select().from(briefLines).where(eq(briefLines.id, lineId));
  if (!line) throw new BriefError("Line not found.", [], 404);
  const b = await loadForChange(line.brief_id);
  if (!isEditable(b.status as BriefStatus)) throw new BriefError(`This brief is ${b.status.replace("_", " ")} and can no longer be edited.`, [], 409);
  return { line, b };
}

async function audit(actor: Actor, b: { id: string; campaign_id: string }, action: string, before?: unknown, after?: unknown) {
  await db.insert(auditLog).values({
    campaign_id: b.campaign_id,
    user_id: actor.id,
    role: actor.role,
    action,
    object_type: "brief",
    object_id: b.id,
    before: (before ?? null) as never,
    after: (after ?? null) as never,
  });
}

const pushHistory = (h: unknown, e: HistoryEntry) => [...((h as HistoryEntry[]) ?? []), e].slice(-30);

/** The first touch by a person moves an AI draft into review. */
async function touch(b: BriefFull) {
  if (b.status === "draft") await db.update(briefs).set({ status: "in_review", updated_at: new Date() }).where(eq(briefs.id, b.id));
  await syncRunSteps(b.campaign_id, b.brief_date);
}

// ---------- analyst actions ----------

export async function setLineChecked(actor: Actor, lineId: string, checked: boolean) {
  const { line, b } = await lineAndBrief(lineId);
  if (checked) {
    const problem = checkLineProblem(line);
    if (problem) throw new BriefError(problem, [{ code: "no_source", message: problem, line_ids: [line.id] }]);
  }
  await db
    .update(briefLines)
    .set({
      checked_by: checked ? actor.id : null,
      checked_at: checked ? new Date() : null,
      edit_history: pushHistory(line.edit_history, { at: new Date().toISOString(), by: actor.name, action: checked ? "checked" : "unchecked" }),
      updated_at: new Date(),
    })
    .where(eq(briefLines.id, lineId));
  await audit(actor, b, checked ? "brief.line_check" : "brief.line_uncheck", null, { line_id: lineId });
  await touch(b);
}

export async function editLine(actor: Actor, lineId: string, text: string) {
  const { line, b } = await lineAndBrief(lineId);
  const next = text.trim();
  if (next.length < 3) throw new BriefError("A line needs at least a few words.");
  if (next === line.text) return;
  // An edited line has to be checked again.
  await db
    .update(briefLines)
    .set({
      text: next,
      checked_by: null,
      checked_at: null,
      edit_history: pushHistory(line.edit_history, { at: new Date().toISOString(), by: actor.name, action: "edited", before: line.text, after: next }),
      updated_at: new Date(),
    })
    .where(eq(briefLines.id, lineId));
  await audit(actor, b, "brief.line_edit", { line_id: lineId, text: line.text }, { line_id: lineId, text: next });
  await touch(b);
}

export async function deleteLine(actor: Actor, lineId: string) {
  const { line, b } = await lineAndBrief(lineId);
  if (b.lines.length <= 1) throw new BriefError("A brief needs at least one line. Edit this one instead.");
  await db.delete(briefLines).where(eq(briefLines.id, lineId));
  await audit(actor, b, "brief.line_delete", { line_id: lineId, section: line.section, text: line.text, source_ids: line.source_ids }, null);
  await touch(b);
}

export async function setLineSource(actor: Actor, lineId: string, sourceId: string, linked: boolean) {
  const { line, b } = await lineAndBrief(lineId);
  const [src] = await db.select({ id: sources.id, campaign_id: sources.campaign_id, title: sources.title }).from(sources).where(eq(sources.id, sourceId));
  if (!src || src.campaign_id !== b.campaign_id) throw new BriefError("That source does not belong to this campaign.", [], 404);
  const has = line.source_ids.includes(sourceId);
  if (has === linked) return;
  const nextIds = linked ? [...line.source_ids, sourceId] : line.source_ids.filter((s) => s !== sourceId);
  await db
    .update(briefLines)
    .set({
      source_ids: nextIds,
      // Removing the last source takes the check away: nothing stands behind the line any more.
      ...(nextIds.length === 0 ? { checked_by: null, checked_at: null } : {}),
      edit_history: pushHistory(line.edit_history, { at: new Date().toISOString(), by: actor.name, action: linked ? "source linked" : "source removed", after: src.title ?? undefined }),
      updated_at: new Date(),
    })
    .where(eq(briefLines.id, lineId));
  await audit(actor, b, linked ? "brief.source_link" : "brief.source_unlink", null, { line_id: lineId, source_id: sourceId });
  await touch(b);
}

export async function submitForApproval(actor: Actor, briefId: string) {
  const b = await loadForChange(briefId);
  const problems = submitProblems(b.status as BriefStatus, b.lines);
  if (problems.length) throw new BriefError("Not ready for approval.", problems);
  await db.update(briefs).set({ status: "checked", sent_back_note: null, updated_at: new Date() }).where(eq(briefs.id, briefId));
  await db.insert(approvalsLog).values({ campaign_id: b.campaign_id, object_type: "brief", object_id: briefId, action: "submit", user_id: actor.id });
  await audit(actor, b, "brief.submit", { status: b.status }, { status: "checked" });
  await syncRunSteps(b.campaign_id, b.brief_date);
}

// ---------- point person ----------

/** Rule 3 and 4: checked again on the server, whatever the screen showed. */
export async function decide(actor: Actor, briefId: string, action: "approve" | "send_back", note?: string) {
  const b = await loadForChange(briefId);
  if (action === "approve") {
    const problems = approvalProblems(b.status as BriefStatus, b.lines);
    if (problems.length) throw new BriefError("This brief cannot be approved yet.", problems);
    await db.update(briefs).set({ status: "approved", approved_by: actor.id, approved_at: new Date(), updated_at: new Date() }).where(eq(briefs.id, briefId));
  } else {
    if (b.status !== "checked") throw new BriefError("Only a brief waiting for approval can be sent back.", [], 409);
    if (!note?.trim()) throw new BriefError("Say what needs to change when sending a brief back.");
    await db.update(briefs).set({ status: "sent_back", sent_back_note: note.trim(), updated_at: new Date() }).where(eq(briefs.id, briefId));
  }
  await db.insert(approvalsLog).values({ campaign_id: b.campaign_id, object_type: "brief", object_id: briefId, action, user_id: actor.id, note: note?.trim() || null });
  await audit(actor, b, `brief.${action}`, { status: b.status }, { status: action === "approve" ? "approved" : "sent_back", note: note ?? null });
  await syncRunSteps(b.campaign_id, b.brief_date);
}

// ---------- sending (the prototype writes to the outbox only) ----------

/** Who reads this brief: the seat's own leads, or the state leadership for the statewide brief. */
export async function recipientsFor(b: { seat_id: string | null }) {
  const cond = b.seat_id
    ? or(
        and(inArray(users.role, ["seat_lead", "cluster_lead"]), sql`${b.seat_id}::uuid = any(${users.seat_ids})`),
        eq(users.role, "war_room_lead"),
      )
    : inArray(users.role, ["point_person", "war_room_lead", "cluster_lead"]);
  return db.select({ id: users.id, name: users.name, role: users.role }).from(users).where(cond).orderBy(asc(users.name));
}

export function briefPayload(b: BriefFull, sourceTitles: Map<string, { outlet: string | null; title: string | null }>) {
  return {
    title: b.seat ? `${b.seat.number} ${b.seat.name}` : "Statewide",
    date: b.brief_date,
    sections: BRIEF_SECTIONS.map((s) => ({
      section: s,
      label: SECTION_LABELS[s].en,
      lines: b.lines
        .filter((l) => l.section === s)
        .map((l) => ({ text: l.text, ai_drafted: l.ai_drafted, sources: l.source_ids.map((id) => sourceTitles.get(id)?.outlet ?? "source") })),
    })).filter((s) => s.lines.length),
  };
}

export async function sourceTitleMap(ids: string[]) {
  if (!ids.length) return new Map<string, { outlet: string | null; title: string | null }>();
  const rows = await db.select({ id: sources.id, outlet: sources.outlet, title: sources.title }).from(sources).where(inArray(sources.id, ids));
  return new Map(rows.map((r) => [r.id, { outlet: r.outlet, title: r.title }]));
}

export async function sendBrief(actor: Actor | null, briefId: string, at = new Date()) {
  const b = await loadForChange(briefId);
  // Rule 4: nothing goes out without a recorded approval.
  const [approval] = await db
    .select()
    .from(approvalsLog)
    .where(and(eq(approvalsLog.object_type, "brief"), eq(approvalsLog.object_id, briefId), eq(approvalsLog.action, "approve")))
    .orderBy(desc(approvalsLog.at))
    .limit(1);
  if (b.status !== "approved" || !approval) throw new BriefError("Only an approved brief can be sent.", [], 409);
  const tz = getCampaignConfig(b.campaign_id).timezone;
  const readers = await recipientsFor(b);
  const payload = briefPayload(b, await sourceTitleMap([...new Set(b.lines.flatMap((l) => l.source_ids))]));
  await db.transaction(async (tx) => {
    if (readers.length)
      await tx.insert(outbox).values(
        readers.map((r) => ({
          campaign_id: b.campaign_id,
          brief_id: b.id,
          recipient_id: r.id,
          channel: "whatsapp_preview",
          payload: { ...payload, reader: r.name },
          watermark: watermarkText(r.name, at, tz),
          created_at: at,
          updated_at: at,
        })),
      );
    await tx.update(briefs).set({ status: "sent", sent_at: at, updated_at: at }).where(eq(briefs.id, b.id));
  });
  if (actor) await audit(actor, b, "brief.send", { status: "approved" }, { status: "sent", recipients: readers.length });
  await syncRunSteps(b.campaign_id, b.brief_date);
  return { recipients: readers.length };
}

export async function outboxFor(briefId: string) {
  return db
    .select({ id: outbox.id, at: outbox.created_at, watermark: outbox.watermark, channel: outbox.channel, reader: users.name, role: users.role })
    .from(outbox)
    .leftJoin(users, eq(users.id, outbox.recipient_id))
    .where(eq(outbox.brief_id, briefId))
    .orderBy(asc(users.name));
}

// ---------- keep tonight's run in step with the people ----------

/** The last three steps of the night are people. Mirror the briefs' progress onto the run. */
export async function syncRunSteps(campaignId: string, briefDate: string) {
  const [run] = await db
    .select()
    .from(pipelineRuns)
    .where(and(eq(pipelineRuns.campaign_id, campaignId), eq(pipelineRuns.run_date, briefDate), eq(pipelineRuns.status, "succeeded")))
    .orderBy(desc(pipelineRuns.created_at))
    .limit(1);
  if (!run) return;
  const all = await db.select({ status: briefs.status }).from(briefs).where(and(eq(briefs.campaign_id, campaignId), eq(briefs.brief_date, briefDate)));
  const total = all.length;
  const n = (ss: string[]) => all.filter((b) => ss.includes(b.status)).length;
  const reviewed = n(["checked", "approved", "sent"]);
  const approved = n(["approved", "sent"]);
  const sent = n(["sent"]);
  const touched = n(["in_review", "sent_back"]) + reviewed;
  const state = (done: number, started: boolean): StepState["status"] => (total && done === total ? "done" : started ? "running" : "waiting");
  const steps = (run.steps as StepState[]).map((s) => {
    if (s.key === "review") return { ...s, status: state(reviewed, touched > 0), counts: { reviewed, total } };
    if (s.key === "approve") return { ...s, status: state(approved, approved > 0), counts: { approved, total } };
    if (s.key === "send") return { ...s, status: sent === 0 ? ("pending" as const) : state(sent, true), counts: { sent, total } };
    return s;
  });
  await db.update(pipelineRuns).set({ steps }).where(eq(pipelineRuns.id, run.id));
}
