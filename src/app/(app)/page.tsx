import Link from "next/link";
import { FlipList } from "@/components/ui-premium/flip-list";
import { ArrowRight } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui-premium/card";
import { Stat } from "@/components/ui-premium/stat";
import { EmptyState } from "@/components/empty-state";
import { SampleChip } from "@/components/sample-chip";
import { MapLegend, SeatTileMap, type MapTile } from "@/components/seats/seat-tile-map";
import { ScorePill } from "@/components/issues/score-pill";
import { TrendArrow } from "@/components/issues/trend-arrow";
import { Sparkline } from "@/components/issues/sparkline";
import { PipelineRail } from "@/components/pipeline/pipeline-progress";
import { RunCycleButton } from "@/components/pipeline/run-cycle-button";
import { RunViewOverlay } from "@/components/pipeline/run-view";
import { currentCampaign } from "@/lib/current-campaign";
import {
  homeStats,
  latestRunDate,
  seatCountsByWave,
  seatState,
  seatTiles,
  topStatewideIssues,
  type SeatState,
} from "@/lib/queries/home";
import { campaignShape } from "@/lib/queries/geo";
import { latestRun } from "@/lib/queries/pipeline";
import { currentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { istDate } from "@/lib/dates";
import { TOPIC_LABELS, type Topic } from "@/lib/campaign";
import type { ScoreBreakdown } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export default async function WarRoomHome() {
  const c = await currentCampaign();
  const today = istDate();
  const [counts, tiles, runDate, run, user, stats, shape] = await Promise.all([
    seatCountsByWave(c.id),
    seatTiles(c.id, today),
    latestRunDate(c.id),
    latestRun(c.id),
    currentUser(),
    homeStats(c.id, today),
    campaignShape(c.id),
  ]);
  const canRun = !!user && can(user.role, "pipeline.run");
  const top = runDate ? await topStatewideIssues(c.id, runDate) : [];
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    timeZone: c.timezone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  const stateCounts = tiles.reduce((acc, t) => ({ ...acc, [seatState(t)]: acc[seatState(t)] + 1 }), {
    not_live: 0,
    live: 0,
    brief_approved: 0,
    tasks_behind: 0,
  } as Record<SeatState, number>);
  const mapTiles: MapTile[] = tiles.map((t) => {
    const at = shape.layout.tiles.get(t.number) ?? { col: 0, row: 0 };
    return {
      id: t.id,
      number: t.number,
      name: t.name,
      district: t.district,
      region: t.region,
      wave: t.wave,
      state: seatState(t),
      topIssue: t.topIssue,
      tasksDoneToday: t.tasksDoneToday,
      tasksToday: t.tasksToday,
      col: at.col,
      row: at.row,
    };
  });

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-eyebrow uppercase text-fg-2">War room · {c.war_room_city}</p>
        <h1 className="title-voice flex flex-wrap items-baseline gap-x-4 text-[1.75rem] leading-[1.875rem] font-extrabold tracking-[-0.03em] text-display-fg sm:text-headline sm:leading-[2.25rem]">
          <span className="title-stop">{c.state}</span>
          <span className="deva text-title font-normal tracking-normal text-fg-3" lang="hi">
            {c.state_hi}
          </span>
        </h1>
        <p className="text-caption text-fg-2">
          {dateLabel} · {c.seats_total} seats · majority {c.majority} · party: {c.party_label}
        </p>
      </header>

      {/* Numbers lead (BRAND_BRIEF.md 3.3 and 4.6): the stat row comes first. */}
      <section
        aria-label="Today at a glance"
        className="grid grid-cols-2 gap-x-12 gap-y-6 border-y border-line py-6 lg:grid-cols-4"
      >
        <Stat label="Seats live" value={stats.seatsLive} of={stats.seatsTotal} />
        <Stat label="Briefs approved today" value={stats.briefsApproved} of={stats.briefsTotal} />
        <Stat label="Tasks done today" value={stats.tasksDone} of={stats.tasksTotal} />
        <Stat label="Cleared films in the bank" value={stats.filmsCleared} />
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <CardHeader
            label={`Seats by ${c.regions_label.toLowerCase()}`}
            action={
              <Link
                href="/seats"
                className="inline-flex items-center gap-1 text-label text-fg-2 transition-colors hover:text-fg"
              >
                All seats <ArrowRight className="size-3.5 stroke-[1.75]" aria-hidden />
              </Link>
            }
          />
          <CardBody className="flex flex-col gap-4">
            <MapLegend counts={stateCounts} />
            <SeatTileMap tiles={mapTiles} cols={shape.layout.cols} rows={shape.layout.rows} />
            <ul
              aria-label="Live seats by wave"
              className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4"
            >
              {c.waves.map((w) => {
                const r = counts.find((x) => x.wave === w.id);
                return (
                  <li key={w.id} className="flex flex-col">
                    <span className="text-caption text-fg-3">
                      Wave {w.id} · {w.name}
                    </span>
                    <span className="text-body-sm tabular-nums text-fg">
                      {r?.live ?? 0}
                      <span className="text-fg-3"> / {r?.total ?? 0} live</span>
                      <span className="text-fg-3"> · by day {w.live_by_day}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>

        <section aria-label="Tonight's pipeline" className="xl:sticky xl:top-20">
          <Card>
            <CardHeader
              label="Tonight"
              action={
                canRun ? (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1 text-label text-fg-2 transition-colors hover:text-fg"
                  >
                    Run history <ArrowRight className="size-3.5 stroke-[1.75]" aria-hidden />
                  </Link>
                ) : undefined
              }
            />
            <CardBody className="flex flex-col gap-5">
              <PipelineRail initial={run} />
              {canRun && <RunCycleButton className="w-full" />}
            </CardBody>
          </Card>
        </section>
      </div>

      <div className="[animation-delay:90ms]">
        <Card>
          <div className="flex items-center justify-between gap-2 px-5 pb-2 pt-4">
            <h2 id="top-issues" className="flex items-center gap-2 text-title text-fg">
              Top statewide issues <SampleChip />
            </h2>
            {runDate && <span className="text-caption text-fg-3">From the {runDate} run</span>}
          </div>
          {top.length === 0 ? (
            <EmptyState
              title="No issues yet"
              hint="Issues appear after tonight's cycle runs, or after pnpm db:seed."
            />
          ) : (
            <FlipList className="relative divide-y divide-line" aria-label="Top statewide issues">
              {top.map((i, idx) => (
                <li
                  key={i.id}
                  data-flip-key={i.id}
                  className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors duration-[var(--dur-1)] hover:bg-surface-2 md:grid-cols-[2rem_minmax(0,1fr)_120px_9rem_auto]"
                >
                  <span className="text-title font-extrabold text-figure">{idx + 1}</span>
                  <div className="min-w-0">
                    <div className="text-label font-normal text-fg-3">
                      {TOPIC_LABELS[i.topic as Topic]?.en}
                    </div>
                    <p className="text-body font-medium leading-snug text-fg">{i.title}</p>
                  </div>
                  <span className="hidden md:block">
                    <Sparkline values={i.history as number[]} width={120} height={28} />
                  </span>
                  <span className="col-start-2 row-start-2 flex items-center gap-3 text-label font-normal text-fg-2 md:col-start-auto md:row-start-auto">
                    <TrendArrow trend={i.trend} withLabel />
                    <span className="tabular-nums">{i.sourceCount} sources</span>
                  </span>
                  <span className="col-start-3 row-span-2 row-start-1 md:col-start-auto md:row-span-1 md:row-start-auto">
                    <ScorePill breakdown={i.breakdown as ScoreBreakdown} />
                  </span>
                </li>
              ))}
            </FlipList>
          )}
        </Card>
      </div>

      {canRun && <RunViewOverlay />}
    </div>
  );
}
