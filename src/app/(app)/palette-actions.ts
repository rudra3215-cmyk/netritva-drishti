"use server";

import { asc, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { districts, seats } from "@/db/schema";
import { currentCampaign } from "@/lib/current-campaign";
import { navFor } from "@/lib/nav";

export type PaletteSeat = {
  number: number;
  name: string;
  nameHi: string | null;
  district: string | null;
  districtHi: string | null;
};

/**
 * Seats for the command palette, loaded when it first opens. Only for roles
 * whose sidebar already shows Seats, so the palette never widens access.
 */
export async function paletteSeatsAction(): Promise<PaletteSeat[]> {
  const s = await auth();
  if (!s?.user || !navFor(s.user.role).some((n) => n.href === "/seats")) return [];
  const c = await currentCampaign();
  return db
    .select({
      number: seats.number,
      name: seats.name,
      nameHi: seats.name_hi,
      district: districts.name,
      districtHi: districts.name_hi,
    })
    .from(seats)
    .leftJoin(districts, eq(districts.id, seats.district_id))
    .where(eq(seats.campaign_id, c.id))
    .orderBy(asc(seats.number));
}
