"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ScreenRow } from "@/lib/queries/ops";

type Key = "seat" | "label" | "size" | "status" | "plays_today" | "missing_proof";
const SIZE_RANK: Record<string, number> = { large: 0, mid: 1, small: 2 };

export function ScreensTable({ rows }: { rows: ScreenRow[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [size, setSize] = useState("all");
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "seat", dir: 1 });
  const shown = useMemo(() => {
    const val = (r: ScreenRow): string | number => {
      switch (sort.key) {
        case "seat":
          return r.seat_number ?? 9999;
        case "size":
          return SIZE_RANK[r.size] ?? 9;
        default:
          return r[sort.key] as string | number;
      }
    };
    return rows
      .filter((r) => (status === "all" || r.status === status) && (size === "all" || r.size === size))
      .filter((r) => !q || `${r.label} ${r.vendor} ${r.seat_name ?? ""} ${r.seat_number ?? ""}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => (val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : 0) * sort.dir);
  }, [rows, q, status, size, sort]);
  const th = (key: Key, label: string, cls = "") => (
    <th className={`px-3 py-2 ${cls}`} aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button className="inline-flex items-center gap-1 font-semibold" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))}>
        {label} <ArrowDownUp className="size-3 opacity-50" />
      </button>
    </th>
  );
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 text-sm">
        <input aria-label="Search screens" placeholder="Search place, vendor, seat" className="w-56 rounded-md border border-line bg-bg px-2 py-1" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Status" className="rounded-md border border-line bg-bg px-2 py-1" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="dark">Dark</option>
          <option value="maintenance">Maintenance</option>
        </select>
        <select aria-label="Size" className="rounded-md border border-line bg-bg px-2 py-1" value={size} onChange={(e) => setSize(e.target.value)}>
          <option value="all">All sizes</option>
          <option value="large">Large</option>
          <option value="mid">Mid</option>
          <option value="small">Small</option>
        </select>
        <span className="ml-auto text-muted">{shown.length} screens</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm" aria-label="Screens">
          <thead className="text-xs uppercase tracking-wider text-muted">
            <tr>
              {th("seat", "Seat")}
              {th("label", "Location")}
              {th("size", "Size")}
              <th className="px-3 py-2">Vendor</th>
              {th("status", "Status")}
              {th("plays_today", "Plays today", "text-right")}
              {th("missing_proof", "No proof (3 days)", "text-right")}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((r) => (
              <tr key={r.id} data-screen-status={r.status}>
                <td className="px-3 py-2">{r.seat_number ? `${r.seat_number} ${r.seat_name}` : "Party"}</td>
                <td className="px-3 py-2">{r.label}</td>
                <td className="px-3 py-2 capitalize">{r.size}</td>
                <td className="px-3 py-2 text-muted">{r.vendor}</td>
                <td className="px-3 py-2">
                  <Badge variant={r.status === "active" ? "ok" : r.status === "dark" ? "bad" : "warn"}>{r.status}</Badge>
                </td>
                <td className="tabular px-3 py-2 text-right">{r.plays_today}</td>
                <td className={`tabular px-3 py-2 text-right ${r.missing_proof ? "text-warn" : ""}`}>{r.missing_proof}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
