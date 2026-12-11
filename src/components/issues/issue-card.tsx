import { ChevronRight, Pin } from "lucide-react";
import type { IssueWithSources } from "@/lib/queries/seat";
import { TOPIC_LABELS, type Topic } from "@/lib/campaign";
import type { ScoreBreakdown } from "@/lib/scoring";
import { ScoreRing, SCORE_ROWS } from "./score-pill";
import { Sparkline } from "./sparkline";
import { SourceCard } from "./source-card";
import { TrendArrow } from "./trend-arrow";

/** Two letters for an outlet: "The Provincial Times" gives "PT", a field report gives "FT". */
function initials(outlet: string | null, type: string) {
  if (type === "field_report") return "FT";
  const words = (outlet ?? type)
    .replace(/^the\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  return words
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function IssueCard({
  issue,
  rank,
  open = false,
}: {
  issue: IssueWithSources;
  rank: number;
  open?: boolean;
}) {
  const label = TOPIC_LABELS[issue.topic as Topic];
  const b = issue.score_breakdown as ScoreBreakdown;
  const outlets = [...new Map(issue.sources.map((s) => [s.outlet ?? s.type, s])).values()];
  return (
    <li
      data-flip-key={issue.id}
      className="border border-line bg-surface-1 transition-colors duration-[var(--dur-1)] hover:border-line-strong"
    >
      <div className="flex items-start gap-4 p-5">
        <span className="tabular w-6 shrink-0 pt-0.5 font-display text-heading text-fg-3" aria-hidden>
          {rank}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-label">
            <span className="inline-flex h-[22px] items-center border border-line bg-surface-2 px-2 text-fg-2">
              {label?.en ?? issue.topic}
            </span>
            <TrendArrow trend={issue.trend} withLabel />
            {issue.pinned && (
              <span className="inline-flex h-[22px] items-center gap-1 bg-gold-soft px-2 text-gold-fg">
                <Pin className="size-3" aria-hidden /> Pinned
              </span>
            )}
          </div>
          <h3 className="mt-2 font-sans text-body font-semibold leading-snug text-fg">{issue.title}</h3>
          <p className="mt-1 line-clamp-2 text-body-sm text-fg-2">{issue.summary}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="flex -space-x-1.5" aria-hidden>
              {outlets.slice(0, 5).map((s) => (
                <span
                  key={s.id}
                  title={s.outlet ?? s.type}
                  className="grid size-6 place-items-center rounded-full border-2 border-surface-1 bg-surface-3 text-[9px] font-bold text-fg-2"
                >
                  {initials(s.outlet, s.type)}
                </span>
              ))}
              {outlets.length > 5 && (
                <span className="grid size-6 place-items-center rounded-full border-2 border-surface-1 bg-surface-2 text-[9px] font-bold text-fg-3">
                  +{outlets.length - 5}
                </span>
              )}
            </span>
            <span className="flex items-center gap-2 text-label text-fg-3">
              <Sparkline values={issue.history as number[]} />
              Last 7 nights
            </span>
          </div>
        </div>
        <ScoreRing breakdown={b} />
      </div>
      <details open={open} className="smooth group/d border-t border-line">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 px-5 py-2.5 text-label text-fg-2 transition-colors hover:text-fg [&::-webkit-details-marker]:hidden">
          <ChevronRight
            className="size-3.5 transition-transform duration-[var(--dur-2)] group-open/d:rotate-90"
            aria-hidden
          />
          <span>{issue.sources.length} sources</span>
          <span className="text-fg-3">· how the score is made</span>
        </summary>
        <div className="flex flex-col gap-5 px-5 pb-5 pt-1">
          <dl className="grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-5" aria-label="Score breakdown">
            {SCORE_ROWS.map((r) => {
              const pts = Math.round(b[r.key] * r.w * 100);
              return (
                <div
                  key={r.key}
                  className="relative flex min-h-8 items-end justify-between gap-2 pb-2 text-label leading-tight"
                >
                  <dt className="text-fg-2">{r.label}</dt>
                  <dd className="tabular text-fg">
                    {pts}
                    <span
                      className="absolute inset-x-0 bottom-0 h-1 overflow-hidden bg-surface-3"
                      aria-hidden
                    >
                      <span
                        className="block h-full bg-gold"
                        style={{ width: `${Math.round(b[r.key] * 100)}%` }}
                      />
                    </span>
                  </dd>
                </div>
              );
            })}
          </dl>
          <ul className="grid gap-2 md:grid-cols-2">
            {issue.sources.map((s) => (
              <SourceCard key={s.id} s={s} />
            ))}
          </ul>
        </div>
      </details>
    </li>
  );
}
