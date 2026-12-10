import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { pipelineRuns } from "@/db/schema";
import type { DrishtiAI } from "@/lib/ai/types";
import { getAI, runTokenBudget } from "@/lib/ai";
import { PIPELINE_STEPS, type PipelineStepKey } from "@/lib/pipeline-steps";

export type StepStatus = "pending" | "running" | "done" | "failed" | "waiting" | "skipped";
export type StepState = {
  key: PipelineStepKey;
  status: StepStatus;
  started_at?: string;
  finished_at?: string;
  counts?: Record<string, number>;
  log: string[];
};

export type Ctx = {
  runId: string | null; // null when the seed backfills history
  campaignId: string;
  runDate: string; // the morning the brief is for (YYYY-MM-DD, IST)
  ai: DrishtiAI;
  log: (msg: string, extra?: Record<string, unknown>) => void;
};

export function initialSteps(): StepState[] {
  return PIPELINE_STEPS.map((s) => ({ key: s.key, status: "pending", log: [] }));
}

/** Structured log line per job, with run id (BRIEF.md section 11). */
function jsonLog(runId: string | null, step: string, msg: string, extra?: Record<string, unknown>) {
  console.log(JSON.stringify({ t: new Date().toISOString(), run_id: runId, step, msg, ...extra }));
}

async function patchStep(runId: string, key: PipelineStepKey, patch: (s: StepState) => StepState) {
  // Read-modify-write inside one statement-level lock to keep concurrent log lines.
  await db.transaction(async (tx) => {
    const [row] = await tx.select().from(pipelineRuns).where(eq(pipelineRuns.id, runId)).for("update");
    if (!row) return;
    const steps = (row.steps as StepState[]).map((s) => (s.key === key ? patch(s) : s));
    await tx.update(pipelineRuns).set({ steps }).where(eq(pipelineRuns.id, runId));
  });
}

export function makeCtx(runId: string | null, campaignId: string, runDate: string, step: PipelineStepKey, ai = getAI()): Ctx {
  return {
    runId,
    campaignId,
    runDate,
    ai,
    log: (msg, extra) => {
      jsonLog(runId, step, msg, extra);
      if (runId) void patchStep(runId, step, (s) => ({ ...s, log: [...s.log, msg].slice(-12) })).catch(() => {});
    },
  };
}

/** Adds a step's tokens and estimated cost to its run, also when the step failed (the tokens were spent). */
async function recordSpend(runId: string, ai: DrishtiAI) {
  const tokens = ai.tokensUsed();
  if (tokens <= 0) return;
  const usd = ai.costUsd() ?? 0;
  await db
    .update(pipelineRuns)
    .set({ tokens_used: sql`${pipelineRuns.tokens_used} + ${tokens}`, cost_estimate_usd: sql`${pipelineRuns.cost_estimate_usd} + ${usd}` })
    .where(eq(pipelineRuns.id, runId));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** In demo mode each step takes at least this long, so the audience can follow it. */
export function demoStepMs(): number {
  if (process.env.DEMO_STEP_MS) return Number(process.env.DEMO_STEP_MS);
  return process.env.DEMO_MODE === "true" ? 3500 : 0;
}

/**
 * Runs one step and records it on the run: status, timings, counts, errors.
 * Steps are idempotent, so a retry simply runs the step again.
 */
export async function runStep(
  runId: string | null,
  campaignId: string,
  runDate: string,
  key: PipelineStepKey,
  fn: (ctx: Ctx) => Promise<Record<string, number>>,
  opts: { minMs?: number } = {},
) {
  // Tonight's token budget is shared by all steps of the run: each step gets what is left.
  let ai: DrishtiAI | undefined;
  if (runId) {
    const [row] = await db.select({ used: pipelineRuns.tokens_used }).from(pipelineRuns).where(eq(pipelineRuns.id, runId));
    ai = getAI({ budgetTokens: Math.max(0, runTokenBudget() - (row?.used ?? 0)) });
  }
  const ctx = makeCtx(runId, campaignId, runDate, key, ai);
  const t0 = Date.now();
  if (runId) {
    await patchStep(runId, key, (s) => ({ ...s, status: "running", started_at: new Date().toISOString(), log: [] }));
    await db.update(pipelineRuns).set({ status: "running", started_at: sql`coalesce(${pipelineRuns.started_at}, now())` }).where(eq(pipelineRuns.id, runId));
  }
  jsonLog(runId, key, "start");
  try {
    const counts = await fn(ctx);
    const wait = (opts.minMs ?? 0) - (Date.now() - t0);
    if (wait > 0) await sleep(wait);
    if (runId) {
      await patchStep(runId, key, (s) => ({ ...s, status: "done", finished_at: new Date().toISOString(), counts }));
      await recordSpend(runId, ctx.ai);
    }
    jsonLog(runId, key, "done", { ms: Date.now() - t0, ...counts });
    return counts;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    jsonLog(runId, key, "failed", { error: msg });
    if (runId) {
      await recordSpend(runId, ctx.ai).catch(() => {});
      await patchStep(runId, key, (s) => ({ ...s, status: "failed", finished_at: new Date().toISOString(), log: [...s.log, `Error: ${msg}`] }));
      await db.update(pipelineRuns).set({ status: "failed", error: `${key}: ${msg}`, finished_at: new Date() }).where(eq(pipelineRuns.id, runId));
    }
    throw e;
  }
}
