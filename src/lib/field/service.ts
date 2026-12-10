// Field reports and polling day turnout. No "server-only" marker: the seed uses it too.
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, booths, fieldReports, seats, turnoutReports, users } from "@/db/schema";
import type { Actor } from "@/lib/briefs/service";
import { TOPICS } from "@/lib/campaign";
import { isSlot, TURNOUT_SLOTS, turnoutProblem } from "@/lib/rules/turnout";

export class FieldError extends Error {
  constructor(
    message: string,
    public status = 422,
  ) {
    super(message);
  }
}

/** A person with seats on their profile reports only for those seats; otherwise any seat. */
export async function boothForActor(actorId: string, boothId: string) {
  const [row] = await db
    .select({ booth: booths, campaign_id: seats.campaign_id, seat_number: seats.number })
    .from(booths)
    .innerJoin(seats, eq(seats.id, booths.seat_id))
    .where(eq(booths.id, boothId));
  if (!row) throw new FieldError("That booth does not exist.", 404);
  const [u] = await db.select({ seat_ids: users.seat_ids }).from(users).where(eq(users.id, actorId));
  if (u && u.seat_ids.length && !u.seat_ids.includes(row.booth.seat_id)) throw new FieldError("That booth is not in your seats.", 403);
  return row;
}

export async function submitFieldReport(
  actor: Actor,
  input: { client_ref: string; booth_id: string; text: string; tags: string[]; photo_url?: string | null; written_at?: Date },
) {
  const { booth, campaign_id } = await boothForActor(actor.id, input.booth_id);
  const text = input.text.trim();
  if (text.length < 3) throw new FieldError("Write a few words about what you saw.");
  const tags = [...new Set(input.tags)].filter((t) => (TOPICS as readonly string[]).includes(t));
  // Offline queues can send the same report twice: client_ref makes the second one a no-op.
  const inserted = await db
    .insert(fieldReports)
    .values({
      campaign_id,
      seat_id: booth.seat_id,
      booth_id: booth.id,
      reporter_id: actor.id,
      text,
      tags,
      photo_url: input.photo_url ?? null,
      client_ref: input.client_ref,
      // A report written offline keeps the time it was written, never a future time.
      created_at: input.written_at && input.written_at < new Date() ? input.written_at : new Date(),
    })
    .onConflictDoNothing({ target: fieldReports.client_ref })
    .returning({ id: fieldReports.id });
  if (!inserted.length) {
    const [old] = await db.select({ id: fieldReports.id }).from(fieldReports).where(eq(fieldReports.client_ref, input.client_ref));
    return { id: old!.id, duplicate: true };
  }
  await db.insert(auditLog).values({ campaign_id, user_id: actor.id, role: actor.role, action: "field_report.create", object_type: "field_report", object_id: inserted[0]!.id });
  return { id: inserted[0]!.id, duplicate: false };
}

/** Today's report for a booth and slot; a second entry for the same slot corrects the first. */
export async function submitTurnout(actor: Actor, input: { booth_id: string; slot: string; votes_polled: number }, now = new Date()) {
  if (!isSlot(input.slot)) throw new FieldError(`Pick a reporting time: ${TURNOUT_SLOTS.join(", ")}.`);
  const { booth, campaign_id } = await boothForActor(actor.id, input.booth_id);
  const today = sql`(timezone('Asia/Kolkata', ${turnoutReports.created_at}))::date = (timezone('Asia/Kolkata', ${now.toISOString()}::timestamptz))::date`;
  const rows = await db.select().from(turnoutReports).where(and(eq(turnoutReports.booth_id, booth.id), today));
  const idx = TURNOUT_SLOTS.indexOf(input.slot);
  const earlier = rows.filter((r) => TURNOUT_SLOTS.indexOf(r.slot as never) < idx).reduce<number | null>((m, r) => Math.max(m ?? 0, r.votes_polled), null);
  const problem = turnoutProblem(input.votes_polled, booth.electors ?? Number.MAX_SAFE_INTEGER, earlier);
  if (problem) throw new FieldError(problem);
  const same = rows.find((r) => r.slot === input.slot);
  let id: string;
  if (same) {
    await db.update(turnoutReports).set({ votes_polled: input.votes_polled, reporter_id: actor.id, updated_at: now }).where(eq(turnoutReports.id, same.id));
    id = same.id;
  } else {
    const [r] = await db
      .insert(turnoutReports)
      .values({ booth_id: booth.id, slot: input.slot, votes_polled: input.votes_polled, reporter_id: actor.id, created_at: now })
      .returning({ id: turnoutReports.id });
    id = r!.id;
  }
  await db.insert(auditLog).values({
    campaign_id,
    user_id: actor.id,
    role: actor.role,
    action: same ? "turnout.correct" : "turnout.report",
    object_type: "turnout_report",
    object_id: id,
    before: same ? ({ votes_polled: same.votes_polled } as never) : null,
    after: { booth_id: booth.id, slot: input.slot, votes_polled: input.votes_polled } as never,
  });
  return { id, corrected: !!same };
}

/** Booths a reporter can pick, with 2022 booth turnout for the polling day target. */
export async function boothsForReporter(actorId: string, campaignId: string) {
  const [u] = await db.select({ seat_ids: users.seat_ids }).from(users).where(eq(users.id, actorId));
  const seatRows = await db
    .select({ id: seats.id, number: seats.number, name: seats.name, name_hi: seats.name_hi })
    .from(seats)
    .where(and(eq(seats.campaign_id, campaignId), u?.seat_ids.length ? inArray(seats.id, u.seat_ids) : sql`exists (select 1 from booths b where b.seat_id = ${seats.id})`));
  if (!seatRows.length) return [];
  const bs = await db
    .select({ id: booths.id, seat_id: booths.seat_id, number: booths.number, name: booths.name, electors: booths.electors })
    .from(booths)
    .where(inArray(booths.seat_id, seatRows.map((s) => s.id)))
    .orderBy(booths.number);
  return seatRows.map((s) => ({ ...s, booths: bs.filter((b) => b.seat_id === s.id) }));
}

