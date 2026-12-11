import { AlertTriangle } from "lucide-react";
import { PageHeader, StatRow, StatTile } from "@/components/page-header";
import { Num } from "@/components/ui-premium/num";
import { Card } from "@/components/ui-premium/card";
import { EmptyState } from "@/components/empty-state";
import { SampleChip } from "@/components/sample-chip";
import { currentCampaign } from "@/lib/current-campaign";
import { currentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { istDate } from "@/lib/dates";
import { seatsShort, type FilmStatus } from "@/lib/rules/mcmc";
import { filmBoard, liveSeatsFor, screensFor } from "@/lib/queries/content";
import { FilmBoard } from "./film-board";

export const dynamic = "force-dynamic";

export default async function FilmsPage() {
  const c = await currentCampaign();
  const user = await currentUser();
  const today = istDate();
  const [films, live, screens] = await Promise.all([filmBoard(c.id), liveSeatsFor(c.id), screensFor(c.id)]);
  const short = seatsShort(
    live,
    films.map((f) => ({ seat_id: f.seat_id, status: f.status as FilmStatus })),
    c.film_target_per_seat,
  );
  const role = user?.role;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={`Film bank · ${c.state}`} title="Films, from script to screen">
        <p className="max-w-3xl">
          A film plays only after the media committee (MCMC) clears it, and not before the clearance date plus{" "}
          {c.mcmc_lead_days} days. The point person approves each film before it is filed. Each live seat
          needs {c.film_target_per_seat} cleared films. <SampleChip />
        </p>
      </PageHeader>
      <StatRow label="Films at a glance">
        <StatTile label="Films">
          <Num value={films.length} />
        </StatTile>
        <StatTile label="Cleared by the MCMC">
          <Num value={films.filter((f) => f.status === "cleared").length} />
        </StatTile>
        <StatTile label="Live seats short of films" tone={short.length > 0 ? "amber" : undefined}>
          <Num value={short.length} />
        </StatTile>
        <StatTile label="Screens">
          <Num value={screens.length} />
        </StatTile>
      </StatRow>

      {short.length > 0 && (
        <div
          role="alert"
          aria-label="Film shortage"
          className="border border-[color-mix(in_srgb,var(--amber)_45%,transparent)] bg-[color-mix(in_srgb,var(--amber)_8%,var(--surface-1))] p-4"
        >
          <p className="flex items-center gap-2 text-body-sm font-semibold text-amber-fg">
            <AlertTriangle className="size-4" strokeWidth={1.75} aria-hidden /> {short.length} live{" "}
            {short.length === 1 ? "seat has" : "seats have"} fewer than {c.film_target_per_seat} cleared films
          </p>
          <ShortList items={short.slice(0, 12)} target={c.film_target_per_seat} />
          {short.length > 12 && (
            <details className="smooth mt-2 text-body-sm">
              <summary className="cursor-pointer text-fg-2 hover:text-fg">
                Show {short.length - 12} more
              </summary>
              <ShortList items={short.slice(12)} target={c.film_target_per_seat} />
            </details>
          )}
          <p className="mt-3 text-label text-fg-3">
            Counts each seat&apos;s own cleared films plus party-wide films.
          </p>
        </div>
      )}

      {films.length === 0 ? (
        <Card>
          <EmptyState
            title="No films yet"
            hint="Make one from a checked script in the message lab."
            action={{ href: "/messages", label: "Open the message lab" }}
          />
        </Card>
      ) : (
        <FilmBoard
          films={films}
          screens={screens}
          today={today}
          leadDays={c.mcmc_lead_days}
          can={{
            edit: !!role && can(role, "film.edit"),
            approve: !!role && can(role, "film.approve"),
            mcmc: !!role && can(role, "film.mcmc"),
            schedule: !!role && can(role, "screen.schedule"),
          }}
        />
      )}
    </div>
  );
}

function ShortList({
  items,
  target,
}: {
  items: { seat: { id: string; number: number; name: string }; cleared: number }[];
  target: number;
}) {
  return (
    <ul className="mt-3 flex flex-wrap gap-1.5 text-label">
      {items.map((s) => (
        <li
          key={s.seat.id}
          className="inline-flex h-7 items-center gap-1.5 border border-line bg-surface-1 px-2 text-fg-2"
          data-seat-short={s.seat.number}
        >
          {s.seat.number} {s.seat.name}
          <span className="tabular font-semibold text-amber-fg">
            {s.cleared}/{target}
          </span>
        </li>
      ))}
    </ul>
  );
}
