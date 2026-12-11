"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Surface-2, radius 10, floating shadow, a 200ms fade with a 4px rise.
 * Opens on hover and on keyboard focus; Escape closes it. The trigger is
 * described by the tooltip for screen readers.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  className,
}: {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: "top" | "bottom";
  className?: string;
}) {
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  const show = () => setOpen(true);
  const hide = () => setOpen(false);
  const trigger = React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
    "aria-describedby": id,
  });
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onKeyDown={(e) => e.key === "Escape" && hide()}
    >
      {trigger}
      <span
        role="tooltip"
        id={id}
        className={cn(
          "pointer-events-none absolute left-1/2 z-50 w-max max-w-64 -translate-x-1/2 border border-line-strong bg-surface-3 px-3 py-2 text-label font-normal text-fg",
          "transition-[opacity,transform] duration-[var(--dur-2)] ease-[var(--ease-out)]",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2",
          open
            ? "translate-y-0 opacity-100"
            : cn("opacity-0", side === "top" ? "motion-safe:translate-y-1" : "motion-safe:-translate-y-1"),
          className,
        )}
      >
        {content}
      </span>
    </span>
  );
}
