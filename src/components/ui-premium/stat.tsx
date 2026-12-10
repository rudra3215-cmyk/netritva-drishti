"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "motion/react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { COUNT_MS, ease } from "@/styles/motion";
import { cn } from "@/lib/utils";

/** A number that counts up to its new value over 600ms instead of jumping. */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString("en-IN") }: { value: number; format?: (n: number) => string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduce || from.current === value) {
      from.current = value;
      setShown(value);
      return;
    }
    const a = animate(from.current, value, { duration: COUNT_MS / 1000, ease, onUpdate: setShown });
    from.current = value;
    return () => a.stop();
  }, [value, reduce]);
  return <span className="tabular-nums">{format(shown)}</span>;
}

/**
 * Small label above, big tabular number (Montserrat 800), delta pill below.
 * A positive delta is gold, a negative one amber; each has an arrow.
 */
export function Stat({
  label,
  value,
  of,
  delta,
  deltaLabel = "vs last night",
  format,
  className,
}: {
  label: string;
  value: number;
  of?: number;
  delta?: number;
  deltaLabel?: string;
  format?: (n: number) => string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="text-label text-fg-3">{label}</div>
      <div className="font-display text-display-sm text-fg">
        <CountUp value={value} format={format} />
        {of !== undefined && <span className="text-heading text-fg-3"> / {of.toLocaleString("en-IN")}</span>}
      </div>
      {delta !== undefined && (
        <span
          className={cn(
            "inline-flex h-[22px] w-fit items-center gap-1 rounded-input px-2 text-label tabular-nums",
            delta >= 0 ? "bg-gold-soft text-gold-fg" : "bg-[color-mix(in_srgb,var(--amber)_14%,transparent)] text-amber-fg",
          )}
        >
          {delta >= 0 ? <ArrowUpRight className="size-3.5" strokeWidth={1.75} /> : <ArrowDownRight className="size-3.5" strokeWidth={1.75} />}
          {delta >= 0 ? "+" : ""}
          {delta}% {deltaLabel}
        </span>
      )}
    </div>
  );
}
