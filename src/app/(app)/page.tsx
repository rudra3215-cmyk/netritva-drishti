import Link from "next/link";
import { Flame, Radio } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { Countdown } from "@/components/shell/countdown";
import { SampleChip } from "@/components/sample-chip";
import { SeatGrid, SeatLegend } from "@/components/seats/seat-grid";
import { ScorePill } from "@/components/issues/score-pill";
import { TrendArrow } from "@/components/issues/trend-arrow";
import { Sparkline } from "@/components/issues/sparkline";
import { currentCampaign } from "@/lib/current-campaign";
import { latestRunDate, seatCountsByWave, seatState, seatTiles, topStatewideIssues, type SeatState } from "@/lib/queries/home";
import { PIPELINE_STEPS } from "@/lib/pipeline-steps";
import { istDate } from "@/lib/dates";
import { TOPIC_LABELS, type Topic } from "@/lib/campaign";
import type { ScoreBreakdown } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export default async function WarRoomHome() {
  const c = await currentCampaign();
  const today = istDate();
  const [counts, tiles, runDate] = await Promise.all([seatCountsByWave(c.id), seatTiles(c.id, today), latestRunDate(c.id)]);
  const top = runDate ? await topStatewideIssues(c.id, runDate) : [];
  const dateLabel = new Intl.DateTimeFormat("en-IN", { timeZone: c.timezone, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const liveTotal = counts.reduce((a, r) => a + r.live, 0);
  const stateCounts = tiles.reduce(
    (acc, t) => ({ ...acc, [seatState(t)]: acc[seatState(t)] + 1 }),
    { not_live: 0, live: 0, brief_approved: 0, tasks_behind: 0 } as Record<SeatState, number>,
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">War room · {c.war_room_city}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">
            {c.state}{" "}
            <span className="deva text-muted" lang="hi">
              {c.state_hi}
            </span>
          </h1>
          <p className="text-sm text-muted">
            {dateLabel} · {c.seats_total} seats · majority {c.majority} · party: {c.party_label}
          </p>
        </div>
        <Countdown at={c.brief_send_time} label={`Until the ${c.brief_send_time} brief`} />
      </section>

      <section aria-label="Live seats by wave" className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Card className="p-4">
          <div className="text-[10px] font-bold uppercase tracking-widest text-muted">Live seats</div>
          <div className="tabular text-3xl font-extrabold">
            {liveTotal}
            <span className="text-base font-semibold text-muted"> / {c.seats_total}</span>
          </div>
        </Card>
        {c.waves.map((w) => {
          const r = counts.find((x) => x.wave === w.id);
          return (
            <Card key={w.id} className="p-4">
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted">
                Wave {w.id} · {w.name}
              </div>
              <div className="tabular text-2xl font-bold">
                {r?.live ?? 0}
                <span className="text-sm font-semibold text-muted"> / {r?.total ?? 0}</span>
              </div>
              <div className="text-xs text-muted">Live by day {w.live_by_day}</div>
            </Card>
          );
        })}
      </section>

      <section aria-label="Tonight's pipeline">
        <Card>
          <CardHeader>
            <CardTitle>Tonight&apos;s cycle</CardTitle>
            <Badge variant="outline">Not run yet · arrives in milestone 3</Badge>
          </CardHeader>
          <CardContent>
            <ol className="grid grid-cols-4 gap-2 md:grid-cols-8">
              {PIPELINE_STEPS.map((s) => (
                <li key={s.key} className="rounded-md border border-line bg-panel-2 p-2">
                  <div className="tabular text-[11px] text-muted">{s.time}</div>
                  <div className="text-sm font-semibold">{s.label}</div>
                  <div className="mt-1 h-1 rounded bg-line" aria-hidden />
                  {s.human && <div className="mt-1 text-[10px] uppercase tracking-wider text-gold">Human</div>}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader className="flex-wrap">
            <CardTitle>Seats by {c.regions_label.toLowerCase()}</CardTitle>
            <SeatLegend counts={stateCounts} />
          </CardHeader>
          <CardContent>
            <SeatGrid tiles={tiles} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Top statewide issues <SampleChip />
            </CardTitle>
            <Flame className="size-4 text-brand" aria-hidden />
          </CardHeader>
          {top.length === 0 ? (
            <EmptyState icon={Radio} title="No issues yet" hint="Issues appear after tonight's cycle runs, or after pnpm db:seed." />
          ) : (
            <ol className="divide-y divide-line">
              {top.map((i, idx) => (
                <li key={i.id} className="flex items-start gap-3 p-4">
                  <span className="tabular text-xl font-extrabold text-muted/60">{idx + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">{TOPIC_LABELS[i.topic as Topic]?.en}</div>
                    <p className="text-sm font-semibold leading-snug">{i.title}</p>
                    <div className="mt-1 flex items-center gap-3 text-xs text-muted">
                      <TrendArrow trend={i.trend} withLabel />
                      <span>{i.sourceCount} sources</span>
                      <Sparkline values={i.history as number[]} width={64} height={18} />
                    </div>
                  </div>
                  <ScorePill breakdown={i.breakdown as ScoreBreakdown} />
                </li>
              ))}
            </ol>
          )}
          <div className="border-t border-line p-3 text-right">
            <Link href="/seats" className="text-xs font-semibold text-muted hover:text-fg">
              All seats →
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
