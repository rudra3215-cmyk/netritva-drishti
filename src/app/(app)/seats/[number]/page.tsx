import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, CheckCircle2, Circle, CircleDot, ListTodo, MapPinned, Radar, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { SampleChip } from "@/components/sample-chip";
import { IssueCard } from "@/components/issues/issue-card";
import { BoothMapLazy } from "@/components/seats/booth-map-lazy";
import { currentCampaign } from "@/lib/current-campaign";
import { getSeat, issuesWithSources, seatBooths, seatForecasts, seatTasks } from "@/lib/queries/seat";
import { latestRunDate } from "@/lib/queries/home";
import { istDate } from "@/lib/dates";
import { TOPIC_LABELS, type Topic } from "@/lib/campaign";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-widest text-muted">{label}</div>
      <div className="tabular text-lg font-bold">{children}</div>
    </div>
  );
}

export default async function SeatPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const n = Number(number);
  if (!Number.isInteger(n)) notFound();
  const c = await currentCampaign();
  const data = await getSeat(c.id, n);
  if (!data) notFound();
  const { seat, district, region, result } = data;
  const today = istDate();
  const runDate = (await latestRunDate(c.id)) ?? today;
  const [issueList, fc, booths, taskList] = await Promise.all([
    issuesWithSources(c.id, seat.id, runDate),
    seatForecasts(c.id, seat.id, runDate),
    seatBooths(seat.id, today),
    seatTasks(seat.id, today),
  ]);
  const wave = c.waves.find((w) => w.id === seat.wave);
  const now = new Date();

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted">
        <Link href="/" className="hover:text-fg">War room</Link> / <Link href="/seats" className="hover:text-fg">Seats</Link> / {seat.number}
      </nav>

      <Card>
        <CardContent className="flex flex-wrap items-end gap-x-10 gap-y-4">
          <div className="min-w-64">
            <p className="text-xs font-bold uppercase tracking-widest text-accent">
              Seat {seat.number} · {district} · {region}
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight">
              {seat.name}{" "}
              {seat.name_hi && (
                <span lang="hi" className="deva text-muted">
                  {seat.name_hi}
                </span>
              )}
            </h1>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge variant={seat.status === "live" ? "ok" : "outline"}>{seat.status === "live" ? "Live" : "Not live yet"}</Badge>
              <Badge variant="outline">Reserved: {seat.reserved_type === "GEN" ? "None" : seat.reserved_type}</Badge>
              {wave && <Badge variant="outline">Wave {wave.id} · {wave.name}</Badge>}
            </div>
          </div>
          <Stat label="Electors">{seat.electors?.toLocaleString("en-IN") ?? "n/a"}</Stat>
          <Stat label="2022 margin">
            {result ? (
              <span className="flex items-center gap-2">
                <span className={result.margin > 0 ? "text-ok" : "text-bad"}>
                  {result.margin > 0 ? "Won by " : "Lost by "}
                  {Math.abs(result.margin).toLocaleString("en-IN")}
                </span>
                {result.is_sample && <SampleChip label="Sample" />}
              </span>
            ) : (
              <span className="text-sm font-normal text-muted">Not loaded</span>
            )}
          </Stat>
          <Stat label="Booths mapped">{booths.length || "n/a"}</Stat>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <section aria-labelledby="radar-h" className="flex flex-col gap-3">
          <h2 id="radar-h" className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted">
            <Radar className="size-4" aria-hidden /> Issue radar · last night <SampleChip />
          </h2>
          {issueList.length === 0 ? (
            <Card>
              <EmptyState
                icon={Radar}
                title={seat.status === "live" ? "No issues found for this seat last night" : "This seat is not live yet"}
                hint={seat.status === "live" ? "The radar fills when the nightly cycle finds items that name this seat." : `It goes live with wave ${seat.wave}.`}
              />
            </Card>
          ) : (
            <ol className="flex flex-col gap-3">
              {issueList.map((i, idx) => (
                <IssueCard key={i.id} issue={i} rank={idx + 1} open={idx === 0} />
              ))}
            </ol>
          )}
        </section>

        <div className="flex flex-col gap-6">
          <Card id="forecast" className="scroll-mt-24">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="size-4" aria-hidden /> Next 3 to 5 days
              </CardTitle>
              <SampleChip />
            </CardHeader>
            {fc.length === 0 ? (
              <EmptyState icon={CalendarClock} title="Nothing expected" hint="No scheduled events or rising issues for this seat." />
            ) : (
              <ul className="divide-y divide-line">
                {fc.map((f) => (
                  <li key={f.id} className="flex gap-3 p-4">
                    <div className="tabular grid size-11 shrink-0 place-items-center rounded-md bg-panel-2 text-center leading-none">
                      <span className="text-lg font-extrabold">+{f.horizon_days}</span>
                      <span className="text-[9px] uppercase text-muted">days</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{f.title}</p>
                      <p className="text-xs text-muted">{f.reason}</p>
                      <div className="mt-1 flex gap-2 text-[11px] text-muted">
                        <span>{TOPIC_LABELS[f.topic as Topic]?.en}</span>·<span>{Math.round(f.likelihood * 100)}% likely</span>·
                        <span>{f.source_ids.length} sources</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ListTodo className="size-4" aria-hidden /> Tasks
              </CardTitle>
              <SampleChip />
            </CardHeader>
            {taskList.length === 0 ? (
              <EmptyState icon={ListTodo} title="No tasks" />
            ) : (
              <ul className="divide-y divide-line">
                {taskList.map((t) => {
                  const late = t.status !== "done" && t.due && t.due < now;
                  const Icon = t.status === "done" ? CheckCircle2 : t.status === "in_progress" ? CircleDot : late ? AlertTriangle : Circle;
                  return (
                    <li key={t.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                      <Icon className={cn("size-4 shrink-0", t.status === "done" ? "text-ok" : late ? "text-bad" : "text-muted")} aria-hidden />
                      <span className={cn("flex-1", t.status === "done" && "text-muted line-through")}>{t.title}</span>
                      <span className="text-xs text-muted">{t.owner_label}</span>
                      <span className={cn("tabular w-28 text-right text-xs", late ? "font-bold text-bad" : "text-muted")}>
                        {late ? "Overdue" : t.due ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit" }).format(t.due) : ""}
                      </span>
                      <span className="sr-only">Status: {t.status.replace("_", " ")}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPinned className="size-4" aria-hidden /> Booth map
          </CardTitle>
          <SampleChip label="Approximate points, sample margins" />
        </CardHeader>
        <CardContent>
          {booths.length === 0 || seat.centroid_lat === null || seat.centroid_lng === null ? (
            <EmptyState icon={MapPinned} title="No booths loaded for this seat" hint="The demo loads booths for the 6 demo seats only." />
          ) : (
            <BoothMapLazy booths={booths} center={[seat.centroid_lat, seat.centroid_lng]} partyLabel={c.party_label} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
