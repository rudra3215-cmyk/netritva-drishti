"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import type { SeatListRow } from "@/lib/queries/seat";
import { Input, Label, Select } from "@/components/ui-premium/input";
import { Table, TableEmpty, Td, Th, THead, Tr } from "@/components/ui-premium/table";
import { StatusPill } from "@/components/ui-premium/status-pill";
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

export function SeatsTable({
  rows,
  waves,
  regionsLabel,
}: {
  rows: SeatListRow[];
  waves: { id: number; name: string }[];
  regionsLabel: string;
}) {
  const [q, setQ] = useState("");
  const [wave, setWave] = useState("all");
  const [status, setStatus] = useState("all");
  const [region, setRegion] = useState("all");
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "number", dir: 1 });
  const regions = useMemo(() => [...new Set(rows.map((r) => r.region))].sort(), [rows]);

  const view = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows
      .filter(
        (r) =>
          !needle ||
          r.name.toLowerCase().includes(needle) ||
          r.district.toLowerCase().includes(needle) ||
          String(r.number) === needle,
      )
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

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="seat-search">Search</Label>
          <div className="relative w-64">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-fg-3"
              strokeWidth={1.75}
              aria-hidden
            />
            <Input
              id="seat-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Seat, district or number"
              className="pl-8"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="seat-wave">Wave</Label>
          <Select
            id="seat-wave"
            wrapperClassName="w-52"
            value={wave}
            onChange={(e) => setWave(e.target.value)}
          >
            <option value="all">All waves</option>
            {waves.map((w) => (
              <option key={w.id} value={w.id}>
                {w.id} · {w.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="seat-status">Status</Label>
          <Select
            id="seat-status"
            wrapperClassName="w-40"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All</option>
            <option value="live">Live</option>
            <option value="planned">Not live yet</option>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="seat-region">{regionsLabel}</Label>
          <Select
            id="seat-region"
            wrapperClassName="w-44"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
          >
            <option value="all">All</option>
            {regions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </Select>
        </div>
        <p className="tabular ml-auto pb-2 text-label text-fg-2" aria-live="polite">
          {view.length} of {rows.length} seats
        </p>
      </div>
      <div className="max-h-[70vh] overflow-auto">
        <Table aria-label="Seats">
          <THead>
            <tr>
              {COLS.map((col) => {
                const active = sort.key === col.key;
                const Icon = active ? (sort.dir === 1 ? ArrowUp : ArrowDown) : ArrowUpDown;
                return (
                  <Th
                    key={col.key}
                    numeric={col.num}
                    aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
                  >
                    <button
                      onClick={() => setSort({ key: col.key, dir: active ? (sort.dir === 1 ? -1 : 1) : 1 })}
                      className={cn(
                        "inline-flex items-center gap-1 font-semibold transition-colors hover:text-fg",
                        active && "text-fg",
                      )}
                    >
                      {col.label}{" "}
                      <Icon
                        className={cn("size-3", !active && "opacity-50")}
                        strokeWidth={1.75}
                        aria-hidden
                      />
                    </button>
                  </Th>
                );
              })}
            </tr>
          </THead>
          <tbody>
            {view.length === 0 && <TableEmpty cols={COLS.length} title="No seats match these filters." />}
            {view.map((r) => (
              <Tr key={r.id}>
                <Td numeric className="text-fg-3">
                  {r.number}
                </Td>
                <Td>
                  <Link
                    href={`/seats/${r.number}`}
                    className="font-medium text-fg transition-colors hover:text-accent"
                  >
                    {r.name}
                  </Link>
                </Td>
                <Td className="text-fg-2">{r.district}</Td>
                <Td className="text-fg-2">{r.region}</Td>
                <Td className="text-fg-2">{r.reserved === "GEN" ? "None" : r.reserved}</Td>
                <Td numeric>{r.wave}</Td>
                <Td>
                  {r.status === "live" ? (
                    <StatusPill status="live" />
                  ) : (
                    <StatusPill status="draft">Not live</StatusPill>
                  )}
                </Td>
                <Td numeric>{r.electors?.toLocaleString("en-IN")}</Td>
                <Td
                  numeric
                  className={r.margin === null ? "text-fg-3" : r.margin > 0 ? "text-gold-fg" : "text-accent"}
                >
                  {r.margin === null ? "·" : `${r.margin > 0 ? "+" : ""}${r.margin.toLocaleString("en-IN")}`}
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  );
}
