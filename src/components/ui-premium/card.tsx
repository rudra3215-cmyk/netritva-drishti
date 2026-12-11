import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A solid surface-1 field, square, no border and no shadow (BRAND_BRIEF.md 3.4:
 * areas are told apart by fields and hairline rules, not bordered cards).
 * Hover raises the field to surface-2 (no movement).
 */
export function Card({
  className,
  interactive = false,
  ...p
}: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        "bg-surface-1",
        "transition-colors duration-[var(--dur-1)] ease-[var(--ease-out)]",
        interactive && "hover:bg-surface-2",
        className,
      )}
      {...p}
    />
  );
}

/** Optional header row: the panel title on the left (sentence case, no full stop), an action on the right. */
export function CardHeader({
  label,
  action,
  className,
  children,
}: {
  label?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-h-12 items-center justify-between gap-3 px-5 pt-4", className)}>
      {label !== undefined && <h2 className="text-title text-fg">{label}</h2>}
      {children}
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardBody({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...p} />;
}
