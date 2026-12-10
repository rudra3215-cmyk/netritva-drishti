import "server-only";
import { and, count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { seats } from "@/db/schema";

export async function seatCountsByWave(campaignId: string) {
  const rows = await db
    .select({
      wave: seats.wave,
      total: count(),
      live: sql<number>`count(*) filter (where ${seats.status} = 'live')`.mapWith(Number),
    })
    .from(seats)
    .where(and(eq(seats.campaign_id, campaignId)))
    .groupBy(seats.wave);
  return rows;
}
