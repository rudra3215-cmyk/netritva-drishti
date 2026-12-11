import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Card, CardHeader } from "@/components/ui-premium/card";
import { Num } from "@/components/ui-premium/num";
import { PageHeader, StatRow, StatTile } from "@/components/page-header";
import { cn } from "@/lib/utils";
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
    .map((s) => ({
      id: s.id,
      lat: s.lat!,
      lng: s.lng!,
      label: s.label,
      size: s.size,
      status: s.status,
      seat: s.seat_number ? `${s.seat_number} ${s.seat_name}` : "Party",
      plays_today: s.plays_today,
      missing_proof: s.missing_proof,
    }));
  const withProof = plays.filter((p) => p.proof_at).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={`Screens · ${c.state}`} title="Every screen, every play, with proof">
        LED screens in the live seats. Only MCMC cleared films are booked, never before their earliest play
        date. The vendor sends a photo for each play. <SampleChip />
      </PageHeader>

      <StatRow label="Screens at a glance">
        <StatTile label="Screens">
          <Num value={list.length} />
        </StatTile>
        <StatTile label="Active">
          <Num value={list.length - dark.length} />
        </StatTile>
        <StatTile label="Dark or in maintenance" tone={dark.length ? "amber" : undefined}>
          <Num value={dark.length} />
        </StatTile>
        <StatTile label={`Plays on ${date}`} hint={`${withProof} with proof`}>
          <Num value={plays.length} />
        </StatTile>
      </StatRow>

      {(dark.length > 0 || silent.length > 0) && (
        <div
          role="alert"
          aria-label="Screens to chase"
          className="border border-[color-mix(in_srgb,var(--amber)_45%,transparent)] bg-[color-mix(in_srgb,var(--amber)_8%,var(--surface-1))] p-4"
        >
          <p className="flex items-center gap-2 text-body-sm font-semibold text-amber-fg">
            <AlertTriangle className="size-4" strokeWidth={1.75} aria-hidden /> Screens to chase today
          </p>
          <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-body-sm text-fg-2 sm:grid-cols-2">
            {dark.map((s) => (
              <li key={s.id} data-dark-screen={s.id}>
                <b className="font-semibold text-fg">{s.status === "dark" ? "Dark" : "Maintenance"}:</b>{" "}
                {s.label} {s.seat_number ? `(${s.seat_number})` : ""} · {s.vendor}
              </li>
            ))}
            {silent.slice(0, 8).map((s) => (
              <li key={s.id}>
                <b className="font-semibold text-fg">No proof:</b> {s.label}{" "}
                {s.seat_number ? `(${s.seat_number})` : ""}, {s.missing_proof}{" "}
                {s.missing_proof === 1 ? "play" : "plays"} in 3 days
              </li>
            ))}
          </ul>
        </div>
      )}

      {list.length === 0 ? (
        <Card>
          <EmptyState
            title="No screens yet"
            hint="Screens are added by the compliance team with the vendor list."
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
            <Card>
              <CardHeader label="Map" />
              <div className="p-5 pt-3">
                <ScreenMapLazy points={points} />
              </div>
            </Card>
            <Card>
              <CardHeader
                label={`Play list · ${date}`}
                action={
                  <nav aria-label="Day" className="inline-flex border border-line bg-surface-2 p-0.5">
                    {[-1, 0, 1].map((d) => {
                      const day = addDays(today, d);
                      return (
                        <Link
                          key={d}
                          href={`/screens?date=${day}`}
                          aria-current={day === date ? "date" : undefined}
                          className={cn(
                            "inline-flex h-7 items-center px-2.5 text-label transition-colors",
                            day === date ? "bg-surface-3 text-fg" : "text-fg-2 hover:text-fg",
                          )}
                        >
                          {d === -1 ? "Yesterday" : d === 0 ? "Today" : "Tomorrow"}
                        </Link>
                      );
                    })}
                  </nav>
                }
              />
              <div className="px-5 pb-3">
                <PlayList
                  plays={plays}
                  today={today}
                  canProof={!!user && can(user.role, "screen.schedule")}
                />
              </div>
            </Card>
          </div>
          <Card className="overflow-hidden">
            <ScreensTable rows={list} />
          </Card>
        </>
      )}
    </div>
  );
}
