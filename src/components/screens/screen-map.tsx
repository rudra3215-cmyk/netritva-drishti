"use client";

import "leaflet/dist/leaflet.css";
import { useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";

export type ScreenPoint = { id: string; lat: number; lng: number; label: string; size: string; status: string; seat: string; plays_today: number; missing_proof: number };

const COLOR: Record<string, string> = { active: "#1f9d5c", dark: "#cb2525", maintenance: "#f0a35e" };
const RADIUS: Record<string, number> = { large: 9, mid: 7, small: 5 };

export default function ScreenMap({ points }: { points: ScreenPoint[] }) {
  const [tiles, setTiles] = useState(true);
  const seatNames = [...new Set(points.map((p) => p.seat))];
  const [seat, setSeat] = useState(seatNames[0] ?? "all");
  const shown = seat === "all" ? points : points.filter((p) => p.seat === seat);
  const center: [number, number] = shown.length ? [shown[0]!.lat, shown[0]!.lng] : [26.85, 80.95];
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted">
        <select aria-label="Map seat" className="rounded border border-line bg-bg px-2 py-1 text-fg" value={seat} onChange={(e) => setSeat(e.target.value)}>
          {seatNames.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
          <option value="all">Whole state</option>
        </select>
        <label className="inline-flex items-center gap-1.5">
          <input type="checkbox" checked={tiles} onChange={(e) => setTiles(e.target.checked)} /> Street map (needs internet)
        </label>
      </div>
      <div className="h-[380px] overflow-hidden rounded-md border border-line bg-[#1b1d1f]">
        <MapContainer
          key={seat}
          {...(shown.length > 1
            ? { bounds: shown.map((p) => [p.lat, p.lng] as [number, number]), boundsOptions: { padding: [28, 28] as [number, number] } }
            : { center, zoom: 11 })} scrollWheelZoom={false} style={{ height: "100%", width: "100%", background: "#1b1d1f" }}>
          {tiles && <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" opacity={0.55} />}
          {shown.map((p) => (
            <CircleMarker key={p.id} center={[p.lat, p.lng]} radius={RADIUS[p.size] ?? 6} pathOptions={{ color: "#0a0a0a", weight: 1, fillColor: COLOR[p.status] ?? "#777", fillOpacity: 0.9 }}>
              <Popup>
                <div className="text-xs">
                  <div className="font-bold">{p.label}</div>
                  <div>
                    {p.seat} · {p.size} · {p.status}
                  </div>
                  <div>Plays today: {p.plays_today}</div>
                  {p.missing_proof > 0 && <div>Plays with no proof, last 3 days: {p.missing_proof}</div>}
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
      <p className="mt-2 text-[11px] text-muted">Green: active. Red: dark. Orange: maintenance. Bigger dots are bigger screens. Points are approximate, sample data.</p>
    </div>
  );
}
