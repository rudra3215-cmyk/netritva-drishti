import { createHash } from "crypto";
import type { AiMeta, AiTask, DrishtiAI } from "./types";
import { MockProvider } from "./mock/provider";
import { ClaudeProvider, DEFAULT_MODEL } from "./claude/provider";

/** True when real model calls are allowed: demo mode off and a key set. */
export function realAiEnabled(): boolean {
  return process.env.DEMO_MODE !== "true" && !!process.env.ANTHROPIC_API_KEY;
}

/**
 * Picks the provider. Demo mode or no key means the MockProvider, always:
 * demo mode never calls a real API. `budgetTokens` is what is left of
 * tonight's run budget; a new provider is made for each pipeline step.
 */
export function getAI(opts: { budgetTokens?: number } = {}): DrishtiAI {
  if (!realAiEnabled()) return new MockProvider();
  return new ClaudeProvider({ budgetTokens: opts.budgetTokens });
}

/** The run budget from config, in tokens. */
export function runTokenBudget(): number {
  const n = Number(process.env.AI_TOKEN_BUDGET_PER_RUN ?? 2_000_000);
  return Number.isFinite(n) && n > 0 ? n : 2_000_000;
}

export function aiMeta(ai: DrishtiAI, input: unknown, task: AiTask): AiMeta {
  return {
    model: ai.model,
    prompt_version: ai.promptVersion(task),
    input_hash: createHash("sha256").update(JSON.stringify(input)).digest("hex").slice(0, 16),
    created_at: new Date().toISOString(),
    ai_drafted: true,
  };
}

/** What the admin screen says about AI: which provider runs tonight and why. */
export function aiStatus(): { provider: "mock" | "claude"; model: string; budget: number; why: string } {
  if (process.env.DEMO_MODE === "true")
    return { provider: "mock", model: "mock-v1", budget: 0, why: "Demo mode is on, so drafts come from the built-in sample writer. No AI calls are made." };
  if (!process.env.ANTHROPIC_API_KEY)
    return { provider: "mock", model: "mock-v1", budget: 0, why: "No ANTHROPIC_API_KEY is set, so drafts come from the built-in sample writer." };
  const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
  return { provider: "claude", model, budget: runTokenBudget(), why: `Real model calls to ${model}, up to ${runTokenBudget().toLocaleString("en-IN")} tokens per run.` };
}
