"use server";

import { revalidatePath } from "next/cache";
import { currentCampaign } from "@/lib/current-campaign";
import { istDate } from "@/lib/dates";
import { requirePermission, ForbiddenError } from "@/lib/auth/session";
import { writeAudit } from "@/lib/audit";
import { startRun } from "@/lib/pipeline/run";

export type RunCycleResult = { ok: true; runId: string; reused: boolean } | { ok: false; error: string };

/** "Run tonight's cycle": queues the automated steps for the current campaign. */
export async function runCycleAction(): Promise<RunCycleResult> {
  try {
    const user = await requirePermission("pipeline.run");
    const c = await currentCampaign();
    const runDate = istDate();
    const { runId, reused } = await startRun({ campaignId: c.id, runDate, trigger: "admin", userId: user.id });
    if (!reused) {
      await writeAudit({ actor: { id: user.id, role: user.role }, campaignId: c.id, action: "pipeline.run", objectType: "pipeline_run", objectId: runId, after: { run_date: runDate } });
    }
    revalidatePath("/admin");
    return { ok: true, runId, reused };
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: "Your role cannot run the cycle." };
    console.error(e);
    return { ok: false, error: "Could not start the cycle. Check the server log." };
  }
}
