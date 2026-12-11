"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, Eye, Send, Undo2 } from "lucide-react";
import { useBusy } from "@/lib/hooks/use-busy";
import { Button } from "@/components/ui-premium/button";
import { Textarea } from "@/components/ui-premium/input";
import { toast } from "@/components/ui-premium/toaster";
import { AiLabel } from "@/components/briefs/status-badge";
import type { BriefSummary } from "@/lib/queries/briefs";
import { ease } from "@/styles/motion";
import { cn } from "@/lib/utils";
import { decideAction, sendBriefAction } from "../briefs/actions";

const LABEL: Record<string, string> = {
  top_issue: "Top issue",
  answer_today: "Answer today",
  booths_to_visit: "Booth",
  screens: "Screens",
  watch: "Watch",
};

/** How many lines show before "Show all": the top issue, the answer and the first booth, in brief order. */
const FIRST = 3;

type CardLine = { section: string; text: string; sources: number };

export function ApprovalCard({
  brief,
  lines,
  canDecide,
  mode,
}: {
  brief: BriefSummary;
  lines: CardLine[];
  canDecide: boolean;
  mode: "decide" | "send";
}) {
  const [pending, start] = useBusy();
  const [backOpen, setBackOpen] = useState(false);
  const [note, setNote] = useState("");
  const [all, setAll] = useState(false);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const title = brief.seat_number ? `${brief.seat_number} ${brief.seat_name}` : "Statewide";
  const shown = all ? lines : lines.slice(0, FIRST);

  const go = (fn: () => ReturnType<typeof decideAction>, okText: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setMsg({ ok: true, text: r.message ?? okText });
        after?.();
      } else {
        const text = [r.error, ...(r.problems?.map((p) => p.message) ?? [])].join(" ");
        setMsg({ ok: false, text });
        toast.error("Not done", { description: r.error });
      }
    });

  return (
    <article
      data-brief-id={brief.id}
      aria-label={`Brief ${title}`}
      className={cn(
        "relative overflow-hidden border bg-surface-1 transition-[border-color] duration-[var(--dur-3)] ease-[var(--ease-out)]",
        done ? "border-gold" : "border-line",
      )}
    >
      {done && (
        <span
          className="absolute right-4 top-4 grid size-8 animate-pop place-items-center rounded-full bg-gold text-[var(--on-gold)]"
          aria-hidden
        >
          <svg viewBox="0 0 16 16" className="size-4">
            <path
              d="M3.5 8.5 6.6 11.4 12.5 4.8"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray="1"
              className="animate-draw [animation-duration:240ms]"
            />
          </svg>
        </span>
      )}

      <header className="flex flex-col gap-1 px-5 pb-3 pt-5 pr-14">
        <h3 className="font-display text-heading">{title}</h3>
        <p className="text-label font-normal text-fg-3">
          7 am brief for {brief.date} ·{" "}
          <span className="tabular-nums">
            {brief.checked}/{brief.total}
          </span>{" "}
          lines checked · every line sourced
        </p>
      </header>

      <ol className="flex flex-col">
        {shown.map((l, i) => (
          <li key={i} className="flex flex-col gap-1 border-t border-line px-5 py-3.5 sm:flex-row sm:gap-4">
            <span className="shrink-0 text-label font-normal text-fg-3 sm:w-24 sm:pt-1">
              {LABEL[l.section] ?? l.section}
            </span>
            <span className="flex-1 text-body leading-relaxed text-fg">{l.text}</span>
            <span className="shrink-0 text-label font-normal tabular-nums text-fg-3 sm:pt-1">
              {l.sources} src
            </span>
          </li>
        ))}
      </ol>

      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-2.5">
        {lines.length > FIRST ? (
          <button
            type="button"
            onClick={() => setAll((a) => !a)}
            aria-expanded={all}
            className="inline-flex items-center gap-1 py-1 text-label text-fg-2 transition-colors hover:text-fg"
          >
            <ChevronDown
              className={cn(
                "size-3.5 stroke-[1.75] transition-transform duration-[var(--dur-2)]",
                all && "rotate-180",
              )}
              aria-hidden
            />
            {all ? "Show fewer lines" : `Show all ${lines.length} lines`}
          </button>
        ) : (
          <span />
        )}
        <Link
          href={`/briefs/${brief.id}/preview`}
          className="inline-flex items-center gap-1 text-label text-fg-2 transition-colors hover:text-fg"
        >
          <Eye className="size-3.5 stroke-[1.75]" aria-hidden /> Preview
        </Link>
      </div>

      <div className="flex flex-col gap-3 border-t border-line bg-surface-2 p-5">
        <AiLabel checked />
        {canDecide && mode === "decide" && !backOpen && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button
              size="lg"
              variant="gold"
              loading={pending}
              disabled={done}
              onClick={() =>
                go(
                  () => decideAction(brief.id, "approve"),
                  "Approved.",
                  () => setDone(true),
                )
              }
            >
              <Check /> Approve
            </Button>
            <Button
              size="lg"
              variant="secondary"
              disabled={pending || done}
              onClick={() => setBackOpen(true)}
            >
              <Undo2 /> Send back
            </Button>
          </div>
        )}
        {canDecide && mode === "decide" && backOpen && (
          <div className="flex flex-col gap-2">
            <label htmlFor={`note-${brief.id}`} className="text-body-sm font-medium">
              What needs to change?
            </label>
            <Textarea
              id={`note-${brief.id}`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="For example: line 2 needs a newer source"
            />
            <div className="grid grid-cols-2 gap-3">
              <Button
                size="lg"
                variant="primary"
                loading={pending}
                disabled={!note.trim()}
                onClick={() =>
                  go(() => decideAction(brief.id, "send_back", note), "Sent back to the analyst.")
                }
              >
                Send back
              </Button>
              <Button size="lg" variant="ghost" onClick={() => setBackOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {canDecide && mode === "send" && (
          <Button
            size="lg"
            variant="primary"
            loading={pending}
            onClick={() => go(() => sendBriefAction(brief.id), "Sent.")}
          >
            <Send /> Send now (the 7 am send)
          </Button>
        )}
        {msg && (
          <p role="status" className={cn("text-body-sm", msg.ok ? "text-gold-fg" : "text-red-fg")}>
            {msg.text}
          </p>
        )}
      </div>
    </article>
  );
}

/**
 * The approval queue. A decided card slides away as the server removes it,
 * and the cards below slide up into its place.
 */
export function ApprovalList({
  items,
  canDecide,
  mode,
}: {
  items: { brief: BriefSummary; lines: CardLine[] }[];
  canDecide: boolean;
  mode: "decide" | "send";
}) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {items.map(({ brief, lines }) => (
        <motion.div
          key={brief.id}
          layout={!reduce}
          initial={{ opacity: 0, y: reduce ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, x: reduce ? 0 : 48, transition: { duration: 0.3, ease } }}
          transition={{ duration: 0.32, ease }}
        >
          <ApprovalCard brief={brief} lines={lines} canDecide={canDecide} mode={mode} />
        </motion.div>
      ))}
    </AnimatePresence>
  );
}
