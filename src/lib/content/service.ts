// Message lab and film bank. No "server-only" marker: the seed script uses this module too.
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { approvalsLog, auditLog, films, issues, messages, screenPlays, screens, users } from "@/db/schema";
import type { Actor } from "@/lib/briefs/service";
import { getCampaignConfig } from "@/lib/campaign";
import { istAt, istDate } from "@/lib/dates";
import { earliestPlayDate, playProblem, type FilmStatus } from "@/lib/rules/mcmc";

export class ContentError extends Error {
  constructor(
    message: string,
    public status = 422,
  ) {
    super(message);
  }
}

/** Hindi and English drafts can be checked by any reviewer; other languages need a native reader. */
export const needsNative = (language: string) => language !== "hi" && language !== "en";

type HistoryEntry = { at: string; by: string; action: string; before?: string; after?: string };
const pushHistory = (h: unknown, e: HistoryEntry) => [...((h as HistoryEntry[]) ?? []), e].slice(-30);

async function audit(actor: Actor | null, campaignId: string, type: "message" | "film", id: string, action: string, before?: unknown, after?: unknown) {
  await db.insert(auditLog).values({
    campaign_id: campaignId,
    user_id: actor?.id ?? null,
    role: actor?.role ?? null,
    action,
    object_type: type,
    object_id: id,
    before: (before ?? null) as never,
    after: (after ?? null) as never,
  });
}

// ---------- messages ----------

async function getMessage(id: string) {
  const [m] = await db.select().from(messages).where(eq(messages.id, id));
  if (!m) throw new ContentError("That message no longer exists.", 404);
  return m;
}

export async function editMessage(actor: Actor, id: string, text: string) {
  const m = await getMessage(id);
  const next = text.trim();
  if (next.length < 3) throw new ContentError("A message needs at least a few words.");
  if (next === m.text) return;
  // An edited draft has to be checked again, by a native reader where the language needs one.
  await db
    .update(messages)
    .set({
      text: next,
      status: "draft",
      native_checked_by: null,
      native_checked_at: null,
      needs_native_review: needsNative(m.language),
      edit_history: pushHistory(m.edit_history, { at: new Date().toISOString(), by: actor.name, action: "edited", before: m.text, after: next }),
      updated_at: new Date(),
    })
    .where(eq(messages.id, id));
  await audit(actor, m.campaign_id, "message", id, "message.edit", { text: m.text }, { text: next });
}

/** Rule 3 and the native review rule: a checker needs the language on their profile, and the draft needs a source. */
export async function nativeCheckProblem(actorId: string, m: { language: string; source_ids: string[] }): Promise<string | null> {
  const [u] = await db.select({ languages: users.languages }).from(users).where(eq(users.id, actorId));
  if (!u?.languages.includes(m.language)) return "Only a reviewer with this language on their profile can check it.";
  if (!m.source_ids.length) return "This draft has no source. It cannot be checked.";
  return null;
}

export async function setMessageChecked(actor: Actor, id: string, checked: boolean) {
  const m = await getMessage(id);
  if (checked) {
    const problem = await nativeCheckProblem(actor.id, m);
    if (problem) throw new ContentError(problem, 403);
  }
  await db
    .update(messages)
    .set({
      status: checked ? "checked" : "draft",
      native_checked_by: checked ? actor.id : null,
      native_checked_at: checked ? new Date() : null,
      needs_native_review: checked ? false : needsNative(m.language),
      edit_history: pushHistory(m.edit_history, { at: new Date().toISOString(), by: actor.name, action: checked ? "checked" : "unchecked" }),
      updated_at: new Date(),
    })
    .where(eq(messages.id, id));
  await audit(actor, m.campaign_id, "message", id, checked ? "message.native_check" : "message.uncheck", null, { language: m.language });
}

/** Turns a checked 30 second script into a film card in Scripting. */
export async function filmFromScript(actor: Actor, messageId: string) {
  const m = await getMessage(messageId);
  if (m.channel !== "script") throw new ContentError("Only a film script can become a film.");
  if (m.status !== "checked") throw new ContentError("Check the script first. A film starts from a checked script.");
  const [issue] = m.issue_id ? await db.select().from(issues).where(eq(issues.id, m.issue_id)) : [];
  const [existing] = await db
    .select({ id: films.id })
    .from(films)
    .where(and(eq(films.campaign_id, m.campaign_id), eq(films.script, m.text)));
  if (existing) return existing.id;
  const [f] = await db
    .insert(films)
    .values({
      campaign_id: m.campaign_id,
      seat_id: m.seat_id,
      issue_id: m.issue_id,
      issue_topic: issue?.topic ?? null,
      title: `${issue?.title ?? "Film"} (${m.language})`,
      script: m.text,
      sizes: ["large", "mid", "small"],
      status: "scripting",
      source_ids: m.source_ids,
      ai_drafted: m.ai_drafted,
    })
    .returning({ id: films.id });
  await audit(actor, m.campaign_id, "film", f!.id, "film.create_from_script", null, { message_id: messageId });
  return f!.id;
}

// ---------- films ----------

async function getFilm(id: string) {
  const [f] = await db.select().from(films).where(eq(films.id, id));
  if (!f) throw new ContentError("That film no longer exists.", 404);
  return f;
}

function need(f: { status: string }, ...allowed: FilmStatus[]) {
  if (!allowed.includes(f.status as FilmStatus)) throw new ContentError(`This film is ${f.status}. That step needs it to be ${allowed.join(" or ")}.`);
}

async function logApproval(campaignId: string, filmId: string, action: string, actor: Actor | null, note?: string | null, at = new Date()) {
  await db.insert(approvalsLog).values({ campaign_id: campaignId, object_type: "film", object_id: filmId, action, user_id: actor?.id ?? null, note: note ?? null, at });
}

/** Content team: the cut is ready for the point person. */
export async function markEdited(actor: Actor, id: string) {
  const f = await getFilm(id);
  need(f, "scripting");
  if (!f.script?.trim()) throw new ContentError("A film needs a script before it is edited.");
  await db.update(films).set({ status: "edited", note: null, updated_at: new Date() }).where(eq(films.id, id));
  await audit(actor, f.campaign_id, "film", id, "film.edited", { status: f.status }, { status: "edited" });
}

/** Point person: approve the edited film for MCMC submission, or send it back with a note. */
export async function decideFilm(actor: Actor | null, id: string, decision: "approve" | "send_back", note?: string, at = new Date()) {
  const f = await getFilm(id);
  need(f, "edited");
  if (decision === "approve") {
    if (f.approved_by) return;
    await db.update(films).set({ approved_by: actor?.id ?? null, approved_at: at, updated_at: at }).where(eq(films.id, id));
  } else {
    if (!note?.trim()) throw new ContentError("Say what needs to change when sending a film back.");
    await db.update(films).set({ status: "scripting", approved_by: null, approved_at: null, note: note.trim(), updated_at: at }).where(eq(films.id, id));
  }
  await logApproval(f.campaign_id, id, decision, actor, note, at);
  await audit(actor, f.campaign_id, "film", id, `film.${decision}`, { status: f.status }, { decision, note: note ?? null });
}

/** Compliance: file with the MCMC. Rule 4: only an approved film goes out. */
export async function submitToMcmc(actor: Actor | null, id: string, at = new Date()) {
  const f = await getFilm(id);
  need(f, "edited");
  if (!f.approved_at) throw new ContentError("The point person has to approve this film before it goes to the MCMC.");
  await db.update(films).set({ status: "submitted", submitted_at: at, updated_at: at }).where(eq(films.id, id));
  await logApproval(f.campaign_id, id, "submit", actor, null, at);
  await audit(actor, f.campaign_id, "film", id, "film.mcmc_submit", { status: f.status }, { status: "submitted" });
}

/** Compliance: record the MCMC clearance. Rule 6 sets the earliest play date. */
export async function recordClearance(actor: Actor | null, id: string, clearedOn: string, ref: string) {
  const f = await getFilm(id);
  need(f, "submitted");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clearedOn)) throw new ContentError("Give the clearance date as YYYY-MM-DD.");
  if (clearedOn > istDate()) throw new ContentError("A clearance date cannot be in the future.");
  if (f.submitted_at && clearedOn < istDate(f.submitted_at)) throw new ContentError("A film cannot be cleared before it was submitted.");
  if (!ref.trim()) throw new ContentError("Enter the MCMC clearance reference.");
  const lead = getCampaignConfig(f.campaign_id).mcmc_lead_days;
  const earliest = earliestPlayDate(clearedOn, lead);
  const at = istAt(clearedOn, 12);
  await db
    .update(films)
    .set({ status: "cleared", cleared_at: at, earliest_play_date: earliest, clearance_ref: ref.trim(), note: null, updated_at: new Date() })
    .where(eq(films.id, id));
  await logApproval(f.campaign_id, id, "clear", actor, ref.trim(), at);
  await audit(actor, f.campaign_id, "film", id, "film.mcmc_clear", { status: f.status }, { cleared_on: clearedOn, earliest_play_date: earliest, ref: ref.trim() });
  return earliest;
}

export async function rejectFilm(actor: Actor | null, id: string, note: string) {
  const f = await getFilm(id);
  need(f, "submitted");
  if (!note.trim()) throw new ContentError("Record the MCMC's reason.");
  await db.update(films).set({ status: "rejected", note: note.trim(), updated_at: new Date() }).where(eq(films.id, id));
  await logApproval(f.campaign_id, id, "reject", actor, note);
  await audit(actor, f.campaign_id, "film", id, "film.mcmc_reject", { status: f.status }, { status: "rejected", note });
}

export async function expireFilm(actor: Actor | null, id: string) {
  const f = await getFilm(id);
  need(f, "cleared");
  await db.update(films).set({ status: "expired", updated_at: new Date() }).where(eq(films.id, id));
  await audit(actor, f.campaign_id, "film", id, "film.expire", { status: f.status }, { status: "expired" });
}

export const SLOTS = ["morning", "afternoon", "evening"] as const;

/** Rule 6, enforced on the server: a film plays only on or after its earliest play date. */
export async function scheduleFilm(actor: Actor | null, filmId: string, screenId: string, playDate: string, slot: string) {
  const f = await getFilm(filmId);
  const [s] = await db.select().from(screens).where(eq(screens.id, screenId));
  if (!s || s.campaign_id !== f.campaign_id) throw new ContentError("That screen is not in this campaign.", 404);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(playDate)) throw new ContentError("Give the play date as YYYY-MM-DD.");
  if (!(SLOTS as readonly string[]).includes(slot)) throw new ContentError("Pick a slot: morning, afternoon or evening.");
  if (f.seat_id && s.seat_id && f.seat_id !== s.seat_id) throw new ContentError("This film is made for another seat.");
  const problem = playProblem({ status: f.status as FilmStatus, earliest_play_date: f.earliest_play_date, sizes: f.sizes }, playDate, s.size, s.status === "active");
  if (problem) throw new ContentError(problem);
  const [taken] = await db
    .select({ id: screenPlays.id })
    .from(screenPlays)
    .where(and(eq(screenPlays.screen_id, screenId), eq(screenPlays.play_date, playDate), eq(screenPlays.slot, slot)));
  if (taken) throw new ContentError("That screen already has a film in that slot.", 409);
  const [p] = await db
    .insert(screenPlays)
    .values({ screen_id: screenId, film_id: filmId, play_date: playDate, slot, scheduled_by: actor?.id ?? null })
    .returning({ id: screenPlays.id });
  await audit(actor, f.campaign_id, "film", filmId, "film.schedule", null, { screen_id: screenId, play_date: playDate, slot });
  return p!.id;
}

export async function playsForFilms(filmIds: string[]) {
  if (!filmIds.length) return [];
  return db
    .select({ play: screenPlays, screen: screens.location_label })
    .from(screenPlays)
    .innerJoin(screens, eq(screens.id, screenPlays.screen_id))
    .where(inArray(screenPlays.film_id, filmIds))
    .orderBy(asc(screenPlays.play_date));
}
