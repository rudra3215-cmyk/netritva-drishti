import { and, eq, gte, inArray, isNotNull, isNull, lt } from "drizzle-orm";
import { db } from "@/db";
import { films, issueSources, issues, messages, seats, sources } from "@/db/schema";
import type { Topic } from "@/lib/campaign";
import { aiMeta } from "@/lib/ai";
import { addDays, istAt, istDate } from "@/lib/dates";
import { scoreIssue, trendOf } from "@/lib/scoring";
import type { Ctx } from "../context";

export const NIGHTS = 30;
const RECENT_NIGHTS = 3;

type Src = typeof sources.$inferSelect;

/**
 * Group classified items into issues (seat + topic, and topic statewide),
 * score them with the formula in BRIEF.md section 6, and ask the AI for a
 * title and summary. Replaces this run date's issues, keeping any pin or hide
 * an analyst already set.
 */
export async function clusterRank(ctx: Ctx) {
  const first = addDays(ctx.runDate, -NIGHTS);
  const items = await db
    .select()
    .from(sources)
    .where(
      and(
        eq(sources.campaign_id, ctx.campaignId),
        isNull(sources.duplicate_of),
        isNotNull(sources.topic),
        gte(sources.published_at, istAt(first, 0)),
        lt(sources.published_at, istAt(ctx.runDate, 0)),
      ),
    );
  const nightIndex = (s: Src) => NIGHTS + Math.round((Date.parse(istDate(s.published_at)) - Date.parse(ctx.runDate)) / 86_400_000);
  const seatRows = await db.select({ id: seats.id, number: seats.number, name: seats.name }).from(seats).where(eq(seats.campaign_id, ctx.campaignId));
  const seatById = new Map(seatRows.map((s) => [s.id, s]));

  type Cluster = { seatId: string | null; topic: Topic; items: Src[] };
  const clusters = new Map<string, Cluster>();
  const add = (key: string, seatId: string | null, s: Src) => {
    const c = clusters.get(key) ?? { seatId, topic: s.topic as Topic, items: [] };
    c.items.push(s);
    clusters.set(key, c);
  };
  for (const s of items) {
    if (s.topic === "other") continue;
    if (s.seat_id) add(`${s.seat_id}:${s.topic}`, s.seat_id, s);
    add(`state:${s.topic}`, null, s);
  }

  const nightly = (c: Cluster) => {
    const arr = Array.from({ length: NIGHTS }, () => 0);
    for (const s of c.items) {
      const n = nightIndex(s);
      if (n >= 0 && n < NIGHTS) arr[n]!++;
    }
    return arr;
  };
  const live = [...clusters.values()].filter((c) => c.items.some((s) => nightIndex(s) >= NIGHTS - RECENT_NIGHTS));
  const maxBySeat = new Map<string, number>();
  for (const c of live) {
    const k = c.seatId ?? "state";
    maxBySeat.set(k, Math.max(maxBySeat.get(k) ?? 0, nightly(c).at(-1)!));
  }

  // Keep analysts' pin / hide decisions across re-runs.
  const previous = await db.select().from(issues).where(and(eq(issues.campaign_id, ctx.campaignId), eq(issues.run_date, ctx.runDate)));
  const prevKey = new Map(previous.map((p) => [`${p.seat_id ?? "state"}:${p.topic}`, p]));

  const rows: { ins: typeof issues.$inferInsert; sourceIds: string[] }[] = [];
  for (const c of live) {
    const counts = nightly(c);
    const recent = c.items.filter((s) => nightIndex(s) >= NIGHTS - RECENT_NIGHTS).sort((a, b) => +b.published_at - +a.published_at);
    const outlets = new Set(recent.map((s) => s.outlet ?? s.type));
    const types = new Set(recent.map((s) => s.type));
    const relevance = c.seatId ? recent.reduce((a, s) => a + (s.seat_match ?? 0), 0) / recent.length : 0.5;
    const breakdown = scoreIssue({
      nightly: counts,
      maxVolumeInSeat: maxBySeat.get(c.seatId ?? "state") ?? 1,
      distinctSources: outlets.size + types.size - 1,
      fieldConfirmed: c.items.some((s) => s.type === "field_report" && nightIndex(s) >= NIGHTS - 7),
      seatRelevance: relevance,
    });
    const seat = c.seatId ? seatById.get(c.seatId) ?? null : null;
    const trend = trendOf(counts);
    const seatsReporting = new Set(recent.filter((s) => s.seat_id).map((s) => s.seat_id)).size;
    const cluster = {
      seat,
      topic: c.topic,
      trend,
      seatsReporting,
      items: recent.slice(0, 12).map((s) => ({ id: s.id, title: s.title, text: s.raw_text.slice(0, 400), type: s.type, outlet: s.outlet })),
    };
    let summary: { title: string; summary: string };
    try {
      summary = await ctx.ai.explainIssue(cluster);
    } catch (e) {
      ctx.log(`AI summary failed for ${c.topic}; using a placeholder for the analyst`);
      summary = { title: `Needs analyst: ${recent[0]?.title ?? c.topic}`, summary: `Automatic summary failed (${e instanceof Error ? e.message : e}).` };
    }
    const prev = prevKey.get(`${c.seatId ?? "state"}:${c.topic}`);
    rows.push({
      ins: {
        campaign_id: ctx.campaignId,
        seat_id: c.seatId,
        topic: c.topic,
        title: summary.title,
        summary: summary.summary,
        score: breakdown.total,
        score_breakdown: breakdown,
        trend,
        history: counts.slice(-14),
        first_seen: c.items.reduce((m, s) => (s.published_at < m ? s.published_at : m), c.items[0]!.published_at),
        last_seen: c.items.reduce((m, s) => (s.published_at > m ? s.published_at : m), c.items[0]!.published_at),
        run_date: ctx.runDate,
        pinned: prev?.pinned ?? false,
        hidden: prev?.hidden ?? false,
        action_reason: prev?.action_reason ?? null,
        ai_meta: aiMeta(ctx.ai, cluster, "explain"),
      },
      sourceIds: recent.slice(0, 12).map((s) => s.id),
    });
  }

  // Re-running a night keeps an issue's id when its seat and topic are the same, so
  // messages and films drafted from it stay linked. Issues that vanish are removed.
  const keyOf = (seatId: string | null, topic: string) => `${seatId ?? "state"}:${topic}`;
  const prevByKey = new Map(previous.map((p) => [keyOf(p.seat_id, p.topic), p]));
  await db.transaction(async (tx) => {
    const kept = new Set<string>();
    for (const r of rows) {
      const old = prevByKey.get(keyOf(r.ins.seat_id ?? null, r.ins.topic));
      let id: string;
      if (old) {
        await tx.update(issues).set({ ...r.ins, updated_at: new Date() }).where(eq(issues.id, old.id));
        await tx.delete(issueSources).where(eq(issueSources.issue_id, old.id));
        id = old.id;
        kept.add(old.id);
      } else {
        id = (await tx.insert(issues).values(r.ins).returning({ id: issues.id }))[0]!.id;
      }
      if (r.sourceIds.length) await tx.insert(issueSources).values(r.sourceIds.map((sid) => ({ issue_id: id, source_id: sid })));
    }
    const gone = previous.filter((p) => !kept.has(p.id)).map((p) => p.id);
    if (gone.length) {
      await tx.delete(issueSources).where(inArray(issueSources.issue_id, gone));
      await tx.update(messages).set({ issue_id: null }).where(inArray(messages.issue_id, gone));
      await tx.update(films).set({ issue_id: null }).where(inArray(films.issue_id, gone));
      await tx.delete(issues).where(inArray(issues.id, gone));
    }
  });
  const seatIssues = rows.filter((r) => r.ins.seat_id).length;
  const rising = rows.filter((r) => r.ins.trend === "rising").length;
  ctx.log(`${rows.length} issues ranked (${seatIssues} in seats, ${rows.length - seatIssues} statewide), ${rising} rising`);
  return { issues: rows.length, seat_issues: seatIssues, rising };
}
