"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { PIPELINE_STEPS } from "@/lib/pipeline-steps";
import type { RunView } from "@/lib/queries/pipeline";
import { CountUp } from "@/components/ui-premium/stat";
import { Button } from "@/components/ui-premium/button";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand/logo";
import { RUN_STARTED_EVENT, RunBadge, StepNode, summary } from "./pipeline-progress";

const AUTOMATED = PIPELINE_STEPS.filter((s) => !s.human && s.key !== "send");

/**
 * The full screen view of a run, opened from the home page's Run button: the
 * steps light up one by one while the counters tick. It only watches; closing
 * it leaves the run going.
 */
export function RunViewOverlay() {
  const [open, setOpen] = useState(false);
  const [run, setRun] = useState<RunView | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onStart = () => {
      returnTo.current = document.activeElement as HTMLElement | null;
      setRun(null);
      setOpen(true);
    };
    window.addEventListener(RUN_STARTED_EVENT, onStart);
    return () => window.removeEventListener(RUN_STARTED_EVENT, onStart);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const res = await fetch("/api/pipeline/latest", { cache: "no-store" });
        if (res.ok) {
          const { run: next } = (await res.json()) as { run: RunView | null };
          if (!stopped) setRun(next);
          if (next && (next.status === "succeeded" || next.status === "failed")) return;
        }
      } catch {
        /* try again on the next tick */
      }
      if (!stopped) timer = setTimeout(tick, 700);
    };
    void tick();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      returnTo.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const byKey = new Map(run?.steps.map((s) => [s.key, s]));
  const count = (key: (typeof PIPELINE_STEPS)[number]["key"], field: string) =>
    byKey.get(key)?.counts?.[field] ?? 0;
  const itemsRead =
    count("ingest", "inserted") + count("ingest", "duplicates") + count("ingest", "field_reports");
  const issuesFound = count("cluster_rank", "issues");
  const briefs = count("draft", "briefs");
  const doneCount = AUTOMATED.filter((s) => byKey.get(s.key)?.status === "done").length;
  const finished = run?.status === "succeeded" || run?.status === "failed";
  const current = PIPELINE_STEPS.find((s) => byKey.get(s.key)?.status === "running");

  const title =
    run?.status === "succeeded"
      ? "Drafts are ready"
      : run?.status === "failed"
        ? "The run stopped"
        : "Tonight's cycle is running";

  // The Red theme's cover recipe (BRAND_BRIEF.md 3.4): logo top left, the
  // display line, the lede, the stat row, then the metadata line.
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="run-view-title"
      data-testid="run-view"
      className="theme-red fixed inset-0 z-50 flex animate-fade flex-col overflow-y-auto"
    >
      <div className="flex items-center justify-between gap-4 px-6 py-5 md:px-12">
        <Logo kind="wordmark" tone="on-red" width={128} />
        <div className="flex items-center gap-3">
          <RunBadge run={run} />
          <button
            ref={closeRef}
            onClick={() => setOpen(false)}
            aria-label="Close the run view"
            className="grid size-10 place-items-center text-fg transition-colors hover:bg-surface-2 [&_svg]:size-5 [&_svg]:stroke-[1.75]"
          >
            <X />
          </button>
        </div>
      </div>

      <div className="flex w-full max-w-6xl flex-1 flex-col justify-center gap-10 px-6 pb-16 md:px-12">
        <header className="flex max-w-3xl flex-col gap-4">
          <h2
            id="run-view-title"
            className="title-voice text-[2.5rem] font-extrabold leading-[2.5rem] tracking-[-0.04em] text-display-fg sm:text-hero sm:leading-[3.25rem]"
          >
            {title}
          </h2>
          <p className="text-lede text-fg" aria-live="polite">
            {run?.status === "succeeded"
              ? "Every draft now waits for an analyst to check it line by line. Nothing is sent until a person approves."
              : run?.status === "failed"
                ? (run.error ?? "See the run history for details.")
                : current
                  ? `${current.label}…`
                  : "Reading tonight's public sources…"}
          </p>
        </header>

        <dl className="grid grid-cols-3 gap-x-6 border-y border-line py-6 sm:flex sm:gap-x-12">
          {[
            ["Items read", itemsRead],
            ["Issues found", issuesFound],
            ["Briefs drafted", briefs],
          ].map(([label, n]) => (
            <div key={label} className="flex flex-col-reverse gap-1">
              <dt className="text-caption text-fg-2">{label}</dt>
              <dd className="text-stat tabular-nums text-figure">
                <CountUp value={n as number} />
              </dd>
            </div>
          ))}
        </dl>

        <p className="text-caption text-fg-2">
          {run ? `Brief for ${run.run_date}` : "Starting"} · {doneCount} of {AUTOMATED.length} automated steps
          done · AI drafted, human checked
        </p>

        <div className="flex flex-col gap-5">
          <div className="h-0.5 bg-line" aria-hidden>
            <div
              className="h-full origin-left bg-white transition-transform duration-[600ms] ease-[var(--ease-out)]"
              style={{ transform: `scaleX(${doneCount / AUTOMATED.length})` }}
            />
          </div>
          <ol className="grid grid-cols-4 gap-3 sm:grid-cols-8">
            {PIPELINE_STEPS.map((s) => {
              const st = byKey.get(s.key);
              const status = (st?.status ?? "pending") as
                "pending" | "running" | "done" | "failed" | "waiting";
              const line = summary(s.key, st?.counts);
              return (
                <li
                  key={s.key}
                  className={cn(
                    "flex flex-col items-start gap-2 transition-opacity duration-[var(--dur-3)]",
                    status === "pending" && "opacity-60",
                  )}
                >
                  <StepNode status={status} human={s.human} animate={status === "done"} size={28} />
                  <span className="text-caption tabular-nums text-fg-2">{s.time}</span>
                  <span className={cn("text-table", status === "running" ? "font-bold text-fg" : "text-fg")}>
                    {s.label}
                  </span>
                  {line && <span className="hidden text-caption text-fg-2 sm:block">{line}</span>}
                </li>
              );
            })}
          </ol>
        </div>

        <div
          className={cn(
            "flex flex-wrap items-center gap-3 transition-opacity duration-[var(--dur-3)]",
            finished ? "opacity-100" : "pointer-events-none opacity-0",
          )}
          aria-hidden={!finished}
        >
          <Button variant="primary" size="lg" onClick={() => setOpen(false)} tabIndex={finished ? 0 : -1}>
            Back to the war room
          </Button>
          <Button variant="secondary" size="lg" asChild tabIndex={finished ? 0 : -1}>
            <Link href="/briefs">Open brief review</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
