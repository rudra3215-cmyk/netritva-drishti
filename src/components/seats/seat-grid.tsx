import Link from "next/link";
import { seatState, type SeatState, type SeatTile } from "@/lib/queries/home";
import { cn } from "@/lib/utils";

export const STATE_STYLE: Record<SeatState, { label: string; cls: string }> = {
  not_live: { label: "Not live", cls: "bg-panel-2 text-muted border-line" },
  live: { label: "Live", cls: "bg-ok/25 text-fg border-ok/60" },
  brief_approved: { label: "Brief approved", cls: "bg-gold text-abyss border-gold" },
  tasks_behind: { label: "Tasks behind", cls: "bg-brand text-white border-brand" },
};

export function SeatLegend({ counts }: { counts: Record<SeatState, number> }) {
  return (
    <ul className="flex flex-wrap gap-3 text-xs" aria-label="Seat colours">
      {(Object.keys(STATE_STYLE) as SeatState[]).map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span className={cn("inline-block size-3 rounded-sm border", STATE_STYLE[k].cls)} aria-hidden />
          {STATE_STYLE[k].label} <span className="tabular text-muted">{counts[k]}</span>
        </li>
      ))}
    </ul>
  );
}

export function SeatGrid({ tiles }: { tiles: SeatTile[] }) {
  const groups = new Map<string, SeatTile[]>();
  for (const t of tiles) groups.set(t.region, [...(groups.get(t.region) ?? []), t]);
  return (
    <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
      {[...groups.entries()].map(([region, ts]) => (
        <section key={region} aria-label={`${region}: ${ts.length} seats`}>
          <h3 className="mb-1 flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted">
            <span>{region}</span>
            <span className="tabular">{ts.filter((t) => t.status === "live").length}/{ts.length} live</span>
          </h3>
          <div className="flex flex-wrap gap-[3px]">
            {ts.map((t) => {
              const st = seatState(t);
              return (
                <Link
                  key={t.id}
                  href={`/seats/${t.number}`}
                  title={`${t.number} ${t.name} · ${t.district} · ${STATE_STYLE[st].label}${t.wave !== null ? ` · wave ${t.wave}` : ""}`}
                  aria-label={`Seat ${t.number} ${t.name}, ${STATE_STYLE[st].label}`}
                  className={cn(
                    "tabular grid h-6 min-w-7 place-items-center rounded-sm border px-0.5 text-[10px] font-semibold leading-none transition hover:scale-110 hover:shadow",
                    STATE_STYLE[st].cls,
                  )}
                >
                  {t.number}
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
