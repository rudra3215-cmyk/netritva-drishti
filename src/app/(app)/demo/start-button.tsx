"use client";

import { Play } from "lucide-react";
import { Button } from "@/components/ui-premium/button";
import { DEMO_STORAGE_KEY } from "@/lib/demo/steps";

/** Starts the story at step `n` (a plain link, so it opens the real screen). */
export function StartDemo({
  n = 1,
  label = "Start the demo",
  small = false,
}: {
  n?: number;
  label?: string;
  small?: boolean;
}) {
  return (
    <Button variant={small ? "secondary" : "primary"} size={small ? "sm" : "lg"} asChild>
      <a
        href={`/demo/go/${n}`}
        onClick={() => window.localStorage.setItem(DEMO_STORAGE_KEY, String(n))}
        data-testid={small ? undefined : "demo-start"}
      >
        {!small && <Play />}
        {label}
      </a>
    </Button>
  );
}
