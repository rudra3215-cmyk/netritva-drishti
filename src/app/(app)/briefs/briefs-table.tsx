"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { BriefSummary } from "@/lib/queries/briefs";
import { BriefStatusBadge } from "@/components/briefs/status-badge";
import { statusLabel, type BriefStatus } from "@/lib/briefs/rules";
import { cn } from "@/lib/utils";

type Key = "seat" | "status" | "progress" | "unsourced" | "updated";
const ORDER: BriefStatus[] = ["sent_back", "draft", "in_review", "checked", "approved", "sent"];

export function BriefsTable({ rows, dates, date }: { rows: BriefSummary[]; dates: string[]; date: string }) {
  const router = useRouter();
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "seat", dir: 1 });

  const view = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const val = (r: BriefSummary, k: Key): number | string => {
      if (k === "seat") return r.seat_number ?? 0;
      if (k === "status") return ORDER.indexOf(r.status as BriefStatus);
      if (k === "progress") return r.total ? r.checked / r.total : 0;
      if (k === "unsourced") return r.unsourced;
      return new Date(r.updated_at).getTime();
    };
    return rows
      .filter((r) => status === "all" || r.status === status)
      .filter((r) => !needle || (r.seat_name ?? "statewide").toLowerCase().includes(needle) || String(r.seat_number) === needle)
      .sort((a, b) => {
        const av = val(a, sort.key);
        const bv = val(b, sort.key);
        return av === bv ? 0 : (av > bv ? 1 : -1) * sort.dir;
      });
  }, [rows, status, q, sort]);

  const th = (key: Key, label: string, num = false) => (
    <th className={cn("px-4 py-2", num && "text-right")} aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button
        className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-fg"
        onClick={() => setSort((s) => ({ key, dir: s.key === key ? ((-s.dir) as 1 | -1) : 1 }))}
      >
        {label}
        {sort.key === key ? sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : <ArrowUpDown className="size-3 opacity-40" />}
      </button>
    </th>
  );

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 border-b border-line p-4 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Brief date</span>
          <select className="h-9 rounded-md border border-line bg-panel-2 px-2" value={date} onChange={(e) => router.push(`/briefs?date=${e.target.value}`)}>
            {dates.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Status</span>
          <select className="h-9 rounded-md border border-line bg-panel-2 px-2" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All</option>
            {ORDER.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Search</span>
          <input className="h-9 rounded-md border border-line bg-panel-2 px-2" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Seat name or number" />
        </label>
        <span className="ml-auto text-xs text-muted">
          {view.length} of {rows.length} briefs
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-[11px] text-muted">
            <tr>
              {th("seat", "Brief")}
              {th("status", "Status")}
              {th("progress", "Lines checked")}
              {th("unsourced", "No source", true)}
              {th("updated", "Last change")}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {view.map((r) => (
              <tr key={r.id} className="hover:bg-panel-2">
                <td className="px-4 py-2">
                  <Link href={`/briefs/${r.id}`} className="font-semibold hover:underline">
                    {r.seat_number ? `${r.seat_number} ${r.seat_name}` : "Statewide"}
                  </Link>
                  {r.sent_back_note && r.status === "sent_back" && <div className="text-xs text-bad">Sent back: {r.sent_back_note}</div>}
                </td>
                <td className="px-4 py-2">
                  <BriefStatusBadge status={r.status} />
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-24 overflow-hidden rounded bg-line" aria-hidden>
                      <div className="h-full bg-ok" style={{ width: `${r.total ? (100 * r.checked) / r.total : 0}%` }} />
                    </div>
                    <span className="tabular text-xs text-muted">
                      {r.checked}/{r.total}
                    </span>
                  </div>
                </td>
                <td className={cn("tabular px-4 py-2 text-right", r.unsourced ? "font-semibold text-bad" : "text-muted")}>{r.unsourced}</td>
                <td className="tabular px-4 py-2 text-xs text-muted">
                  {new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(r.updated_at))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
