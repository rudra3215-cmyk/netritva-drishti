import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { currentCampaign } from "@/lib/current-campaign";
import { latestRun } from "@/lib/queries/pipeline";
import { ensureWorkers } from "@/lib/pipeline/run";

export const dynamic = "force-dynamic";

/** The current campaign's latest run, polled by the progress view. */
export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Sign in" }, { status: 401 });
  // Make sure this server process has workers, so a queued run always moves.
  void ensureWorkers().catch(() => {});
  const c = await currentCampaign();
  return NextResponse.json({ run: await latestRun(c.id) }, { headers: { "cache-control": "no-store" } });
}
