"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Clapperboard, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
        <p className="text-xs font-bold uppercase tracking-widest text-muted">{props.issue.seat}</p>
        <h2 className="text-xl font-bold">{props.issue.title}</h2>
      </div>
      {CHANNELS.map((ch) => (
        <div key={ch.key} className="flex flex-col gap-2">
          <h3 className="text-sm font-bold uppercase tracking-widest text-muted">{ch.label}</h3>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {present.map((l) => {
              const m = props.messages.find((x) => x.language === l.code && x.channel === ch.key);
              return m ? <MessageCell key={m.id} m={m} lang={l} {...props} /> : null;
            })}
          </div>
        </div>
      ))}
      <Card className="p-4">
        <h3 className="mb-2 text-sm font-bold uppercase tracking-widest text-muted">Sources behind these drafts</h3>
        <ul className="flex flex-col gap-1 text-sm">
          {props.sources.map((s) => (
            <li key={s.id}>
              {s.url ? (
                <a className="underline" href={s.url} target="_blank" rel="noreferrer">
                  {s.title}
                </a>
              ) : (
                s.title
              )}{" "}
              <span className="text-muted">{s.outlet ? `· ${s.outlet}` : ""}</span>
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
  const router = useRouter();
  const [pending, start] = useTransition();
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
        router.refresh();
      } else setMsg({ ok: false, text: r.error });
    });

  return (
    <Card
      className="flex w-80 shrink-0 flex-col"
      data-message-id={m.id}
      data-language={m.language}
      data-channel={m.channel}
      data-status={m.status}
      aria-label={`${lang.name} ${m.channel}`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <span className="text-sm font-bold">{lang.name}</span>
        {checked ? (
          <Badge variant="ok">Checked{m.checker ? ` by ${m.checker}` : ""}</Badge>
        ) : m.needs_native_review ? (
          <Badge variant="warn">Needs native review</Badge>
        ) : (
          <Badge variant="outline">Draft</Badge>
        )}
      </div>
      {editing ? (
        <div className="flex flex-col gap-2 p-3">
          <textarea
            aria-label={`Edit ${lang.name} draft`}
            className="min-h-48 w-full rounded-md border border-line bg-bg p-2 text-sm"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={pending}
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
        <p className="flex-1 whitespace-pre-wrap p-3 text-sm leading-relaxed">{m.text}</p>
      )}
      <div className="flex flex-col gap-2 border-t border-line bg-panel-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <AiLabel checked={checked} />
          <span className="text-[11px] text-muted">{m.source_ids.length} sources</span>
        </div>
        {canCheck && (
          <label className={`flex items-center gap-2 text-sm ${mine ? "" : "text-muted"}`}>
            <input
              type="checkbox"
              checked={box}
              disabled={pending || !mine}
              onChange={(e) => {
                const next = e.target.checked;
                setBox(next);
                start(async () => {
                  const r = await checkMessageAction(m.id, next);
                  if (r.ok) {
                    setMsg(null);
                    router.refresh();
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
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              <Pencil /> Edit
            </Button>
          )}
          {canMakeFilm && m.channel === "script" && checked && (
            <Button size="sm" variant="gold" disabled={pending} onClick={() => go(() => filmFromScriptAction(m.id), (r) => setFilmId(r.id ?? null))}>
              <Clapperboard /> Make film
            </Button>
          )}
        </div>
        {msg && (
          <p role="status" className={`text-xs ${msg.ok ? "text-ok" : "text-bad"}`}>
            {msg.text} {filmId && <Link className="underline" href={`/films#film-${filmId}`}>Open in film bank</Link>}
          </p>
        )}
      </div>
    </Card>
  );
}
