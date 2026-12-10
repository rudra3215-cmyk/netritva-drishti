import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { briefLines, briefs, seats } from "@/db/schema";

export async function latestBriefDate(campaignId: string): Promise<string | null> {
  const [r] = await db.select({ d: briefs.brief_date }).from(briefs).where(eq(briefs.campaign_id, campaignId)).orderBy(desc(briefs.brief_date)).limit(1);
  return r?.d ?? null;
}

export async function briefDates(campaignId: string) {
  return (
    await db.selectDistinct({ d: briefs.brief_date }).from(briefs).where(eq(briefs.campaign_id, campaignId)).orderBy(desc(briefs.brief_date)).limit(14)
  ).map((r) => r.d);
}

/** One row per brief with line counts, for the list and the approval view. */
export async function briefSummaries(campaignId: string, opts: { date?: string; statuses?: string[] } = {}) {
  const conds = [eq(briefs.campaign_id, campaignId)];
  if (opts.date) conds.push(eq(briefs.brief_date, opts.date));
  if (opts.statuses?.length) conds.push(inArray(briefs.status, opts.statuses as (typeof briefs.status.enumValues)[number][]));
  const rows = await db
    .select({
      id: briefs.id,
      date: briefs.brief_date,
      status: briefs.status,
      updated_at: briefs.updated_at,
      sent_back_note: briefs.sent_back_note,
      seat_id: briefs.seat_id,
      seat_number: seats.number,
      seat_name: seats.name,
      wave: seats.wave,
      total: sql<number>`count(${briefLines.id})::int`,
      checked: sql<number>`count(${briefLines.checked_at})::int`,
      unsourced: sql<number>`count(*) filter (where ${briefLines.id} is not null and cardinality(${briefLines.source_ids}) = 0)::int`,
      needs_native: sql<number>`count(*) filter (where ${briefLines.needs_native_review})::int`,
    })
    .from(briefs)
    .leftJoin(seats, eq(seats.id, briefs.seat_id))
    .leftJoin(briefLines, eq(briefLines.brief_id, briefs.id))
    .where(and(...conds))
    .groupBy(briefs.id, seats.id)
    .orderBy(desc(briefs.brief_date), sql`${seats.number} nulls first`);
  return rows;
}
export type BriefSummary = Awaited<ReturnType<typeof briefSummaries>>[number];

export async function briefPreviewLines(briefIds: string[]) {
  if (!briefIds.length) return [];
  return db
    .select({ brief_id: briefLines.brief_id, section: briefLines.section, position: briefLines.position, text: briefLines.text, sources: sql<number>`cardinality(${briefLines.source_ids})` })
    .from(briefLines)
    .where(inArray(briefLines.brief_id, briefIds));
}
