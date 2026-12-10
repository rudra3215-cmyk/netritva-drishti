"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CalendarClock, Check, Send, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AiLabel } from "@/components/briefs/status-badge";
import { addDays } from "@/lib/dates";
import { daysUntilPlayable } from "@/lib/rules/mcmc";
import type { FilmCard } from "@/lib/queries/content";
import {
  clearFilmAction,
  decideFilmAction,
  expireFilmAction,
  markEditedAction,
  rejectFilmAction,
  scheduleFilmAction,
  submitMcmcAction,
  type ContentResult,
} from "./actions";

type Screen = { id: string; seat_id: string | null; size: string; status: string; label: string; seat_number: number | null };
type Can = { edit: boolean; approve: boolean; mcmc: boolean; schedule: boolean };

const COLUMNS = [
  { key: "scripting", label: "Scripting", statuses: ["scripting"] },
  { key: "edited", label: "Edited", statuses: ["edited"] },
  { key: "submitted", label: "Submitted to MCMC", statuses: ["submitted"] },
  { key: "cleared", label: "Cleared", statuses: ["cleared"] },
  { key: "closed", label: "Expired or rejected", statuses: ["expired", "rejected"] },
] as const;

export function FilmBoard({ films, screens, today, leadDays, can }: { films: FilmCard[]; screens: Screen[]; today: string; leadDays: number; can: Can }) {
  const [seat, setSeat] = useState("all");
  const seatOptions = [...new Map(films.filter((f) => f.seat_number).map((f) => [f.seat_id!, `${f.seat_number} ${f.seat_name}`])).entries()];
  const shown = films.filter((f) => seat === "all" || (seat === "party" ? !f.seat_id : f.seat_id === seat));
  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2 text-sm">
        Seat
        <select className="rounded-md border border-line bg-panel px-2 py-1" value={seat} onChange={(e) => setSeat(e.target.value)} aria-label="Filter by seat">
          <option value="all">All films</option>
          <option value="party">Party-wide only</option>
          {seatOptions.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-3 overflow-x-auto md:grid-cols-5" role="list" aria-label="Film board">
        {COLUMNS.map((col) => {
          const items = shown.filter((f) => (col.statuses as readonly string[]).includes(f.status));
          return (
            <section key={col.key} aria-label={col.label} data-column={col.key} className="flex min-w-60 flex-col gap-2 rounded-lg bg-panel-2/50 p-2">
              <h2 className="flex items-center justify-between px-1 text-xs font-bold uppercase tracking-widest text-muted">
                {col.label} <span className="tabular">{items.length}</span>
              </h2>
              {items.map((f) => (
                <FilmCardView key={f.id} f={f} screens={screens} today={today} leadDays={leadDays} can={can} />
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function FilmCardView({ f, screens, today, leadDays, can }: { f: FilmCard; screens: Screen[]; today: string; leadDays: number; can: Can }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [open, setOpen] = useState<null | "back" | "clear" | "reject" | "schedule">(null);
  const [note, setNote] = useState("");
  const [clearedOn, setClearedOn] = useState(today);
  const [ref, setRef] = useState("");
  const usable = screens.filter((s) => (!f.seat_id || !s.seat_id || s.seat_id === f.seat_id) && f.sizes.includes(s.size as never));
  const [screenId, setScreenId] = useState(usable[0]?.id ?? "");
  const [playDate, setPlayDate] = useState(f.earliest_play_date && f.earliest_play_date > today ? f.earliest_play_date : today);
  const [slot, setSlot] = useState("evening");
  const days = daysUntilPlayable(f.earliest_play_date, today);

  const go = (fn: () => Promise<ContentResult>) => {
    setMsg(null);
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: r.message ?? "Done." } : { ok: false, text: r.error });
      if (r.ok) {
        setOpen(null);
        router.refresh();
      }
    });
  };

  return (
    <Card id={`film-${f.id}`} className="flex flex-col gap-2 p-3 text-sm" data-film-id={f.id} data-status={f.status} aria-label={`Film ${f.title}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold leading-snug">{f.title}</h3>
        {f.is_sample && <Badge variant="outline">Sample</Badge>}
      </div>
      <p className="text-xs text-muted">
        {f.seat_number ? `${f.seat_number} ${f.seat_name}` : "Party-wide"} · {f.sizes.join(", ")}
      </p>
      {f.status === "cleared" && f.earliest_play_date && (
        <p className="flex items-center gap-1 text-xs" data-testid="earliest-play">
          <CalendarClock className="size-3.5" />
          Earliest play <span className="font-semibold tabular">{f.earliest_play_date}</span>
          {days ? <Badge variant="warn">in {days} {days === 1 ? "day" : "days"}</Badge> : <Badge variant="ok">playable</Badge>}
        </p>
      )}
      {f.status === "submitted" && f.submitted_at && <p className="text-xs text-muted">Filed {new Date(f.submitted_at).toISOString().slice(0, 10)}</p>}
      {f.status === "edited" &&
        (f.approved_at ? (
          <Badge variant="ok">Approved by {f.approver ?? "point person"}</Badge>
        ) : (
          <Badge variant="gold">Waiting for point person</Badge>
        ))}
      {f.note && <p className="rounded bg-panel-2 px-2 py-1 text-xs text-warn">{f.note}</p>}
      {f.clearance_ref && <p className="text-[11px] text-muted">MCMC ref {f.clearance_ref}</p>}
      {f.ai_drafted && <AiLabel checked={f.status !== "scripting"} />}

      <div className="flex flex-wrap gap-1.5">
        {can.edit && f.status === "scripting" && (
          <Button size="sm" variant="outline" disabled={pending} onClick={() => go(() => markEditedAction(f.id))}>
            Mark edited
          </Button>
        )}
        {can.approve && f.status === "edited" && !f.approved_at && (
          <>
            <Button size="sm" variant="gold" disabled={pending} onClick={() => go(() => decideFilmAction(f.id, "approve"))}>
              <Check /> Approve
            </Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => setOpen("back")}>
              <Undo2 /> Send back
            </Button>
          </>
        )}
        {can.mcmc && f.status === "edited" && f.approved_at && (
          <Button size="sm" variant="outline" disabled={pending} onClick={() => go(() => submitMcmcAction(f.id))}>
            <Send /> Submit to MCMC
          </Button>
        )}
        {can.mcmc && f.status === "submitted" && (
          <>
            <Button size="sm" variant="gold" disabled={pending} onClick={() => setOpen("clear")}>
              Record clearance
            </Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => setOpen("reject")}>
              Rejected
            </Button>
          </>
        )}
        {can.schedule && f.status === "cleared" && (
          <Button size="sm" variant="outline" disabled={pending} onClick={() => setOpen("schedule")}>
            Schedule
          </Button>
        )}
        {can.mcmc && f.status === "cleared" && (
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => go(() => expireFilmAction(f.id))}>
            Expire
          </Button>
        )}
      </div>

      {(open === "back" || open === "reject") && (
        <div className="flex flex-col gap-2">
          <textarea
            aria-label={open === "back" ? "What needs to change" : "MCMC reason"}
            className="min-h-16 rounded-md border border-line bg-bg p-2 text-sm"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Button size="sm" disabled={pending || !note.trim()} onClick={() => go(() => (open === "back" ? decideFilmAction(f.id, "send_back", note) : rejectFilmAction(f.id, note)))}>
            {open === "back" ? "Send back" : "Mark rejected"}
          </Button>
        </div>
      )}
      {open === "clear" && (
        <div className="flex flex-col gap-2">
          <label className="text-xs">
            Cleared on
            <input type="date" max={today} className="ml-2 rounded border border-line bg-bg px-1" value={clearedOn} onChange={(e) => setClearedOn(e.target.value)} />
          </label>
          <label className="text-xs">
            MCMC ref
            <input aria-label="MCMC ref" className="ml-2 w-32 rounded border border-line bg-bg px-1" value={ref} onChange={(e) => setRef(e.target.value)} />
          </label>
          <p className="text-[11px] text-muted">Earliest play date will be {clearedOn ? addDays(clearedOn, leadDays) : "?"}.</p>
          <Button size="sm" disabled={pending || !ref.trim()} onClick={() => go(() => clearFilmAction(f.id, clearedOn, ref))}>
            Save clearance
          </Button>
        </div>
      )}
      {open === "schedule" && (
        <form
          className="flex flex-col gap-2"
          aria-label="Schedule film"
          onSubmit={(e) => {
            e.preventDefault();
            go(() => scheduleFilmAction(f.id, screenId, playDate, slot));
          }}
        >
          <select aria-label="Screen" className="rounded border border-line bg-bg px-1 py-1 text-xs" value={screenId} onChange={(e) => setScreenId(e.target.value)}>
            {usable.map((s) => (
              <option key={s.id} value={s.id}>
                {s.seat_number ? `${s.seat_number} · ` : ""}
                {s.label} ({s.size}
                {s.status !== "active" ? `, ${s.status}` : ""})
              </option>
            ))}
          </select>
          {/* The date picker allows any day on purpose: the server enforces rule 6 and says why. */}
          <input aria-label="Play date" type="date" className="rounded border border-line bg-bg px-1 text-xs" value={playDate} onChange={(e) => setPlayDate(e.target.value)} />
          <select aria-label="Slot" className="rounded border border-line bg-bg px-1 py-1 text-xs" value={slot} onChange={(e) => setSlot(e.target.value)}>
            <option value="morning">Morning</option>
            <option value="afternoon">Afternoon</option>
            <option value="evening">Evening</option>
          </select>
          <Button size="sm" type="submit" disabled={pending || !screenId}>
            Book slot
          </Button>
        </form>
      )}
      {msg && (
        <p role="status" className={`text-xs ${msg.ok ? "text-ok" : "text-bad"}`}>
          {msg.text}
        </p>
      )}
    </Card>
  );
}
