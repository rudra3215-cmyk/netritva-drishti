"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useBusy } from "@/lib/hooks/use-busy";
import { AlertTriangle, ExternalLink, Eye, Link2, Link2Off, Pencil, Send, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui-premium/button";
import { Card, CardHeader } from "@/components/ui-premium/card";
import { Textarea } from "@/components/ui-premium/input";
import { toast } from "@/components/ui-premium/toaster";
import { AiLabel, BriefStatusBadge } from "@/components/briefs/status-badge";
import { isEditable, submitProblems, type BriefStatus, type Problem } from "@/lib/briefs/rules";
import { cn } from "@/lib/utils";
import {
  checkLineAction,
  deleteLineAction,
  editLineAction,
  linkSourceAction,
  submitBriefAction,
  type ActionResult,
} from "../actions";

export type EditorSource = {
  id: string;
  title: string;
  outlet: string;
  type: string;
  language: string;
  published_at: string;
  url: string | null;
  is_sample: boolean;
  excerpt: string;
};
type Line = {
  id: string;
  section: string;
  text: string;
  language: string;
  ai_drafted: boolean;
  needs_native_review: boolean;
  source_ids: string[];
  checked_at: string | null;
  checker: string | null;
  history: { at: string; by: string; action: string; before?: string; after?: string }[];
};

type Props = {
  brief: {
    id: string;
    date: string;
    status: string;
    title: string;
    seatNumber: number | null;
    sentBackNote: string | null;
    approver: string | null;
    approvedAt: string | null;
  };
  sections: { key: string; label: string; labelHi: string }[];
  lines: Line[];
  sources: EditorSource[];
  history: { id: string; at: string; action: string; user: string; role: string | null }[];
  perms: { edit: boolean; check: boolean; submit: boolean; approve: boolean };
  timeZone: string;
};

const ACTION_WORDS: Record<string, string> = {
  "brief.line_check": "checked a line",
  "brief.line_uncheck": "unchecked a line",
  "brief.line_edit": "edited a line",
  "brief.line_delete": "deleted a line",
  "brief.source_link": "linked a source",
  "brief.source_unlink": "removed a source",
  "brief.submit": "sent for approval",
  "brief.approve": "approved",
  "brief.send_back": "sent back",
  "brief.send": "sent to readers",
  "brief.export_pdf": "exported a PDF",
};

export function BriefEditor({ brief, sections, lines, sources, history, perms, timeZone }: Props) {
  const [pending, start] = useBusy();
  const [sel, setSel] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<{ msg: string; problems?: Problem[] } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  // Checks show at once and roll back if the server refuses. Only server-confirmed checks unlock sending.
  const [optimistic, setOptimistic] = useState<Record<string, boolean>>({});
  const [justChecked, setJustChecked] = useState<Set<string>>(new Set());
  const lineRefs = useRef<(HTMLLIElement | null)[]>([]);

  const status = brief.status as BriefStatus;
  const editable = isEditable(status);
  const byId = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const ordered = useMemo(
    () => sections.flatMap((s) => lines.filter((l) => l.section === s.key)),
    [sections, lines],
  );
  const isChecked = useCallback(
    (l: Line) => (l.id in optimistic ? optimistic[l.id]! : !!l.checked_at),
    [optimistic],
  );
  const current = ordered[sel];
  const problems = submitProblems(status, ordered);
  const checked = ordered.filter(isChecked).length;
  const unsourced = ordered.filter((l) => !l.source_ids.length).length;
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat("en-IN", {
      timeZone,
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(iso));

  useEffect(() => {
    if (sel >= ordered.length && ordered.length) setSel(ordered.length - 1);
  }, [ordered.length, sel]);

  // Once the server agrees with a local check, the local copy is no longer needed.
  useEffect(() => {
    setOptimistic((o) => {
      const next = { ...o };
      for (const l of lines) if (l.id in next && next[l.id] === !!l.checked_at) delete next[l.id];
      return Object.keys(next).length === Object.keys(o).length ? o : next;
    });
  }, [lines]);

  const act = useCallback(
    (fn: () => Promise<ActionResult>, ok?: string, onFail?: () => void) =>
      start(async () => {
        const r = await fn();
        if (!r.ok) {
          onFail?.();
          setError({ msg: r.error, problems: r.problems });
        } else {
          setError(null);
          setFlash(r.message ?? ok ?? null);
        }
      }),
    [start],
  );

  const toggleCheck = useCallback(
    (l: Line) => {
      if (!perms.check || !editable) return;
      const next = !isChecked(l);
      if (next && !l.source_ids.length) return;
      setOptimistic((o) => ({ ...o, [l.id]: next }));
      if (next) setJustChecked((j) => new Set(j).add(l.id));
      act(
        () => checkLineAction(l.id, next),
        undefined,
        () => {
          setOptimistic((o) => {
            const { [l.id]: _, ...rest } = o;
            return rest;
          });
          toast.error("That check did not save", { description: "The line is back as it was." });
        },
      );
    },
    [act, editable, perms.check, isChecked],
  );
  const beginEdit = useCallback(
    (l: Line) => {
      if (!perms.edit || !editable) return;
      setEditing(l.id);
      setDraft(l.text);
    },
    [editable, perms.edit],
  );
  const saveEdit = () => {
    const id = editing;
    if (!id) return;
    setEditing(null);
    act(() => editLineAction(id, draft), "Saved. The line needs checking again.");
  };

  // Keyboard: j/k move, c check, e edit (BRIEF.md section 7).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey)
        return;
      if (e.key === "j" || e.key === "k") {
        e.preventDefault();
        setSel((s) => {
          const n = Math.max(0, Math.min(ordered.length - 1, s + (e.key === "j" ? 1 : -1)));
          lineRefs.current[n]?.focus();
          return n;
        });
      } else if (e.key === "c" && current) {
        e.preventDefault();
        toggleCheck(current);
      } else if (e.key === "e" && current) {
        e.preventDefault();
        beginEdit(current);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ordered.length, current, toggleCheck, beginEdit]);

  // The send button glows once, the moment it unlocks.
  const canSend = perms.submit && editable && problems.length === 0;
  const wasLocked = useRef(!canSend);
  const [glow, setGlow] = useState(false);
  useEffect(() => {
    if (canSend && wasLocked.current) setGlow(true);
    wasLocked.current = !canSend;
  }, [canSend]);

  const pct = ordered.length ? checked / ordered.length : 0;
  let n = 0;
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-label text-fg-3">
            <Link href={`/briefs?date=${brief.date}`} className="transition-colors hover:text-fg">
              Brief review
            </Link>{" "}
            · 7 am brief for {brief.date}
          </p>
          <h1 className="font-display text-display-sm">{brief.title}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <BriefStatusBadge status={status} />
            {brief.approver && (
              <span className="text-label font-normal text-fg-3">
                Approved by {brief.approver}
                {brief.approvedAt ? ` · ${fmt(brief.approvedAt)}` : ""}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {status === "checked" && perms.approve && (
            <Button variant="gold" asChild>
              <Link href="/approvals">Go to approvals</Link>
            </Button>
          )}
          <Button variant="secondary" asChild>
            <Link href={`/briefs/${brief.id}/preview`}>
              <Eye /> Preview as reader
            </Link>
          </Button>
        </div>
      </header>

      {status === "sent_back" && brief.sentBackNote && (
        <div role="alert" className="border border-amber/40 bg-amber/10 p-4 text-body-sm">
          <span className="font-semibold text-amber-fg">Sent back by the point person:</span>{" "}
          {brief.sentBackNote}
        </div>
      )}

      {/* Progress: stays in view under the top bar while the analyst works down the page. */}
      <div
        className="sticky top-14 z-20 -mx-4 border-b border-line bg-bg px-4 py-3 md:-mx-8 md:px-8"
        aria-live="polite"
      >
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-5 gap-y-2">
          <span className="text-body-sm text-fg-2" data-testid="lines-checked">
            <span className="font-semibold tabular-nums text-fg">{checked}</span>
            <span className="tabular-nums"> / {ordered.length}</span> lines checked
          </span>
          <div className="h-1 min-w-24 flex-1 overflow-hidden bg-line" aria-hidden>
            <div
              className="h-full origin-left bg-gold transition-transform duration-[var(--dur-3)] ease-[var(--ease-out)]"
              style={{ transform: `scaleX(${pct})` }}
            />
          </div>
          {unsourced > 0 && (
            <span className="inline-flex h-[22px] items-center gap-1 bg-red-soft px-2 text-label text-red-fg">
              <AlertTriangle className="size-3 stroke-[2]" aria-hidden /> {unsourced} without a source
            </span>
          )}
          {perms.submit && editable && (
            <Button
              variant="primary"
              onClick={() => act(() => submitBriefAction(brief.id), "Sent for approval.")}
              disabled={pending || problems.length > 0}
              title={problems.map((p) => p.message).join(" ")}
              aria-describedby="submit-hint"
              className={cn(glow && "animate-glow")}
              onAnimationEnd={() => setGlow(false)}
            >
              <Send /> Send for approval
            </Button>
          )}
        </div>
        {perms.submit && editable && problems.length > 0 && (
          <p id="submit-hint" className="mx-auto mt-1.5 max-w-[1100px] text-label font-normal text-fg-3">
            Send for approval unlocks when every line is checked and has a source.{" "}
            {problems.map((p) => p.message).join(" ")}
          </p>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 border border-red/40 bg-red-soft p-4 text-body-sm"
        >
          <div>
            <p className="font-semibold text-red-fg">{error.msg}</p>
            {error.problems?.map((p) => (
              <p key={p.code}>{p.message}</p>
            ))}
          </div>
          <button
            aria-label="Dismiss"
            onClick={() => setError(null)}
            className="p-1 text-fg-2 hover:bg-surface-3 hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>
      )}
      {flash && !error && (
        <p role="status" className="text-body-sm text-gold-fg">
          {flash}
        </p>
      )}

      <div className="mx-auto grid w-full max-w-[1100px] items-start gap-6 xl:grid-cols-[minmax(0,680px)_minmax(0,1fr)]">
        {/* The document */}
        <article className="relative border border-line bg-surface-1 px-2 py-4 sm:px-4 sm:py-6">
          {sections.map((s) => {
            const ls = lines.filter((l) => l.section === s.key);
            if (!ls.length) return null;
            return (
              <section key={s.key} aria-label={s.label} className="mb-4 last:mb-0">
                <h2 className="flex items-baseline gap-2 px-3 pb-1 pt-3 font-sans text-label text-fg-3">
                  {s.label}
                  <span className="deva font-normal" lang="hi">
                    {s.labelHi}
                  </span>
                </h2>
                <ol>
                  {ls.map((l) => {
                    const idx = n++;
                    const isSel = idx === sel;
                    const isEditing = editing === l.id;
                    const done = isChecked(l);
                    const bare = !l.source_ids.length;
                    return (
                      <li
                        key={l.id}
                        ref={(el) => {
                          lineRefs.current[idx] = el;
                        }}
                        tabIndex={0}
                        onFocus={() => setSel(idx)}
                        onClick={() => setSel(idx)}
                        data-line-id={l.id}
                        data-checked={done ? "true" : "false"}
                        aria-label={`Line ${idx + 1}${done ? ", checked" : ""}${bare ? ", no source" : ""}`}
                        className={cn(
                          "group relative flex gap-3 border-b border-line px-3 py-3.5 outline-none transition-colors duration-[var(--dur-1)] last:border-b-0",
                          "focus-visible:bg-surface-2",
                          isSel ? "bg-surface-2" : "hover:bg-surface-2/60",
                          bare && "bar-left [--bar:var(--red)]",
                        )}
                      >
                        {/* The check: a round button that fills gold and draws its mark. */}
                        <div className="pt-0.5">
                          {perms.check && editable ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleCheck(l);
                              }}
                              disabled={!done && bare}
                              aria-pressed={done}
                              aria-label={done ? `Uncheck line ${idx + 1}` : `Check line ${idx + 1}`}
                              title={
                                bare
                                  ? "Link a source first"
                                  : done
                                    ? "Checked. Click to uncheck."
                                    : "Check this line"
                              }
                              className={cn(
                                "grid size-6 place-items-center rounded-full border transition-[background-color,border-color] duration-[var(--dur-2)] ease-[var(--ease-out)]",
                                "disabled:cursor-not-allowed disabled:opacity-40",
                                done
                                  ? "border-gold bg-gold text-[var(--on-gold)]"
                                  : "border-line-strong bg-surface-1 hover:border-fg-2",
                                done && justChecked.has(l.id) && "animate-pop",
                              )}
                            >
                              {done && (
                                <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
                                  <path
                                    d="M3.5 8.5 6.6 11.4 12.5 4.8"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={2.2}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    pathLength={1}
                                    strokeDasharray="1"
                                    className={
                                      justChecked.has(l.id)
                                        ? "animate-draw [animation-duration:200ms]"
                                        : undefined
                                    }
                                  />
                                </svg>
                              )}
                            </button>
                          ) : (
                            <span
                              className={cn(
                                "grid size-6 place-items-center rounded-full border",
                                done ? "border-gold bg-gold" : "border-line",
                              )}
                              aria-hidden
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          {isEditing ? (
                            <div className="flex flex-col gap-2">
                              <label className="sr-only" htmlFor={`edit-${l.id}`}>
                                Edit line {idx + 1}
                              </label>
                              <Textarea
                                id={`edit-${l.id}`}
                                autoFocus
                                className="min-h-20 text-body"
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Escape") setEditing(null);
                                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveEdit();
                                }}
                              />
                              <div className="flex items-center gap-2">
                                <Button size="sm" variant="primary" onClick={saveEdit} disabled={pending}>
                                  Save
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                                  Cancel
                                </Button>
                                <span className="text-label font-normal text-fg-3">
                                  Ctrl+Enter saves · Esc cancels
                                </span>
                              </div>
                            </div>
                          ) : (
                            <p
                              className={cn(
                                "text-body leading-[1.7] transition-colors duration-[var(--dur-2)]",
                                done ? "text-fg" : "text-fg-2",
                                l.language === "hi" && "deva",
                              )}
                              lang={l.language}
                            >
                              {l.text}
                              {l.source_ids.map((sid, i) => {
                                const src = byId.get(sid);
                                return (
                                  <sup key={sid} className="ml-0.5">
                                    <a
                                      href={`#src-${sid}`}
                                      aria-label={
                                        src
                                          ? `Source ${i + 1}: ${src.outlet}, ${src.title}`
                                          : `Source ${i + 1}`
                                      }
                                      className="group/src relative px-0.5 font-sans text-[11px] font-semibold text-blue-fg transition-colors hover:text-fg focus-visible:text-fg"
                                    >
                                      {i + 1}
                                      {src && (
                                        <span
                                          role="tooltip"
                                          className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-2 w-72 -translate-x-1/2 translate-y-1 border border-line-strong bg-surface-3 p-3 text-left text-label font-normal leading-snug text-fg opacity-0 transition-[opacity,transform] duration-[var(--dur-2)] ease-[var(--ease-out)] group-hover/src:visible group-hover/src:translate-y-0 group-hover/src:opacity-100 group-focus-visible/src:visible group-focus-visible/src:translate-y-0 group-focus-visible/src:opacity-100"
                                        >
                                          <span className="block text-fg-3">
                                            {src.outlet} · {fmt(src.published_at)}
                                          </span>
                                          <span
                                            className={cn(
                                              "mt-1 block text-body-sm font-medium",
                                              src.language === "hi" && "deva",
                                            )}
                                            lang={src.language}
                                          >
                                            {src.title}
                                          </span>
                                        </span>
                                      )}
                                    </a>
                                  </sup>
                                );
                              })}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {l.ai_drafted && <AiLabel checked={done} />}
                            {l.needs_native_review && (
                              <span className="inline-flex h-5 items-center bg-amber/15 px-1.5 text-[11px] font-medium text-amber-fg">
                                Native {l.language} check needed
                              </span>
                            )}
                            {bare && (
                              <span className="inline-flex h-5 items-center bg-red-soft px-1.5 text-[11px] font-medium text-red-fg">
                                No source
                              </span>
                            )}
                            {l.checked_at && (
                              <span className="text-[11px] text-fg-3">
                                Checked by {l.checker ?? "analyst"}
                              </span>
                            )}
                          </div>
                        </div>

                        {editable && !isEditing && perms.edit && (
                          <div className="flex shrink-0 items-start gap-0.5 transition-opacity duration-[var(--dur-1)] group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0">
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label={`Edit line ${idx + 1}`}
                              onClick={() => beginEdit(l)}
                              disabled={pending}
                              className="md:size-8"
                            >
                              <Pencil />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label={`Delete line ${idx + 1}`}
                              disabled={pending || ordered.length <= 1}
                              className="md:size-8"
                              onClick={() => {
                                if (confirm("Delete this line from the brief?"))
                                  act(() => deleteLineAction(l.id), "Line deleted.");
                              }}
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
          <div
            className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-3 pt-4 text-label font-normal text-fg-3"
            aria-label="Keyboard shortcuts"
          >
            <span className="flex items-center gap-1">
              <Kbd>J</Kbd>
              <Kbd>K</Kbd> move
            </span>
            <span className="flex items-center gap-1">
              <Kbd>C</Kbd> check
            </span>
            <span className="flex items-center gap-1">
              <Kbd>E</Kbd> edit
            </span>
          </div>
        </article>

        {/* Sources and history */}
        <aside className="flex flex-col gap-4 xl:sticky xl:top-32">
          <Card>
            <CardHeader
              label="Sources"
              action={
                current ? (
                  <span className="text-label font-normal text-fg-3">For line {sel + 1}</span>
                ) : undefined
              }
            />
            {sources.length === 0 ? (
              <p className="px-5 pb-5 text-body-sm text-fg-2">
                No sources found for this brief&apos;s issues.
              </p>
            ) : (
              <ul
                className="max-h-[28rem] divide-y divide-line overflow-y-auto"
                aria-label="Sources"
                tabIndex={0}
              >
                {sources.map((s) => {
                  const onLine = !!current?.source_ids.includes(s.id);
                  return (
                    <li
                      key={s.id}
                      id={`src-${s.id}`}
                      className={cn(
                        "px-5 py-3 text-body-sm transition-colors target:bg-gold-soft",
                        onLine && "bg-surface-2",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            className={cn("font-medium leading-snug", s.language === "hi" && "deva")}
                            lang={s.language}
                          >
                            {s.title}
                          </p>
                          <p className="text-label font-normal text-fg-3">
                            {s.outlet} · {fmt(s.published_at)}{" "}
                            {s.is_sample && <span className="text-gold-fg">· Sample</span>}
                          </p>
                        </div>
                        {s.url && (
                          <a
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Open source"
                            className="text-fg-2 hover:text-fg"
                          >
                            <ExternalLink className="size-4 stroke-[1.75]" />
                          </a>
                        )}
                      </div>
                      <p
                        className={cn(
                          "mt-1 line-clamp-2 text-label font-normal text-fg-2",
                          s.language === "hi" && "deva",
                        )}
                        lang={s.language}
                      >
                        {s.excerpt}
                      </p>
                      {current && editable && perms.edit && (
                        <Button
                          size="sm"
                          variant={onLine ? "ghost" : "secondary"}
                          className="mt-2"
                          disabled={pending}
                          onClick={() => act(() => linkSourceAction(current.id, s.id, !onLine))}
                        >
                          {onLine ? <Link2Off /> : <Link2 />}
                          {onLine ? `Remove from line ${sel + 1}` : `Link to line ${sel + 1}`}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader label="Edit history" />
            {current && current.history.length > 0 && (
              <div className="border-b border-line px-5 pb-3 text-label font-normal">
                <p className="mb-1 text-fg-3">Line {sel + 1}</p>
                <ul className="space-y-1">
                  {current.history
                    .slice()
                    .reverse()
                    .map((h, i) => (
                      <li key={i}>
                        <span className="font-medium text-fg">{h.by}</span> {h.action}{" "}
                        <span className="text-fg-3">· {fmt(h.at)}</span>
                        {h.before && <div className="text-fg-3 line-through">{h.before}</div>}
                      </li>
                    ))}
                </ul>
              </div>
            )}
            <ul className="max-h-72 divide-y divide-line overflow-y-auto pb-2 text-label font-normal">
              {history.map((h) => (
                <li key={h.id} className="flex justify-between gap-2 px-5 py-2">
                  <span>
                    <span className="font-medium text-fg">{h.user}</span>{" "}
                    <span className="text-fg-2">{ACTION_WORDS[h.action] ?? h.action}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-fg-3">{fmt(h.at)}</span>
                </li>
              ))}
              {history.length === 0 && (
                <li className="px-5 py-2 text-fg-2">The AI draft. No one has touched it yet.</li>
              )}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-grid h-5 min-w-5 place-items-center border border-line border-b-line-strong bg-surface-2 px-1 font-sans text-[11px] font-medium text-fg-2">
      {children}
    </kbd>
  );
}
