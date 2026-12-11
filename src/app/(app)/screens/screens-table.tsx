"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { Input, Select } from "@/components/ui-premium/input";
import { StatusPill } from "@/components/ui-premium/status-pill";
import { Table, THead, Th, Td, Tr, TableEmpty } from "@/components/ui-premium/table";
import { cn } from "@/lib/utils";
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
      .filter(
        (r) =>
          !q ||
          `${r.label} ${r.vendor} ${r.seat_name ?? ""} ${r.seat_number ?? ""}`
            .toLowerCase()
            .includes(q.toLowerCase()),
      )
      .sort((a, b) => (val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : 0) * sort.dir);
  }, [rows, q, status, size, sort]);
  const th = (key: Key, label: string, numeric = false) => {
    const on = sort.key === key;
    const Icon = !on ? ArrowUpDown : sort.dir === 1 ? ArrowUp : ArrowDown;
    return (
      <Th numeric={numeric} aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
        <button
          className={cn(
            "inline-flex items-center gap-1 font-semibold transition-colors hover:text-fg",
            on && "text-fg",
          )}
          onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))}
        >
          {label} <Icon className={cn("size-3", !on && "opacity-50")} strokeWidth={1.75} aria-hidden />
        </button>
      </Th>
    );
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
        <div className="relative w-64">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-fg-3"
            strokeWidth={1.75}
            aria-hidden
          />
          <Input
            aria-label="Search screens"
            placeholder="Search place, vendor, seat"
            className="pl-8"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select
          aria-label="Status"
          wrapperClassName="w-44"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="dark">Dark</option>
          <option value="maintenance">Maintenance</option>
        </Select>
        <Select
          aria-label="Size"
          wrapperClassName="w-36"
          value={size}
          onChange={(e) => setSize(e.target.value)}
        >
          <option value="all">All sizes</option>
          <option value="large">Large</option>
          <option value="mid">Mid</option>
          <option value="small">Small</option>
        </Select>
        <span className="tabular ml-auto text-label text-fg-2">{shown.length} screens</span>
      </div>
      <div className="overflow-x-auto">
        <Table aria-label="Screens">
          <THead>
            <tr>
              {th("seat", "Seat")}
              {th("label", "Location")}
              {th("size", "Size")}
              <Th>Vendor</Th>
              {th("status", "Status")}
              {th("plays_today", "Plays today", true)}
              {th("missing_proof", "No proof (3 days)", true)}
            </tr>
          </THead>
          <tbody>
            {shown.length === 0 && <TableEmpty cols={7} title="No screens match" />}
            {shown.map((r) => (
              <Tr key={r.id} data-screen-status={r.status}>
                <Td className="whitespace-nowrap">
                  {r.seat_number ? (
                    <>
                      <span className="tabular font-semibold">{r.seat_number}</span>{" "}
                      <span className="text-fg-2">{r.seat_name}</span>
                    </>
                  ) : (
                    <span className="text-fg-2">Party</span>
                  )}
                </Td>
                <Td>{r.label}</Td>
                <Td className="capitalize text-fg-2">{r.size}</Td>
                <Td className="text-fg-2">{r.vendor}</Td>
                <Td>
                  <StatusPill status={r.status === "active" ? "approved" : "behind"} className="capitalize">
                    {r.status}
                  </StatusPill>
                </Td>
                <Td numeric>{r.plays_today}</Td>
                <Td numeric className={r.missing_proof ? "font-semibold text-amber-fg" : "text-fg-3"}>
                  {r.missing_proof}
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  );
}
