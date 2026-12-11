import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

const MAP = {
  rising: { Icon: ArrowUpRight, cls: "text-amber-fg", label: "Rising" },
  steady: { Icon: ArrowRight, cls: "text-fg-2", label: "Steady" },
  falling: { Icon: ArrowDownRight, cls: "text-gold-fg", label: "Falling" },
} as const;

export function TrendArrow({ trend, withLabel = false }: { trend: keyof typeof MAP; withLabel?: boolean }) {
  const { Icon, cls, label } = MAP[trend];
  return (
    <span
      className={cn("inline-flex items-center gap-1 text-xs font-semibold", cls)}
      title={`${label} vs the last 3 nights`}
    >
      <Icon className="size-4" aria-hidden />
      {withLabel ? label : <span className="sr-only">{label}</span>}
    </span>
  );
}
