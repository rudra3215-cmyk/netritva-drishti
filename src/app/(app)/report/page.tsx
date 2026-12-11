import { currentCampaign } from "@/lib/current-campaign";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { TOPIC_LABELS, type Topic } from "@/lib/campaign";
import { boothsForReporter } from "@/lib/field/service";
import { TURNOUT_SLOTS } from "@/lib/rules/turnout";
import { FieldForm } from "./field-form";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ReportPage() {
  const c = await currentCampaign();
  let user;
  try {
    user = await requirePermission("field.report");
  } catch {
    notFound();
  }
  const seats = await boothsForReporter(user.id, c.id);
  const topics = c.topics.map((t) => ({
    key: t,
    hi: TOPIC_LABELS[t as Topic].hi,
    en: TOPIC_LABELS[t as Topic].en,
  }));
  return (
    <div className="mx-auto w-full max-w-lg">
      <FieldForm
        seats={seats}
        topics={topics}
        slots={[...TURNOUT_SLOTS]}
        canTurnout={can(user.role, "turnout.report")}
      />
    </div>
  );
}
