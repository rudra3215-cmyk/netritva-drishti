"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { useBusy } from "@/lib/hooks/use-busy";
import { Button } from "@/components/ui-premium/button";
import { runCycleAction } from "@/app/(app)/admin/actions";
import { RUN_STARTED_EVENT } from "./pipeline-progress";

export function RunCycleButton({
  size = "default",
  className,
}: {
  size?: "default" | "lg";
  className?: string;
}) {
  const [pending, start] = useBusy();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-stretch gap-1">
      <Button
        variant="primary"
        size={size}
        loading={pending}
        className={className}
        onClick={() =>
          start(async () => {
            const r = await runCycleAction();
            if (!r.ok) return setMsg(r.error);
            setMsg(r.reused ? "A run is already going. Following it." : null);
            window.dispatchEvent(new Event(RUN_STARTED_EVENT));
          })
        }
      >
        <Play />
        Run tonight&apos;s cycle
      </Button>
      {msg && (
        <p role="status" className="text-label font-normal text-fg-2">
          {msg}
        </p>
      )}
    </div>
  );
}
