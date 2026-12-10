import { Badge } from "@/components/ui/badge";
import { statusLabel, type BriefStatus } from "@/lib/briefs/rules";

const VARIANT: Record<BriefStatus, "default" | "warn" | "gold" | "ok" | "bad" | "outline" | "brand"> = {
  draft: "outline",
  in_review: "warn",
  checked: "gold",
  approved: "ok",
  sent: "ok",
  sent_back: "bad",
};

export function BriefStatusBadge({ status }: { status: string }) {
  const s = status as BriefStatus;
  return <Badge variant={VARIANT[s]}>{statusLabel(s)}</Badge>;
}

/** Visible label for rule 5. */
export function AiLabel({ checked }: { checked: boolean }) {
  return (
    <span className="inline-flex items-center rounded border border-line px-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
      {checked ? "AI drafted, human checked" : "AI drafted"}
    </span>
  );
}
