"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SeatState } from "@/lib/queries/home";

export type MapTile = {
  id: string;
  number: number;
  name: string;
  district: string;
  region: string;
  wave: number | null;
  state: SeatState;
  topIssue: string | null;
  tasksDoneToday: number;
  tasksToday: number;
  col: number;
  row: number;
};

export const STATE_LABEL: Record<SeatState, string> = {
  not_live: "Not live",
  live: "Live",
  brief_approved: "Brief approved",
  tasks_behind: "Tasks behind",
};

/** Fill, edge and number colour for each state. Red is kept for the seats that need someone now. */
const STATE_FILL: Record<SeatState, { fill: string; stroke: string; text: string }> = {
  not_live: { fill: "var(--surface-2)", stroke: "var(--line)", text: "var(--text-3-fg)" },
  live: {
    fill: "color-mix(in srgb, var(--gold) 22%, var(--surface-1))",
    stroke: "color-mix(in srgb, var(--gold) 55%, var(--surface-1))",
    text: "var(--gold-fg)",
  },
  brief_approved: { fill: "var(--gold)", stroke: "var(--gold)", text: "var(--on-gold)" },
  tasks_behind: { fill: "var(--red)", stroke: "var(--red)", text: "var(--cream)" },
};

export function MapLegend({ counts }: { counts: Record<SeatState, number> }) {
  return (
    <ul
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-label font-normal text-fg-2"
      aria-label="Seat colours"
    >
      {(Object.keys(STATE_LABEL) as SeatState[]).map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span
            className="inline-block size-2.5 border"
            style={{ background: STATE_FILL[k].fill, borderColor: STATE_FILL[k].stroke }}
            aria-hidden
          />
          {STATE_LABEL[k]} <span className="tabular-nums text-fg-3">{counts[k]}</span>
        </li>
      ))}
    </ul>
  );
}

const GAP = 0.14;

/**
 * Every seat as a tile, placed roughly where it sits in the state. Tiles are
 * grouped by cluster, so a screen reader can move cluster by cluster. Hover or
 * focus shows a small card; a click opens the seat.
 */
export function SeatTileMap({ tiles, cols, rows }: { tiles: MapTile[]; cols: number; rows: number }) {
  const [active, setActive] = useState<MapTile | null>(null);
  const router = useRouter();
  const groups = new Map<string, MapTile[]>();
  for (const t of tiles) groups.set(t.region, [...(groups.get(t.region) ?? []), t]);

  // The hover card sits beside the tile, flipping sides near the right and bottom edges.
  const card = active && {
    left: `${((active.col + (active.col > cols * 0.6 ? -0.2 : 1.2)) / cols) * 100}%`,
    top: `${((active.row + (active.row > rows * 0.7 ? -0.2 : 0)) / rows) * 100}%`,
    flipX: active.col > cols * 0.6,
    flipY: active.row > rows * 0.7,
  };

  return (
    <div className="relative mx-auto w-full max-w-[680px]" onMouseLeave={() => setActive(null)}>
      <svg
        viewBox={`${-GAP} ${-GAP} ${cols + GAP} ${rows + GAP}`}
        className="block h-auto w-full"
        style={{ aspectRatio: `${cols} / ${rows}` }}
      >
        {[...groups.entries()].map(([region, ts]) => (
          <g
            key={region}
            role="region"
            aria-label={`${region}: ${ts.length} seats, ${ts.filter((t) => t.state !== "not_live").length} live`}
          >
            {ts.map((t) => {
              const f = STATE_FILL[t.state];
              return (
                <Link
                  key={t.id}
                  href={`/seats/${t.number}`}
                  aria-label={`Seat ${t.number} ${t.name}, ${STATE_LABEL[t.state]}`}
                  className="group/tile outline-none"
                  onMouseEnter={() => {
                    setActive(t);
                    router.prefetch(`/seats/${t.number}`);
                  }}
                  onFocus={() => setActive(t)}
                  onBlur={() => setActive((a) => (a?.id === t.id ? null : a))}
                >
                  <rect
                    x={t.col + GAP / 2}
                    y={t.row + GAP / 2}
                    width={1 - GAP}
                    height={1 - GAP}
                    rx={0.16}
                    fill={f.fill}
                    stroke={f.stroke}
                    strokeWidth={0.04}
                    className="transition-[stroke,stroke-width] duration-[var(--dur-1)] group-hover/tile:stroke-[var(--text)] group-focus-visible/tile:stroke-[var(--focus)] group-focus-visible/tile:[stroke-width:0.1]"
                  />
                  <text
                    x={t.col + 0.5}
                    y={t.row + 0.52}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={t.number > 99 ? 0.3 : 0.36}
                    fontWeight={600}
                    fill={f.text}
                    className="pointer-events-none select-none tabular-nums"
                  >
                    {t.number}
                  </text>
                </Link>
              );
            })}
          </g>
        ))}
      </svg>

      {active && card && (
        <div
          aria-hidden
          className="pointer-events-none absolute z-20 w-60 animate-enter border border-line-strong bg-surface-3 p-3"
          style={{
            left: card.left,
            top: card.top,
            transform: `translate(${card.flipX ? "-100%" : "0"}, ${card.flipY ? "-100%" : "0"})`,
          }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-body-sm font-semibold text-fg">
              <span className="tabular-nums text-fg-3">{active.number}</span> {active.name}
            </span>
            <span className="shrink-0 text-label font-normal text-fg-3">
              {active.wave !== null ? `Wave ${active.wave}` : "No wave"}
            </span>
          </div>
          <div className="mt-0.5 text-label font-normal text-fg-3">
            {active.district} · {STATE_LABEL[active.state]}
          </div>
          <div className="mt-2 border-t border-line pt-2 text-body-sm text-fg-2">
            {active.topIssue ?? "No seat issue tonight"}
          </div>
          <div className="mt-1.5 text-label font-normal text-fg-3">
            Tasks today:{" "}
            <span className="tabular-nums text-fg-2">
              {active.tasksDoneToday} of {active.tasksToday} done
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
