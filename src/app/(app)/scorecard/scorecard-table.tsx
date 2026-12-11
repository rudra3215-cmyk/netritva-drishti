"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { Input, Select } from "@/components/ui-premium/input";
import { Table, THead, Th, Td, Tr, TableEmpty } from "@/components/ui-premium/table";
import { formatInr } from "@/lib/rules/spend";
import type { ScorecardView } from "@/lib/scorecard";
import { cn } from "@/lib/utils";

type Key =
  "number" | "briefs_sent" | "lines_checked" | "tasks_pct" | "screens_played" | "films_cleared" | "spend_pct";
const LEVEL_BAR = { ok: "bg-fg-3", watch: "bg-gold", near: "bg-amber", over: "bg-red" } as const;
const LEVEL_TEXT = {
  ok: "text-fg-2",
  watch: "text-gold-fg",
  near: "text-amber-fg",
  over: "text-accent",
} as const;

function MiniBar({ pct, className }: { pct: number; className: string }) {
  return (
    <span className="inline-block h-1.5 w-16 overflow-hidden bg-surface-3 align-middle" aria-hidden>
      <span
        className={cn("block h-full", className)}
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      />
    </span>
  );
}

/** Best and lowest seat by share of this week's tasks done, among seats that had tasks. */
function marks(rows: ScorecardView[]) {
  const ranked = rows
    .filter((r) => r.tasks_pct !== null && r.tasks_total > 0)
    .sort((a, b) => b.tasks_pct! - a.tasks_pct! || b.tasks_total - a.tasks_total);
  if (ranked.length < 2) return { best: null, worst: null };
  const best = ranked[0]!;
  const worst = ranked.at(-1)!;
  return best.tasks_pct === worst.tasks_pct
    ? { best: null, worst: null }
    : { best: best.id, worst: worst.id };
}

export function ScorecardTable({ rows, filmTarget }: { rows: ScorecardView[]; filmTarget: number }) {
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "spend_pct", dir: -1 });
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"all" | "spend" | "films">("all");
  const { best, worst } = useMemo(() => marks(rows), [rows]);
  const shown = useMemo(
    () =>
      rows
        .filter((r) => !q || `${r.number} ${r.name}`.toLowerCase().includes(q.toLowerCase()))
        .filter(
          (r) =>
            only === "all" ||
            (only === "spend" ? r.spend_level === "near" || r.spend_level === "over" : r.films_short),
        )
        .sort((a, b) => ((a[sort.key] ?? -1) - (b[sort.key] ?? -1)) * sort.dir),
    [rows, q, only, sort],
  );
  const th = (key: Key, label: string, left = false) => {
    const on = sort.key === key;
    const Icon = !on ? ArrowUpDown : sort.dir === 1 ? ArrowUp : ArrowDown;
    return (
      <Th numeric={!left} aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
        <button
          className={cn(
            "inline-flex items-center gap-1 font-semibold transition-colors hover:text-fg",
            on && "text-fg",
          )}
          onClick={() =>
            setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === "number" ? 1 : -1 }))
          }
        >
          {label} <Icon className={cn("size-3", !on && "opacity-50")} strokeWidth={1.75} aria-hidden />
        </button>
      </Th>
    );
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
        <div className="relative w-60">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-fg-3"
            strokeWidth={1.75}
            aria-hidden
          />
          <Input
            aria-label="Search seats"
            placeholder="Seat number or name"
            className="pl-8"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select
          aria-label="Show"
          wrapperClassName="w-56"
          value={only}
          onChange={(e) => setOnly(e.target.value as typeof only)}
        >
          <option value="all">All live seats</option>
          <option value="spend">Spend at 80% or more</option>
          <option value="films">Short of cleared films</option>
        </Select>
        <span className="ml-auto flex flex-wrap items-center gap-3 text-label text-fg-3">
          {best && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-0.5 bg-gold" aria-hidden /> Best and
              <span className="h-3 w-0.5 bg-amber" aria-hidden /> lowest share of tasks done
            </span>
          )}
          <span className="tabular text-fg-2">{shown.length} seats</span>
        </span>
      </div>
      <div className="overflow-x-auto">
        <Table aria-label="Scorecard">
          <THead>
            <tr>
              {th("number", "Seat", true)}
              {th("briefs_sent", "Briefs sent")}
              {th("lines_checked", "Lines checked")}
              {th("tasks_pct", "Tasks done")}
              {th("screens_played", "Screen plays")}
              {th("films_cleared", "Films cleared")}
              {th("spend_pct", "Spend vs limit")}
            </tr>
          </THead>
          <tbody>
            {shown.length === 0 && <TableEmpty cols={7} title="No seats match" />}
            {shown.map((r) => (
              <Tr
                key={r.id}
                data-seat={r.number}
                data-spend-level={r.spend_level}
                className={cn(
                  r.id === best && "bar-first-cell [--bar:var(--gold)]",
                  r.id === worst && "bar-first-cell [--bar:var(--amber)]",
                )}
              >
                <Td>
                  <span className="tabular font-semibold">{r.number}</span>{" "}
                  <span className="text-fg-2">{r.name}</span>
                  {r.id === best && <span className="ml-2 text-label text-gold-fg">Best</span>}
                  {r.id === worst && <span className="ml-2 text-label text-amber-fg">Lowest</span>}
                </Td>
                <Td numeric>{r.briefs_sent}</Td>
                <Td numeric>{r.lines_checked}</Td>
                <Td numeric>
                  {r.tasks_pct === null ? (
                    <span className="text-fg-3">n/a</span>
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      <MiniBar pct={r.tasks_pct} className="bg-fg-2" />
                      <span className="w-[5.5rem]">
                        {r.tasks_pct}%{" "}
                        <span className="text-fg-3">
                          ({r.tasks_done}/{r.tasks_total})
                        </span>
                      </span>
                    </span>
                  )}
                </Td>
                <Td numeric>{r.screens_played}</Td>
                <Td numeric className={r.films_short ? "text-amber-fg" : undefined}>
                  {r.films_cleared}/{filmTarget}
                </Td>
                <Td numeric>
                  <span className="inline-flex items-center justify-end gap-2">
                    <span className="text-label text-fg-3">{formatInr(r.spend_inr)}</span>
                    <MiniBar pct={r.spend_pct} className={LEVEL_BAR[r.spend_level]} />
                    <span className={cn("w-12 font-semibold", LEVEL_TEXT[r.spend_level])}>
                      {r.spend_pct}%
                    </span>
                  </span>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  );
}
