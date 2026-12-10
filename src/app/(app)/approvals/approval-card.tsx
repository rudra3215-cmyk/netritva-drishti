"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Eye, Send, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AiLabel } from "@/components/briefs/status-badge";
import type { BriefSummary } from "@/lib/queries/briefs";
import { decideAction, sendBriefAction } from "../briefs/actions";

const LABEL: Record<string, string> = {
  top_issue: "Top issue",
  answer_today: "Answer today",
  booths_to_visit: "Booth",
  screens: "Screens",
  watch: "Watch",
};

export function ApprovalCard({
  brief,
  lines,
  canDecide,
  mode,
}: {
  brief: BriefSummary;
  lines: { section: string; text: string; sources: number }[];
  canDecide: boolean;
  mode: "decide" | "send";
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [backOpen, setBackOpen] = useState(false);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const title = brief.seat_number ? `${brief.seat_number} ${brief.seat_name}` : "Statewide";

  const go = (fn: () => ReturnType<typeof decideAction>, okText: string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setMsg({ ok: true, text: r.message ?? okText });
        router.refresh();
      } else setMsg({ ok: false, text: [r.error, ...(r.problems?.map((p) => p.message) ?? [])].join(" ") });
    });

  return (
    <Card className="overflow-hidden" data-brief-id={brief.id} aria-label={`Brief ${title}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line p-4">
        <div>
          <h3 className="text-lg font-bold">{title}</h3>
          <p className="text-xs text-muted">
            7 am brief for {brief.date} · {brief.checked}/{brief.total} lines checked · every line sourced
          </p>
        </div>
        <Link href={`/briefs/${brief.id}/preview`} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-fg">
          <Eye className="size-3.5" /> Preview
        </Link>
      </div>
      <ol className="divide-y divide-line">
        {lines.map((l, i) => (
          <li key={i} className="flex gap-3 px-4 py-2 text-sm">
            <span className="w-24 shrink-0 pt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">{LABEL[l.section] ?? l.section}</span>
            <span className="flex-1">{l.text}</span>
            <span className="tabular shrink-0 text-[11px] text-muted">{l.sources} src</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-col gap-3 border-t border-line bg-panel-2 p-4">
        <AiLabel checked />
        {canDecide && mode === "decide" && !backOpen && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button size="lg" variant="gold" disabled={pending} onClick={() => go(() => decideAction(brief.id, "approve"), "Approved.")}>
              <Check /> Approve
            </Button>
            <Button size="lg" variant="outline" disabled={pending} onClick={() => setBackOpen(true)}>
              <Undo2 /> Send back
            </Button>
          </div>
        )}
        {canDecide && mode === "decide" && backOpen && (
          <div className="flex flex-col gap-2">
            <label htmlFor={`note-${brief.id}`} className="text-sm font-semibold">
              What needs to change?
            </label>
            <textarea
              id={`note-${brief.id}`}
              className="min-h-20 rounded-md border border-line bg-panel p-2 text-sm"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="For example: line 2 needs a newer source"
            />
            <div className="grid grid-cols-2 gap-3">
              <Button size="lg" variant="default" disabled={pending || !note.trim()} onClick={() => go(() => decideAction(brief.id, "send_back", note), "Sent back to the analyst.")}>
                Send back
              </Button>
              <Button size="lg" variant="ghost" onClick={() => setBackOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {canDecide && mode === "send" && (
          <Button size="lg" disabled={pending} onClick={() => go(() => sendBriefAction(brief.id), "Sent.")}>
            <Send /> Send now (the 7 am send)
          </Button>
        )}
        {msg && (
          <p role="status" className={msg.ok ? "text-sm text-ok" : "text-sm text-bad"}>
            {msg.text}
          </p>
        )}
      </div>
    </Card>
  );
}
