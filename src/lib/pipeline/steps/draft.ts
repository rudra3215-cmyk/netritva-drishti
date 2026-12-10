import { and, desc, eq, gte, inArray, isNull, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { booths, briefLines, briefs, fieldReports, forecasts, issueSources, issues, seats, sources } from "@/db/schema";
import { getCampaignConfig, type Topic } from "@/lib/campaign";
import { aiMeta } from "@/lib/ai";
import type { BriefDraft, BriefInput } from "@/lib/ai/types";
import { istAt, addDays } from "@/lib/dates";
import type { Ctx } from "../context";

// Only an untouched AI draft is replaced. Once a person has worked on a brief, re-running the night leaves it alone.
const EDITABLE = ["draft"] as const;

/**
 * Draft one brief per live seat that has issues, plus one statewide brief.
 * A brief that analysts have already started on (in review, checked,
 * approved, sent) is never overwritten.
 */
export async function draft(ctx: Ctx) {
  const c = getCampaignConfig(ctx.campaignId);
  const liveSeats = await db.select().from(seats).where(and(eq(seats.campaign_id, ctx.campaignId), eq(seats.status, "live")));
  const allIssues = await db
    .select()
    .from(issues)
    .where(and(eq(issues.campaign_id, ctx.campaignId), eq(issues.run_date, ctx.runDate), eq(issues.hidden, false)))
    .orderBy(desc(issues.pinned), desc(issues.score));
  const links = allIssues.length
    ? await db
        .select({ issue_id: issueSources.issue_id, id: sources.id, outlet: sources.outlet, type: sources.type, published_at: sources.published_at })
        .from(issueSources)
        .innerJoin(sources, eq(sources.id, issueSources.source_id))
        .where(inArray(issueSources.issue_id, allIssues.map((i) => i.id)))
    : [];
  const night = addDays(ctx.runDate, -1);
  const issueInput = (i: (typeof allIssues)[number]): BriefInput["issues"][number] => {
    const ls = links.filter((l) => l.issue_id === i.id);
    return {
      id: i.id,
      topic: i.topic as Topic,
      title: i.title,
      summary: i.summary,
      trend: i.trend,
      score: i.score,
      tonight: (i.history as number[]).at(-1) ?? 0,
      outlets: new Set(ls.map((l) => l.outlet ?? l.type)).size,
      source_ids: ls.sort((a, b) => +b.published_at - +a.published_at).map((l) => l.id),
    };
  };

  let drafted = 0;
  let kept = 0;
  let skipped = 0;
  const targets: (typeof liveSeats[number] | null)[] = [null, ...liveSeats];
  for (const seat of targets) {
    const seatIssues = allIssues.filter((i) => (seat ? i.seat_id === seat.id : i.seat_id === null));
    if (seat && !seatIssues.length) {
      skipped++;
      continue;
    }
    const [existing] = await db
      .select()
      .from(briefs)
      .where(and(eq(briefs.campaign_id, ctx.campaignId), seat ? eq(briefs.seat_id, seat.id) : isNull(briefs.seat_id), eq(briefs.brief_date, ctx.runDate)));
    if (existing && !(EDITABLE as readonly string[]).includes(existing.status)) {
      kept++;
      continue;
    }

    const boothReports = seat
      ? await db
          .select({ number: booths.number, name: booths.name, tags: fieldReports.tags, text: fieldReports.text, source_id: fieldReports.source_id })
          .from(fieldReports)
          .innerJoin(booths, eq(booths.id, fieldReports.booth_id))
          .where(and(eq(fieldReports.seat_id, seat.id), isNotNull(fieldReports.source_id), gte(fieldReports.created_at, istAt(addDays(ctx.runDate, -7), 0))))
          .orderBy(desc(fieldReports.created_at))
          .limit(5)
      : [];
    const fc = await db
      .select()
      .from(forecasts)
      .where(and(eq(forecasts.campaign_id, ctx.campaignId), eq(forecasts.run_date, ctx.runDate), seat ? eq(forecasts.seat_id, seat.id) : isNull(forecasts.seat_id)));

    const input: BriefInput = {
      state: c.state,
      partyLabel: c.party_label,
      seat: seat ? { id: seat.id, number: seat.number, name: seat.name } : null,
      issues: seatIssues.slice(0, 5).map(issueInput),
      booths: boothReports.map((b) => ({ number: b.number, name: b.name, topic: b.tags[0] ?? null, text: b.text, source_id: b.source_id! })),
      forecasts: fc.map((f) => ({ title: f.title, reason: f.reason, horizon_days: f.horizon_days, source_ids: f.source_ids })),
    };
    let out: BriefDraft;
    try {
      out = await ctx.ai.draftBrief(input);
    } catch (e) {
      out = { lines: [{ section: "top_issue", language: "en", text: `Needs analyst: automatic draft failed (${e instanceof Error ? e.message : e}).`, source_ids: [] }] };
    }
    const meta = aiMeta(ctx.ai, input);
    const local = new Set(c.languages.filter((l) => l !== "hi" && l !== "en"));
    await db.transaction(async (tx) => {
      const briefId = existing
        ? existing.id
        : (await tx.insert(briefs).values({ campaign_id: ctx.campaignId, seat_id: seat?.id ?? null, brief_date: ctx.runDate, status: "draft" }).returning())[0]!.id;
      if (existing) {
        await tx.delete(briefLines).where(eq(briefLines.brief_id, existing.id));
        await tx.update(briefs).set({ status: "draft" }).where(eq(briefs.id, existing.id));
      }
      await tx.insert(briefLines).values(
        out.lines.map((l, idx) => ({
          brief_id: briefId,
          section: l.section,
          position: idx,
          text: l.text,
          language: l.language,
          source_ids: l.source_ids,
          ai_drafted: true,
          needs_native_review: local.has(l.language),
          ai_meta: meta,
        })),
      );
    });
    drafted++;
  }
  ctx.log(`${drafted} briefs drafted (statewide and ${drafted - 1} seats), ${kept} already in review kept, ${skipped} live seats had no signals for the night of ${night}`);
  return { briefs: drafted, kept, no_signal: skipped };
}
