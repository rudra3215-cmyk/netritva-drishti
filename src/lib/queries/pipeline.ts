import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, newsFeeds, pipelineRuns, users } from "@/db/schema";
import type { StepState } from "@/lib/pipeline/context";

export type RunView = {
  id: string;
  run_date: string;
  status: "queued" | "running" | "succeeded" | "failed";
  provider: string;
  trigger: string;
  tokens_used: number;
  cost_usd: number;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
  error: string | null;
  steps: StepState[];
  started_by: string | null;
};

function view(r: typeof pipelineRuns.$inferSelect, by: string | null): RunView {
  return {
    id: r.id,
    run_date: r.run_date,
    status: r.status,
    provider: r.provider,
    trigger: r.trigger,
    tokens_used: r.tokens_used,
    cost_usd: r.cost_estimate_usd,
    started_at: r.started_at?.toISOString() ?? null,
    finished_at: r.finished_at?.toISOString() ?? null,
    created_at: r.created_at.toISOString(),
    error: r.error,
    steps: (r.steps as StepState[]) ?? [],
    started_by: by,
  };
}

export async function recentRuns(campaignId: string, limit = 10): Promise<RunView[]> {
  const rows = await db
    .select({ r: pipelineRuns, by: users.name })
    .from(pipelineRuns)
    .leftJoin(users, eq(users.id, pipelineRuns.started_by))
    .where(eq(pipelineRuns.campaign_id, campaignId))
    .orderBy(desc(pipelineRuns.created_at))
    .limit(limit);
  return rows.map((x) => view(x.r, x.by));
}

export async function latestRun(campaignId: string): Promise<RunView | null> {
  return (await recentRuns(campaignId, 1))[0] ?? null;
}

export async function feedsFor(campaignId: string) {
  return db.select().from(newsFeeds).where(eq(newsFeeds.campaign_id, campaignId)).orderBy(newsFeeds.name);
}

export async function recentAudit(campaignId: string, limit = 25) {
  return db
    .select({ id: auditLog.id, at: auditLog.at, action: auditLog.action, role: auditLog.role, user: users.name, object_type: auditLog.object_type })
    .from(auditLog)
    .leftJoin(users, eq(users.id, auditLog.user_id))
    .where(eq(auditLog.campaign_id, campaignId))
    .orderBy(desc(auditLog.at))
    .limit(limit);
}
