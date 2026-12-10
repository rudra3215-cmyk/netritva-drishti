import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex h-[22px] items-center gap-1 rounded-input px-2 text-label", {
  variants: {
    variant: {
      default: "bg-surface-2 text-fg border border-line",
      brand: "bg-red-soft text-red-fg",
      gold: "bg-gold-soft text-gold-fg",
      ok: "bg-gold-soft text-gold-fg",
      warn: "bg-amber/15 text-amber-fg",
      bad: "bg-red-soft text-red-fg",
      outline: "border border-line text-fg-2",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({
  className,
  variant,
  ...p
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...p} />;
}
