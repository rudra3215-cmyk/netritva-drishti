/**
 * BRIEF.md hard rule 7: every cost is booked to one candidate, and the totals are
 * shown against the legal limit (₹40 lakh by default, from campaign config).
 */
export type SpendLevel = "ok" | "watch" | "near" | "over";

export function spendTotals(expenses: { seat_id: string; amount_inr: number }[]) {
  const totals = new Map<string, number>();
  for (const e of expenses) {
    if (!e.seat_id) throw new Error("Every expense must be booked to one candidate seat.");
    if (!Number.isInteger(e.amount_inr) || e.amount_inr < 0) throw new Error(`Bad amount: ${e.amount_inr}`);
    totals.set(e.seat_id, (totals.get(e.seat_id) ?? 0) + e.amount_inr);
  }
  return totals;
}

export function spendShare(total: number, limit: number): number {
  if (limit <= 0) throw new Error("The spend limit must be positive.");
  return Math.round((total / limit) * 1000) / 10;
}

/** watch from 60%, near from 80%, over above 100%. */
export function spendLevel(total: number, limit: number): SpendLevel {
  if (limit <= 0) throw new Error("The spend limit must be positive.");
  if (total > limit) return "over"; // compare rupees, not a rounded percent: ₹1 over is over
  const s = (total / limit) * 100;
  if (s >= 80) return "near";
  if (s >= 60) return "watch";
  return "ok";
}

/** ₹ in the Indian style: lakh and crore. */
export function formatInr(n: number): string {
  if (n >= 1_00_00_000) return `₹${(n / 1_00_00_000).toFixed(2)} cr`;
  if (n >= 1_00_000) return `₹${(n / 1_00_000).toFixed(2)} lakh`;
  return `₹${n.toLocaleString("en-IN")}`;
}
