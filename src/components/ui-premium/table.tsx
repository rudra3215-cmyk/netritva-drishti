import * as React from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "./skeleton";

/**
 * Sticky header on surface-2, 44px rows, hairline dividers, hover on surface-3,
 * numbers right aligned and tabular, a selected row has a 2px red left edge.
 */
export function Table({ className, ...p }: React.TableHTMLAttributes<HTMLTableElement>) {
  return <table className={cn("w-full border-separate border-spacing-0 text-body-sm", className)} {...p} />;
}

export function THead({ className, ...p }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn("sticky top-0 z-10 [&_th]:bg-surface-2", className)} {...p} />;
}

export function Th({
  className,
  numeric,
  ...p
}: React.ThHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <th
      className={cn(
        "h-9 whitespace-nowrap border-b border-line px-4 text-left align-middle text-label font-semibold text-fg-3",
        numeric && "text-right",
        className,
      )}
      {...p}
    />
  );
}

export function Tr({
  className,
  selected,
  ...p
}: React.HTMLAttributes<HTMLTableRowElement> & { selected?: boolean }) {
  return (
    <tr
      aria-selected={selected || undefined}
      className={cn(
        "group transition-colors duration-[var(--dur-1)] hover:bg-surface-3 [&>td]:border-b [&>td]:border-line last:[&>td]:border-b-0",
        selected && "bg-surface-3 bar-first-cell [--bar:var(--red)]",
        className,
      )}
      {...p}
    />
  );
}

export function Td({
  className,
  numeric,
  ...p
}: React.TdHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <td
      className={cn("h-11 px-4 align-middle text-fg", numeric && "text-right tabular-nums", className)}
      {...p}
    />
  );
}

/** Rows shaped like the real ones while data loads, so nothing jumps when it arrives. */
export function SkeletonRows({ rows = 5, cols }: { rows?: number; cols: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} aria-hidden className="[&>td]:border-b [&>td]:border-line">
          {Array.from({ length: cols }, (_, c) => (
            <td key={c} className="h-11 px-4">
              <Skeleton className={cn("h-3", c === 0 ? "w-2/3" : "ml-auto w-1/2")} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** Empty state: an icon, a line, and an action. */
export function TableEmpty({
  cols,
  icon,
  title,
  action,
}: {
  cols: number;
  icon?: React.ReactNode;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          {icon && <span className="text-fg-3 [&_svg]:size-5 [&_svg]:stroke-[1.75]">{icon}</span>}
          <p className="text-body-sm text-fg-2">{title}</p>
          {action}
        </div>
      </td>
    </tr>
  );
}
