"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleDashed, Loader2, UserRound, XCircle } from "lucide-react";
import { PIPELINE_STEPS } from "@/lib/pipeline-steps";
import type { RunView } from "@/lib/queries/pipeline";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const RUN_STARTED_EVENT = "drishti:run-started";

type Counts = Record<string, number> | undefined;

/** One short line per step, in words. */
function summary(key: string, c: Counts): string | null {
  if (!c) return null;
  const n = (k: string) => c[k] ?? 0;
  switch (key) {
    case "ingest":
      return `${n("inserted")} new items · ${n("duplicates")} duplicates · ${n("field_reports")} field reports`;
    case "classify":
      return `${n("classified")} sorted · ${n("matched_to_seat")} placed in a seat`;
    case "cluster_rank":
      return `${n("issues")} issues · ${n("rising")} rising`;
    case "forecast":
      return `${n("forecasts")} forecasts from ${n("events")} events`;
    case "draft":
      return `${n("briefs")} briefs drafted`;
    default:
      return null;
  }
}

function RunBadge({ run }: { run: RunView }) {
  if (run.status === "succeeded") return <Badge variant="ok">Drafts ready · waiting for people</Badge>;
  if (run.status === "failed") return <Badge variant="bad">Failed</Badge>;
  if (run.status === "queued") return <Badge variant="warn">Queued</Badge>;
  return <Badge variant="gold">Running</Badge>;
}

export function PipelineProgress({ initial, detailed = false }: { initial: RunView | null; detailed?: boolean }) {
  const [run, setRun] = useState<RunView | null>(initial);
  const router = useRouter();
  const lastStatus = useRef(initial?.status);
  const fast = useRef(false);

  const poll = useCallback(async () => {
    try {
      const res = await fetch("/api/pipeline/latest", { cache: "no-store" });
      if (!res.ok) return;
      const { run: next } = (await res.json()) as { run: RunView | null };
      setRun(next);
      // When a run finishes, reload the server parts of the page (issues, briefs).
      if (next && lastStatus.current && lastStatus.current !== next.status && (next.status === "succeeded" || next.status === "failed")) router.refresh();
      lastStatus.current = next?.status;
      fast.current = !!next && (next.status === "queued" || next.status === "running");
    } catch {
      /* offline for a moment; try again on the next tick */
    }
  }, [router]);

  useEffect(() => {
    fast.current = !!initial && (initial.status === "queued" || initial.status === "running");
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const tick = async () => {
      await poll();
      if (!stopped) timer = setTimeout(tick, fast.current ? 800 : 10_000);
    };
    timer = setTimeout(tick, fast.current ? 800 : 10_000);
    const onStart = () => {
      fast.current = true;
      clearTimeout(timer);
      void tick();
    };
    window.addEventListener(RUN_STARTED_EVENT, onStart);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener(RUN_STARTED_EVENT, onStart);
    };
  }, [poll, initial]);

  const byKey = new Map(run?.steps.map((s) => [s.key, s]));

  return (
    <div className="flex flex-col gap-3" data-testid="pipeline-progress" data-status={run?.status ?? "none"} data-run-id={run?.id ?? ""}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted" aria-live="polite">
        {run ? (
          <>
            <RunBadge run={run} />
            <span>
              Brief for {run.run_date} · {run.trigger === "cli" ? "started from the command line" : run.started_by ? `started by ${run.started_by}` : "started by admin"} ·{" "}
              {run.provider === "mock" ? "MockProvider (no AI keys)" : run.provider}
            </span>
            {run.error && <span className="text-bad">{run.error}</span>}
          </>
        ) : (
          <Badge variant="outline">Not run yet tonight</Badge>
        )}
      </div>
      <ol className={cn("grid gap-2", detailed ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" : "grid-cols-4 md:grid-cols-8")}>
        {PIPELINE_STEPS.map((s) => {
          const st = byKey.get(s.key);
          const status = st?.status ?? "pending";
          const line = summary(s.key, st?.counts);
          return (
            <li
              key={s.key}
              data-step={s.key}
              data-step-status={status}
              className={cn(
                "rounded-md border bg-panel-2 p-2 transition-colors",
                status === "running" ? "border-gold" : status === "failed" ? "border-bad" : "border-line",
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="tabular text-[11px] text-muted">{s.time}</span>
                <StepIcon status={status} human={s.human} />
              </div>
              <div className="text-sm font-semibold">{s.label}</div>
              <div className="mt-1 h-1 overflow-hidden rounded bg-line" aria-hidden>
                <div
                  className={cn(
                    "h-full rounded",
                    status === "done" && "w-full bg-ok",
                    status === "running" && "w-1/2 animate-pulse bg-gold",
                    status === "failed" && "w-full bg-bad",
                    status === "waiting" && "w-full bg-warn/40",
                  )}
                />
              </div>
              {s.human && <div className="mt-1 text-[10px] uppercase tracking-wider text-gold-fg">{status === "waiting" ? "Waiting for a person" : "Human"}</div>}
              {s.key === "send" && <div className="mt-1 text-[10px] text-muted">After approval (milestone 4)</div>}
              {line && <div className="mt-1 text-[11px] leading-snug text-muted">{line}</div>}
              {detailed && st && st.log.length > 0 && (
                <ul className="mt-2 space-y-0.5 border-t border-line pt-2 text-[11px] leading-snug text-muted">
                  {st.log.slice(-4).map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function StepIcon({ status, human }: { status: string; human: boolean }) {
  if (status === "done") return <CheckCircle2 className="size-3.5 text-ok" aria-label="Done" />;
  if (status === "running") return <Loader2 className="size-3.5 animate-spin text-gold-fg" aria-label="Running" />;
  if (status === "failed") return <XCircle className="size-3.5 text-bad" aria-label="Failed" />;
  if (status === "waiting" || human) return <UserRound className="size-3.5 text-muted" aria-label="Needs a person" />;
  return <CircleDashed className="size-3.5 text-muted/60" aria-label="Not started" />;
}
