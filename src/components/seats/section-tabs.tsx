"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ease } from "@/styles/motion";
import { cn } from "@/lib/utils";

/**
 * Tabs that jump to sections on one page instead of hiding them. Every section
 * stays on screen (the seat page is read top to bottom and printed), and the
 * underline follows whichever section is in view.
 */
export function SectionTabs({ items, label }: { items: { id: string; label: string; count?: number }[]; label: string }) {
  const [active, setActive] = useState(items[0]?.id);
  const reduce = useReducedMotion();

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    const seen = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting ? e.boundingClientRect.top : Infinity);
        // The topmost section that is in the band under the sticky bars wins.
        const best = [...seen.entries()].filter(([, top]) => top !== Infinity).sort((a, b) => a[1] - b[1])[0];
        if (best) setActive(best[0]);
      },
      { rootMargin: "-120px 0px -55% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);

  return (
    <nav aria-label={label} className="sticky top-14 z-20 -mx-1 border-b border-line bg-bg/85 px-1 backdrop-blur-[12px]">
      <ul className="flex gap-1 overflow-x-auto">
        {items.map((i) => (
          <li key={i.id} className="relative">
            <a
              href={`#${i.id}`}
              aria-current={active === i.id ? "location" : undefined}
              onClick={() => setActive(i.id)}
              className={cn(
                "flex h-11 items-center gap-1.5 whitespace-nowrap rounded-input px-3 text-body-sm transition-colors duration-[var(--dur-1)]",
                "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus)]",
                active === i.id ? "text-fg" : "text-fg-2 hover:text-fg",
              )}
            >
              {i.label}
              {i.count !== undefined && <span className="tabular text-label text-fg-3">{i.count}</span>}
            </a>
            {active === i.id && (
              <motion.span
                layoutId={`${label}-underline`}
                transition={reduce ? { duration: 0 } : { duration: 0.24, ease }}
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-red"
                aria-hidden
              />
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
