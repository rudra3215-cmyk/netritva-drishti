"use client";

import { useCallback, useRef, useState } from "react";

/**
 * Same shape as React's useTransition, for calling server actions.
 *
 * Why not useTransition: if Next.js ever stalls applying the page an action
 * sends back (it did in production builds while a route-group loading.tsx
 * existed, see docs/decisions.md), a transition stays pending for good and
 * every button stays disabled. Here the busy flag is plain state that clears
 * as soon as the action answers; the action's own revalidation updates the page.
 */
export function useBusy(): [boolean, (fn: () => Promise<void>) => void] {
  const [busy, setBusy] = useState(false);
  const running = useRef(0);
  const start = useCallback((fn: () => Promise<void>) => {
    running.current += 1;
    setBusy(true);
    void fn().finally(() => {
      running.current -= 1;
      if (running.current === 0) setBusy(false);
    });
  }, []);
  return [busy, start];
}
