/**
 * Run tonight's cycle from the command line, through the same queue the admin button uses.
 *   pnpm pipeline:run --campaign up-2027 --date 2026-12-10
 * Without --date it uses today in IST. Without --campaign it runs every campaign.
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, sqlClient } from "../src/db";
import { campaigns, pipelineRuns } from "../src/db/schema";
import { istDate } from "../src/lib/dates";
import { ensureWorkers, startRun } from "../src/lib/pipeline/run";
import type { StepState } from "../src/lib/pipeline/context";
import { PIPELINE_STEPS } from "../src/lib/pipeline-steps";

const LABEL = new Map<string, string>(PIPELINE_STEPS.map((s) => [s.key, s.label]));

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0) return process.argv[i + 1];
  const eqForm = process.argv.find((a) => a.startsWith(`--${name}=`));
  return eqForm?.split("=")[1];
}

async function main() {
  const date = arg("date") ?? istDate();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`--date must look like 2026-12-10, got "${date}"`);
  const wanted = arg("campaign");
  const all = await db.select({ id: campaigns.id }).from(campaigns);
  const ids = wanted ? all.filter((c) => c.id === wanted).map((c) => c.id) : all.map((c) => c.id);
  if (!ids.length) throw new Error(`No campaign "${wanted}". Known: ${all.map((c) => c.id).join(", ")}`);

  const boss = await ensureWorkers();
  let failed = false;
  for (const campaignId of ids) {
    const { runId, reused } = await startRun({ campaignId, runDate: date, trigger: "cli" });
    console.log(`\n${campaignId} · ${date} · run ${runId}${reused ? " (already running, following it)" : ""}`);
    const seen = new Set<string>();
    for (;;) {
      const [run] = await db.select().from(pipelineRuns).where(eq(pipelineRuns.id, runId));
      for (const s of (run!.steps as StepState[]) ?? []) {
        const mark = `${s.key}:${s.status}`;
        if (seen.has(mark) || s.status === "pending") continue;
        seen.add(mark);
        const counts = s.counts && Object.keys(s.counts).length ? ` ${JSON.stringify(s.counts)}` : "";
        console.log(`  ${s.status.padEnd(8)} ${LABEL.get(s.key) ?? s.key}${s.status === "done" ? counts : ""}`);
      }
      if (run!.status === "succeeded") {
        console.log(`  finished. Briefs are drafted and waiting for the analyst check.`);
        break;
      }
      if (run!.status === "failed") {
        console.log(`  FAILED: ${run!.error}`);
        failed = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  await boss.stop({ graceful: true });
  await sqlClient.end();
  process.exit(failed ? 1 : 0);
}

main().catch(async (e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
