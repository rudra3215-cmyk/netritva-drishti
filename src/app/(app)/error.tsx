"use client";

import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui-premium/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div
      role="alert"
      className="mx-auto mt-16 flex max-w-md flex-col items-center gap-3 rounded-card border border-line bg-surface-1 p-8 text-center shadow-highlight"
    >
      <span className="grid size-11 place-items-center rounded-full bg-red-soft text-accent">
        <AlertTriangle className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <h1 className="font-display text-heading text-fg">This screen could not load</h1>
      <p className="text-body-sm text-fg-2">
        Usually the database is not running or not seeded. Try <code className="rounded-[4px] bg-surface-3 px-1 py-0.5 text-label">pnpm db:seed</code>,
        then reload.
      </p>
      {error.digest && <p className="text-label font-normal text-fg-3">Reference: {error.digest}</p>}
      <Button variant="primary" className="mt-2" onClick={reset}>
        <RotateCw /> Try again
      </Button>
    </div>
  );
}
