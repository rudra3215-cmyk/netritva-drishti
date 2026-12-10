import { StatusPill, type Status } from "@/components/ui-premium/status-pill";
import { statusLabel, type BriefStatus } from "@/lib/briefs/rules";
import { cn } from "@/lib/utils";

const LOOK: Record<BriefStatus, Status> = {
  draft: "draft",
  in_review: "review",
  checked: "review",
  approved: "approved",
  sent: "approved",
  sent_back: "behind",
};

export function BriefStatusBadge({ status }: { status: string }) {
  const s = status as BriefStatus;
  return <StatusPill status={LOOK[s] ?? "draft"}>{statusLabel(s)}</StatusPill>;
}

/** Visible label for rule 5. Quiet until a person has checked the line. */
export function AiLabel({ checked }: { checked: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-input px-1.5 text-[11px] font-medium transition-colors duration-[var(--dur-2)]",
        checked ? "bg-gold-soft text-gold-fg" : "border border-line text-fg-3",
      )}
    >
      {checked ? "AI drafted, human checked" : "AI drafted"}
    </span>
  );
}
