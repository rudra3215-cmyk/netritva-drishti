"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AlertTriangle, Check, ExternalLink, Eye, Keyboard, Link2, Link2Off, Pencil, Send, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AiLabel, BriefStatusBadge } from "@/components/briefs/status-badge";
import { isEditable, submitProblems, type BriefStatus, type Problem } from "@/lib/briefs/rules";
import { cn } from "@/lib/utils";
import { checkLineAction, deleteLineAction, editLineAction, linkSourceAction, submitBriefAction, type ActionResult } from "../actions";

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
  brief: { id: string; date: string; status: string; title: string; seatNumber: number | null; sentBackNote: string | null; approver: string | null; approvedAt: string | null };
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
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sel, setSel] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<{ msg: string; problems?: Problem[] } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const lineRefs = useRef<(HTMLLIElement | null)[]>([]);

  const status = brief.status as BriefStatus;
  const editable = isEditable(status);
  const byId = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const ordered = useMemo(() => sections.flatMap((s) => lines.filter((l) => l.section === s.key)), [sections, lines]);
  const current = ordered[sel];
  const problems = submitProblems(status, ordered);
  const checked = ordered.filter((l) => l.checked_at).length;
  const unsourced = ordered.filter((l) => !l.source_ids.length).length;
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat("en-IN", { timeZone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));

  useEffect(() => {
    if (sel >= ordered.length && ordered.length) setSel(ordered.length - 1);
  }, [ordered.length, sel]);

  const act = useCallback(
    (fn: () => Promise<ActionResult>, ok?: string) =>
      start(async () => {
        const r = await fn();
        if (!r.ok) setError({ msg: r.error, problems: r.problems });
        else {
          setError(null);
          setFlash(r.message ?? ok ?? null);
          router.refresh();
        }
      }),
    [router],
  );

  const toggleCheck = useCallback(
    (l: Line) => {
      if (!perms.check || !editable) return;
      act(() => checkLineAction(l.id, !l.checked_at));
    },
    [act, editable, perms.check],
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
      if (t.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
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

  let n = 0;
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">
            <Link href={`/briefs?date=${brief.date}`} className="hover:underline">
              Brief review
            </Link>{" "}
            · 7 am brief for {brief.date}
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight">{brief.title}</h1>
        </div>
        <Button variant="outline" asChild>
          <Link href={`/briefs/${brief.id}/preview`}>
            <Eye /> Preview as reader
          </Link>
        </Button>
      </section>

      {status === "sent_back" && brief.sentBackNote && (
        <div role="alert" className="rounded-md border border-bad/50 bg-bad/10 p-3 text-sm">
          <span className="font-semibold text-bad">Sent back by the point person:</span> {brief.sentBackNote}
        </div>
      )}

      {/* Status bar */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-panel/95 p-3 backdrop-blur" aria-live="polite">
        <BriefStatusBadge status={status} />
        <span className="tabular text-sm" data-testid="lines-checked">
          <span className="font-bold">{checked}</span> / {ordered.length} lines checked
        </span>
        <div className="h-1.5 w-32 overflow-hidden rounded bg-line" aria-hidden>
          <div className="h-full bg-ok transition-all" style={{ width: `${ordered.length ? (100 * checked) / ordered.length : 0}%` }} />
        </div>
        {unsourced > 0 && (
          <Badge variant="bad">
            <AlertTriangle className="size-3" /> {unsourced} without a source
          </Badge>
        )}
        {brief.approver && (
          <span className="text-xs text-muted">
            Approved by {brief.approver}
            {brief.approvedAt ? ` · ${fmt(brief.approvedAt)}` : ""}
          </span>
        )}
        <span className="ml-auto hidden items-center gap-1 text-[11px] text-muted lg:inline-flex">
          <Keyboard className="size-3.5" aria-hidden /> j / k move · c check · e edit
        </span>
        {perms.submit && editable && (
          <Button
            onClick={() => act(() => submitBriefAction(brief.id), "Sent for approval.")}
            disabled={pending || problems.length > 0}
            title={problems.map((p) => p.message).join(" ")}
            aria-describedby="submit-hint"
          >
            <Send /> Send for approval
          </Button>
        )}
        {status === "checked" && perms.approve && (
          <Button variant="gold" asChild>
            <Link href="/approvals">Go to approvals</Link>
          </Button>
        )}
      </div>
      {perms.submit && editable && problems.length > 0 && (
        <p id="submit-hint" className="-mt-2 text-xs text-muted">
          Send for approval unlocks when every line is checked and has a source. {problems.map((p) => p.message).join(" ")}
        </p>
      )}

      {error && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-md border border-bad/50 bg-bad/10 p-3 text-sm">
          <div>
            <p className="font-semibold text-bad">{error.msg}</p>
            {error.problems?.map((p) => (
              <p key={p.code}>{p.message}</p>
            ))}
          </div>
          <button aria-label="Dismiss" onClick={() => setError(null)}>
            <X className="size-4" />
          </button>
        </div>
      )}
      {flash && !error && (
        <p role="status" className="text-sm text-ok">
          {flash}
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        {/* Left: the draft */}
        <Card className="overflow-hidden">
          {sections.map((s) => {
            const ls = lines.filter((l) => l.section === s.key);
            if (!ls.length) return null;
            return (
              <section key={s.key} aria-label={s.label} className="border-b border-line last:border-0">
                <h2 className="flex items-baseline gap-2 bg-panel-2 px-4 py-2 text-xs font-bold uppercase tracking-widest text-muted">
                  {s.label}
                  <span className="deva font-normal normal-case tracking-normal" lang="hi">
                    {s.labelHi}
                  </span>
                </h2>
                <ol className="divide-y divide-line">
                  {ls.map((l) => {
                    const idx = n++;
                    const isSel = idx === sel;
                    const isEditing = editing === l.id;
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
                        data-checked={l.checked_at ? "true" : "false"}
                        aria-label={`Line ${idx + 1}${l.checked_at ? ", checked" : ""}${l.source_ids.length ? "" : ", no source"}`}
                        className={cn(
                          "group relative flex gap-3 px-4 py-3 outline-none transition-colors",
                          isSel ? "bg-gold/10 shadow-[inset_3px_0_0_var(--color-gold)]" : "hover:bg-panel-2/60",
                          !l.source_ids.length && "shadow-[inset_3px_0_0_var(--color-bad)]",
                        )}
                      >
                        <span className="tabular mt-0.5 w-5 shrink-0 text-xs font-bold text-muted">{idx + 1}</span>
                        <div className="min-w-0 flex-1">
                          {isEditing ? (
                            <div className="flex flex-col gap-2">
                              <label className="sr-only" htmlFor={`edit-${l.id}`}>
                                Edit line {idx + 1}
                              </label>
                              <textarea
                                id={`edit-${l.id}`}
                                autoFocus
                                className="min-h-20 w-full rounded-md border border-line bg-panel-2 p-2 text-sm"
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Escape") setEditing(null);
                                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveEdit();
                                }}
                              />
                              <div className="flex gap-2">
                                <Button size="sm" onClick={saveEdit} disabled={pending}>
                                  Save
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                                  Cancel
                                </Button>
                                <span className="self-center text-[11px] text-muted">Ctrl+Enter saves · Esc cancels</span>
                              </div>
                            </div>
                          ) : (
                            <p className={cn("text-sm leading-relaxed", l.language === "hi" && "deva")} lang={l.language}>
                              {l.text}
                            </p>
                          )}
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {l.ai_drafted && <AiLabel checked={!!l.checked_at} />}
                            {l.needs_native_review && <Badge variant="warn">Native {l.language} check needed</Badge>}
                            {l.source_ids.length === 0 ? (
                              <Badge variant="bad">No source</Badge>
                            ) : (
                              l.source_ids.map((sid, i) => {
                                const s = byId.get(sid);
                                return (
                                  <a
                                    key={sid}
                                    href={`#src-${sid}`}
                                    title={s ? `${s.outlet}: ${s.title}` : "Source"}
                                    className="group/src relative rounded border border-line px-1.5 py-0.5 text-[11px] text-muted hover:border-fg hover:text-fg focus:border-gold"
                                  >
                                    S{i + 1} · {s?.outlet ?? "source"}
                                    {s && (
                                      <span
                                        role="tooltip"
                                        className="pointer-events-none absolute bottom-full left-0 z-20 mb-1 hidden w-72 rounded-md border border-line bg-panel p-2 text-left text-xs text-fg shadow-lg group-hover/src:block group-focus/src:block"
                                      >
                                        <span className="block font-semibold">{s.title}</span>
                                        <span className="block text-muted">
                                          {s.outlet} · {fmt(s.published_at)}
                                        </span>
                                      </span>
                                    )}
                                  </a>
                                );
                              })
                            )}
                            {l.checked_at && <span className="text-[11px] text-ok">Checked by {l.checker ?? "analyst"}</span>}
                          </div>
                        </div>
                        {editable && !isEditing && (
                          <div className="flex shrink-0 items-start gap-1">
                            {perms.check && (
                              <Button
                                size="sm"
                                variant={l.checked_at ? "subtle" : "outline"}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleCheck(l);
                                }}
                                disabled={pending || (!l.checked_at && !l.source_ids.length)}
                                aria-pressed={!!l.checked_at}
                                aria-label={l.checked_at ? `Uncheck line ${idx + 1}` : `Check line ${idx + 1}`}
                                title={!l.source_ids.length ? "Link a source first" : undefined}
                                className={cn(l.checked_at && "text-ok")}
                              >
                                <Check /> {l.checked_at ? "Checked" : "Check"}
                              </Button>
                            )}
                            {perms.edit && (
                              <>
                                <Button size="icon" variant="ghost" aria-label={`Edit line ${idx + 1}`} onClick={() => beginEdit(l)} disabled={pending}>
                                  <Pencil />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  aria-label={`Delete line ${idx + 1}`}
                                  disabled={pending || ordered.length <= 1}
                                  onClick={() => {
                                    if (confirm("Delete this line from the brief?")) act(() => deleteLineAction(l.id), "Line deleted.");
                                  }}
                                >
                                  <Trash2 />
                                </Button>
                              </>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </Card>

        {/* Right: sources and history */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Sources</CardTitle>
              {current && <span className="text-xs text-muted">For line {sel + 1}</span>}
            </CardHeader>
            {sources.length === 0 ? (
              <p className="p-4 text-sm text-muted">No sources found for this brief&apos;s issues.</p>
            ) : (
              <ul className="max-h-[32rem] divide-y divide-line overflow-y-auto" aria-label="Sources">
                {sources.map((s) => {
                  const onLine = !!current?.source_ids.includes(s.id);
                  return (
                    <li key={s.id} id={`src-${s.id}`} className={cn("p-3 text-sm target:bg-gold/10", onLine && "bg-ok/5")}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className={cn("font-semibold leading-snug", s.language === "hi" && "deva")} lang={s.language}>
                            {s.title}
                          </p>
                          <p className="text-xs text-muted">
                            {s.outlet} · {fmt(s.published_at)} {s.is_sample && <span className="text-gold">· Sample</span>}
                          </p>
                        </div>
                        {s.url && (
                          <a href={s.url} target="_blank" rel="noreferrer" aria-label="Open source" className="text-muted hover:text-fg">
                            <ExternalLink className="size-4" />
                          </a>
                        )}
                      </div>
                      <p className={cn("mt-1 line-clamp-2 text-xs text-muted", s.language === "hi" && "deva")} lang={s.language}>
                        {s.excerpt}
                      </p>
                      {current && editable && perms.edit && (
                        <Button
                          size="sm"
                          variant={onLine ? "ghost" : "outline"}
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
            <CardHeader>
              <CardTitle>Edit history</CardTitle>
            </CardHeader>
            {current && current.history.length > 0 && (
              <div className="border-b border-line p-3 text-xs">
                <p className="mb-1 font-semibold text-muted">Line {sel + 1}</p>
                <ul className="space-y-1">
                  {current.history
                    .slice()
                    .reverse()
                    .map((h, i) => (
                      <li key={i}>
                        <span className="font-semibold">{h.by}</span> {h.action} <span className="text-muted">· {fmt(h.at)}</span>
                        {h.before && <div className="text-muted line-through">{h.before}</div>}
                      </li>
                    ))}
                </ul>
              </div>
            )}
            <ul className="max-h-72 divide-y divide-line overflow-y-auto text-xs">
              {history.map((h) => (
                <li key={h.id} className="flex justify-between gap-2 px-3 py-2">
                  <span>
                    <span className="font-semibold">{h.user}</span> {ACTION_WORDS[h.action] ?? h.action}
                  </span>
                  <span className="tabular shrink-0 text-muted">{fmt(h.at)}</span>
                </li>
              ))}
              {history.length === 0 && <li className="px-3 py-2 text-muted">The AI draft. No one has touched it yet.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
