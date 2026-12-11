"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { newsFeeds } from "@/db/schema";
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
    const { runId, reused } = await startRun({
      campaignId: c.id,
      runDate,
      trigger: "admin",
      userId: user.id,
    });
    if (!reused) {
      await writeAudit({
        actor: { id: user.id, role: user.role },
        campaignId: c.id,
        action: "pipeline.run",
        objectType: "pipeline_run",
        objectId: runId,
        after: { run_date: runDate },
      });
    }
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true, runId, reused };
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: "Your role cannot run the cycle." };
    console.error(e);
    return { ok: false, error: "Could not start the cycle. Check the server log." };
  }
}

const feedInput = z.object({
  name: z.string().trim().min(2, "Give the feed a name.").max(80),
  url: z
    .string()
    .trim()
    .url("That is not a web address.")
    .refine((u) => /^https?:\/\//.test(u), "Use an http or https address of a public RSS feed."),
  language: z.string().trim().min(2).max(8),
});

export type AddFeedResult = { ok: true } | { ok: false; error: string };

/**
 * Adds a public RSS feed for the current campaign. Read by the ingest step
 * when demo mode is off; demo mode keeps using the sample file.
 */
export async function addFeedAction(form: {
  name: string;
  url: string;
  language: string;
}): Promise<AddFeedResult> {
  try {
    const user = await requirePermission("config.manage");
    const c = await currentCampaign();
    const parsed = feedInput.safeParse(form);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
    if (!c.languages.includes(parsed.data.language))
      return { ok: false, error: "Pick one of this campaign's languages." };
    const [row] = await db
      .insert(newsFeeds)
      .values({ campaign_id: c.id, ...parsed.data, enabled: true })
      .returning({ id: newsFeeds.id });
    await writeAudit({
      actor: { id: user.id, role: user.role },
      campaignId: c.id,
      action: "feed.add",
      objectType: "news_feed",
      objectId: row?.id,
      after: parsed.data,
    });
    revalidatePath("/admin");
    return { ok: true };
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: "Only an admin can add feeds." };
    console.error(e);
    return { ok: false, error: "Could not add the feed. Check the server log." };
  }
}
