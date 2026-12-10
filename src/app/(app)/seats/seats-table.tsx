"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { SeatListRow } from "@/lib/queries/seat";
import { cn } from "@/lib/utils";

type Key = "number" | "name" | "district" | "region" | "reserved" | "wave" | "status" | "electors" | "margin";
const COLS: { key: Key; label: string; num?: boolean }[] = [
  { key: "number", label: "No.", num: true },
  { key: "name", label: "Seat" },
  { key: "district", label: "District" },
  { key: "region", label: "Cluster / region" },
  { key: "reserved", label: "Reserved" },
  { key: "wave", label: "Wave", num: true },
  { key: "status", label: "Status" },
  { key: "electors", label: "Electors", num: true },
  { key: "margin", label: "2022 margin (sample)", num: true },
];

export function SeatsTable({ rows, waves, regionsLabel }: { rows: SeatListRow[]; waves: { id: number; name: string }[]; regionsLabel: string }) {
  const [q, setQ] = useState("");
  const [wave, setWave] = useState("all");
  const [status, setStatus] = useState("all");
  const [region, setRegion] = useState("all");
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "number", dir: 1 });
  const regions = useMemo(() => [...new Set(rows.map((r) => r.region))].sort(), [rows]);

  const view = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows
      .filter((r) => !needle || r.name.toLowerCase().includes(needle) || r.district.toLowerCase().includes(needle) || String(r.number) === needle)
      .filter((r) => wave === "all" || String(r.wave) === wave)
      .filter((r) => status === "all" || r.status === status)
      .filter((r) => region === "all" || r.region === region)
      .sort((a, b) => {
        const av = a[sort.key];
        const bv = b[sort.key];
        if (av === bv) return 0;
        if (av === null) return 1;
        if (bv === null) return -1;
        return (av < bv ? -1 : 1) * sort.dir;
      });
  }, [rows, q, wave, status, region, sort]);

  const sel = "h-9 rounded-md border border-line bg-panel-2 px-2 text-sm";
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Search
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Seat, district or number" className={cn(sel, "w-64 text-fg")} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Wave
          <select value={wave} onChange={(e) => setWave(e.target.value)} className={sel}>
            <option value="all">All waves</option>
            {waves.map((w) => (
              <option key={w.id} value={w.id}>
                {w.id} · {w.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={sel}>
            <option value="all">All</option>
            <option value="live">Live</option>
            <option value="planned">Not live yet</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          {regionsLabel}
          <select value={region} onChange={(e) => setRegion(e.target.value)} className={sel}>
            <option value="all">All</option>
            {regions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <p className="ml-auto text-xs text-muted" aria-live="polite">
          {view.length} of {rows.length} seats
        </p>
      </div>
      <div className="overflow-auto rounded-lg border border-line">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-panel-2 text-left text-xs uppercase tracking-wider text-muted">
            <tr>
              {COLS.map((col) => {
                const active = sort.key === col.key;
                const Icon = active ? (sort.dir === 1 ? ArrowUp : ArrowDown) : ArrowUpDown;
                return (
                  <th key={col.key} scope="col" aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={cn("px-3 py-2", col.num && "text-right")}>
                    <button
                      onClick={() => setSort({ key: col.key, dir: active ? (sort.dir === 1 ? -1 : 1) : 1 })}
                      className="inline-flex items-center gap-1 font-bold hover:text-fg"
                    >
                      {col.label} <Icon className="size-3" aria-hidden />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {view.map((r) => (
              <tr key={r.id} className="hover:bg-panel-2">
                <td className="tabular px-3 py-1.5 text-right text-muted">{r.number}</td>
                <td className="px-3 py-1.5 font-semibold">
                  <Link href={`/seats/${r.number}`} className="hover:text-accent hover:underline">
                    {r.name}
                  </Link>
                </td>
                <td className="px-3 py-1.5">{r.district}</td>
                <td className="px-3 py-1.5 text-muted">{r.region}</td>
                <td className="px-3 py-1.5">{r.reserved === "GEN" ? "None" : r.reserved}</td>
                <td className="tabular px-3 py-1.5 text-right">{r.wave}</td>
                <td className="px-3 py-1.5">{r.status === "live" ? <span className="font-semibold text-ok">Live</span> : <span className="text-muted">Not live</span>}</td>
                <td className="tabular px-3 py-1.5 text-right">{r.electors?.toLocaleString("en-IN")}</td>
                <td className={cn("tabular px-3 py-1.5 text-right", r.margin === null ? "text-muted" : r.margin > 0 ? "text-ok" : "text-bad")}>
                  {r.margin === null ? "·" : `${r.margin > 0 ? "+" : ""}${r.margin.toLocaleString("en-IN")}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {view.length === 0 && <p className="p-6 text-center text-sm text-muted">No seats match these filters.</p>}
      </div>
    </div>
  );
}
