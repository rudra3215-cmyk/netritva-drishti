import { AlertTriangle, Clapperboard } from "lucide-react";
import { Card } from "@/components/ui/card";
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
      <section>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Film bank · {c.state}</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Films, from script to screen</h1>
        <p className="max-w-3xl text-sm text-muted">
          A film plays only after the media committee (MCMC) clears it, and not before the clearance date plus {c.mcmc_lead_days} days. The point
          person approves each film before it is filed. Each live seat needs {c.film_target_per_seat} cleared films. <SampleChip />
        </p>
      </section>

      {short.length > 0 && (
        <Card role="alert" aria-label="Film shortage" className="border-warn/50 p-4">
          <p className="flex items-center gap-2 font-semibold text-warn">
            <AlertTriangle className="size-4" /> {short.length} live {short.length === 1 ? "seat has" : "seats have"} fewer than{" "}
            {c.film_target_per_seat} cleared films
          </p>
          <ShortList items={short.slice(0, 12)} target={c.film_target_per_seat} />
          {short.length > 12 && (
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer text-muted">Show {short.length - 12} more</summary>
              <ShortList items={short.slice(12)} target={c.film_target_per_seat} />
            </details>
          )}
          <p className="mt-2 text-xs text-muted">Counts each seat&apos;s own cleared films plus party-wide films.</p>
        </Card>
      )}

      {films.length === 0 ? (
        <Card>
          <EmptyState icon={Clapperboard} title="No films yet" hint="Make one from a checked script in the message lab." />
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

function ShortList({ items, target }: { items: { seat: { id: string; number: number; name: string }; cleared: number }[]; target: number }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-2 text-sm">
      {items.map((s) => (
        <li key={s.seat.id} className="rounded border border-line px-2 py-0.5" data-seat-short={s.seat.number}>
          {s.seat.number} {s.seat.name}: <span className="tabular font-semibold">{s.cleared}</span>/{target}
        </li>
      ))}
    </ul>
  );
}
