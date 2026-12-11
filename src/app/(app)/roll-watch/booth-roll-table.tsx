"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { Input } from "@/components/ui-premium/input";
import { StatusPill } from "@/components/ui-premium/status-pill";
import { Table, THead, Th, Td, Tr, TableEmpty } from "@/components/ui-premium/table";
import { FLAG_SHARE, rollShare } from "@/lib/rules/roll";
import { cn } from "@/lib/utils";

type Row = {
  booth_id: string;
  number: number;
  name: string;
  electors: number | null;
  form6: number;
  form7: number;
  form8: number;
};
type Key = "number" | "form6" | "form7" | "form8" | "change" | "share";

export { FLAG_SHARE };

export function BoothRollTable({ rows }: { rows: Row[] }) {
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "change", dir: -1 });
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [q, setQ] = useState("");
  const data = useMemo(
    () =>
      rows.map((r) => {
        const change = r.form6 + r.form7 + r.form8;
        const share = rollShare(change, r.electors);
        return { ...r, change, share, flagged: share >= FLAG_SHARE };
      }),
    [rows],
  );
  const shown = useMemo(
    () =>
      data
        .filter(
          (r) =>
            (!flaggedOnly || r.flagged) &&
            (!q || `${r.number} ${r.name}`.toLowerCase().includes(q.toLowerCase())),
        )
        .sort((a, b) => (a[sort.key] - b[sort.key]) * sort.dir),
    [data, flaggedOnly, q, sort],
  );
  const max = Math.max(1, ...data.map((r) => r.change));
  const th = (key: Key, label: string, numeric = true) => {
    const on = sort.key === key;
    const Icon = !on ? ArrowUpDown : sort.dir === 1 ? ArrowUp : ArrowDown;
    return (
      <Th numeric={numeric} aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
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
  const flagged = data.filter((r) => r.flagged).length;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <div className="relative w-60">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-fg-3"
            strokeWidth={1.75}
            aria-hidden
          />
          <Input
            aria-label="Search booths"
            placeholder="Booth number or name"
            className="pl-8"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <label className="inline-flex h-9 items-center gap-2 text-body-sm text-fg-2">
          <input
            type="checkbox"
            className="size-4 accent-[var(--red)]"
            checked={flaggedOnly}
            onChange={(e) => setFlaggedOnly(e.target.checked)}
          />{" "}
          Flagged only ({flagged})
        </label>
        <span className="tabular ml-auto text-label text-fg-2">{shown.length} booths</span>
      </div>
      <div className="max-h-[560px] overflow-auto">
        <Table aria-label="Roll changes by booth">
          <THead>
            <tr>
              {th("number", "Booth", false)}
              {th("form6", "Added")}
              {th("form7", "Deleted")}
              {th("form8", "Corrected")}
              {th("change", "All changes")}
              {th("share", "% of electors")}
            </tr>
          </THead>
          <tbody>
            {shown.length === 0 && <TableEmpty cols={6} title="No booths match" />}
            {shown.map((r) => (
              <Tr key={r.booth_id} data-flagged={r.flagged}>
                <Td>
                  <span className="tabular font-semibold">{r.number}</span>{" "}
                  <span className="text-fg-2">{r.name}</span>
                </Td>
                <Td numeric>+{r.form6}</Td>
                <Td numeric>−{r.form7}</Td>
                <Td numeric className="text-fg-2">
                  {r.form8}
                </Td>
                <Td numeric>
                  <span className="inline-flex items-center justify-end gap-2">
                    <span className="h-1.5 w-24 overflow-hidden bg-surface-3" aria-hidden>
                      <span
                        className={cn("block h-full", r.flagged ? "bg-amber" : "bg-fg-3")}
                        style={{ width: `${(r.change / max) * 100}%` }}
                      />
                    </span>
                    <span className="w-10">{r.change}</span>
                  </span>
                </Td>
                <Td numeric>
                  {r.flagged ? (
                    <StatusPill status="behind">{r.share}%</StatusPill>
                  ) : (
                    <span className="text-fg-2">{r.share}%</span>
                  )}
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  );
}
