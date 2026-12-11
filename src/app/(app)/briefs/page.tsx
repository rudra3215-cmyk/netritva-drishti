import { Card } from "@/components/ui-premium/card";
import { PageHeader, StatRow, StatTile } from "@/components/page-header";
import { Num } from "@/components/ui-premium/num";
import { EmptyState } from "@/components/empty-state";
import { currentCampaign } from "@/lib/current-campaign";
import { briefDates, briefSummaries, latestBriefDate } from "@/lib/queries/briefs";
import { BriefsTable } from "./briefs-table";

export const dynamic = "force-dynamic";

export default async function BriefsPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const c = await currentCampaign();
  const { date: asked } = await searchParams;
  const date = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : await latestBriefDate(c.id);
  const [rows, dates] = await Promise.all([
    date ? briefSummaries(c.id, { date }) : Promise.resolve([]),
    briefDates(c.id),
  ]);
  const checkedLines = rows.reduce((a, r) => a + r.checked, 0);
  const totalLines = rows.reduce((a, r) => a + r.total, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Brief review · ${c.state === "UP" ? "Uttar Pradesh" : c.state === "UK" ? "Uttarakhand" : c.state}`}
        title="Morning briefs"
      >
        <p className="max-w-2xl">
          The AI drafts each line. An analyst checks every line against its sources, then sends the brief for
          approval. A line with no source cannot be approved.
        </p>
      </PageHeader>
      {date && (
        <StatRow label="Briefs at a glance">
          <StatTile label={`Briefs for ${date}`}>
            <Num value={rows.length} />
          </StatTile>
          <StatTile label="Lines checked">
            <Num value={checkedLines} />
            <span className="text-title text-fg-3"> / {totalLines}</span>
          </StatTile>
          <StatTile label="Approved or sent">
            <Num value={rows.filter((r) => r.status === "approved" || r.status === "sent").length} />
          </StatTile>
          <StatTile label="Days on file">
            <Num value={dates.length} />
          </StatTile>
        </StatRow>
      )}
      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            title="No briefs yet"
            hint="Briefs appear after tonight's cycle runs (Admin, Run tonight's cycle)."
          />
        ) : (
          <BriefsTable rows={rows} dates={dates} date={date!} />
        )}
      </Card>
    </div>
  );
}
