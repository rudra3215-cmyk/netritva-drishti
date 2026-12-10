import Link from "next/link";
import { Download, Gauge } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { SampleChip } from "@/components/sample-chip";
import { currentCampaign } from "@/lib/current-campaign";
import { currentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { addDays, istDate } from "@/lib/dates";
import { expensesFor, scorecardRows } from "@/lib/queries/ops";
import { formatInr } from "@/lib/rules/spend";
import { scorecardView } from "@/lib/scorecard";
import { ScorecardTable } from "./scorecard-table";
import { ExpenseForm } from "./expense-form";

export const dynamic = "force-dynamic";

export default async function ScorecardPage({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const c = await currentCampaign();
  const user = await currentUser();
  const today = istDate();
  const { to: asked } = await searchParams;
  const to = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= today ? asked : today;
  const from = addDays(to, -6);
  const [raw, recent] = await Promise.all([scorecardRows(c.id, from, to), expensesFor(c.id)]);
  const rows = scorecardView(raw, c.spend_limit_inr, c.film_target_per_seat);
  const canSpend = !!user && can(user.role, "expense.enter");

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Scorecard · {c.state}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">The week, seat by seat</h1>
          <p className="max-w-3xl text-sm text-muted">
            {from} to {to}. Briefs sent and lines checked this week, tasks done, screen plays with proof, cleared films (own plus party-wide) and spend
            booked so far against the {formatInr(c.spend_limit_inr)} limit. <SampleChip />
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Link className="rounded border border-line px-2 py-1" href={`/scorecard?to=${addDays(to, -7)}`}>
            Previous week
          </Link>
          {to < today && (
            <Link className="rounded border border-line px-2 py-1" href={`/scorecard?to=${addDays(to, 7) > today ? today : addDays(to, 7)}`}>
              Next week
            </Link>
          )}
          <a href={`/api/scorecard?to=${to}`} className="inline-flex items-center gap-1 rounded bg-brand px-3 py-1.5 font-semibold text-white" download>
            <Download className="size-4" /> Export CSV
          </a>
        </div>
      </section>

      <Card>
        {rows.length === 0 ? (
          <EmptyState icon={Gauge} title="No live seats yet" hint="The scorecard fills in once seats go live." />
        ) : (
          <ScorecardTable rows={rows} filmTarget={c.film_target_per_seat} />
        )}
      </Card>

      <section className="grid gap-4 lg:grid-cols-[1fr_1.2fr]" aria-label="Expenses">
        {canSpend && (
          <Card className="p-4">
            <h2 className="mb-1 text-sm font-bold uppercase tracking-widest text-muted">Book an expense</h2>
            <p className="mb-3 text-xs text-muted">Every cost goes to one candidate seat. Party-wide costs are split and booked seat by seat.</p>
            <ExpenseForm seats={raw.map((s) => ({ id: s.id, label: `${s.number} ${s.name}` }))} today={today} />
          </Card>
        )}
        <Card className={`overflow-x-auto ${canSpend ? "" : "lg:col-span-2"}`}>
          <h2 className="px-3 pt-3 text-sm font-bold uppercase tracking-widest text-muted">Latest expenses</h2>
          <table className="w-full text-sm" aria-label="Latest expenses">
            <thead className="text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-3 py-2 text-left">Date</th>
                <th className="px-3 py-2 text-left">Seat</th>
                <th className="px-3 py-2 text-left">Item</th>
                <th className="px-3 py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {recent.map((e) => (
                <tr key={e.id}>
                  <td className="px-3 py-1.5 text-muted">{e.spent_on}</td>
                  <td className="px-3 py-1.5">
                    {e.seat_number} {e.seat_name}
                  </td>
                  <td className="px-3 py-1.5">
                    {e.item} <span className="text-muted">· {e.vendor}</span>
                  </td>
                  <td className="tabular px-3 py-1.5 text-right">{formatInr(e.amount_inr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>
    </div>
  );
}
