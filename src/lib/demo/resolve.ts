import "server-only";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { briefs, issues, seats } from "@/db/schema";

/**
 * The seat the story follows: the one whose top issue tonight is rising
 * fastest, preferring a seat that also has a brief to check, so steps 2 to 6
 * stay on one seat. Worked out fresh each time, after tonight's run.
 */
async function storySeat(campaignId: string): Promise<{ id: string; number: number } | null> {
  const [latest] = await db
    .select({ d: sql<string | null>`max(${issues.run_date})` })
    .from(issues)
    .where(eq(issues.campaign_id, campaignId));
  if (!latest?.d) return null;
  const rows = await db
    .select({
      id: seats.id,
      number: seats.number,
      hasBrief: sql<boolean>`exists (select 1 from briefs b where b.seat_id = ${seats.id} and b.brief_date >= ${latest.d})`,
    })
    .from(issues)
    .innerJoin(seats, eq(seats.id, issues.seat_id))
    .where(and(eq(issues.campaign_id, campaignId), eq(issues.run_date, latest.d), eq(issues.hidden, false), isNotNull(issues.seat_id)))
    .orderBy(desc(sql`(${issues.trend} = 'rising')`), desc(issues.score))
    .limit(40);
  const pick = rows.find((r) => r.hasBrief) ?? rows[0];
  return pick ? { id: pick.id, number: pick.number } : null;
}

/** The brief to check and preview: the story seat's newest, else the newest that is not sent yet. */
async function storyBrief(campaignId: string, seatId: string | null): Promise<string | null> {
  if (seatId) {
    const [b] = await db
      .select({ id: briefs.id })
      .from(briefs)
      .where(and(eq(briefs.campaign_id, campaignId), eq(briefs.seat_id, seatId)))
      .orderBy(desc(briefs.brief_date))
      .limit(1);
    if (b) return b.id;
  }
  const [b] = await db
    .select({ id: briefs.id })
    .from(briefs)
    .where(eq(briefs.campaign_id, campaignId))
    .orderBy(desc(briefs.brief_date), sql`(${briefs.status} = 'sent')`)
    .limit(1);
  return b?.id ?? null;
}

/** Where step `n` of the story opens, for this campaign, right now. */
export async function demoHref(campaignId: string, n: number): Promise<string> {
  switch (n) {
    case 1:
      return "/";
    case 2:
    case 3: {
      const s = await storySeat(campaignId);
      if (!s) return "/seats";
      return n === 2 ? `/seats/${s.number}` : `/seats/${s.number}#forecast`;
    }
    case 4:
    case 6: {
      const s = await storySeat(campaignId);
      const b = await storyBrief(campaignId, s?.id ?? null);
      if (!b) return "/briefs";
      return n === 4 ? `/briefs/${b}` : `/briefs/${b}/preview`;
    }
    case 5:
      return "/approvals";
    case 7:
      return "/films";
    case 8:
      return "/scorecard";
    default:
      return "/demo";
  }
}
