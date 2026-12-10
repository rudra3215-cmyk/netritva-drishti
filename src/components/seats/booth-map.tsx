"use client";

import "leaflet/dist/leaflet.css";
import { useMemo, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { BoothPoint } from "@/lib/queries/seat";
import { cn } from "@/lib/utils";

type Mode = "margin" | "reports";

function marginColor(m: number | null) {
  if (m === null) return "#777";
  if (m >= 50) return "#1f9d5c";
  if (m >= 0) return "#8fd19e";
  if (m > -50) return "#f0a35e";
  return "#cb2525";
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
      <div className="h-[420px] overflow-hidden rounded-md border border-line bg-[#1b1d1f]">
        <MapContainer center={center} zoom={13} scrollWheelZoom={false} style={{ height: "100%", width: "100%", background: "#1b1d1f" }}>
          {tiles && <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" opacity={0.55} />}
          {booths.map((b) => {
            const color = mode === "margin" ? marginColor(b.margin) : b.openReports > 0 ? "#d8d355" : "#555";
            return (
              <CircleMarker
                key={b.id}
                center={[b.lat, b.lng]}
                radius={mode === "reports" && b.openReports > 0 ? 8 : 5}
                pathOptions={{ color: "#0a0a0a", weight: 1, fillColor: color, fillOpacity: 0.9 }}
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
          ? `Green: ${partyLabel} ahead in 2022. Red: behind. Booth points are approximate and margins are sample data.`
          : "Yellow: a field report from this booth in the last 7 days."}
      </p>
    </div>
  );
}
