import Link from "next/link";
import { FlipList } from "@/components/ui-premium/flip-list";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  CircleDot,
  FileText,
  ListTodo,
  MapPinned,
  Radar,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui-premium/card";
import { StatusPill } from "@/components/ui-premium/status-pill";
import { EmptyState } from "@/components/empty-state";
import { SampleChip } from "@/components/sample-chip";
import { IssueCard } from "@/components/issues/issue-card";
import { BriefStatusBadge } from "@/components/briefs/status-badge";
import { BoothMapLazy } from "@/components/seats/booth-map-lazy";
import { SectionTabs } from "@/components/seats/section-tabs";
import { currentCampaign } from "@/lib/current-campaign";
import {
  getSeat,
  issuesWithSources,
  seatBooths,
  seatBrief,
  seatForecasts,
  seatTasks,
} from "@/lib/queries/seat";
import { latestRunDate } from "@/lib/queries/home";
import { istDate } from "@/lib/dates";
import { TOPIC_LABELS, type Topic } from "@/lib/campaign";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function HeaderStat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-label text-fg-3">{label}</div>
      <div className="tabular font-display text-heading text-fg">{children}</div>
    </div>
  );
}

/** A large outlined numeral, drawn in SVG so it scales crisply and stays decorative. */
function SeatNumeral({ n }: { n: number }) {
  const w = String(n).length * 52 + 8;
  return (
    <svg viewBox={`0 0 ${w} 96`} className="h-20 w-auto shrink-0 md:h-24" aria-hidden>
      <text
        x="2"
        y="82"
        fill="none"
        stroke="var(--line-strong)"
        strokeWidth="1.5"
        style={{ font: "800 92px var(--font-display)", letterSpacing: "-2px" }}
      >
        {n}
      </text>
    </svg>
  );
}

const SECTION = "scroll-mt-32";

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
  const [issueList, fc, booths, taskList, brief] = await Promise.all([
    issuesWithSources(c.id, seat.id, runDate),
    seatForecasts(c.id, seat.id, runDate),
    seatBooths(seat.id, today),
    seatTasks(seat.id, today),
    seatBrief(c.id, seat.id),
  ]);
  const wave = c.waves.find((w) => w.id === seat.wave);
  const now = new Date();
  const todays = taskList.filter((t) => t.due && istDate(t.due) === today);
  const todaysDone = todays.filter((t) => t.status === "done").length;

  return (
    <div className="flex flex-col gap-6">
      <header className="relative overflow-hidden border border-line bg-surface-1">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-5 p-6">
          <div className="flex min-w-0 items-end gap-4">
            <SeatNumeral n={seat.number} />
            <div className="min-w-0 pb-1">
              <p className="text-label text-accent">
                Seat {seat.number} · {district} · {region}
              </p>
              <h1 className="mt-1 font-display text-display-sm text-fg">
                {seat.name}{" "}
                {seat.name_hi && (
                  <span lang="hi" className="deva font-sans text-heading font-semibold text-fg-2">
                    {seat.name_hi}
                  </span>
                )}
              </h1>
              <div className="mt-3 flex flex-wrap gap-2">
                {seat.status === "live" ? (
                  <StatusPill status="live" />
                ) : (
                  <StatusPill status="draft">Not live yet</StatusPill>
                )}
                <StatusPill status="draft">
                  Reserved: {seat.reserved_type === "GEN" ? "None" : seat.reserved_type}
                </StatusPill>
                {wave && (
                  <StatusPill status="draft">
                    Wave {wave.id} · {wave.name}
                  </StatusPill>
                )}
              </div>
            </div>
          </div>
          <div className="ml-auto flex flex-wrap gap-x-10 gap-y-4 pb-1">
            <HeaderStat label="2022 margin">
              {result ? (
                <span className="flex items-center gap-2">
                  <span className={result.margin > 0 ? "text-gold-fg" : "text-accent"}>
                    {result.margin > 0 ? "Won by " : "Lost by "}
                    {Math.abs(result.margin).toLocaleString("en-IN")}
                  </span>
                  {result.is_sample && <SampleChip label="Sample" />}
                </span>
              ) : (
                <span className="font-sans text-body-sm text-fg-3">Not loaded</span>
              )}
            </HeaderStat>
            <HeaderStat label="Electors">{seat.electors?.toLocaleString("en-IN") ?? "n/a"}</HeaderStat>
            <HeaderStat label="Tasks today">
              {todays.length ? (
                <>
                  {todaysDone}
                  <span className="text-fg-3"> / {todays.length}</span>
                </>
              ) : (
                <span className="font-sans text-body-sm text-fg-3">None due</span>
              )}
            </HeaderStat>
          </div>
        </div>
      </header>

      <SectionTabs
        label="Seat sections"
        items={[
          { id: "issues", label: "Issues", count: issueList.length },
          { id: "forecast", label: "Forecast", count: fc.length },
          { id: "booths", label: "Booths", count: booths.length },
          { id: "tasks", label: "Tasks", count: taskList.length },
          { id: "brief", label: "Brief" },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <section id="issues" aria-labelledby="radar-h" className={cn(SECTION, "flex flex-col gap-3")}>
          <h2 id="radar-h" className="flex items-center gap-2 text-label text-fg-3">
            <Radar className="size-4" strokeWidth={1.75} aria-hidden /> Issue radar · last night{" "}
            <SampleChip />
          </h2>
          {issueList.length === 0 ? (
            <Card>
              <EmptyState
                title={
                  seat.status === "live"
                    ? "No issues found for this seat last night"
                    : "This seat is not live yet"
                }
                hint={
                  seat.status === "live"
                    ? "The radar fills when the nightly cycle finds items that name this seat."
                    : `It goes live with wave ${seat.wave}.`
                }
              />
            </Card>
          ) : (
            <FlipList className="relative flex flex-col gap-3">
              {issueList.map((i, idx) => (
                <IssueCard key={i.id} issue={i} rank={idx + 1} open={idx === 0} />
              ))}
            </FlipList>
          )}
        </section>

        <section id="forecast" aria-labelledby="forecast-h" className={SECTION}>
          <Card className="xl:sticky xl:top-32">
            <CardHeader action={<SampleChip />}>
              <h2 id="forecast-h" className="flex items-center gap-2 font-sans text-label text-fg-3">
                <CalendarClock className="size-4" strokeWidth={1.75} aria-hidden /> Next 3 to 5 days
              </h2>
            </CardHeader>
            {fc.length === 0 ? (
              <EmptyState
                title="Nothing expected"
                hint="No scheduled events or rising issues for this seat."
              />
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {fc.map((f) => (
                  <li key={f.id} className="flex gap-4 px-5 py-4">
                    <div className="tabular grid size-12 shrink-0 place-items-center border border-line bg-surface-2 text-center leading-none">
                      <span className="font-display text-body font-extrabold text-fg">+{f.horizon_days}</span>
                      <span className="text-[10px] text-fg-3">days</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-body-sm font-semibold text-fg">{f.title}</p>
                      <p className="mt-0.5 text-body-sm text-fg-2">{f.reason}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-label text-fg-3">
                        <span>{TOPIC_LABELS[f.topic as Topic]?.en}</span>
                        <span aria-hidden>·</span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-1 w-10 overflow-hidden bg-surface-3" aria-hidden>
                            <span
                              className="block h-full bg-gold"
                              style={{ width: `${Math.round(f.likelihood * 100)}%` }}
                            />
                          </span>
                          {Math.round(f.likelihood * 100)}% likely
                        </span>
                        <span aria-hidden>·</span>
                        <span>{f.source_ids.length} sources</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>

      <section id="booths" aria-labelledby="booths-h" className={SECTION}>
        <Card>
          <CardHeader action={<SampleChip label="Approximate points, sample margins" />}>
            <h2 id="booths-h" className="flex items-center gap-2 font-sans text-label text-fg-3">
              <MapPinned className="size-4" strokeWidth={1.75} aria-hidden /> Booths
              {booths.length > 0 && <span className="tabular text-fg-2">{booths.length} mapped</span>}
            </h2>
          </CardHeader>
          <div className="p-5 pt-3">
            {booths.length === 0 || seat.centroid_lat === null || seat.centroid_lng === null ? (
              <EmptyState
                title="No booths loaded for this seat"
                hint="The demo loads booths for the 6 demo seats only."
              />
            ) : (
              <BoothMapLazy
                booths={booths}
                center={[seat.centroid_lat, seat.centroid_lng]}
                partyLabel={c.party_label}
              />
            )}
          </div>
        </Card>
      </section>

      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <section id="tasks" aria-labelledby="tasks-h" className={SECTION}>
          <Card>
            <CardHeader action={<SampleChip />}>
              <h2 id="tasks-h" className="flex items-center gap-2 font-sans text-label text-fg-3">
                <ListTodo className="size-4" strokeWidth={1.75} aria-hidden /> Tasks
              </h2>
            </CardHeader>
            {taskList.length === 0 ? (
              <EmptyState title="No tasks" />
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {taskList.map((t) => {
                  const late = t.status !== "done" && t.due && t.due < now;
                  const Icon =
                    t.status === "done"
                      ? CheckCircle2
                      : t.status === "in_progress"
                        ? CircleDot
                        : late
                          ? AlertTriangle
                          : Circle;
                  return (
                    <li
                      key={t.id}
                      className="flex min-h-11 items-center gap-3 px-5 py-2.5 text-body-sm transition-colors hover:bg-surface-2"
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          t.status === "done" ? "text-gold-fg" : late ? "text-amber-fg" : "text-fg-3",
                        )}
                        strokeWidth={1.75}
                        aria-hidden
                      />
                      <span
                        className={cn("flex-1", t.status === "done" ? "text-fg-3 line-through" : "text-fg")}
                      >
                        {t.title}
                      </span>
                      <span className="hidden text-label text-fg-3 sm:inline">{t.owner_label}</span>
                      <span
                        className={cn(
                          "tabular w-28 text-right text-label",
                          late ? "font-semibold text-amber-fg" : "text-fg-3",
                        )}
                      >
                        {late
                          ? "Overdue"
                          : t.due
                            ? new Intl.DateTimeFormat("en-IN", {
                                timeZone: "Asia/Kolkata",
                                weekday: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              }).format(t.due)
                            : ""}
                      </span>
                      <span className="sr-only">Status: {t.status.replace("_", " ")}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </section>

        <section id="brief" aria-labelledby="brief-h" className={SECTION}>
          <Card>
            <CardHeader>
              <h2 id="brief-h" className="flex items-center gap-2 font-sans text-label text-fg-3">
                <FileText className="size-4" strokeWidth={1.75} aria-hidden /> 7 am brief
              </h2>
            </CardHeader>
            {!brief ? (
              <EmptyState
                title="No brief for this seat yet"
                hint="Seats get their own brief when the nightly cycle finds issues in them."
              />
            ) : (
              <div className="flex flex-col gap-4 p-5 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <BriefStatusBadge status={brief.status} />
                  <span className="text-label text-fg-3">For {brief.date}</span>
                </div>
                <div>
                  <div className="flex justify-between text-label">
                    <span className="text-fg-2">Lines checked</span>
                    <span className="tabular text-fg">
                      {brief.checked} / {brief.total}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden bg-surface-3" aria-hidden>
                    <div
                      className="h-full bg-gold"
                      style={{
                        width: `${brief.total ? Math.round((brief.checked / brief.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <Link
                  href={`/briefs/${brief.id}`}
                  className="inline-flex w-fit items-center gap-1.5 text-body-sm font-semibold text-fg underline-offset-4 hover:underline"
                >
                  Open the brief <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
                </Link>
              </div>
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}
