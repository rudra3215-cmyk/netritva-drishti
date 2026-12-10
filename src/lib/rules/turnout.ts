/**
 * Polling day: booth turnout is reported every 2 hours. A booth is behind when
 * votes polled are under 90% of what its 2022 turnout says it should have by
 * that slot. Pure functions, used by the polling day screen, the seed and tests.
 */
export const TURNOUT_SLOTS = ["09:00", "11:00", "13:00", "15:00", "17:00"] as const;
export type TurnoutSlot = (typeof TURNOUT_SLOTS)[number];

/** Share of the day's final turnout usually polled by each slot (a typical Indian polling day shape). */
export const SLOT_SHARE: Record<TurnoutSlot, number> = { "09:00": 0.17, "11:00": 0.4, "13:00": 0.62, "15:00": 0.82, "17:00": 1 };

/** A booth counts as behind below this share of its target. */
export const BEHIND_AT = 0.9;

export function isSlot(s: string): s is TurnoutSlot {
  return (TURNOUT_SLOTS as readonly string[]).includes(s);
}

/** Votes a booth should have polled by `slot`, from its electors and 2022 final turnout (percent). */
export function boothTarget(electors: number, turnout2022Pct: number, slot: TurnoutSlot): number {
  if (electors < 0 || turnout2022Pct < 0 || turnout2022Pct > 100) throw new Error("Bad booth figures");
  return Math.round(electors * (turnout2022Pct / 100) * SLOT_SHARE[slot]);
}

export type BoothTurnout = { electors: number; turnout2022: number | null; slot: TurnoutSlot; polled: number };

export function turnoutPct(polled: number, electors: number): number {
  return electors > 0 ? Math.round((polled / electors) * 1000) / 10 : 0;
}

/** How far behind (negative) or ahead a booth is, as a share of its target. Null when there is no 2022 figure. */
export function gap(b: BoothTurnout): number | null {
  if (b.turnout2022 === null) return null;
  const target = boothTarget(b.electors, b.turnout2022, b.slot);
  return target > 0 ? Math.round(((b.polled - target) / target) * 100) / 100 : null;
}

export function isBehind(b: BoothTurnout): boolean {
  const g = gap(b);
  return g !== null && g < BEHIND_AT - 1;
}

/** A report cannot go down from one slot to the next at the same booth. */
export function turnoutProblem(polled: number, electors: number, earlier: number | null): string | null {
  if (!Number.isInteger(polled) || polled < 0) return "Votes polled must be a whole number.";
  if (polled > electors) return `That is more than the ${electors} electors on this booth.`;
  if (earlier !== null && polled < earlier) return `Earlier today this booth reported ${earlier}. The count cannot go down.`;
  return null;
}
