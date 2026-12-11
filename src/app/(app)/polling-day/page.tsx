import Link from "next/link";
import { Card, CardHeader } from "@/components/ui-premium/card";
import { StatusPill } from "@/components/ui-premium/status-pill";
import { Table, THead, Th, Td, Tr } from "@/components/ui-premium/table";
import { Num } from "@/components/ui-premium/num";
import { PageHeader, StatRow, StatTile } from "@/components/page-header";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/empty-state";
import { SampleChip } from "@/components/sample-chip";
import { currentCampaign } from "@/lib/current-campaign";
import { istDate } from "@/lib/dates";
import { boothsInSeats, pollingDate, turnoutRows } from "@/lib/queries/ops";
import {
  BEHIND_AT,
  boothTarget,
  gap,
  SLOT_SHARE,
  TURNOUT_SLOTS,
  turnoutPct,
  type TurnoutSlot,
} from "@/lib/rules/turnout";
import { TurnoutChart } from "./turnout-chart";

export const dynamic = "force-dynamic";

export default async function PollingDayPage({ searchParams }: { searchParams: Promise<{ seat?: string }> }) {
  const c = await currentCampaign();
  const date = await pollingDate(c.id);
  const rows = date ? await turnoutRows(c.id, date) : [];
  if (!date || !rows.length)
    return (
      <Card>
        <EmptyState
          title="No turnout reports"
          hint="On polling day, field workers send booth turnout every 2 hours from the field form."
        />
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
  const curve = points.map((p) => ({
    ...p,
    expected: p.expected ?? (finalShare ? Math.round(finalShare * SLOT_SHARE[p.slot] * 10) / 10 : null),
  }));

  const seatSummaries = seatIds.map((id) => {
    const reps = [...byBooth.values()].filter((r) => r.seat_id === id);
    const first = reps[0]!;
    const total = allBooths.filter((b) => b.seat_id === id).length;
    const atLatest = reps.filter((r) => r.slot === latestSlot);
    // Behind: up to date and under target. Late booths are counted on their own.
    const behind = atLatest.filter(
      (r) =>
        r.electors &&
        (gap({
          electors: r.electors,
          turnout2022: r.turnout2022,
          slot: r.slot as TurnoutSlot,
          polled: r.polled,
        }) ?? 0) <
          BEHIND_AT - 1,
    );
    const electors = atLatest.reduce((a, r) => a + (r.electors ?? 0), 0);
    const polled = atLatest.reduce((a, r) => a + r.polled, 0);
    return {
      id,
      number: first.seat_number,
      name: first.seat_name,
      total,
      reported: reps.length,
      upToDate: atLatest.length,
      late: total - atLatest.length,
      behind: behind.length,
      pct: turnoutPct(polled, electors),
    };
  });
  const { seat: asked } = await searchParams;
  const sel =
    seatSummaries.find((s) => s.id === asked) ?? [...seatSummaries].sort((a, b) => b.behind - a.behind)[0]!;
  const selRows = [...byBooth.values()]
    .filter((r) => r.seat_id === sel.id && r.electors)
    .map((r) => {
      const target = boothTarget(r.electors!, r.turnout2022 ?? 58, r.slot as TurnoutSlot);
      const g = gap({
        electors: r.electors!,
        turnout2022: r.turnout2022,
        slot: r.slot as TurnoutSlot,
        polled: r.polled,
      });
      return { ...r, target, gap: g, late: r.slot !== latestSlot };
    })
    .filter((r) => r.late || (r.gap !== null && r.gap < BEHIND_AT - 1))
    .sort((a, b) => Number(b.late) - Number(a.late) || (a.gap ?? 0) - (b.gap ?? 0));
  const silent = allBooths.filter((b) => b.seat_id === sel.id && !byBooth.has(b.id)).length;

  const now = [...curve].reverse().find((p) => p.actual !== null);
  const totals = seatSummaries.reduce(
    (a, s) => ({
      upToDate: a.upToDate + s.upToDate,
      total: a.total + s.total,
      behind: a.behind + s.behind,
      late: a.late + s.late,
    }),
    {
      upToDate: 0,
      total: 0,
      behind: 0,
      late: 0,
    },
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={`Polling day · ${c.state}`} title="Turnout, every 2 hours">
        <p>
          Field workers send each booth&apos;s votes polled at 9, 11, 1, 3 and 5. A booth is behind when it is
          under {Math.round(BEHIND_AT * 100)}% of where its 2022 turnout says it should be by that hour.{" "}
          {date !== istDate() ? `Showing ${date}.` : ""}
        </p>
        <p className="mt-1 text-amber-fg">
          Rehearsal with sample figures. The real polling day is in 2027. <SampleChip />
        </p>
      </PageHeader>

      <StatRow label="Polling day at a glance">
        <StatTile label={`Turnout at ${now?.slot ?? latestSlot}`} hint="Reporting booths">
          <Num value={now?.actual ?? 0} />%
        </StatTile>
        <StatTile label="2022 pace by then" hint="Same booths">
          {now?.expected ?? "n/a"}
          {now?.expected != null && "%"}
        </StatTile>
        <StatTile label={`Booths up to date at ${latestSlot}`}>
          <Num value={totals.upToDate} />
          <span className="text-heading text-fg-3"> / {totals.total.toLocaleString("en-IN")}</span>
        </StatTile>
        <StatTile
          label="Booths behind target"
          tone={totals.behind ? "amber" : undefined}
          hint={`${totals.late.toLocaleString("en-IN")} late with a report`}
        >
          <Num value={totals.behind} />
        </StatTile>
      </StatRow>

      <Card className="[animation-delay:80ms]">
        <CardHeader label="Statewide, reporting booths" />
        <div className="px-5 pb-5">
          <TurnoutChart points={curve} />
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[2fr_3fr]">
        <Card className="self-start overflow-hidden">
          <CardHeader label="Seats" />
          <div className="mt-2 overflow-x-auto">
            <Table aria-label="Seats on polling day">
              <THead>
                <tr>
                  <Th>Seat</Th>
                  <Th numeric>At {latestSlot}</Th>
                  <Th numeric>Reported</Th>
                  <Th numeric>Late</Th>
                  <Th numeric>Behind</Th>
                </tr>
              </THead>
              <tbody>
                {seatSummaries.map((s) => (
                  <Tr key={s.id} selected={s.id === sel.id}>
                    <Td>
                      <Link
                        href={`/polling-day?seat=${s.id}`}
                        className="font-semibold underline-offset-4 hover:underline"
                        aria-current={s.id === sel.id ? "true" : undefined}
                      >
                        {s.number} {s.name}
                      </Link>
                    </Td>
                    <Td numeric>{s.pct}%</Td>
                    <Td numeric className="text-fg-2">
                      {s.upToDate}/{s.total}
                    </Td>
                    <Td numeric className={s.late ? "text-amber-fg" : "text-fg-3"}>
                      {s.late}
                    </Td>
                    <Td numeric data-behind-count={s.behind}>
                      {s.behind ? (
                        <StatusPill status="behind">{s.behind}</StatusPill>
                      ) : (
                        <span className="text-fg-3">0</span>
                      )}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Card>

        <section aria-label={`Booths to chase in ${sel.number} ${sel.name}`} className="flex flex-col gap-3">
          <div>
            <h2 className="font-display text-heading text-fg">
              {sel.number} {sel.name}: booths to chase
            </h2>
            <p className="mt-1 text-body-sm text-fg-2">
              {selRows.filter((r) => !r.late).length} behind target at {latestSlot},{" "}
              {selRows.filter((r) => r.late).length} late with their {latestSlot} report, {silent} not
              reported at all today. Most behind first.
            </p>
          </div>
          <Card
            className="max-h-[560px] overflow-auto"
            tabIndex={0}
            role="region"
            aria-label="Booths behind target, scrollable"
          >
            <Table aria-label="Booths behind target">
              <THead>
                <tr>
                  <Th>Booth</Th>
                  <Th>Last report</Th>
                  <Th numeric>Polled</Th>
                  <Th numeric>Turnout</Th>
                  <Th numeric>Target by then</Th>
                  <Th numeric>Gap</Th>
                </tr>
              </THead>
              <tbody>
                {selRows.map((r) => (
                  <Tr key={r.booth_id} data-behind={!r.late}>
                    <Td>
                      <span className="tabular font-semibold">{r.booth_number}</span>{" "}
                      <span className="text-fg-2">{r.booth_name}</span>
                    </Td>
                    <Td>
                      {r.late ? (
                        <StatusPill status="behind">{r.slot}, late</StatusPill>
                      ) : (
                        <span className="text-fg-2">{r.slot}</span>
                      )}
                    </Td>
                    <Td numeric>{r.polled.toLocaleString("en-IN")}</Td>
                    <Td numeric>{turnoutPct(r.polled, r.electors!)}%</Td>
                    <Td numeric className="text-fg-2">
                      {r.target.toLocaleString("en-IN")}
                    </Td>
                    <Td
                      numeric
                      className={cn((r.gap ?? 0) < BEHIND_AT - 1 ? "font-semibold text-accent" : "text-fg-2")}
                    >
                      {r.gap === null ? "n/a" : `${Math.round(r.gap * 100)}%`}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </section>
      </div>
    </div>
  );
}
