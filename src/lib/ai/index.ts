import { createHash } from "crypto";
import type { AiMeta, DrishtiAI } from "./types";
import { MockProvider } from "./mock/provider";

export const PROMPT_VERSION = "v1";

/**
 * Picks the provider. Demo mode or no key means the MockProvider, always.
 * The ClaudeProvider is wired in milestone 7 behind this same function.
 */
export function getAI(): DrishtiAI {
  const useMock = process.env.DEMO_MODE === "true" || !process.env.ANTHROPIC_API_KEY;
  if (useMock) return new MockProvider();
  // Milestone 7: return new ClaudeProvider(...)
  return new MockProvider();
}

export function aiMeta(ai: DrishtiAI, input: unknown, promptVersion = PROMPT_VERSION): AiMeta {
  return {
    model: ai.model,
    prompt_version: promptVersion,
    input_hash: createHash("sha256").update(JSON.stringify(input)).digest("hex").slice(0, 16),
    created_at: new Date().toISOString(),
    ai_drafted: true,
  };
}
