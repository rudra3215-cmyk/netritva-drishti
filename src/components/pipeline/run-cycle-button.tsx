"use client";

import { useState } from "react";
import { useBusy } from "@/lib/hooks/use-busy";
import { Play, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { runCycleAction } from "@/app/(app)/admin/actions";
import { RUN_STARTED_EVENT } from "./pipeline-progress";

export function RunCycleButton() {
  const [pending, start] = useBusy();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        size="lg"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await runCycleAction();
            if (!r.ok) return setMsg(r.error);
            setMsg(r.reused ? "A run is already going. Following it." : null);
            window.dispatchEvent(new Event(RUN_STARTED_EVENT));
          })
        }
      >
        {pending ? <Loader2 className="animate-spin" /> : <Play />}
        Run tonight&apos;s cycle
      </Button>
      {msg && (
        <p role="status" className="text-xs text-muted">
          {msg}
        </p>
      )}
    </div>
  );
}
