"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import type { BoothPoint } from "@/lib/queries/seat";
import { cn } from "@/lib/utils";
import { map } from "@/styles/tokens";

type Mode = "margin" | "reports";
type Band = 0 | 1 | 2 | 3 | null;

function band(m: number | null): Band {
  if (m === null) return null;
  if (m >= 50) return 0;
  if (m >= 0) return 1;
  if (m > -50) return 2;
  return 3;
}
const DOT = ["bg-gold", "bg-fg-2", "bg-amber", "bg-red"] as const;

/** Pans the map to the booth picked in the list. */
function PanTo({ booth }: { booth: BoothPoint | null }) {
  const m = useMap();
  useEffect(() => {
    if (booth) m.panTo([booth.lat, booth.lng], { animate: true, duration: 0.4 });
  }, [booth, m]);
  return null;
}

export default function BoothMap({
  booths,
  center,
  partyLabel,
}: {
  booths: BoothPoint[];
  center: [number, number];
  partyLabel: string;
}) {
  const [mode, setMode] = useState<Mode>("margin");
  const [tiles, setTiles] = useState(true);
  const [hover, setHover] = useState<string | null>(null);
  const [picked, setPicked] = useState<BoothPoint | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const withReports = useMemo(() => booths.filter((b) => b.openReports > 0).length, [booths]);
  // The side list puts the booths that need attention first.
  const ordered = useMemo(
    () =>
      [...booths].sort((a, b) =>
        mode === "reports"
          ? b.openReports - a.openReports || a.number - b.number
          : (a.margin ?? 1e9) - (b.margin ?? 1e9) || a.number - b.number,
      ),
    [booths, mode],
  );

  // Hovering a dot scrolls its row into view inside the list only, never the page.
  useEffect(() => {
    if (!hover || !listRef.current) return;
    const row = listRef.current.querySelector<HTMLElement>(`[data-booth="${hover}"]`);
    if (!row) return;
    const box = listRef.current;
    if (
      row.offsetTop < box.scrollTop ||
      row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight
    ) {
      box.scrollTo({
        top: row.offsetTop - box.clientHeight / 2,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    }
  }, [hover]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div
          role="radiogroup"
          aria-label="Colour booths by"
          className="inline-flex border border-line bg-surface-2 p-0.5"
        >
          {(["margin", "reports"] as Mode[]).map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                "h-8 px-3 text-body-sm font-medium transition-colors duration-[var(--dur-1)]",
                mode === m ? "bg-surface-3 text-fg" : "text-fg-2 hover:text-fg",
              )}
            >
              {m === "margin" ? "2022 margin" : `Field reports (${withReports})`}
            </button>
          ))}
        </div>
        <label className="ml-auto inline-flex items-center gap-2 text-body-sm text-fg-2">
          <input
            type="checkbox"
            checked={tiles}
            onChange={(e) => setTiles(e.target.checked)}
            className="size-4 accent-[var(--red)]"
          />{" "}
          Street map (needs internet)
        </label>
      </div>
      <div className="grid gap-3 lg:grid-cols-[1fr_300px]">
        <div className="booth-map h-[460px] overflow-hidden border border-line bg-surface-2">
          <MapContainer
            center={center}
            zoom={13}
            scrollWheelZoom={false}
            style={{ height: "100%", width: "100%", background: map.background }}
          >
            {tiles && (
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                opacity={0.5}
              />
            )}
            <PanTo booth={picked} />
            {booths.map((b) => {
              const bd = band(b.margin);
              const reported = b.openReports > 0;
              const color =
                mode === "margin"
                  ? bd === null
                    ? map.none
                    : map.margin[bd]
                  : reported
                    ? map.report
                    : map.none;
              const on = hover === b.id || picked?.id === b.id;
              return (
                <CircleMarker
                  key={`${b.id}-${mode}`}
                  center={[b.lat, b.lng]}
                  radius={on ? 9 : mode === "reports" && reported ? 7 : 4.5}
                  pathOptions={{
                    color: on ? map.ring : map.edge,
                    weight: on ? 2 : 1,
                    fillColor: color,
                    fillOpacity: 0.95,
                  }}
                  eventHandlers={{
                    mouseover: () => setHover(b.id),
                    mouseout: () => setHover((h) => (h === b.id ? null : h)),
                  }}
                >
                  <Popup>
                    <div className="text-xs">
                      <div className="font-bold">Booth {b.number}</div>
                      <div>{b.name}</div>
                      <div>Electors: {b.electors?.toLocaleString("en-IN") ?? "n/a"}</div>
                      <div>
                        2022 margin (sample):{" "}
                        {b.margin === null
                          ? "n/a"
                          : `${b.margin > 0 ? "+" : ""}${b.margin} for ${partyLabel}`}
                      </div>
                      <div>Field reports, last 7 days: {b.openReports}</div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>
        <ul
          ref={listRef}
          aria-label="Booths"
          className="relative h-[460px] overflow-y-auto border border-line bg-surface-2"
        >
          {ordered.map((b) => {
            const bd = band(b.margin);
            const on = hover === b.id || picked?.id === b.id;
            return (
              <li key={b.id} data-booth={b.id}>
                <button
                  type="button"
                  onMouseEnter={() => setHover(b.id)}
                  onMouseLeave={() => setHover((h) => (h === b.id ? null : h))}
                  onFocus={() => setHover(b.id)}
                  onClick={() => setPicked(b)}
                  aria-label={`Booth ${b.number}, ${b.name}`}
                  className={cn(
                    "flex w-full items-center gap-2.5 border-b border-line px-3 py-2 text-left transition-colors duration-[var(--dur-1)]",
                    on ? "bg-surface-3" : "hover:bg-surface-3",
                  )}
                >
                  <span
                    className={cn("size-2 shrink-0 rounded-full", bd === null ? "bg-fg-3" : DOT[bd])}
                    aria-hidden
                  />
                  <span className="tabular w-8 shrink-0 text-label font-semibold text-fg">{b.number}</span>
                  <span className="min-w-0 flex-1 truncate text-label text-fg-2">{b.name}</span>
                  {mode === "margin" ? (
                    <span
                      className={cn(
                        "tabular text-label",
                        (b.margin ?? 0) < 0 ? "text-amber-fg" : "text-fg-2",
                      )}
                    >
                      {b.margin === null ? "n/a" : `${b.margin > 0 ? "+" : ""}${b.margin}`}
                    </span>
                  ) : (
                    b.openReports > 0 && (
                      <span className="tabular text-label text-gold-fg">{b.openReports}</span>
                    )
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-3 text-label text-fg-3">
        {mode === "margin"
          ? `Gold: ${partyLabel} well ahead in 2022. Cream: just ahead. Amber: just behind. Red: well behind. Booth points are approximate and margins are sample data. The list puts the weakest booths first.`
          : "Gold: a field report from this booth in the last 7 days. The list puts booths with reports first."}
      </p>
    </div>
  );
}
