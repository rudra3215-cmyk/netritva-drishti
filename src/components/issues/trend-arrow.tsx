import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

const MAP = {
  rising: { Icon: ArrowUpRight, cls: "text-accent", label: "Rising" },
  steady: { Icon: ArrowRight, cls: "text-muted", label: "Steady" },
  falling: { Icon: ArrowDownRight, cls: "text-ok", label: "Falling" },
} as const;

export function TrendArrow({ trend, withLabel = false }: { trend: keyof typeof MAP; withLabel?: boolean }) {
  const { Icon, cls, label } = MAP[trend];
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-semibold", cls)} title={`${label} vs the last 3 nights`}>
      <Icon className="size-4" aria-hidden />
      {withLabel ? label : <span className="sr-only">{label}</span>}
    </span>
  );
}
