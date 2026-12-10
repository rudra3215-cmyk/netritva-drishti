import "server-only";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { briefs, districts, films, issues, regions, seats, tasks } from "@/db/schema";

export type SeatTile = {
  id: string;
  number: number;
  name: string;
  wave: number | null;
  status: "planned" | "live";
  region: string;
  district: string;
  tasksBehind: number;
  briefApproved: boolean;
  /** Today's highest scored seat issue, for the map's hover card. */
  topIssue: string | null;
  tasksDoneToday: number;
  tasksToday: number;
};

export type SeatState = "not_live" | "live" | "brief_approved" | "tasks_behind";

export function seatState(s: Pick<SeatTile, "status" | "tasksBehind" | "briefApproved">): SeatState {
  if (s.status !== "live") return "not_live";
  if (s.tasksBehind > 0) return "tasks_behind";
  if (s.briefApproved) return "brief_approved";
  return "live";
}

export async function seatTiles(campaignId: string, today: string): Promise<SeatTile[]> {
  const rows = await db
    .select({
      id: seats.id,
      number: seats.number,
      name: seats.name,
      wave: seats.wave,
      status: seats.status,
      region: regions.name,
      district: districts.name,
      // Explicit aliases: drizzle can drop table names inside sql``.
      tasksBehind: sql<number>`(select count(*) from tasks t where t.seat_id = "seats"."id"
        and t.status <> 'done' and t.due < now())`.mapWith(Number),
      briefApproved: sql<boolean>`exists(select 1 from briefs b where b.seat_id = "seats"."id"
        and b.brief_date = ${today} and b.status in ('approved','sent'))`,
      topIssue: sql<string | null>`(select i.title from issues i where i.seat_id = "seats"."id" and i.hidden = false
        and i.run_date = (select max(i2.run_date) from issues i2 where i2.campaign_id = "seats"."campaign_id")
        order by i.pinned desc, i.score desc limit 1)`,
      tasksDoneToday: sql<number>`(select count(*) from tasks t where t.seat_id = "seats"."id" and t.status = 'done'
        and (t.due at time zone 'Asia/Kolkata')::date = ${today})`.mapWith(Number),
      tasksToday: sql<number>`(select count(*) from tasks t where t.seat_id = "seats"."id"
        and (t.due at time zone 'Asia/Kolkata')::date = ${today})`.mapWith(Number),
    })
    .from(seats)
    .innerJoin(districts, eq(districts.id, seats.district_id))
    .innerJoin(regions, eq(regions.id, districts.region_id))
    .where(eq(seats.campaign_id, campaignId))
    .orderBy(asc(seats.number));
  return rows;
}

export async function seatCountsByWave(campaignId: string) {
  return db
    .select({
      wave: seats.wave,
      total: sql<number>`count(*)`.mapWith(Number),
      live: sql<number>`count(*) filter (where ${seats.status} = 'live')`.mapWith(Number),
    })
    .from(seats)
    .where(eq(seats.campaign_id, campaignId))
    .groupBy(seats.wave);
}

export async function latestRunDate(campaignId: string): Promise<string | null> {
  const [r] = await db
    .select({ d: sql<string>`max(${issues.run_date})` })
    .from(issues)
    .where(eq(issues.campaign_id, campaignId));
  return r?.d ?? null;
}

export async function topStatewideIssues(campaignId: string, runDate: string, limit = 5) {
  return db
    .select({
      id: issues.id,
      topic: issues.topic,
      title: issues.title,
      score: issues.score,
      trend: issues.trend,
      history: issues.history,
      breakdown: issues.score_breakdown,
      sourceCount: sql<number>`(select count(*) from issue_sources l where l.issue_id = "issues"."id")`.mapWith(Number),
    })
    .from(issues)
    .where(and(eq(issues.campaign_id, campaignId), isNull(issues.seat_id), eq(issues.run_date, runDate), eq(issues.hidden, false)))
    .orderBy(desc(issues.pinned), desc(issues.score))
    .limit(limit);
}

/** The four numbers above the home map. Plain counts, nothing estimated. */
export async function homeStats(campaignId: string, today: string) {
  const [[live], [approved], [taskRow], [cleared]] = await Promise.all([
    db
      .select({ live: sql<number>`count(*) filter (where ${seats.status} = 'live')`.mapWith(Number), total: sql<number>`count(*)`.mapWith(Number) })
      .from(seats)
      .where(eq(seats.campaign_id, campaignId)),
    db
      .select({
        approved: sql<number>`count(*) filter (where ${briefs.status} in ('approved','sent'))`.mapWith(Number),
        total: sql<number>`count(*)`.mapWith(Number),
      })
      .from(briefs)
      .where(and(eq(briefs.campaign_id, campaignId), eq(briefs.brief_date, today))),
    db
      .select({
        done: sql<number>`count(*) filter (where ${tasks.status} = 'done')`.mapWith(Number),
        total: sql<number>`count(*)`.mapWith(Number),
      })
      .from(tasks)
      .where(and(eq(tasks.campaign_id, campaignId), sql`(${tasks.due} at time zone 'Asia/Kolkata')::date = ${today}`)),
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(films)
      .where(and(eq(films.campaign_id, campaignId), eq(films.status, "cleared"))),
  ]);
  return {
    seatsLive: live?.live ?? 0,
    seatsTotal: live?.total ?? 0,
    briefsApproved: approved?.approved ?? 0,
    briefsTotal: approved?.total ?? 0,
    tasksDone: taskRow?.done ?? 0,
    tasksTotal: taskRow?.total ?? 0,
    filmsCleared: cleared?.n ?? 0,
  };
}
