"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto mt-16 max-w-md rounded-lg border border-brand/50 bg-panel p-6 text-center">
      <AlertTriangle className="mx-auto size-8 text-accent" aria-hidden />
      <h1 className="mt-2 text-lg font-bold">This screen could not load</h1>
      <p className="mt-1 text-sm text-muted">
        Usually the database is not running or not seeded. Try <code>pnpm db:seed</code>, then reload.
      </p>
      {error.digest && <p className="mt-2 text-[11px] text-muted">Reference: {error.digest}</p>}
      <Button className="mt-4" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
