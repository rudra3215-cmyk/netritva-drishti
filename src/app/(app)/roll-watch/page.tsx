import Link from "next/link";
import { Card, CardHeader } from "@/components/ui-premium/card";
import { Table, THead, Th, Td, Tr } from "@/components/ui-premium/table";
import { Num } from "@/components/ui-premium/num";
import { PageHeader, StatRow, StatTile } from "@/components/page-header";
import { FLAG_SHARE, rollShare } from "@/lib/rules/roll";
import { RollChart } from "./roll-chart";
import { EmptyState } from "@/components/empty-state";
import { SampleChip } from "@/components/sample-chip";
import { currentCampaign } from "@/lib/current-campaign";
import { rollByBooth, rollBySeat } from "@/lib/queries/ops";
import { BoothRollTable } from "./booth-roll-table";

export const dynamic = "force-dynamic";

const fmt = (n: number) => n.toLocaleString("en-IN");

export default async function RollWatchPage({ searchParams }: { searchParams: Promise<{ seat?: string }> }) {
  const c = await currentCampaign();
  const rows = await rollBySeat(c.id);
  const seatsMap = new Map<
    string,
    { id: string; number: number; name: string; electors: number | null; periods: typeof rows }
  >();
  for (const r of rows) {
    const s = seatsMap.get(r.seat_id) ?? {
      id: r.seat_id,
      number: r.number,
      name: r.name,
      electors: r.electors,
      periods: [],
    };
    s.periods.push(r);
    seatsMap.set(r.seat_id, s);
  }
  const seatList = [...seatsMap.values()];
  const { seat: asked } = await searchParams;
  const selected = seatList.find((s) => s.id === asked) ?? seatList[0];
  const latest = selected?.periods[0];
  const booths = selected && latest ? await rollByBooth(selected.id, latest.period_end) : [];

  const flagged = booths.filter(
    (b) => rollShare(b.form6 + b.form7 + b.form8, b.electors) >= FLAG_SHARE,
  ).length;
  const net = latest ? latest.form6 - latest.form7 : 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={`Roll watch · ${c.state}`} title="Voter roll changes, booth by booth">
        Counts of Form 6 (new names), Form 7 (deletions) and Form 8 (corrections) for each booth and period,
        from the public roll revision figures. Aggregates only: this screen never holds a voter&apos;s name or
        details. <SampleChip />
      </PageHeader>

      {!selected || !latest ? (
        <Card>
          <EmptyState
            title="No roll figures yet"
            hint="Roll revision counts appear when they are loaded for a seat."
          />
        </Card>
      ) : (
        <>
          <StatRow label={`Latest period in ${selected.number} ${selected.name}`}>
            <StatTile label="Names added" hint={`${latest.period_start} to ${latest.period_end}`}>
              +<Num value={latest.form6} />
            </StatTile>
            <StatTile label="Names deleted">
              −<Num value={latest.form7} />
            </StatTile>
            <StatTile label="Net change" hint={`${fmt(latest.form8)} corrected`}>
              {net >= 0 ? "+" : "−"}
              <Num value={Math.abs(net)} />
            </StatTile>
            <StatTile
              label={`Booths flagged (${FLAG_SHARE}% or more)`}
              tone={flagged ? "amber" : undefined}
              hint={`of ${fmt(booths.length)} booths`}
            >
              <Num value={flagged} />
            </StatTile>
          </StatRow>

          <Card className="[animation-delay:80ms]">
            <CardHeader label={`${selected.number} ${selected.name} · changes by period`} />
            <div className="px-5 pb-5">
              <RollChart periods={selected.periods} seat={`${selected.number} ${selected.name}`} />
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader label="All seats" />
            <div className="mt-2 overflow-x-auto">
              <Table aria-label="Roll changes by seat">
                <THead>
                  <tr>
                    <Th>Seat</Th>
                    <Th>Period</Th>
                    <Th numeric>Form 6 added</Th>
                    <Th numeric>Form 7 deleted</Th>
                    <Th numeric>Form 8 corrected</Th>
                    <Th numeric>Net</Th>
                    <Th numeric>Booths</Th>
                  </tr>
                </THead>
                <tbody>
                  {seatList.flatMap((s) =>
                    s.periods.map((p, i) => (
                      <Tr key={`${s.id}-${p.period_end}`} selected={s.id === selected.id && i === 0}>
                        <Td className="whitespace-nowrap">
                          {i === 0 && (
                            <Link
                              href={`/roll-watch?seat=${s.id}`}
                              className="font-semibold underline-offset-4 hover:underline"
                              aria-current={s.id === selected.id ? "true" : undefined}
                            >
                              {s.number} {s.name}
                            </Link>
                          )}
                        </Td>
                        <Td className="tabular whitespace-nowrap text-fg-2">
                          {p.period_start} to {p.period_end}
                        </Td>
                        <Td numeric>+{fmt(p.form6)}</Td>
                        <Td numeric>−{fmt(p.form7)}</Td>
                        <Td numeric className="text-fg-2">
                          {fmt(p.form8)}
                        </Td>
                        <Td numeric className="font-semibold">
                          {p.form6 - p.form7 >= 0 ? "+" : "−"}
                          {fmt(Math.abs(p.form6 - p.form7))}
                        </Td>
                        <Td numeric className="text-fg-2">
                          {p.booths}
                        </Td>
                      </Tr>
                    )),
                  )}
                </tbody>
              </Table>
            </div>
          </Card>

          <section
            aria-label={`Booths in ${selected.number} ${selected.name}`}
            className="flex flex-col gap-3"
          >
            <div>
              <h2 className="font-display text-heading text-fg">
                {selected.number} {selected.name}: booths that changed most
              </h2>
              <p className="mt-1 max-w-3xl text-body-sm text-fg-2">
                Period {latest.period_start} to {latest.period_end}. A booth is flagged when its changes reach{" "}
                {FLAG_SHARE}% of its electors: worth a check by the booth committee and, if needed, a claim or
                objection through the proper form.
              </p>
            </div>
            <Card className="overflow-hidden">
              <BoothRollTable rows={booths} />
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
