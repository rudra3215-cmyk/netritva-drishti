import { Flame, Map as MapIcon, Radio } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { Countdown } from "@/components/shell/countdown";
import { currentCampaign } from "@/lib/current-campaign";
import { seatCountsByWave } from "@/lib/queries/home";
import { PIPELINE_STEPS } from "@/lib/pipeline-steps";

export const dynamic = "force-dynamic";

export default async function WarRoomHome() {
  const c = await currentCampaign();
  const counts = await seatCountsByWave(c.id);
  const today = new Intl.DateTimeFormat("en-IN", {
    timeZone: c.timezone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  const liveTotal = counts.reduce((a, r) => a + r.live, 0);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">War room · {c.war_room_city}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">
            {c.state} <span className="deva text-muted" lang="hi">{c.state_hi}</span>
          </h1>
          <p className="text-sm text-muted">
            {today} · {c.seats_total} seats · majority {c.majority} · party: {c.party_label}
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
            <Badge variant="outline">Not run yet</Badge>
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

      <section className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Seats</CardTitle>
          </CardHeader>
          <EmptyState icon={MapIcon} title="No seats loaded" hint="Run pnpm db:seed after milestone 2 to load all seats." />
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Top statewide issues</CardTitle>
            <Flame className="size-4 text-brand" aria-hidden />
          </CardHeader>
          <EmptyState icon={Radio} title="No issues yet" hint="Issues appear after tonight's cycle runs." />
        </Card>
      </section>
    </div>
  );
}
