/**
 * Issue score, as written in BRIEF.md section 6. Pure functions so the
 * pipeline, the seed and the UI tooltip all agree.
 */
export const SCORE_WEIGHTS = {
  volume: 0.35,
  growth: 0.25,
  diversity: 0.15,
  field: 0.15,
  relevance: 0.1,
} as const;

export type ScoreInput = {
  /** Item counts per night, oldest first. The last entry is tonight. */
  nightly: number[];
  /** Highest tonight-volume of any issue in the same seat (for normalising). */
  maxVolumeInSeat: number;
  /** Distinct outlets plus distinct report types behind the issue. */
  distinctSources: number;
  /** True if at least one field report confirms it. */
  fieldConfirmed: boolean;
  /** 0..1 strength of the place-name match to the seat. */
  seatRelevance: number;
};

export type ScoreBreakdown = {
  volume_norm: number;
  growth_vs_3_night_avg: number;
  source_diversity: number;
  field_confirmation: number;
  seat_relevance: number;
  total: number; // 0..1
};

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
const round = (n: number) => Math.round(n * 1000) / 1000;

export function tonightAndAvg(nightly: number[]) {
  const tonight = nightly.at(-1) ?? 0;
  const prev = nightly.slice(-4, -1);
  const avg3 = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : 0;
  return { tonight, avg3 };
}

export function scoreIssue(i: ScoreInput): ScoreBreakdown {
  const { tonight, avg3 } = tonightAndAvg(i.nightly);
  const volume_norm = clamp01(i.maxVolumeInSeat > 0 ? tonight / i.maxVolumeInSeat : 0);
  // Growth: how far tonight is above the 3-night average. Doubling = 1.
  const growth_vs_3_night_avg = clamp01((tonight - avg3) / Math.max(avg3, 1));
  const source_diversity = clamp01(i.distinctSources / 4);
  const field_confirmation = i.fieldConfirmed ? 1 : 0;
  const seat_relevance = clamp01(i.seatRelevance);
  const total =
    SCORE_WEIGHTS.volume * volume_norm +
    SCORE_WEIGHTS.growth * growth_vs_3_night_avg +
    SCORE_WEIGHTS.diversity * source_diversity +
    SCORE_WEIGHTS.field * field_confirmation +
    SCORE_WEIGHTS.relevance * seat_relevance;
  return {
    volume_norm: round(volume_norm),
    growth_vs_3_night_avg: round(growth_vs_3_night_avg),
    source_diversity: round(source_diversity),
    field_confirmation,
    seat_relevance: round(seat_relevance),
    total: round(total),
  };
}

export type Trend = "rising" | "steady" | "falling";

/**
 * Trend against the 3 nights before: compares the mean of the last 2 nights
 * with the mean of the 3 nights before them, and needs a change of at least
 * one item a night, so one noisy night does not flip the arrow.
 */
export function trendOf(nightly: number[]): Trend {
  const recent = nightly.slice(-2);
  const base = nightly.slice(-5, -2);
  const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const r = mean(recent);
  const b = mean(base);
  if (r - b >= 1 && r >= b * 1.25) return "rising";
  if (b - r >= 1 && r <= b * 0.75) return "falling";
  return "steady";
}

/** Score shown in the UI, 0 to 100. */
export const displayScore = (total: number) => Math.round(total * 100);
