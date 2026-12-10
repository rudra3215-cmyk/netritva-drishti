import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, expenses, screenPlays, screens, seats } from "@/db/schema";
import type { Actor } from "@/lib/briefs/service";
import { istDate } from "@/lib/dates";
import { getCampaignConfig } from "@/lib/campaign";
import { spendLevel, spendShare } from "@/lib/rules/spend";
import { saveDataUrl } from "@/lib/uploads";
import { sql } from "drizzle-orm";

export class OpsError extends Error {}

/** A vendor's photo that the film ran. Only for a play that has started. */
export async function addProof(actor: Actor, playId: string, photo: string) {
  const [p] = await db
    .select({ play: screenPlays, campaign_id: screens.campaign_id })
    .from(screenPlays)
    .innerJoin(screens, eq(screens.id, screenPlays.screen_id))
    .where(eq(screenPlays.id, playId));
  if (!p) throw new OpsError("That play does not exist.");
  if (p.play.play_date > istDate()) throw new OpsError("A play in the future cannot have proof yet.");
  const url = await saveDataUrl(photo, "proof");
  await db.update(screenPlays).set({ proof_photo_url: url, proof_at: new Date(), updated_at: new Date() }).where(eq(screenPlays.id, playId));
  await db.insert(auditLog).values({ campaign_id: p.campaign_id, user_id: actor.id, role: actor.role, action: "screen.proof", object_type: "screen_play", object_id: playId, after: { url } as never });
}

/** Rule 7: an expense names exactly one candidate seat. Returns the seat's new share of the limit. */
export async function addExpense(
  actor: Actor,
  campaignId: string,
  input: { seat_id: string; item: string; vendor: string; amount_inr: number; invoice_ref?: string; spent_on: string },
) {
  const [s] = await db.select({ id: seats.id, campaign_id: seats.campaign_id }).from(seats).where(eq(seats.id, input.seat_id));
  if (!s || s.campaign_id !== campaignId) throw new OpsError("Pick the candidate seat this cost belongs to.");
  if (!Number.isInteger(input.amount_inr) || input.amount_inr <= 0) throw new OpsError("Enter the amount in whole rupees.");
  if (input.spent_on > istDate()) throw new OpsError("The date cannot be in the future.");
  const [e] = await db
    .insert(expenses)
    .values({ campaign_id: campaignId, seat_id: s.id, item: input.item.trim(), vendor: input.vendor.trim(), amount_inr: input.amount_inr, invoice_ref: input.invoice_ref?.trim() || null, spent_on: input.spent_on, entered_by: actor.id })
    .returning({ id: expenses.id });
  await db.insert(auditLog).values({ campaign_id: campaignId, user_id: actor.id, role: actor.role, action: "expense.create", object_type: "expense", object_id: e!.id, after: input as never });
  const [tot] = await db.select({ n: sql<number>`coalesce(sum(${expenses.amount_inr}), 0)::int` }).from(expenses).where(eq(expenses.seat_id, s.id));
  const limit = getCampaignConfig(campaignId).spend_limit_inr;
  // Recorded either way: a true record matters more than a clean one. The level warns.
  return { share: spendShare(tot!.n, limit), level: spendLevel(tot!.n, limit) };
}
