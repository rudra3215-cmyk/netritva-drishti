import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { districts, seats } from "@/db/schema";
import { layoutTiles, outlinePath, type TileLayout } from "@/lib/geo/tile-layout";

const cache = new Map<string, { layout: TileLayout; outline: string; count: number }>();

/**
 * The tile layout and outline for one campaign. Seats and districts do not
 * change while the app runs, so the result is kept in memory; a reseed with a
 * different seat count lays it out again.
 */
export async function campaignShape(campaignId: string) {
  const rows = await db
    .select({ number: seats.number, district: districts.name })
    .from(seats)
    .innerJoin(districts, eq(districts.id, seats.district_id))
    .where(eq(seats.campaign_id, campaignId))
    .orderBy(asc(seats.number));
  const hit = cache.get(campaignId);
  if (hit && hit.count === rows.length) return hit;
  const layout = layoutTiles(rows);
  const shape = { layout, outline: rows.length ? outlinePath(layout) : "", count: rows.length };
  cache.set(campaignId, shape);
  return shape;
}
