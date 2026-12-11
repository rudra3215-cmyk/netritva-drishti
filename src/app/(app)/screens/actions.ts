"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ForbiddenError } from "@/lib/auth/session";
import { actorFor } from "@/lib/briefs/actor";
import { addExpense, addProof, OpsError } from "@/lib/ops/service";
import { UploadError } from "@/lib/uploads";
import { currentCampaign } from "@/lib/current-campaign";

export type OpsResult = { ok: true; message: string } | { ok: false; error: string };

function fail(e: unknown): OpsResult {
  if (e instanceof ForbiddenError) return { ok: false, error: "Your role cannot do this." };
  if (e instanceof OpsError || e instanceof UploadError) return { ok: false, error: e.message };
  if (e instanceof z.ZodError) return { ok: false, error: "Check the form: something is missing." };
  console.error(e);
  return { ok: false, error: "Something went wrong. Check the server log." };
}

export async function addProofAction(playId: string, photo: string): Promise<OpsResult> {
  try {
    const actor = await actorFor("screen.schedule");
    await addProof(actor, z.uuid().parse(playId), z.string().max(3_500_000).parse(photo));
    revalidatePath("/screens");
    return { ok: true, message: "Proof saved." };
  } catch (e) {
    return fail(e);
  }
}

const expense = z.object({
  seat_id: z.uuid(),
  item: z.string().min(3).max(200),
  vendor: z.string().min(2).max(120),
  amount_inr: z.number().int().positive().max(10_00_00_000),
  invoice_ref: z.string().max(60).optional(),
  spent_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function addExpenseAction(input: z.input<typeof expense>): Promise<OpsResult> {
  try {
    const actor = await actorFor("expense.enter");
    const c = await currentCampaign();
    const r = await addExpense(actor, c.id, expense.parse(input));
    revalidatePath("/scorecard");
    const warn =
      r.level === "over"
        ? " This seat is now over the limit."
        : r.level === "near"
          ? " This seat is near the limit."
          : "";
    return { ok: true, message: `Booked. The seat is at ${r.share}% of the limit.${warn}` };
  } catch (e) {
    return fail(e);
  }
}
