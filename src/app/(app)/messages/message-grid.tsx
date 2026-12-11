"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useBusy } from "@/lib/hooks/use-busy";
import { Clapperboard, Pencil } from "lucide-react";
import { Button } from "@/components/ui-premium/button";
import { Card } from "@/components/ui-premium/card";
import { Textarea } from "@/components/ui-premium/input";
import { StatusPill } from "@/components/ui-premium/status-pill";
import { cn } from "@/lib/utils";
import { AiLabel } from "@/components/briefs/status-badge";
import type { MessageRow } from "@/lib/queries/content";
import { checkMessageAction, editMessageAction, filmFromScriptAction } from "../films/actions";

const CHANNELS = [
  { key: "speech_points", label: "Speech points" },
  { key: "whatsapp_text", label: "WhatsApp text" },
  { key: "script", label: "30 second film script" },
] as const;

type Src = { id: string; title: string; outlet: string | null; url: string | null };

export function MessageGrid(props: {
  issue: { id: string; title: string; seat: string };
  languages: { code: string; name: string }[];
  messages: MessageRow[];
  sources: Src[];
  myLanguages: string[];
  canEdit: boolean;
  canCheck: boolean;
  canMakeFilm: boolean;
}) {
  const present = props.languages.filter((l) => props.messages.some((m) => m.language === l.code));
  return (
    <section aria-label={`Messages for ${props.issue.title}`} className="flex min-w-0 flex-col gap-4">
      <div>
        <p className="text-label text-accent">{props.issue.seat}</p>
        <h2 className="font-display text-heading text-fg">{props.issue.title}</h2>
      </div>
      {CHANNELS.map((ch) => (
        <div key={ch.key} className="flex flex-col gap-2">
          <h3 className="text-label text-fg-3">{ch.label}</h3>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {present.map((l) => {
              const m = props.messages.find((x) => x.language === l.code && x.channel === ch.key);
              return m ? <MessageCell key={m.id} m={m} lang={l} {...props} /> : null;
            })}
          </div>
        </div>
      ))}
      <Card className="p-5">
        <h3 className="mb-3 text-label text-fg-3">Sources behind these drafts</h3>
        <ul className="flex flex-col gap-1.5 text-body-sm text-fg">
          {props.sources.map((s) => (
            <li key={s.id}>
              {s.url ? (
                <a
                  className="underline decoration-line-strong underline-offset-2 transition-colors hover:text-accent"
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {s.title}
                </a>
              ) : (
                s.title
              )}{" "}
              <span className="text-fg-3">{s.outlet ? `· ${s.outlet}` : ""}</span>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}

function MessageCell({
  m,
  lang,
  myLanguages,
  canEdit,
  canCheck,
  canMakeFilm,
}: {
  m: MessageRow;
  lang: { code: string; name: string };
  myLanguages: string[];
  canEdit: boolean;
  canCheck: boolean;
  canMakeFilm: boolean;
}) {
  const [pending, start] = useBusy();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(m.text);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [filmId, setFilmId] = useState<string | null>(null);
  const checked = m.status === "checked";
  // Shown at once; the server's answer (or a refusal) sets it right after.
  const [box, setBox] = useState(checked);
  useEffect(() => setBox(checked), [checked]);
  const mine = myLanguages.includes(m.language);

  const go = (fn: () => ReturnType<typeof checkMessageAction>, after?: (r: { id?: string }) => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setMsg(r.message ? { ok: true, text: r.message } : null);
        after?.(r);
      } else setMsg({ ok: false, text: r.error });
    });

  return (
    <Card
      className="flex w-80 shrink-0 flex-col overflow-hidden"
      data-message-id={m.id}
      data-language={m.language}
      data-channel={m.channel}
      data-status={m.status}
      aria-label={`${lang.name} ${m.channel}`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <span className="text-body-sm font-semibold text-fg">{lang.name}</span>
        {checked ? (
          <StatusPill status="approved">Checked{m.checker ? ` by ${m.checker}` : ""}</StatusPill>
        ) : m.needs_native_review ? (
          <StatusPill status="behind">Needs native review</StatusPill>
        ) : (
          <StatusPill status="draft" />
        )}
      </div>
      {editing ? (
        <div className="flex flex-col gap-2 p-4">
          <Textarea
            aria-label={`Edit ${lang.name} draft`}
            lang={m.language}
            className={cn("min-h-48", m.language !== "en" && "deva")}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="primary"
              loading={pending}
              onClick={() =>
                go(
                  () => editMessageAction(m.id, text),
                  () => setEditing(false),
                )
              }
            >
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => (setEditing(false), setText(m.text))}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <p
          lang={m.language}
          className={cn(
            "flex-1 whitespace-pre-wrap p-4 text-body-sm leading-relaxed text-fg",
            m.language !== "en" && "deva",
          )}
        >
          {m.text}
        </p>
      )}
      <div className="flex flex-col gap-2.5 border-t border-line bg-surface-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <AiLabel checked={checked} />
          <span className="text-label font-normal text-fg-3">{m.source_ids.length} sources</span>
        </div>
        {canCheck && (
          <label
            className={cn(
              "flex min-h-9 items-center gap-2 text-body-sm",
              mine ? "cursor-pointer text-fg" : "text-fg-3",
            )}
          >
            <input
              type="checkbox"
              className="size-4 accent-[var(--gold)]"
              checked={box}
              disabled={pending || !mine}
              onChange={(e) => {
                const next = e.target.checked;
                setBox(next);
                start(async () => {
                  const r = await checkMessageAction(m.id, next);
                  if (r.ok) {
                    setMsg(null);
                  } else {
                    setBox(!next);
                    setMsg({ ok: false, text: r.error });
                  }
                });
              }}
              aria-label={`Native review ${lang.name}`}
            />
            {mine ? `I read ${lang.name} and checked this` : `Needs a ${lang.name} reader`}
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          {canEdit && !editing && (
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
              <Pencil /> Edit
            </Button>
          )}
          {canMakeFilm && m.channel === "script" && checked && (
            <Button
              size="sm"
              variant="gold"
              loading={pending}
              onClick={() =>
                go(
                  () => filmFromScriptAction(m.id),
                  (r) => setFilmId(r.id ?? null),
                )
              }
            >
              <Clapperboard /> Make film
            </Button>
          )}
        </div>
        {msg && (
          <p role="status" className={cn("text-label font-normal", msg.ok ? "text-gold-fg" : "text-accent")}>
            {msg.text}{" "}
            {filmId && (
              <Link className="underline underline-offset-2" href={`/films#film-${filmId}`}>
                Open in film bank
              </Link>
            )}
          </p>
        )}
      </div>
    </Card>
  );
}
