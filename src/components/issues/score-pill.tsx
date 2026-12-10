import { SCORE_WEIGHTS, displayScore, type ScoreBreakdown } from "@/lib/scoring";

const ROWS: { key: keyof Omit<ScoreBreakdown, "total">; label: string; w: number }[] = [
  { key: "volume_norm", label: "Volume tonight", w: SCORE_WEIGHTS.volume },
  { key: "growth_vs_3_night_avg", label: "Growth vs 3 nights", w: SCORE_WEIGHTS.growth },
  { key: "source_diversity", label: "Source diversity", w: SCORE_WEIGHTS.diversity },
  { key: "field_confirmation", label: "Field confirmed", w: SCORE_WEIGHTS.field },
  { key: "seat_relevance", label: "Seat relevance", w: SCORE_WEIGHTS.relevance },
];

/** Score with its breakdown on hover or keyboard focus. */
export function ScorePill({ breakdown }: { breakdown: ScoreBreakdown }) {
  return (
    <span className="group relative inline-block">
      <button
        type="button"
        className="tabular inline-flex h-7 min-w-9 items-center justify-center rounded-input border border-line bg-surface-2 px-2 font-display text-body-sm font-extrabold text-fg transition-colors hover:border-line-strong"
        aria-describedby={undefined}
        aria-label={`Score ${displayScore(breakdown.total)} out of 100. Focus for breakdown.`}
      >
        {displayScore(breakdown.total)}
      </button>
      <span
        role="tooltip"
        className="invisible absolute right-0 top-full z-30 mt-1 w-64 rounded-card border border-line bg-surface-2 p-3 text-label font-normal opacity-0 shadow-float transition duration-[var(--dur-2)] group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
      >
        <span className="mb-2 block text-label text-fg-3">How this score is made</span>
        {ROWS.map((r) => (
          <span key={r.key} className="flex items-center justify-between gap-2 py-0.5">
            <span>{r.label}</span>
            <span className="tabular text-muted">
              {breakdown[r.key].toFixed(2)} × {r.w.toFixed(2)} = <b className="text-fg">{(breakdown[r.key] * r.w * 100).toFixed(0)}</b>
            </span>
          </span>
        ))}
        <span className="mt-1 flex justify-between border-t border-line pt-1 font-bold">
          <span>Total</span>
          <span className="tabular">{displayScore(breakdown.total)}</span>
        </span>
      </span>
    </span>
  );
}
