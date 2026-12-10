import "server-only";
import { and, asc, desc, eq, gte, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { booths, briefLines, briefs, expenses, films, results, rollChanges, screenPlays, screens, seats, tasks, turnoutReports } from "@/db/schema";
import { addDays } from "@/lib/dates";

// ---------- screens ----------

export async function screenList(campaignId: string, today: string) {
  const rows = await db
    .select({
      id: screens.id,
      size: screens.size,
      vendor: screens.vendor,
      label: screens.location_label,
      status: screens.status,
      lat: screens.lat,
      lng: screens.lng,
      is_sample: screens.is_sample,
      seat_id: screens.seat_id,
      seat_number: seats.number,
      seat_name: seats.name,
      plays_today: sql<number>`(select count(*) from ${screenPlays} p where p.screen_id = ${screens.id} and p.play_date = ${today})::int`,
      // Past plays with no photo: either the vendor has not sent it, or the screen did not run.
      missing_proof: sql<number>`(select count(*) from ${screenPlays} p where p.screen_id = ${screens.id} and p.play_date < ${today} and p.play_date >= ${addDays(today, -3)} and p.proof_at is null)::int`,
      last_proof: sql<string | null>`(select max(p.proof_at)::text from ${screenPlays} p where p.screen_id = ${screens.id})`,
    })
    .from(screens)
    .leftJoin(seats, eq(seats.id, screens.seat_id))
    .where(eq(screens.campaign_id, campaignId))
    .orderBy(sql`${seats.number} nulls last`, asc(screens.location_label));
  return rows;
}
export type ScreenRow = Awaited<ReturnType<typeof screenList>>[number];

export async function playsOn(campaignId: string, date: string) {
  return db
    .select({
      id: screenPlays.id,
      slot: screenPlays.slot,
      play_date: screenPlays.play_date,
      proof_photo_url: screenPlays.proof_photo_url,
      proof_at: screenPlays.proof_at,
      screen_id: screens.id,
      screen_label: screens.location_label,
      screen_status: screens.status,
      size: screens.size,
      seat_number: seats.number,
      film_id: films.id,
      film_title: films.title,
      earliest_play_date: films.earliest_play_date,
    })
    .from(screenPlays)
    .innerJoin(screens, eq(screens.id, screenPlays.screen_id))
    .innerJoin(films, eq(films.id, screenPlays.film_id))
    .leftJoin(seats, eq(seats.id, screens.seat_id))
    .where(and(eq(screens.campaign_id, campaignId), eq(screenPlays.play_date, date)))
    .orderBy(sql`${seats.number} nulls last`, asc(screens.location_label), sql`array_position(array['morning','afternoon','evening'], ${screenPlays.slot})`);
}
export type PlayRow = Awaited<ReturnType<typeof playsOn>>[number];

// ---------- roll watch (aggregates only) ----------

export async function rollBySeat(campaignId: string) {
  return db
    .select({
      seat_id: seats.id,
      number: seats.number,
      name: seats.name,
      electors: seats.electors,
      period_start: rollChanges.period_start,
      period_end: rollChanges.period_end,
      form6: sql<number>`sum(${rollChanges.additions}) filter (where ${rollChanges.form_type} = '6')::int`,
      form7: sql<number>`sum(${rollChanges.deletions}) filter (where ${rollChanges.form_type} = '7')::int`,
      form8: sql<number>`sum(${rollChanges.additions}) filter (where ${rollChanges.form_type} = '8')::int`,
      booths: sql<number>`count(distinct ${rollChanges.booth_id})::int`,
    })
    .from(rollChanges)
    .innerJoin(seats, eq(seats.id, rollChanges.seat_id))
    .where(eq(seats.campaign_id, campaignId))
    .groupBy(seats.id, rollChanges.period_start, rollChanges.period_end)
    .orderBy(asc(seats.number), desc(rollChanges.period_end));
}

export async function rollByBooth(seatId: string, periodEnd: string) {
  return db
    .select({
      booth_id: booths.id,
      number: booths.number,
      name: booths.name,
      electors: booths.electors,
      form6: sql<number>`coalesce(sum(${rollChanges.additions}) filter (where ${rollChanges.form_type} = '6'), 0)::int`,
      form7: sql<number>`coalesce(sum(${rollChanges.deletions}) filter (where ${rollChanges.form_type} = '7'), 0)::int`,
      form8: sql<number>`coalesce(sum(${rollChanges.additions}) filter (where ${rollChanges.form_type} = '8'), 0)::int`,
    })
    .from(rollChanges)
    .innerJoin(booths, eq(booths.id, rollChanges.booth_id))
    .where(and(eq(rollChanges.seat_id, seatId), eq(rollChanges.period_end, periodEnd)))
    .groupBy(booths.id)
    .orderBy(asc(booths.number));
}

// ---------- polling day ----------

/** The day to show: today if anything was reported, else the latest day with reports. */
export async function pollingDate(campaignId: string): Promise<string | null> {
  const [r] = await db
    .select({ d: sql<string>`max((timezone('Asia/Kolkata', ${turnoutReports.created_at}))::date)::text` })
    .from(turnoutReports)
    .innerJoin(booths, eq(booths.id, turnoutReports.booth_id))
    .innerJoin(seats, eq(seats.id, booths.seat_id))
    .where(eq(seats.campaign_id, campaignId));
  return r?.d ?? null;
}

export async function turnoutRows(campaignId: string, date: string) {
  return db
    .select({
      booth_id: booths.id,
      booth_number: booths.number,
      booth_name: booths.name,
      electors: booths.electors,
      seat_id: seats.id,
      seat_number: seats.number,
      seat_name: seats.name,
      slot: turnoutReports.slot,
      polled: turnoutReports.votes_polled,
      turnout2022: results.turnout_pct,
    })
    .from(turnoutReports)
    .innerJoin(booths, eq(booths.id, turnoutReports.booth_id))
    .innerJoin(seats, eq(seats.id, booths.seat_id))
    .leftJoin(results, and(eq(results.booth_id, booths.id), eq(results.year, 2022)))
    .where(and(eq(seats.campaign_id, campaignId), sql`(timezone('Asia/Kolkata', ${turnoutReports.created_at}))::date = ${date}::date`));
}

/** Booths in the reporting seats, so booths that have not reported at all show up too. */
export async function boothsInSeats(seatIds: string[]) {
  if (!seatIds.length) return [];
  return db.select({ id: booths.id, seat_id: booths.seat_id, number: booths.number }).from(booths).where(inArray(booths.seat_id, seatIds));
}

// ---------- scorecard ----------

export async function scorecardRows(campaignId: string, from: string, to: string) {
  const live = await db
    .select({ id: seats.id, number: seats.number, name: seats.name, wave: seats.wave })
    .from(seats)
    .where(and(eq(seats.campaign_id, campaignId), eq(seats.status, "live")))
    .orderBy(asc(seats.number));
  const ids = live.map((s) => s.id);
  if (!ids.length) return [];
  const count = <T extends string>(rows: { seat_id: string | null; n: number }[]) => new Map(rows.map((r) => [r.seat_id as T, r.n]));
  const [sent, checked, taskRows, played, cleared, spent] = await Promise.all([
    db
      .select({ seat_id: briefs.seat_id, n: sql<number>`count(*)::int` })
      .from(briefs)
      .where(and(eq(briefs.campaign_id, campaignId), eq(briefs.status, "sent"), gte(briefs.brief_date, from), lte(briefs.brief_date, to)))
      .groupBy(briefs.seat_id),
    db
      .select({ seat_id: briefs.seat_id, n: sql<number>`count(*)::int` })
      .from(briefLines)
      .innerJoin(briefs, eq(briefs.id, briefLines.brief_id))
      .where(and(eq(briefs.campaign_id, campaignId), isNotNull(briefLines.checked_at), gte(briefs.brief_date, from), lte(briefs.brief_date, to)))
      .groupBy(briefs.seat_id),
    db
      .select({ seat_id: tasks.seat_id, total: sql<number>`count(*)::int`, done: sql<number>`count(*) filter (where ${tasks.status} = 'done')::int` })
      .from(tasks)
      .where(eq(tasks.campaign_id, campaignId))
      .groupBy(tasks.seat_id),
    db
      .select({ seat_id: screens.seat_id, n: sql<number>`count(*)::int` })
      .from(screenPlays)
      .innerJoin(screens, eq(screens.id, screenPlays.screen_id))
      .where(and(eq(screens.campaign_id, campaignId), isNotNull(screenPlays.proof_at), gte(screenPlays.play_date, from), lte(screenPlays.play_date, to)))
      .groupBy(screens.seat_id),
    db
      .select({ seat_id: films.seat_id, n: sql<number>`count(*)::int` })
      .from(films)
      .where(and(eq(films.campaign_id, campaignId), eq(films.status, "cleared")))
      .groupBy(films.seat_id),
    db
      .select({ seat_id: expenses.seat_id, n: sql<number>`sum(${expenses.amount_inr})::int` })
      .from(expenses)
      .where(eq(expenses.campaign_id, campaignId))
      .groupBy(expenses.seat_id),
  ]);
  const sentM = count(sent);
  const checkedM = count(checked);
  const playedM = count(played);
  const clearedM = count(cleared);
  const spentM = count(spent);
  const partyCleared = clearedM.get(null as never) ?? 0;
  const taskM = new Map(taskRows.map((t) => [t.seat_id, t]));
  return live.map((s) => {
    const t = taskM.get(s.id);
    return {
      ...s,
      briefs_sent: sentM.get(s.id) ?? 0,
      lines_checked: checkedM.get(s.id) ?? 0,
      tasks_total: t?.total ?? 0,
      tasks_done: t?.done ?? 0,
      screens_played: playedM.get(s.id) ?? 0,
      films_cleared: (clearedM.get(s.id) ?? 0) + partyCleared,
      spend_inr: spentM.get(s.id) ?? 0,
    };
  });
}
export type ScorecardRow = Awaited<ReturnType<typeof scorecardRows>>[number];

export async function expensesFor(campaignId: string, limit = 12) {
  return db
    .select({ id: expenses.id, item: expenses.item, vendor: expenses.vendor, amount_inr: expenses.amount_inr, spent_on: expenses.spent_on, invoice_ref: expenses.invoice_ref, seat_number: seats.number, seat_name: seats.name, is_sample: expenses.is_sample })
    .from(expenses)
    .innerJoin(seats, eq(seats.id, expenses.seat_id))
    .where(eq(expenses.campaign_id, campaignId))
    .orderBy(desc(expenses.created_at), desc(expenses.spent_on))
    .limit(limit);
}
