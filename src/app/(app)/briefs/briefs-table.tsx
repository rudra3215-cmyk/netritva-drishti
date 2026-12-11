"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { Input, Label, Select } from "@/components/ui-premium/input";
import { Table, TableEmpty, Td, Th, THead, Tr } from "@/components/ui-premium/table";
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
      .filter(
        (r) =>
          !needle ||
          (r.seat_name ?? "statewide").toLowerCase().includes(needle) ||
          String(r.seat_number) === needle,
      )
      .sort((a, b) => {
        const av = val(a, sort.key);
        const bv = val(b, sort.key);
        return av === bv ? 0 : (av > bv ? 1 : -1) * sort.dir;
      });
  }, [rows, status, q, sort]);

  const th = (key: Key, label: string, num = false) => {
    const on = sort.key === key;
    const Icon = !on ? ArrowUpDown : sort.dir === 1 ? ArrowUp : ArrowDown;
    return (
      <Th numeric={num} aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
        <button
          className={cn(
            "inline-flex items-center gap-1 font-semibold transition-colors hover:text-fg",
            on && "text-fg",
          )}
          onClick={() => setSort((s) => ({ key, dir: s.key === key ? (-s.dir as 1 | -1) : 1 }))}
        >
          {label} <Icon className={cn("size-3", !on && "opacity-50")} strokeWidth={1.75} aria-hidden />
        </button>
      </Th>
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="brief-date">Brief date</Label>
          <Select
            id="brief-date"
            wrapperClassName="w-40"
            value={date}
            onChange={(e) => router.push(`/briefs?date=${e.target.value}`)}
          >
            {dates.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="brief-status">Status</Label>
          <Select
            id="brief-status"
            wrapperClassName="w-44"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All</option>
            {ORDER.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="brief-search">Search</Label>
          <div className="relative w-56">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-fg-3"
              strokeWidth={1.75}
              aria-hidden
            />
            <Input
              id="brief-search"
              className="pl-8"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Seat name or number"
            />
          </div>
        </div>
        <span className="tabular ml-auto pb-2 text-label text-fg-2">
          {view.length} of {rows.length} briefs
        </span>
      </div>
      <div className="overflow-x-auto">
        <Table aria-label="Morning briefs">
          <THead>
            <tr>
              {th("seat", "Brief")}
              {th("status", "Status")}
              {th("progress", "Lines checked")}
              {th("unsourced", "No source", true)}
              {th("updated", "Last change")}
            </tr>
          </THead>
          <tbody>
            {view.length === 0 && <TableEmpty cols={5} title="No briefs match these filters." />}
            {view.map((r) => (
              <Tr key={r.id}>
                <Td>
                  <Link
                    href={`/briefs/${r.id}`}
                    className="font-medium text-fg transition-colors hover:text-accent"
                  >
                    {r.seat_number ? `${r.seat_number} ${r.seat_name}` : "Statewide"}
                  </Link>
                  {r.sent_back_note && r.status === "sent_back" && (
                    <div className="text-label font-normal text-accent">Sent back: {r.sent_back_note}</div>
                  )}
                </Td>
                <Td>
                  <BriefStatusBadge status={r.status} />
                </Td>
                <Td>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-24 overflow-hidden bg-surface-3" aria-hidden>
                      <div
                        className="h-full bg-gold"
                        style={{ width: `${r.total ? (100 * r.checked) / r.total : 0}%` }}
                      />
                    </div>
                    <span className="tabular text-label font-normal text-fg-2">
                      {r.checked}/{r.total}
                    </span>
                  </div>
                </Td>
                <Td numeric className={r.unsourced ? "font-semibold text-accent" : "text-fg-3"}>
                  {r.unsourced}
                </Td>
                <Td className="tabular text-label font-normal text-fg-2">
                  {new Intl.DateTimeFormat("en-IN", {
                    timeZone: "Asia/Kolkata",
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                  }).format(new Date(r.updated_at))}
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  );
}
