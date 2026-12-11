import "server-only";
import { and, asc, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  briefLines,
  briefs,
  booths,
  districts,
  forecasts,
  issueSources,
  issues,
  regions,
  results,
  seats,
  sources,
  tasks,
} from "@/db/schema";
import { addDays } from "@/lib/dates";

export async function getSeat(campaignId: string, number: number) {
  const [row] = await db
    .select({ seat: seats, district: districts.name, region: regions.name })
    .from(seats)
    .innerJoin(districts, eq(districts.id, seats.district_id))
    .innerJoin(regions, eq(regions.id, districts.region_id))
    .where(and(eq(seats.campaign_id, campaignId), eq(seats.number, number)));
  if (!row) return null;
  const [result] = await db
    .select()
    .from(results)
    .where(and(eq(results.seat_id, row.seat.id), isNull(results.booth_id), eq(results.year, 2022)));
  return { ...row, result: result ?? null };
}

export type SourceCard = {
  id: string;
  type: string;
  title: string;
  outlet: string | null;
  url: string | null;
  language: string;
  published_at: Date;
  is_sample: boolean;
};

/** Issues for a seat (or statewide when seatId is null), with their source cards. */
export async function issuesWithSources(campaignId: string, seatId: string | null, runDate: string) {
  const list = await db
    .select()
    .from(issues)
    .where(
      and(
        eq(issues.campaign_id, campaignId),
        seatId ? eq(issues.seat_id, seatId) : isNull(issues.seat_id),
        eq(issues.run_date, runDate),
        eq(issues.hidden, false),
      ),
    )
    .orderBy(desc(issues.pinned), desc(issues.score));
  if (!list.length) return [];
  const links = await db
    .select({ issue_id: issueSources.issue_id, s: sources })
    .from(issueSources)
    .innerJoin(sources, eq(sources.id, issueSources.source_id))
    .where(inArray(issueSources.issue_id, list.map((i) => i.id)))
    .orderBy(desc(sources.published_at));
  return list.map((i) => ({
    ...i,
    sources: links
      .filter((l) => l.issue_id === i.id)
      .map(({ s }): SourceCard => ({
        id: s.id,
        type: s.type,
        title: s.title,
        outlet: s.outlet,
        url: s.url,
        language: s.language,
        published_at: s.published_at,
        is_sample: s.is_sample,
      })),
  }));
}
export type IssueWithSources = Awaited<ReturnType<typeof issuesWithSources>>[number];

export async function seatForecasts(campaignId: string, seatId: string | null, runDate: string) {
  return db
    .select()
    .from(forecasts)
    .where(
      and(
        eq(forecasts.campaign_id, campaignId),
        seatId ? eq(forecasts.seat_id, seatId) : isNull(forecasts.seat_id),
        eq(forecasts.run_date, runDate),
      ),
    )
    .orderBy(asc(forecasts.horizon_days), desc(forecasts.likelihood));
}

export type BoothPoint = {
  id: string;
  number: number;
  name: string;
  lat: number;
  lng: number;
  electors: number | null;
  margin: number | null;
  openReports: number;
};

export async function seatBooths(seatId: string, today: string): Promise<BoothPoint[]> {
  const since = addDays(today, -7);
  const rows = await db
    .select({
      id: booths.id,
      number: booths.number,
      name: booths.name,
      lat: booths.lat,
      lng: booths.lng,
      electors: booths.electors,
      // Subqueries use explicit aliases: drizzle can drop table names inside sql``.
      margin: sql<number | null>`(select r.margin from results r where r.booth_id = "booths"."id" and r.year = 2022 limit 1)`,
      openReports: sql<number>`(select count(*) from field_reports f where f.booth_id = "booths"."id"
        and f.created_at >= ${since}::date)`.mapWith(Number),
    })
    .from(booths)
    .where(eq(booths.seat_id, seatId))
    .orderBy(asc(booths.number));
  return rows.filter((b): b is BoothPoint => b.lat !== null && b.lng !== null);
}

export async function seatTasks(seatId: string, today: string) {
  return db
    .select()
    .from(tasks)
    .where(and(eq(tasks.seat_id, seatId), gte(tasks.due, new Date(`${addDays(today, -3)}T00:00:00Z`))))
    .orderBy(asc(tasks.due));
}

export async function seatList(campaignId: string) {
  return db
    .select({
      id: seats.id,
      number: seats.number,
      name: seats.name,
      reserved: seats.reserved_type,
      wave: seats.wave,
      status: seats.status,
      electors: seats.electors,
      district: districts.name,
      region: regions.name,
      margin: sql<number | null>`(select r.margin from results r where r.seat_id = "seats"."id"
        and r.booth_id is null and r.year = 2022 limit 1)`,
    })
    .from(seats)
    .innerJoin(districts, eq(districts.id, seats.district_id))
    .innerJoin(regions, eq(regions.id, districts.region_id))
    .where(eq(seats.campaign_id, campaignId))
    .orderBy(asc(seats.number));
}
export type SeatListRow = Awaited<ReturnType<typeof seatList>>[number];

/** The seat's most recent brief with its line counts, for the Brief section of the seat page. */
export async function seatBrief(campaignId: string, seatId: string) {
  const [row] = await db
    .select({
      id: briefs.id,
      date: briefs.brief_date,
      status: briefs.status,
      total: sql<number>`count(${briefLines.id})::int`,
      checked: sql<number>`count(${briefLines.checked_at})::int`,
    })
    .from(briefs)
    .leftJoin(briefLines, eq(briefLines.brief_id, briefs.id))
    .where(and(eq(briefs.campaign_id, campaignId), eq(briefs.seat_id, seatId)))
    .groupBy(briefs.id)
    .orderBy(desc(briefs.brief_date))
    .limit(1);
  return row ?? null;
}
