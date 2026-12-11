import { currentCampaign } from "@/lib/current-campaign";
import { seatList } from "@/lib/queries/seat";
import { SampleChip } from "@/components/sample-chip";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui-premium/card";
import { SeatsTable } from "./seats-table";

export const dynamic = "force-dynamic";

const STATE_NAME: Record<string, string> = { UP: "Uttar Pradesh", UK: "Uttarakhand" };

export default async function SeatsPage() {
  const c = await currentCampaign();
  const rows = await seatList(c.id);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={`Seats · ${STATE_NAME[c.state] ?? c.state}`} title={`All ${rows.length} seats`}>
        <p className="flex flex-wrap items-center gap-x-2">
          Seat names, districts and electors are from public lists. Margins are <SampleChip label="Sample" /> until verified results are loaded.
        </p>
      </PageHeader>
      <Card className="overflow-hidden">
        <SeatsTable rows={rows} waves={c.waves.map((w) => ({ id: w.id, name: w.name }))} regionsLabel={c.regions_label} />
      </Card>
    </div>
  );
}
