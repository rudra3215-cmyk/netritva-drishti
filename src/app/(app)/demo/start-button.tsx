"use client";

import { Play } from "lucide-react";
import { DEMO_STORAGE_KEY } from "@/lib/demo/steps";

/** Starts the story at step `n` (a plain link, so it opens the real screen). */
export function StartDemo({ n = 1, label = "Start the demo", small = false }: { n?: number; label?: string; small?: boolean }) {
  return (
    <a
      href={`/demo/go/${n}`}
      onClick={() => window.localStorage.setItem(DEMO_STORAGE_KEY, String(n))}
      data-testid={small ? undefined : "demo-start"}
      className={
        small
          ? "rounded-md border border-line px-3 py-1.5 text-sm font-semibold hover:bg-line/40"
          : "inline-flex h-12 items-center gap-2 rounded-md bg-brand px-6 text-base font-bold text-white hover:brightness-110"
      }
    >
      {!small && <Play className="size-5" aria-hidden />}
      {label}
    </a>
  );
}
