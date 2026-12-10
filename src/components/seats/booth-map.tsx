"use client";

import "leaflet/dist/leaflet.css";
import { useMemo, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { BoothPoint } from "@/lib/queries/seat";
import { cn } from "@/lib/utils";
import { map } from "@/styles/tokens";

type Mode = "margin" | "reports";

function marginColor(m: number | null) {
  if (m === null) return map.none;
  if (m >= 50) return map.margin[0];
  if (m >= 0) return map.margin[1];
  if (m > -50) return map.margin[2];
  return map.margin[3];
}

export default function BoothMap({ booths, center, partyLabel }: { booths: BoothPoint[]; center: [number, number]; partyLabel: string }) {
  const [mode, setMode] = useState<Mode>("margin");
  const [tiles, setTiles] = useState(true);
  const withReports = useMemo(() => booths.filter((b) => b.openReports > 0).length, [booths]);
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <div role="radiogroup" aria-label="Colour booths by" className="inline-flex overflow-hidden rounded-md border border-line">
          {(["margin", "reports"] as Mode[]).map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={cn("px-3 py-1.5 font-semibold", mode === m ? "bg-brand text-white" : "hover:bg-panel-2")}
            >
              {m === "margin" ? "2022 margin" : `Field reports (${withReports})`}
            </button>
          ))}
        </div>
        <label className="ml-auto inline-flex items-center gap-1.5 text-muted">
          <input type="checkbox" checked={tiles} onChange={(e) => setTiles(e.target.checked)} /> Street map (needs internet)
        </label>
      </div>
      <div className="h-[420px] overflow-hidden rounded-md border border-line bg-surface-2">
        <MapContainer center={center} zoom={13} scrollWheelZoom={false} style={{ height: "100%", width: "100%", background: map.background }}>
          {tiles && <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" opacity={0.55} />}
          {booths.map((b) => {
            const color = mode === "margin" ? marginColor(b.margin) : b.openReports > 0 ? map.report : map.none;
            return (
              <CircleMarker
                key={b.id}
                center={[b.lat, b.lng]}
                radius={mode === "reports" && b.openReports > 0 ? 8 : 5}
                pathOptions={{ color: map.edge, weight: 1, fillColor: color, fillOpacity: 0.9 }}
              >
                <Popup>
                  <div className="text-xs">
                    <div className="font-bold">Booth {b.number}</div>
                    <div>{b.name}</div>
                    <div>Electors: {b.electors?.toLocaleString("en-IN") ?? "n/a"}</div>
                    <div>
                      2022 margin (sample): {b.margin === null ? "n/a" : `${b.margin > 0 ? "+" : ""}${b.margin} for ${partyLabel}`}
                    </div>
                    <div>Field reports, last 7 days: {b.openReports}</div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
      <p className="mt-2 text-[11px] text-muted">
        {mode === "margin"
          ? `Gold: ${partyLabel} well ahead in 2022. Cream: just ahead. Amber: just behind. Red: well behind. Booth points are approximate and margins are sample data.`
          : "Yellow: a field report from this booth in the last 7 days."}
      </p>
    </div>
  );
}
