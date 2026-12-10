import Link from "next/link";
import { AlertTriangle, MonitorPlay } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { SampleChip } from "@/components/sample-chip";
import { ScreenMapLazy } from "@/components/screens/screen-map-lazy";
import { currentCampaign } from "@/lib/current-campaign";
import { currentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { addDays, istDate } from "@/lib/dates";
import { playsOn, screenList } from "@/lib/queries/ops";
import { ScreensTable } from "./screens-table";
import { PlayList } from "./play-list";

export const dynamic = "force-dynamic";

export default async function ScreensPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const c = await currentCampaign();
  const user = await currentUser();
  const today = istDate();
  const { date: asked } = await searchParams;
  const date = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : today;
  const [list, plays] = await Promise.all([screenList(c.id, today), playsOn(c.id, date)]);
  const dark = list.filter((s) => s.status !== "active");
  const silent = list.filter((s) => s.status === "active" && s.missing_proof > 0);
  const points = list
    .filter((s) => s.lat !== null && s.lng !== null)
    .map((s) => ({ id: s.id, lat: s.lat!, lng: s.lng!, label: s.label, size: s.size, status: s.status, seat: s.seat_number ? `${s.seat_number} ${s.seat_name}` : "Party", plays_today: s.plays_today, missing_proof: s.missing_proof }));
  const withProof = plays.filter((p) => p.proof_at).length;

  return (
    <div className="flex flex-col gap-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Screens · {c.state}</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Every screen, every play, with proof</h1>
        <p className="max-w-3xl text-sm text-muted">
          LED screens in the live seats. Only MCMC cleared films are booked, never before their earliest play date. The vendor sends a photo for each
          play. <SampleChip />
        </p>
        <p className="mt-2 flex flex-wrap gap-4 text-sm">
          <span>
            <b className="tabular">{list.length}</b> screens
          </span>
          <span>
            <b className="tabular">{list.length - dark.length}</b> active
          </span>
          <span className={dark.length ? "text-bad" : ""}>
            <b className="tabular">{dark.length}</b> dark or in maintenance
          </span>
          <span>
            <b className="tabular">{plays.length}</b> plays on {date}, <b className="tabular">{withProof}</b> with proof
          </span>
        </p>
      </section>

      {(dark.length > 0 || silent.length > 0) && (
        <Card role="alert" aria-label="Screens to chase" className="border-bad/50 p-4">
          <p className="flex items-center gap-2 font-semibold text-bad">
            <AlertTriangle className="size-4" /> Screens to chase today
          </p>
          <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {dark.map((s) => (
              <li key={s.id} data-dark-screen={s.id}>
                <b>{s.status === "dark" ? "Dark" : "Maintenance"}:</b> {s.label} {s.seat_number ? `(${s.seat_number})` : ""} · {s.vendor}
              </li>
            ))}
            {silent.slice(0, 8).map((s) => (
              <li key={s.id}>
                <b>No proof:</b> {s.label} {s.seat_number ? `(${s.seat_number})` : ""}, {s.missing_proof} {s.missing_proof === 1 ? "play" : "plays"} in 3 days
              </li>
            ))}
          </ul>
        </Card>
      )}

      {list.length === 0 ? (
        <Card>
          <EmptyState icon={MonitorPlay} title="No screens yet" hint="Screens are added by the compliance team with the vendor list." />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
            <Card className="p-4">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-widest text-muted">Map</h2>
              <ScreenMapLazy points={points} />
            </Card>
            <Card className="p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold uppercase tracking-widest text-muted">Play list · {date}</h2>
                <nav aria-label="Day" className="flex gap-1 text-xs">
                  {[-1, 0, 1].map((d) => {
                    const day = addDays(today, d);
                    return (
                      <Link key={d} href={`/screens?date=${day}`} aria-current={day === date ? "date" : undefined} className={`rounded border px-2 py-1 ${day === date ? "border-brand" : "border-line"}`}>
                        {d === -1 ? "Yesterday" : d === 0 ? "Today" : "Tomorrow"}
                      </Link>
                    );
                  })}
                </nav>
              </div>
              <PlayList plays={plays} today={today} canProof={!!user && can(user.role, "screen.schedule")} />
            </Card>
          </div>
          <Card>
            <ScreensTable rows={list} />
          </Card>
        </>
      )}
    </div>
  );
}
