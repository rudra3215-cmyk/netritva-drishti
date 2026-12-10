"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui-premium/button";
import { toast } from "@/components/ui-premium/toaster";
import { Tooltip } from "@/components/ui-premium/tooltip";

/** The interactive bits of the kit page: a loading button, a toast with undo, a tooltip. */
export function KitInteractive() {
  const [loading, setLoading] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="primary"
        loading={loading}
        onClick={() => {
          setLoading(true);
          setTimeout(() => setLoading(false), 1500);
        }}
      >
        Run the cycle
      </Button>
      <Button
        variant="gold"
        onClick={() =>
          toast.success("Brief approved", {
            description: "Seat 390 · 07:00 send",
            action: { label: "Undo", onClick: () => toast("Approval undone") },
          })
        }
      >
        <Check /> Approve and show a toast
      </Button>
      <Tooltip content="Hover or focus shows this after a short fade.">
        <Button variant="secondary">Tooltip</Button>
      </Tooltip>
    </div>
  );
}
