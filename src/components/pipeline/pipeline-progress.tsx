"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UserRound, X } from "lucide-react";
import { PIPELINE_STEPS } from "@/lib/pipeline-steps";
import type { RunView } from "@/lib/queries/pipeline";
import { cn } from "@/lib/utils";

export const RUN_STARTED_EVENT = "drishti:run-started";

type Counts = Record<string, number> | undefined;
type StepStatus = "pending" | "running" | "done" | "failed" | "waiting";

/** One short line per step, in words. */
export function summary(key: string, c: Counts): string | null {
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

/**
 * Follows the latest run: every 800ms while one is going, every 10s otherwise,
 * and at once when a run is started on this page. When a run finishes, the
 * server parts of the page reload so the new issues and briefs show.
 */
export function usePipelineRun(initial: RunView | null) {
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
      if (
        next &&
        lastStatus.current &&
        lastStatus.current !== next.status &&
        (next.status === "succeeded" || next.status === "failed")
      )
        router.refresh();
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

  return run;
}

/** Steps that turned done while this page was open, so only they play the check mark animation. */
function useJustDone(run: RunView | null) {
  const prev = useRef(new Map<string, string>());
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!run) return;
    const now = new Map(run.steps.map((s) => [s.key, s.status]));
    const turned = [...now]
      .filter(([k, st]) => st === "done" && prev.current.has(k) && prev.current.get(k) !== "done")
      .map(([k]) => k);
    // A new run resets every step; forget the old checks.
    if (prev.current.size && [...now.values()].every((st) => st !== "done")) setFresh(new Set());
    else if (turned.length) setFresh((f) => new Set([...f, ...turned]));
    prev.current = now;
  }, [run]);
  return fresh;
}

export function RunBadge({ run }: { run: RunView | null }) {
  const base = "inline-flex h-[22px] items-center gap-1.5 px-2 text-label";
  if (!run) return <span className={cn(base, "border border-line text-fg-2")}>Not run yet tonight</span>;
  if (run.status === "succeeded")
    return (
      <span className={cn(base, "bg-gold-soft text-gold-fg")}>
        <span className="size-1.5 rounded-full bg-gold" aria-hidden />
        Drafts ready · waiting for people
      </span>
    );
  if (run.status === "failed") return <span className={cn(base, "bg-red-soft text-red-fg")}>Failed</span>;
  if (run.status === "queued") return <span className={cn(base, "bg-amber/15 text-amber-fg")}>Queued</span>;
  return (
    <span className={cn(base, "bg-gold-soft text-gold-fg")}>
      <span className="size-1.5 animate-live rounded-full bg-gold" aria-hidden />
      Running
    </span>
  );
}

function RunMeta({ run }: { run: RunView | null }) {
  if (!run) return null;
  return (
    <span className="text-label font-normal text-fg-3">
      Brief for {run.run_date} ·{" "}
      {run.trigger === "cli"
        ? "started from the command line"
        : run.started_by
          ? `started by ${run.started_by}`
          : "started by admin"}{" "}
      · {run.provider === "mock" ? "MockProvider (no AI keys)" : run.provider}
    </span>
  );
}

/** The step's round marker: dashed when waiting to start, a pulse while running, a drawn check when done. */
export function StepNode({
  status,
  human,
  animate,
  size = 20,
}: {
  status: StepStatus;
  human: boolean;
  animate: boolean;
  size?: number;
}) {
  if (status === "done")
    return (
      <span
        className="relative grid shrink-0 place-items-center rounded-full bg-gold text-[var(--on-gold)]"
        style={{ width: size, height: size }}
        aria-label="Done"
        role="img"
      >
        <svg viewBox="0 0 16 16" className="size-[62%]" aria-hidden>
          <path
            d="M3.5 8.5 6.6 11.4 12.5 4.8"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1"
            className={animate ? "animate-draw [animation-duration:320ms]" : undefined}
          />
        </svg>
      </span>
    );
  if (status === "running")
    return (
      <span
        className="relative grid shrink-0 place-items-center rounded-full border-2 border-gold"
        style={{ width: size, height: size }}
        aria-label="Running"
        role="img"
      >
        <span
          className="absolute inset-0 animate-ping rounded-full bg-gold/30 [animation-duration:1.6s]"
          aria-hidden
        />
        <span className="size-1.5 rounded-full bg-gold" aria-hidden />
      </span>
    );
  if (status === "failed")
    return (
      <span
        className="grid shrink-0 place-items-center rounded-full bg-red text-cream"
        style={{ width: size, height: size }}
        aria-label="Failed"
        role="img"
      >
        <X className="size-[62%] stroke-[2.5]" aria-hidden />
      </span>
    );
  if (status === "waiting" || human)
    return (
      <span
        className={cn(
          "grid shrink-0 place-items-center rounded-full border text-fg-2",
          status === "waiting" ? "border-gold bg-gold-soft text-gold-fg" : "border-line bg-surface-2",
        )}
        style={{ width: size, height: size }}
        aria-label="Needs a person"
        role="img"
      >
        <UserRound className="size-[58%] stroke-[2]" aria-hidden />
      </span>
    );
  return (
    <span
      className="shrink-0 rounded-full border border-dashed border-line-strong"
      style={{ width: size, height: size }}
      aria-label="Not started"
      role="img"
    />
  );
}

/**
 * Tonight's cycle as a vertical stepper, for the home page's right rail.
 * Carries the same test hooks as the grid view.
 */
export function PipelineRail({ initial }: { initial: RunView | null }) {
  const run = usePipelineRun(initial);
  const fresh = useJustDone(run);
  const byKey = new Map(run?.steps.map((s) => [s.key, s]));
  return (
    <div
      className="flex flex-col gap-4"
      data-testid="pipeline-progress"
      data-status={run?.status ?? "none"}
      data-run-id={run?.id ?? ""}
    >
      <div className="flex flex-col items-start gap-1.5" aria-live="polite">
        <RunBadge run={run} />
        <RunMeta run={run} />
        {run?.error && <span className="text-label font-normal text-red-fg">{run.error}</span>}
      </div>
      <ol className="flex flex-col">
        {PIPELINE_STEPS.map((s, i) => {
          const st = byKey.get(s.key);
          const status = (st?.status ?? "pending") as StepStatus;
          const line = summary(s.key, st?.counts);
          const last = i === PIPELINE_STEPS.length - 1;
          return (
            <li
              key={s.key}
              data-step={s.key}
              data-step-status={status}
              className="grid grid-cols-[2.75rem_1.25rem_1fr] gap-x-3"
            >
              <span
                className={cn(
                  "pt-0.5 text-label font-normal tabular-nums",
                  status === "running" ? "text-gold-fg" : "text-fg-3",
                )}
              >
                {s.time}
              </span>
              <span className="flex flex-col items-center">
                <StepNode status={status} human={s.human} animate={fresh.has(s.key)} />
                {!last && (
                  <span
                    className={cn(
                      "my-1 w-px flex-1 transition-colors duration-[var(--dur-3)]",
                      status === "done" ? "bg-gold" : "bg-line",
                    )}
                    aria-hidden
                  />
                )}
              </span>
              <div className={cn("flex min-w-0 flex-col pb-4", last && "pb-0")}>
                <span
                  className={cn("text-body-sm font-medium", status === "pending" ? "text-fg-2" : "text-fg")}
                >
                  {s.label}
                </span>
                {s.human && (
                  <span className="text-label font-normal text-gold-fg">
                    {status === "waiting" ? "Waiting for a person" : "Human"}
                  </span>
                )}
                {s.key === "send" && <span className="text-label font-normal text-fg-3">After approval</span>}
                {line && <span className="text-label font-normal text-fg-3">{line}</span>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Tonight's cycle as a grid of steps, with each step's last log lines when `detailed` (admin). */
export function PipelineProgress({
  initial,
  detailed = false,
}: {
  initial: RunView | null;
  detailed?: boolean;
}) {
  const run = usePipelineRun(initial);
  const fresh = useJustDone(run);
  const byKey = new Map(run?.steps.map((s) => [s.key, s]));

  return (
    <div
      className="flex flex-col gap-3"
      data-testid="pipeline-progress"
      data-status={run?.status ?? "none"}
      data-run-id={run?.id ?? ""}
    >
      <div className="flex flex-wrap items-center gap-2" aria-live="polite">
        <RunBadge run={run} />
        <RunMeta run={run} />
        {run?.error && <span className="text-label font-normal text-red-fg">{run.error}</span>}
      </div>
      <ol
        className={cn(
          "grid gap-2",
          detailed ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" : "grid-cols-4 md:grid-cols-8",
        )}
      >
        {PIPELINE_STEPS.map((s) => {
          const st = byKey.get(s.key);
          const status = (st?.status ?? "pending") as StepStatus;
          const line = summary(s.key, st?.counts);
          return (
            <li
              key={s.key}
              data-step={s.key}
              data-step-status={status}
              className={cn(
                "border bg-surface-2 p-3 transition-colors duration-[var(--dur-2)]",
                status === "running" ? "border-gold" : status === "failed" ? "border-red" : "border-line",
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-label font-normal tabular-nums text-fg-3">{s.time}</span>
                <StepNode status={status} human={s.human} animate={fresh.has(s.key)} size={16} />
              </div>
              <div className="mt-1 text-body-sm font-medium">{s.label}</div>
              {s.human && (
                <div className="mt-1 text-label font-normal text-gold-fg">
                  {status === "waiting" ? "Waiting for a person" : "Human"}
                </div>
              )}
              {s.key === "send" && (
                <div className="mt-1 text-label font-normal text-fg-3">After approval</div>
              )}
              {line && <div className="mt-1 text-label font-normal leading-snug text-fg-3">{line}</div>}
              {detailed && st && st.log.length > 0 && (
                <ul className="mt-2 space-y-0.5 border-t border-line pt-2 text-label font-normal leading-snug text-fg-3">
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
