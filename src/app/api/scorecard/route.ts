import { currentUser } from "@/lib/auth/session";
import { writeAudit } from "@/lib/audit";
import { currentCampaign } from "@/lib/current-campaign";
import { addDays, istDate } from "@/lib/dates";
import { scorecardRows } from "@/lib/queries/ops";
import { scorecardCsv, scorecardView } from "@/lib/scorecard";

/** CSV of the weekly scorecard. ?to=YYYY-MM-DD picks the week ending that day. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user || user.role === "field") return new Response("Not allowed", { status: 403 });
  const c = await currentCampaign();
  const asked = new URL(req.url).searchParams.get("to");
  const to = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : istDate();
  const from = addDays(to, -6);
  const rows = scorecardView(await scorecardRows(c.id, from, to), c.spend_limit_inr, c.film_target_per_seat);
  await writeAudit({ actor: { id: user.id, role: user.role }, campaignId: c.id, action: "scorecard.export_csv", after: { from, to, rows: rows.length } });
  return new Response(scorecardCsv(rows, from, to), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="scorecard-${c.id}-${to}.csv"` },
  });
}
