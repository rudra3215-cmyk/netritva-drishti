import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { films, issues, messages, screens, seats, sources, users } from "@/db/schema";

/** Issues that have message drafts, newest run first, top score first. */
export async function issuesWithMessages(campaignId: string) {
  return db
    .select({
      id: issues.id,
      title: issues.title,
      topic: issues.topic,
      score: issues.score,
      seat_id: issues.seat_id,
      seat_number: seats.number,
      seat_name: seats.name,
      drafts: sql<number>`count(${messages.id})::int`,
      waiting: sql<number>`count(*) filter (where ${messages.needs_native_review})::int`,
      checked: sql<number>`count(*) filter (where ${messages.status} = 'checked')::int`,
    })
    .from(issues)
    .innerJoin(messages, eq(messages.issue_id, issues.id))
    .leftJoin(seats, eq(seats.id, issues.seat_id))
    .where(eq(issues.campaign_id, campaignId))
    .groupBy(issues.id, seats.id)
    .orderBy(sql`${seats.number} nulls first`, desc(issues.score));
}
export type IssueWithMessages = Awaited<ReturnType<typeof issuesWithMessages>>[number];

export async function messagesForIssue(issueId: string) {
  const rows = await db
    .select({ m: messages, checker: users.name })
    .from(messages)
    .leftJoin(users, eq(users.id, messages.native_checked_by))
    .where(eq(messages.issue_id, issueId))
    .orderBy(asc(messages.created_at));
  const srcIds = [...new Set(rows.flatMap((r) => r.m.source_ids))];
  const srcs = srcIds.length
    ? await db.select({ id: sources.id, title: sources.title, outlet: sources.outlet, url: sources.url, type: sources.type }).from(sources).where(inArray(sources.id, srcIds))
    : [];
  return { messages: rows.map((r) => ({ ...r.m, checker: r.checker })), sources: srcs };
}
export type MessageRow = Awaited<ReturnType<typeof messagesForIssue>>["messages"][number];

export async function filmBoard(campaignId: string) {
  return db
    .select({
      id: films.id,
      title: films.title,
      status: films.status,
      seat_id: films.seat_id,
      seat_number: seats.number,
      seat_name: seats.name,
      issue_topic: films.issue_topic,
      sizes: films.sizes,
      script: films.script,
      submitted_at: films.submitted_at,
      cleared_at: films.cleared_at,
      earliest_play_date: films.earliest_play_date,
      clearance_ref: films.clearance_ref,
      approved_at: films.approved_at,
      approver: users.name,
      note: films.note,
      ai_drafted: films.ai_drafted,
      is_sample: films.is_sample,
      source_count: sql<number>`cardinality(${films.source_ids})::int`,
      updated_at: films.updated_at,
    })
    .from(films)
    .leftJoin(seats, eq(seats.id, films.seat_id))
    .leftJoin(users, eq(users.id, films.approved_by))
    .where(eq(films.campaign_id, campaignId))
    .orderBy(desc(films.updated_at));
}
export type FilmCard = Awaited<ReturnType<typeof filmBoard>>[number];

export async function liveSeatsFor(campaignId: string) {
  return db
    .select({ id: seats.id, number: seats.number, name: seats.name })
    .from(seats)
    .where(and(eq(seats.campaign_id, campaignId), eq(seats.status, "live")))
    .orderBy(asc(seats.number));
}

export async function screensFor(campaignId: string) {
  return db
    .select({ id: screens.id, seat_id: screens.seat_id, size: screens.size, status: screens.status, label: screens.location_label, vendor: screens.vendor, seat_number: seats.number })
    .from(screens)
    .leftJoin(seats, eq(seats.id, screens.seat_id))
    .where(eq(screens.campaign_id, campaignId))
    .orderBy(sql`${seats.number} nulls last`, asc(screens.location_label));
}
