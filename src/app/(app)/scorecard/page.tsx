import Link from "next/link";
import { Download } from "lucide-react";
import { Card, CardHeader } from "@/components/ui-premium/card";
import { Button } from "@/components/ui-premium/button";
import { Table, THead, Th, Td, Tr } from "@/components/ui-premium/table";
import { Num } from "@/components/ui-premium/num";
import { PageHeader, StatRow, StatTile } from "@/components/page-header";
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

  const sum = (k: "briefs_sent" | "tasks_done" | "tasks_total") => rows.reduce((a, r) => a + r[k], 0);
  const tasksPct = sum("tasks_total") ? Math.round((sum("tasks_done") / sum("tasks_total")) * 100) : null;
  const nearLimit = rows.filter((r) => r.spend_level === "near" || r.spend_level === "over").length;
  const filmsShort = rows.filter((r) => r.films_short).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Scorecard · ${c.state}`}
        title="The week, seat by seat"
        actions={
          <>
            <Button asChild>
              <Link href={`/scorecard?to=${addDays(to, -7)}`}>Previous week</Link>
            </Button>
            {to < today && (
              <Button asChild>
                <Link href={`/scorecard?to=${addDays(to, 7) > today ? today : addDays(to, 7)}`}>
                  Next week
                </Link>
              </Button>
            )}
            <Button asChild variant="primary">
              <a href={`/api/scorecard?to=${to}`} download>
                <Download /> Export CSV
              </a>
            </Button>
          </>
        }
      >
        {from} to {to}. Briefs sent and lines checked this week, tasks done, screen plays with proof, cleared
        films (own plus party-wide) and spend booked so far against the {formatInr(c.spend_limit_inr)} limit.{" "}
        <SampleChip />
      </PageHeader>

      <StatRow label="The week at a glance">
        <StatTile label="Live seats">
          <Num value={rows.length} />
        </StatTile>
        <StatTile label="Briefs sent this week">
          <Num value={sum("briefs_sent")} />
        </StatTile>
        <StatTile label="Tasks done" hint={`${sum("tasks_done")} of ${sum("tasks_total")}`}>
          {tasksPct === null ? (
            "n/a"
          ) : (
            <>
              <Num value={tasksPct} />%
            </>
          )}
        </StatTile>
        <StatTile
          label="Spend at 80% or more"
          tone={nearLimit ? "amber" : undefined}
          hint={`${filmsShort} seats short of cleared films`}
        >
          <Num value={nearLimit} />
        </StatTile>
      </StatRow>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState title="No live seats yet" hint="The scorecard fills in once seats go live." />
        ) : (
          <ScorecardTable rows={rows} filmTarget={c.film_target_per_seat} />
        )}
      </Card>

      <section className="grid gap-6 lg:grid-cols-[1fr_1.4fr]" aria-label="Expenses">
        {canSpend && (
          <Card className="self-start">
            <CardHeader label="Book an expense" />
            <div className="px-5 pb-5">
              <p className="mb-4 text-body-sm text-fg-2">
                Every cost goes to one candidate seat. Party-wide costs are split and booked seat by seat.
              </p>
              <ExpenseForm
                seats={raw.map((s) => ({ id: s.id, label: `${s.number} ${s.name}` }))}
                today={today}
              />
            </div>
          </Card>
        )}
        <Card className={`overflow-hidden ${canSpend ? "" : "lg:col-span-2"}`}>
          <CardHeader label="Latest expenses" />
          <div className="mt-2 overflow-x-auto">
            <Table aria-label="Latest expenses">
              <THead>
                <tr>
                  <Th>Date</Th>
                  <Th>Seat</Th>
                  <Th>Item</Th>
                  <Th numeric>Amount</Th>
                </tr>
              </THead>
              <tbody>
                {recent.map((e) => (
                  <Tr key={e.id}>
                    <Td className="tabular whitespace-nowrap text-fg-2">{e.spent_on}</Td>
                    <Td className="whitespace-nowrap">
                      <span className="tabular font-semibold">{e.seat_number}</span> {e.seat_name}
                    </Td>
                    <Td>
                      {e.item} <span className="text-fg-3">· {e.vendor}</span>
                    </Td>
                    <Td numeric className="whitespace-nowrap font-semibold">
                      {formatInr(e.amount_inr)}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Card>
      </section>
    </div>
  );
}
