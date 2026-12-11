import { SCORE_WEIGHTS, displayScore, type ScoreBreakdown } from "@/lib/scoring";

export const SCORE_ROWS: { key: keyof Omit<ScoreBreakdown, "total">; label: string; w: number }[] = [
  { key: "volume_norm", label: "Volume tonight", w: SCORE_WEIGHTS.volume },
  { key: "growth_vs_3_night_avg", label: "Growth vs 3 nights", w: SCORE_WEIGHTS.growth },
  { key: "source_diversity", label: "Source diversity", w: SCORE_WEIGHTS.diversity },
  { key: "field_confirmation", label: "Field confirmed", w: SCORE_WEIGHTS.field },
  { key: "seat_relevance", label: "Seat relevance", w: SCORE_WEIGHTS.relevance },
];

/** The breakdown card: shown on hover or keyboard focus of a score. */
function ScoreTooltip({ breakdown }: { breakdown: ScoreBreakdown }) {
  return (
    <span
      role="tooltip"
      className="invisible absolute right-0 top-full z-30 mt-1 w-64 border border-line-strong bg-surface-3 p-3 text-label font-normal opacity-0 transition duration-[var(--dur-2)] group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
    >
      <span className="mb-2 block text-label text-fg-3">How this score is made</span>
      {SCORE_ROWS.map((r) => (
        <span key={r.key} className="flex items-center justify-between gap-2 py-0.5">
          <span>{r.label}</span>
          <span className="tabular text-fg-3">
            {breakdown[r.key].toFixed(2)} × {r.w.toFixed(2)} ={" "}
            <b className="text-fg">{(breakdown[r.key] * r.w * 100).toFixed(0)}</b>
          </span>
        </span>
      ))}
      <span className="mt-1 flex justify-between border-t border-line pt-1 font-bold">
        <span>Total</span>
        <span className="tabular">{displayScore(breakdown.total)}</span>
      </span>
    </span>
  );
}

const label = (b: ScoreBreakdown) => `Score ${displayScore(b.total)} out of 100. Focus for breakdown.`;

/** Score with its breakdown on hover or keyboard focus. */
export function ScorePill({ breakdown }: { breakdown: ScoreBreakdown }) {
  return (
    <span className="group relative inline-block">
      <button
        type="button"
        className="tabular inline-flex h-7 min-w-9 items-center justify-center border border-line bg-surface-2 px-2 font-display text-body-sm font-extrabold text-fg transition-colors hover:border-line-strong"
        aria-label={label(breakdown)}
      >
        {displayScore(breakdown.total)}
      </button>
      <ScoreTooltip breakdown={breakdown} />
    </span>
  );
}

/** The same score as a thin circular progress ring (seat page). */
export function ScoreRing({ breakdown, size = 44 }: { breakdown: ScoreBreakdown; size?: number }) {
  const score = displayScore(breakdown.total);
  const r = size / 2 - 2.5;
  const circ = 2 * Math.PI * r;
  return (
    <span className="group relative inline-block">
      <button
        type="button"
        aria-label={label(breakdown)}
        className="relative grid place-items-center rounded-full transition-transform duration-[var(--dur-1)] hover:scale-105"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="absolute inset-0 -rotate-90"
          aria-hidden
        >
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="2" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={score >= 75 ? "var(--gold)" : "var(--text-2)"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={`${(circ * score) / 100} ${circ}`}
          />
        </svg>
        <span className="tabular font-display text-body-sm font-extrabold text-fg">{score}</span>
      </button>
      <ScoreTooltip breakdown={breakdown} />
    </span>
  );
}
