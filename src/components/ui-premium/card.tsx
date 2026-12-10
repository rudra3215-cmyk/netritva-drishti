import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Surface-1, hairline border, radius 10, a 1px inner highlight on top, 20px padding.
 * Hover lifts the border to line-strong (no movement).
 */
export function Card({ className, interactive = false, ...p }: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-card border border-line bg-surface-1 shadow-highlight",
        "transition-colors duration-[var(--dur-1)] ease-[var(--ease-out)]",
        interactive && "hover:border-line-strong",
        className,
      )}
      {...p}
    />
  );
}

/** Optional header row: label on the left, an action on the right. */
export function CardHeader({ label, action, className, children }: { label?: React.ReactNode; action?: React.ReactNode; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("flex min-h-12 items-center justify-between gap-3 px-5 pt-4", className)}>
      {label !== undefined && <h2 className="font-sans text-label text-fg-3">{label}</h2>}
      {children}
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardBody({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...p} />;
}
