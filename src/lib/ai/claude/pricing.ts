/**
 * List prices in US dollars per million tokens, for the cost estimate shown in
 * admin. An estimate only: check the provider's price page before budgeting.
 * Cache writes are billed at 1.25 times input, cache reads as listed.
 */
type Price = { input: number; output: number; cacheRead: number };

const PRICES: Record<string, Price> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1 },
  "claude-fable-5-2": { input: 8, output: 40, cacheRead: 0.2 },
};

export type Usage = { input: number; output: number; cacheRead: number; cacheWrite: number };

export const emptyUsage = (): Usage => ({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });

/** Null when the model is not in the table: the screen says "no price" rather than guess. */
export function estimateCostUsd(model: string, u: Usage): number | null {
  const p = PRICES[model];
  if (!p) return null;
  const usd = (u.input * p.input + u.cacheWrite * p.input * 1.25 + u.cacheRead * p.cacheRead + u.output * p.output) / 1_000_000;
  return Math.round(usd * 10_000) / 10_000;
}

export const totalTokens = (u: Usage) => u.input + u.output + u.cacheRead + u.cacheWrite;
