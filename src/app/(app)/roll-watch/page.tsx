import Link from "next/link";
import { ListChecks } from "lucide-react";
import { Card } from "@/components/ui/card";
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
  const seatsMap = new Map<string, { id: string; number: number; name: string; electors: number | null; periods: typeof rows }>();
  for (const r of rows) {
    const s = seatsMap.get(r.seat_id) ?? { id: r.seat_id, number: r.number, name: r.name, electors: r.electors, periods: [] };
    s.periods.push(r);
    seatsMap.set(r.seat_id, s);
  }
  const seatList = [...seatsMap.values()];
  const { seat: asked } = await searchParams;
  const selected = seatList.find((s) => s.id === asked) ?? seatList[0];
  const latest = selected?.periods[0];
  const booths = selected && latest ? await rollByBooth(selected.id, latest.period_end) : [];

  return (
    <div className="flex flex-col gap-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Roll watch · {c.state}</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Voter roll changes, booth by booth</h1>
        <p className="max-w-3xl text-sm text-muted">
          Counts of Form 6 (new names), Form 7 (deletions) and Form 8 (corrections) for each booth and period, from the public roll revision
          figures. Aggregates only: this screen never holds a voter&apos;s name or details. <SampleChip />
        </p>
      </section>

      {!selected || !latest ? (
        <Card>
          <EmptyState icon={ListChecks} title="No roll figures yet" hint="Roll revision counts appear when they are loaded for a seat." />
        </Card>
      ) : (
        <>
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm" aria-label="Roll changes by seat">
              <thead className="text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-3 py-2">Seat</th>
                  <th className="px-3 py-2">Period</th>
                  <th className="px-3 py-2 text-right">Form 6 added</th>
                  <th className="px-3 py-2 text-right">Form 7 deleted</th>
                  <th className="px-3 py-2 text-right">Form 8 corrected</th>
                  <th className="px-3 py-2 text-right">Net</th>
                  <th className="px-3 py-2 text-right">Booths</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {seatList.flatMap((s) =>
                  s.periods.map((p, i) => (
                    <tr key={`${s.id}-${p.period_end}`} className={s.id === selected.id ? "bg-panel-2" : ""}>
                      <td className="px-3 py-2">
                        {i === 0 && (
                          <Link href={`/roll-watch?seat=${s.id}`} className="font-semibold underline-offset-2 hover:underline">
                            {s.number} {s.name}
                          </Link>
                        )}
                      </td>
                      <td className="px-3 py-2 text-muted">
                        {p.period_start} to {p.period_end}
                      </td>
                      <td className="tabular px-3 py-2 text-right text-ok">+{fmt(p.form6)}</td>
                      <td className="tabular px-3 py-2 text-right text-bad">−{fmt(p.form7)}</td>
                      <td className="tabular px-3 py-2 text-right">{fmt(p.form8)}</td>
                      <td className="tabular px-3 py-2 text-right font-semibold">
                        {p.form6 - p.form7 >= 0 ? "+" : "−"}
                        {fmt(Math.abs(p.form6 - p.form7))}
                      </td>
                      <td className="tabular px-3 py-2 text-right">{p.booths}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </Card>

          <section aria-label={`Booths in ${selected.number} ${selected.name}`} className="flex flex-col gap-2">
            <h2 className="text-lg font-bold">
              {selected.number} {selected.name}: booths that changed most
            </h2>
            <p className="text-sm text-muted">
              Period {latest.period_start} to {latest.period_end}. A booth is flagged when its changes reach 3% of its electors: worth a check by the
              booth committee and, if needed, a claim or objection through the proper form.
            </p>
            <Card>
              <BoothRollTable rows={booths} />
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
