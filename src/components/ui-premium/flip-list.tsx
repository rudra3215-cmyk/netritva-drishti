"use client";

import { useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { dur } from "@/styles/motion";

/**
 * An ordered list whose rows glide to their new place when the order changes
 * (for example issues re-ranking after tonight's cycle). Rows stay server
 * rendered; each one marks itself with `data-flip-key`. Transform only, 320ms.
 */
export function FlipList({ children, ...props }: React.OlHTMLAttributes<HTMLOListElement>) {
  const ref = useRef<HTMLOListElement>(null);
  const tops = useRef(new Map<string, number>());
  const reduce = useReducedMotion();

  useLayoutEffect(() => {
    const ol = ref.current;
    if (!ol) return;
    const next = new Map<string, number>();
    for (const el of ol.querySelectorAll<HTMLElement>(":scope > [data-flip-key]")) {
      const key = el.dataset.flipKey!;
      next.set(key, el.offsetTop);
      const before = tops.current.get(key);
      const dy = before === undefined ? 0 : before - el.offsetTop;
      if (dy && !reduce) {
        el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], {
          duration: dur[3] * 1000,
          easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
        });
      }
    }
    tops.current = next;
  });

  return (
    <ol ref={ref} {...props}>
      {children}
    </ol>
  );
}
