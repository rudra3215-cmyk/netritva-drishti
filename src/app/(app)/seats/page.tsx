import { currentCampaign } from "@/lib/current-campaign";
import { seatList } from "@/lib/queries/seat";
import { SampleChip } from "@/components/sample-chip";
import { SeatsTable } from "./seats-table";

export const dynamic = "force-dynamic";

export default async function SeatsPage() {
  const c = await currentCampaign();
  const rows = await seatList(c.id);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Seats · {c.state}</h1>
        <p className="flex items-center gap-2 text-sm text-muted">
          Seat names, districts and electors are from public lists. Margins are <SampleChip label="Sample" /> until verified results are loaded.
        </p>
      </div>
      <SeatsTable rows={rows} waves={c.waves.map((w) => ({ id: w.id, name: w.name }))} regionsLabel={c.regions_label} />
    </div>
  );
}
