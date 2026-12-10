import { PgBoss } from "pg-boss";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { pipelineRuns } from "@/db/schema";
import { getAI } from "@/lib/ai";
import type { PipelineStepKey } from "@/lib/pipeline-steps";
import { demoStepMs, initialSteps, runStep, type Ctx, type StepState } from "./context";
import { classify } from "./steps/classify";
import { clusterRank } from "./steps/rank";
import { draft } from "./steps/draft";
import { forecast } from "./steps/forecast";
import { ingest } from "./steps/ingest";

/** The automated part of the night, in order. Review, approve and send are people (and milestone 4). */
export const AUTOMATED: { key: PipelineStepKey; fn: (ctx: Ctx) => Promise<Record<string, number>> }[] = [
  { key: "ingest", fn: ingest },
  { key: "classify", fn: classify },
  { key: "cluster_rank", fn: clusterRank },
  { key: "forecast", fn: forecast },
  { key: "draft", fn: draft },
];
/** "mock", or the model name for real runs, so history shows what wrote each night. */
const providerLabel = (ai: { name: string; model: string }) => (ai.name === "mock" ? "mock" : ai.model);
const QUEUE = (k: PipelineStepKey) => `drishti-${k.replace(/_/g, "-")}`;
type JobData = { runId: string; campaignId: string; runDate: string };

async function finishAutomated(runId: string) {
  await db.transaction(async (tx) => {
    const [row] = await tx.select().from(pipelineRuns).where(eq(pipelineRuns.id, runId)).for("update");
    if (!row) return;
    const steps = (row.steps as StepState[]).map((s) => (s.key === "review" || s.key === "approve" ? { ...s, status: "waiting" as const } : s));
    await tx.update(pipelineRuns).set({ steps, status: "succeeded", finished_at: new Date() }).where(eq(pipelineRuns.id, runId));
  });
}

// ---------- pg-boss ----------
const g = globalThis as unknown as { __drishtiBoss?: Promise<PgBoss> };

/** One pg-boss instance per process, with a worker per step. Safe to call often. */
export function ensureWorkers(): Promise<PgBoss> {
  if (!g.__drishtiBoss) {
    g.__drishtiBoss = (async () => {
      const boss = new PgBoss(process.env.DATABASE_URL ?? "postgres://drishti:drishti@localhost:5432/drishti");
      boss.on("error", (e) => console.error(JSON.stringify({ t: new Date().toISOString(), msg: "pg-boss error", error: String(e) })));
      await boss.start();
      for (let i = 0; i < AUTOMATED.length; i++) {
        const step = AUTOMATED[i]!;
        const next = AUTOMATED[i + 1];
        await boss.createQueue(QUEUE(step.key));
        await boss.work<JobData>(QUEUE(step.key), { pollingIntervalSeconds: 0.5 }, async ([job]) => {
          if (!job) return;
          const { runId, campaignId, runDate } = job.data;
          const [run] = await db.select({ status: pipelineRuns.status }).from(pipelineRuns).where(eq(pipelineRuns.id, runId));
          if (!run || run.status === "failed") return; // a cancelled or failed run stops here
          await runStep(runId, campaignId, runDate, step.key, step.fn, { minMs: demoStepMs() });
          if (next) await boss.send(QUEUE(next.key), job.data, { retryLimit: 1, retryDelay: 2 });
          else await finishAutomated(runId);
        });
      }
      return boss;
    })().catch((e) => {
      g.__drishtiBoss = undefined;
      throw e;
    });
  }
  return g.__drishtiBoss;
}

/**
 * Start tonight's cycle for a campaign. If one is already running for the
 * same campaign, return that one instead of starting a second.
 */
export async function startRun(opts: { campaignId: string; runDate: string; trigger: "admin" | "cli"; userId?: string | null }) {
  const [active] = await db
    .select()
    .from(pipelineRuns)
    .where(and(eq(pipelineRuns.campaign_id, opts.campaignId), inArray(pipelineRuns.status, ["queued", "running"])))
    .orderBy(desc(pipelineRuns.created_at))
    .limit(1);
  // A run stuck for more than 10 minutes (for example after a crash) is marked failed so a new one can start.
  if (active && Date.now() - +active.created_at < 10 * 60_000) return { runId: active.id, reused: true };
  if (active) await db.update(pipelineRuns).set({ status: "failed", error: "Timed out" }).where(eq(pipelineRuns.id, active.id));

  const [run] = await db
    .insert(pipelineRuns)
    .values({
      campaign_id: opts.campaignId,
      run_date: opts.runDate,
      status: "queued",
      provider: providerLabel(getAI()),
      trigger: opts.trigger,
      steps: initialSteps(),
      started_by: opts.userId ?? null,
    })
    .returning();
  const boss = await ensureWorkers();
  await boss.send(QUEUE("ingest"), { runId: run!.id, campaignId: opts.campaignId, runDate: opts.runDate } satisfies JobData, {
    retryLimit: 1,
    retryDelay: 2,
  });
  return { runId: run!.id, reused: false };
}

/** Run the automated steps directly, without the queue. Used by the seed to build history. */
export async function runInline(campaignId: string, runDate: string, steps: PipelineStepKey[] = AUTOMATED.map((s) => s.key)) {
  const out: Record<string, Record<string, number>> = {};
  for (const s of AUTOMATED.filter((a) => steps.includes(a.key))) out[s.key] = await runStep(null, campaignId, runDate, s.key, s.fn);
  return out;
}
