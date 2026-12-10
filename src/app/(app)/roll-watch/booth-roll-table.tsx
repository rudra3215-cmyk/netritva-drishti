"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type Row = { booth_id: string; number: number; name: string; electors: number | null; form6: number; form7: number; form8: number };
type Key = "number" | "form6" | "form7" | "form8" | "change" | "share";

export const FLAG_SHARE = 3; // percent of electors

export function BoothRollTable({ rows }: { rows: Row[] }) {
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "change", dir: -1 });
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [q, setQ] = useState("");
  const data = useMemo(
    () =>
      rows.map((r) => {
        const change = r.form6 + r.form7 + r.form8;
        const share = r.electors ? Math.round((change / r.electors) * 1000) / 10 : 0;
        return { ...r, change, share, flagged: share >= FLAG_SHARE };
      }),
    [rows],
  );
  const shown = useMemo(
    () =>
      data
        .filter((r) => (!flaggedOnly || r.flagged) && (!q || `${r.number} ${r.name}`.toLowerCase().includes(q.toLowerCase())))
        .sort((a, b) => (a[sort.key] - b[sort.key]) * sort.dir),
    [data, flaggedOnly, q, sort],
  );
  const max = Math.max(1, ...data.map((r) => r.change));
  const th = (key: Key, label: string) => (
    <th className="px-3 py-2 text-right" aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button className="inline-flex items-center gap-1 font-semibold" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 }))}>
        {label} <ArrowDownUp className="size-3 opacity-50" />
      </button>
    </th>
  );
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-3 text-sm">
        <input aria-label="Search booths" placeholder="Booth number or name" className="w-52 rounded-md border border-line bg-bg px-2 py-1" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="inline-flex items-center gap-1.5">
          <input type="checkbox" checked={flaggedOnly} onChange={(e) => setFlaggedOnly(e.target.checked)} /> Flagged only ({data.filter((r) => r.flagged).length})
        </label>
        <span className="ml-auto text-muted">{shown.length} booths</span>
      </div>
      <div className="max-h-[560px] overflow-auto">
        <table className="w-full text-sm" aria-label="Roll changes by booth">
          <thead className="sticky top-0 bg-panel text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-3 py-2 text-left">
                <button className="inline-flex items-center gap-1 font-semibold" onClick={() => setSort((s) => ({ key: "number", dir: s.key === "number" ? (s.dir === 1 ? -1 : 1) : 1 }))}>
                  Booth <ArrowDownUp className="size-3 opacity-50" />
                </button>
              </th>
              {th("form6", "Added")}
              {th("form7", "Deleted")}
              {th("form8", "Corrected")}
              {th("change", "All changes")}
              {th("share", "% of electors")}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((r) => (
              <tr key={r.booth_id} data-flagged={r.flagged}>
                <td className="px-3 py-1.5">
                  <span className="font-semibold">{r.number}</span> <span className="text-muted">{r.name}</span>
                </td>
                <td className="tabular px-3 py-1.5 text-right text-ok">+{r.form6}</td>
                <td className="tabular px-3 py-1.5 text-right text-bad">−{r.form7}</td>
                <td className="tabular px-3 py-1.5 text-right">{r.form8}</td>
                <td className="px-3 py-1.5">
                  <div className="flex items-center justify-end gap-2">
                    <div className="h-1.5 w-24 overflow-hidden rounded bg-panel-2" aria-hidden>
                      <div className="h-full bg-gold" style={{ width: `${(r.change / max) * 100}%` }} />
                    </div>
                    <span className="tabular w-10 text-right">{r.change}</span>
                  </div>
                </td>
                <td className="tabular px-3 py-1.5 text-right">{r.flagged ? <Badge variant="warn">{r.share}%</Badge> : `${r.share}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
