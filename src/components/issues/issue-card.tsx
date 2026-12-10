import { Pin } from "lucide-react";
import type { IssueWithSources } from "@/lib/queries/seat";
import { TOPIC_LABELS, type Topic } from "@/lib/campaign";
import type { ScoreBreakdown } from "@/lib/scoring";
import { Badge } from "@/components/ui/badge";
import { ScorePill } from "./score-pill";
import { Sparkline } from "./sparkline";
import { SourceCard } from "./source-card";
import { TrendArrow } from "./trend-arrow";

export function IssueCard({ issue, rank, open = false }: { issue: IssueWithSources; rank: number; open?: boolean }) {
  const label = TOPIC_LABELS[issue.topic as Topic];
  return (
    <li className="rounded-lg border border-line bg-panel">
      <div className="flex items-start gap-3 p-4">
        <span className="tabular mt-0.5 text-2xl font-extrabold text-muted/60">{rank}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{label?.en ?? issue.topic}</Badge>
            <TrendArrow trend={issue.trend} withLabel />
            {issue.pinned && (
              <Badge variant="gold">
                <Pin className="size-3" aria-hidden /> Pinned
              </Badge>
            )}
          </div>
          <h3 className="mt-1 font-bold leading-snug">{issue.title}</h3>
          <p className="mt-1 text-sm text-muted">{issue.summary}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <ScorePill breakdown={issue.score_breakdown as ScoreBreakdown} />
          <Sparkline values={issue.history as number[]} />
        </div>
      </div>
      <details open={open} className="border-t border-line px-4 py-2">
        <summary className="cursor-pointer text-xs font-semibold text-muted">
          {issue.sources.length} sources
        </summary>
        <ul className="mt-2 grid gap-2 pb-2 md:grid-cols-2">
          {issue.sources.map((s) => (
            <SourceCard key={s.id} s={s} />
          ))}
        </ul>
      </details>
    </li>
  );
}
