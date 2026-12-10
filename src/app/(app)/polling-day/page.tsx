import Link from "next/link";
import { Vote } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { SampleChip } from "@/components/sample-chip";
import { currentCampaign } from "@/lib/current-campaign";
import { istDate } from "@/lib/dates";
import { boothsInSeats, pollingDate, turnoutRows } from "@/lib/queries/ops";
import { BEHIND_AT, boothTarget, gap, SLOT_SHARE, TURNOUT_SLOTS, turnoutPct, type TurnoutSlot } from "@/lib/rules/turnout";
import { TurnoutChart } from "./turnout-chart";

export const dynamic = "force-dynamic";

export default async function PollingDayPage({ searchParams }: { searchParams: Promise<{ seat?: string }> }) {
  const c = await currentCampaign();
  const date = await pollingDate(c.id);
  const rows = date ? await turnoutRows(c.id, date) : [];
  if (!date || !rows.length)
    return (
      <Card>
        <EmptyState icon={Vote} title="No turnout reports" hint="On polling day, field workers send booth turnout every 2 hours from the field form." />
      </Card>
    );

  // Latest report per booth.
  const slotIdx = (s: string) => TURNOUT_SLOTS.indexOf(s as TurnoutSlot);
  const byBooth = new Map<string, (typeof rows)[number]>();
  for (const r of rows) {
    const cur = byBooth.get(r.booth_id);
    if (!cur || slotIdx(r.slot) > slotIdx(cur.slot)) byBooth.set(r.booth_id, r);
  }
  const latestSlot = TURNOUT_SLOTS[Math.max(...rows.map((r) => slotIdx(r.slot)))]!;
  const seatIds = [...new Set(rows.map((r) => r.seat_id))];
  const allBooths = await boothsInSeats(seatIds);

  // Statewide curve over booths that reported each slot.
  const points = TURNOUT_SLOTS.map((slot) => {
    const at = rows.filter((r) => r.slot === slot && r.electors);
    if (!at.length) return { slot, actual: null, expected: null };
    const electors = at.reduce((a, r) => a + r.electors!, 0);
    const polled = at.reduce((a, r) => a + r.polled, 0);
    const expected = at.reduce((a, r) => a + boothTarget(r.electors!, r.turnout2022 ?? 58, slot), 0);
    return { slot, actual: turnoutPct(polled, electors), expected: turnoutPct(expected, electors) };
  });
  // Where the 2022 pace would end the day, for the expected line's remaining slots.
  const lastActual = [...points].reverse().find((p) => p.actual !== null);
  const finalShare = lastActual?.expected ? lastActual.expected / SLOT_SHARE[lastActual.slot] : null;
  const curve = points.map((p) => ({ ...p, expected: p.expected ?? (finalShare ? Math.round(finalShare * SLOT_SHARE[p.slot] * 10) / 10 : null) }));

  const seatSummaries = seatIds.map((id) => {
    const reps = [...byBooth.values()].filter((r) => r.seat_id === id);
    const first = reps[0]!;
    const total = allBooths.filter((b) => b.seat_id === id).length;
    const atLatest = reps.filter((r) => r.slot === latestSlot);
    // Behind: up to date and under target. Late booths are counted on their own.
    const behind = atLatest.filter((r) => r.electors && (gap({ electors: r.electors, turnout2022: r.turnout2022, slot: r.slot as TurnoutSlot, polled: r.polled }) ?? 0) < BEHIND_AT - 1);
    const electors = atLatest.reduce((a, r) => a + (r.electors ?? 0), 0);
    const polled = atLatest.reduce((a, r) => a + r.polled, 0);
    return { id, number: first.seat_number, name: first.seat_name, total, reported: reps.length, upToDate: atLatest.length, late: total - atLatest.length, behind: behind.length, pct: turnoutPct(polled, electors) };
  });
  const { seat: asked } = await searchParams;
  const sel = seatSummaries.find((s) => s.id === asked) ?? [...seatSummaries].sort((a, b) => b.behind - a.behind)[0]!;
  const selRows = [...byBooth.values()]
    .filter((r) => r.seat_id === sel.id && r.electors)
    .map((r) => {
      const target = boothTarget(r.electors!, r.turnout2022 ?? 58, r.slot as TurnoutSlot);
      const g = gap({ electors: r.electors!, turnout2022: r.turnout2022, slot: r.slot as TurnoutSlot, polled: r.polled });
      return { ...r, target, gap: g, late: r.slot !== latestSlot };
    })
    .filter((r) => r.late || (r.gap !== null && r.gap < BEHIND_AT - 1))
    .sort((a, b) => Number(b.late) - Number(a.late) || (a.gap ?? 0) - (b.gap ?? 0));
  const silent = allBooths.filter((b) => b.seat_id === sel.id && !byBooth.has(b.id)).length;

  return (
    <div className="flex flex-col gap-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Polling day · {c.state}</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Turnout, every 2 hours</h1>
        <p className="max-w-3xl text-sm text-muted">
          Field workers send each booth&apos;s votes polled at 9, 11, 1, 3 and 5. A booth is behind when it is under {Math.round(BEHIND_AT * 100)}% of
          where its 2022 turnout says it should be by that hour. {date !== istDate() ? `Showing ${date}.` : ""}
        </p>
        <p className="mt-1 text-sm text-warn">Rehearsal with sample figures. The real polling day is in 2027. <SampleChip /></p>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Card className="p-4">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-widest text-muted">Statewide, reporting booths</h2>
          <TurnoutChart points={curve} />
        </Card>
        <Card className="overflow-x-auto">
          <table className="w-full text-sm" aria-label="Seats on polling day">
            <thead className="text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-3 py-2 text-left">Seat</th>
                <th className="px-3 py-2 text-right">Turnout at {latestSlot}</th>
                <th className="px-3 py-2 text-right">Reported</th>
                <th className="px-3 py-2 text-right">Late</th>
                <th className="px-3 py-2 text-right">Behind</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {seatSummaries.map((s) => (
                <tr key={s.id} className={s.id === sel.id ? "bg-panel-2" : ""}>
                  <td className="px-3 py-2">
                    <Link href={`/polling-day?seat=${s.id}`} className="font-semibold hover:underline">
                      {s.number} {s.name}
                    </Link>
                  </td>
                  <td className="tabular px-3 py-2 text-right">{s.pct}%</td>
                  <td className="tabular px-3 py-2 text-right">
                    {s.upToDate}/{s.total}
                  </td>
                  <td className="tabular px-3 py-2 text-right text-warn">{s.late}</td>
                  <td className="px-3 py-2 text-right" data-behind-count={s.behind}>{s.behind ? <Badge variant="bad">{s.behind}</Badge> : <Badge variant="ok">0</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <section aria-label={`Booths to chase in ${sel.number} ${sel.name}`} className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">
          {sel.number} {sel.name}: booths to chase
        </h2>
        <p className="text-sm text-muted">
          {selRows.filter((r) => !r.late).length} behind target at {latestSlot}, {selRows.filter((r) => r.late).length} late with their {latestSlot} report,{" "}
          {silent} not reported at all today.
        </p>
        <Card className="max-h-[520px] overflow-auto" tabIndex={0} role="region" aria-label="Booths behind target, scrollable">
          <table className="w-full text-sm" aria-label="Booths behind target">
            <thead className="sticky top-0 bg-panel text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-3 py-2 text-left">Booth</th>
                <th className="px-3 py-2 text-left">Last report</th>
                <th className="px-3 py-2 text-right">Polled</th>
                <th className="px-3 py-2 text-right">Turnout</th>
                <th className="px-3 py-2 text-right">Target by then</th>
                <th className="px-3 py-2 text-right">Gap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {selRows.map((r) => (
                <tr key={r.booth_id} data-behind={!r.late}>
                  <td className="px-3 py-1.5">
                    <span className="font-semibold">{r.booth_number}</span> <span className="text-muted">{r.booth_name}</span>
                  </td>
                  <td className="px-3 py-1.5">{r.late ? <Badge variant="warn">{r.slot}, late</Badge> : r.slot}</td>
                  <td className="tabular px-3 py-1.5 text-right">{r.polled.toLocaleString("en-IN")}</td>
                  <td className="tabular px-3 py-1.5 text-right">{turnoutPct(r.polled, r.electors!)}%</td>
                  <td className="tabular px-3 py-1.5 text-right">{r.target.toLocaleString("en-IN")}</td>
                  <td className={`tabular px-3 py-1.5 text-right ${(r.gap ?? 0) < BEHIND_AT - 1 ? "text-bad" : ""}`}>{r.gap === null ? "n/a" : `${Math.round(r.gap * 100)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>
    </div>
  );
}
