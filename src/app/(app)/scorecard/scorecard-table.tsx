"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatInr } from "@/lib/rules/spend";
import type { ScorecardView } from "@/lib/scorecard";

type Key = "number" | "briefs_sent" | "lines_checked" | "tasks_pct" | "screens_played" | "films_cleared" | "spend_pct";
const LEVEL_COLOR = { ok: "bg-ok", watch: "bg-gold", near: "bg-warn", over: "bg-bad" } as const;

export function ScorecardTable({ rows, filmTarget }: { rows: ScorecardView[]; filmTarget: number }) {
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "spend_pct", dir: -1 });
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"all" | "spend" | "films">("all");
  const shown = useMemo(
    () =>
      rows
        .filter((r) => !q || `${r.number} ${r.name}`.toLowerCase().includes(q.toLowerCase()))
        .filter((r) => only === "all" || (only === "spend" ? r.spend_level === "near" || r.spend_level === "over" : r.films_short))
        .sort((a, b) => ((a[sort.key] ?? -1) - (b[sort.key] ?? -1)) * sort.dir),
    [rows, q, only, sort],
  );
  const th = (key: Key, label: string, left = false) => (
    <th className={`px-3 py-2 ${left ? "text-left" : "text-right"}`} aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button className="inline-flex items-center gap-1 font-semibold" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === "number" ? 1 : -1 }))}>
        {label} <ArrowDownUp className="size-3 opacity-50" />
      </button>
    </th>
  );
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 text-sm">
        <input aria-label="Search seats" placeholder="Seat number or name" className="w-52 rounded-md border border-line bg-bg px-2 py-1" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Show" className="rounded-md border border-line bg-bg px-2 py-1" value={only} onChange={(e) => setOnly(e.target.value as typeof only)}>
          <option value="all">All live seats</option>
          <option value="spend">Spend at 80% or more</option>
          <option value="films">Short of cleared films</option>
        </select>
        <span className="ml-auto text-muted">{shown.length} seats</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm" aria-label="Scorecard">
          <thead className="text-xs uppercase tracking-wider text-muted">
            <tr>
              {th("number", "Seat", true)}
              {th("briefs_sent", "Briefs sent")}
              {th("lines_checked", "Lines checked")}
              {th("tasks_pct", "Tasks done")}
              {th("screens_played", "Screen plays")}
              {th("films_cleared", "Films cleared")}
              {th("spend_pct", "Spend vs limit")}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((r) => (
              <tr key={r.id} data-seat={r.number} data-spend-level={r.spend_level}>
                <td className="px-3 py-2">
                  <span className="font-semibold">{r.number}</span> {r.name}
                </td>
                <td className="tabular px-3 py-2 text-right">{r.briefs_sent}</td>
                <td className="tabular px-3 py-2 text-right">{r.lines_checked}</td>
                <td className="tabular px-3 py-2 text-right">{r.tasks_pct === null ? "n/a" : `${r.tasks_pct}% (${r.tasks_done}/${r.tasks_total})`}</td>
                <td className="tabular px-3 py-2 text-right">{r.screens_played}</td>
                <td className={`tabular px-3 py-2 text-right ${r.films_short ? "text-warn" : ""}`}>
                  {r.films_cleared}/{filmTarget}
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="tabular text-xs text-muted">{formatInr(r.spend_inr)}</span>
                    <div className="h-2 w-24 overflow-hidden rounded bg-panel-2" aria-hidden>
                      <div className={`h-full ${LEVEL_COLOR[r.spend_level]}`} style={{ width: `${Math.min(100, r.spend_pct)}%` }} />
                    </div>
                    {r.spend_level === "ok" ? (
                      <span className="tabular w-14 text-right">{r.spend_pct}%</span>
                    ) : (
                      <Badge variant={r.spend_level === "watch" ? "gold" : r.spend_level === "near" ? "warn" : "bad"} className="w-14 justify-end">
                        {r.spend_pct}%
                      </Badge>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
