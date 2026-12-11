"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useAnimate, useReducedMotion } from "motion/react";
import { CalendarClock, Check, GripVertical, Send, Undo2 } from "lucide-react";
import { useBusy } from "@/lib/hooks/use-busy";
import { Button } from "@/components/ui-premium/button";
import { Input, Select, Textarea } from "@/components/ui-premium/input";
import { StatusPill, type Status } from "@/components/ui-premium/status-pill";
import { AiLabel } from "@/components/briefs/status-badge";
import { addDays } from "@/lib/dates";
import { daysUntilPlayable } from "@/lib/rules/mcmc";
import type { FilmCard } from "@/lib/queries/content";
import { cn } from "@/lib/utils";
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

type Screen = {
  id: string;
  seat_id: string | null;
  size: string;
  status: string;
  label: string;
  seat_number: number | null;
};
type Can = { edit: boolean; approve: boolean; mcmc: boolean; schedule: boolean };
type ColKey = (typeof COLUMNS)[number]["key"];
/** A drop on a column, handed to the card so it can run its own action or explain a refusal. */
type DropRequest = { id: string; to: ColKey; n: number };

const COLUMNS = [
  { key: "scripting", label: "Scripting", statuses: ["scripting"] },
  { key: "edited", label: "Edited", statuses: ["edited"] },
  { key: "submitted", label: "Submitted to MCMC", statuses: ["submitted"] },
  { key: "cleared", label: "Cleared", statuses: ["cleared"] },
  { key: "closed", label: "Expired or rejected", statuses: ["expired", "rejected"] },
] as const;
const ORDER: ColKey[] = COLUMNS.map((c) => c.key);
const colOf = (status: string): ColKey =>
  status === "expired" || status === "rejected" ? "closed" : (status as ColKey);

const springy = { type: "spring", stiffness: 420, damping: 34, mass: 0.8 } as const;

export function FilmBoard({
  films,
  screens,
  today,
  leadDays,
  can,
}: {
  films: FilmCard[];
  screens: Screen[];
  today: string;
  leadDays: number;
  can: Can;
}) {
  const [seat, setSeat] = useState("all");
  const [over, setOver] = useState<ColKey | null>(null);
  const [drop, setDrop] = useState<DropRequest | null>(null);
  const reduce = useReducedMotion();
  const canMove = can.edit || can.mcmc;
  const seatOptions = [
    ...new Map(
      films.filter((f) => f.seat_number).map((f) => [f.seat_id!, `${f.seat_number} ${f.seat_name}`]),
    ).entries(),
  ];
  const shown = films.filter((f) => seat === "all" || (seat === "party" ? !f.seat_id : f.seat_id === seat));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-body-sm text-fg-2">
          Seat
          <Select
            wrapperClassName="w-56"
            value={seat}
            onChange={(e) => setSeat(e.target.value)}
            aria-label="Filter by seat"
          >
            <option value="all">All films</option>
            <option value="party">Party-wide only</option>
            {seatOptions.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        </label>
        {canMove && (
          <p className="flex items-center gap-1.5 text-label text-fg-3">
            <GripVertical className="size-3.5" strokeWidth={1.75} aria-hidden /> Drag a card to move it, or
            use the buttons on the card.
          </p>
        )}
      </div>
      <div className="-mx-1 overflow-x-auto px-1 pb-2" role="region" aria-label="Film board">
        <div className="flex min-w-max items-start gap-3">
          {COLUMNS.map((col) => {
            const items = shown.filter((f) => (col.statuses as readonly string[]).includes(f.status));
            return (
              <section
                key={col.key}
                aria-label={col.label}
                data-column={col.key}
                onDragOver={(e) => {
                  if (!canMove) return;
                  e.preventDefault();
                  setOver(col.key);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node))
                    setOver((o) => (o === col.key ? null : o));
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(null);
                  const id = e.dataTransfer.getData("text/film-id");
                  if (id) setDrop((d) => ({ id, to: col.key, n: (d?.n ?? 0) + 1 }));
                }}
                className={cn(
                  "flex w-[272px] shrink-0 flex-col gap-2.5 border bg-surface-1 p-2.5 transition-colors duration-[var(--dur-1)]",
                  over === col.key ? "border-line-strong bg-surface-2" : "border-line",
                )}
              >
                <h2 className="flex h-8 items-center justify-between px-1.5 font-sans text-label text-fg-2">
                  {col.label}
                  <span className="tabular inline-flex h-[22px] min-w-[22px] items-center justify-center bg-surface-3 px-1.5 text-fg">
                    {items.length}
                  </span>
                </h2>
                {items.length === 0 && (
                  <p className="border border-dashed border-line px-3 py-6 text-center text-label text-fg-3">
                    No films here
                  </p>
                )}
                {items.map((f) => (
                  <motion.div
                    key={f.id}
                    layout={!reduce}
                    layoutId={reduce ? undefined : `film-${f.id}`}
                    transition={springy}
                  >
                    <FilmCardView
                      f={f}
                      screens={screens}
                      today={today}
                      leadDays={leadDays}
                      can={can}
                      draggable={canMove}
                      drop={drop?.id === f.id ? drop : null}
                    />
                  </motion.div>
                ))}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const PILL: Record<string, { s: Status; word: string }> = {
  scripting: { s: "draft", word: "Scripting" },
  edited: { s: "review", word: "Edited" },
  submitted: { s: "review", word: "With MCMC" },
  cleared: { s: "approved", word: "Cleared" },
  expired: { s: "behind", word: "Expired" },
  rejected: { s: "behind", word: "Rejected" },
};

/** Three solid RedRay fields (red, ink, deep black), picked by the film title so a card keeps its look across reseeds. */
const THUMBS = ["theme-red", "bg-surface-3", "bg-bg"];
const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

const PLAY_DATE = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export function FilmCardView({
  f,
  screens,
  today,
  leadDays,
  can,
  draggable = false,
  drop = null,
}: {
  f: FilmCard;
  screens: Screen[];
  today: string;
  leadDays: number;
  can: Can;
  draggable?: boolean;
  drop?: DropRequest | null;
}) {
  const [pending, start] = useBusy();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [why, setWhy] = useState<string | null>(null);
  const [open, setOpen] = useState<null | "back" | "clear" | "reject" | "schedule">(null);
  const [note, setNote] = useState("");
  const [clearedOn, setClearedOn] = useState(today);
  const [ref, setRef] = useState("");
  const usable = screens.filter(
    (s) => (!f.seat_id || !s.seat_id || s.seat_id === f.seat_id) && f.sizes.includes(s.size as never),
  );
  const [screenId, setScreenId] = useState(usable[0]?.id ?? "");
  const [playDate, setPlayDate] = useState(
    f.earliest_play_date && f.earliest_play_date > today ? f.earliest_play_date : today,
  );
  const [slot, setSlot] = useState("evening");
  const days = daysUntilPlayable(f.earliest_play_date, today);
  const [scope, animate] = useAnimate();
  const reduce = useReducedMotion();
  const whyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = (fn: () => Promise<ContentResult>) => {
    setMsg(null);
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: r.message ?? "Done." } : { ok: false, text: r.error });
      if (r.ok) setOpen(null);
    });
  };

  const refuse = (text: string) => {
    setWhy(text);
    clearTimeout(whyTimer.current);
    whyTimer.current = setTimeout(() => setWhy(null), 4500);
    if (!reduce && scope.current)
      void animate(scope.current, { x: [0, -8, 8, -5, 5, -2, 0] }, { duration: 0.4 });
  };

  // A drop on a column: run the same action as the card's buttons, or say why not.
  useEffect(() => {
    if (!drop) return;
    const from = colOf(f.status);
    const to = drop.to;
    if (from === to) return;
    if (ORDER.indexOf(to) < ORDER.indexOf(from))
      return refuse("Films only move forward. Use Send back on the card if it needs changes.");
    if (from === "scripting" && to === "edited")
      return can.edit ? go(() => markEditedAction(f.id)) : refuse("Your role cannot mark films edited.");
    if (from === "scripting")
      return refuse("Mark it edited first, then the point person approves it before it goes to the MCMC.");
    if (from === "edited" && to === "submitted") {
      if (!f.approved_at)
        return refuse("The point person has to approve this film before it goes to the MCMC.");
      return can.mcmc
        ? go(() => submitMcmcAction(f.id))
        : refuse("Only the compliance lead files films with the MCMC.");
    }
    if (to === "cleared" && from !== "submitted")
      return refuse("A film is cleared only by the MCMC. File it first, then record the clearance.");
    if (from === "submitted" && to === "cleared")
      return can.mcmc ? setOpen("clear") : refuse("Only the compliance lead records an MCMC clearance.");
    if (from === "submitted" && to === "closed")
      return can.mcmc ? setOpen("reject") : refuse("Only the compliance lead records an MCMC rejection.");
    if (from === "cleared" && to === "closed")
      return can.mcmc ? go(() => expireFilmAction(f.id)) : refuse("Only the compliance lead expires a film.");
    if (from === "edited")
      return refuse("The point person approves it first, then it is filed with the MCMC.");
    refuse("This move is not allowed.");
    // Runs once per drop; the request number changes on every drop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drop?.n]);

  useEffect(() => () => clearTimeout(whyTimer.current), []);

  const pill = PILL[f.status] ?? PILL.scripting!;
  const label = f.status === "edited" && f.approved_at ? { s: "approved" as Status, word: "Approved" } : pill;

  return (
    <article
      ref={scope}
      id={`film-${f.id}`}
      data-film-id={f.id}
      data-status={f.status}
      aria-label={`Film ${f.title}`}
      draggable={draggable && !open}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/film-id", f.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className={cn(
        "relative flex flex-col overflow-visible border border-line bg-surface-2 transition-colors duration-[var(--dur-1)] hover:border-line-strong",
        draggable && !open && "cursor-grab active:cursor-grabbing",
      )}
    >
      <div
        className={cn("dark relative aspect-video overflow-hidden", THUMBS[hash(f.title) % THUMBS.length])}
        aria-hidden
      >
        <span className="absolute inset-x-3 bottom-2.5 line-clamp-3 font-display text-body-sm font-extrabold leading-tight text-fg">
          {f.title}
        </span>
      </div>

      <div className="flex flex-col gap-2 p-3 text-body-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusPill status={label.s}>{label.word}</StatusPill>
          {f.is_sample && (
            <span className="inline-flex h-[22px] items-center border border-line px-1.5 text-label text-fg-3">
              Sample
            </span>
          )}
        </div>
        <h3 className="font-sans text-body-sm font-semibold leading-snug text-fg">{f.title}</h3>
        <p className="text-label text-fg-3">
          {f.seat_number ? `${f.seat_number} ${f.seat_name}` : "Party-wide"} · {f.sizes.join(", ")}
        </p>
        {f.status === "cleared" && f.earliest_play_date && (
          <p className="flex flex-wrap items-center gap-1.5 text-label text-fg-2" data-testid="earliest-play">
            <CalendarClock className="size-3.5 text-fg-3" strokeWidth={1.75} aria-hidden />
            Plays from{" "}
            <span className="font-semibold text-fg">
              {PLAY_DATE.format(new Date(`${f.earliest_play_date}T00:00:00Z`))}
            </span>
            <span className="sr-only">({f.earliest_play_date})</span>
            {days ? (
              <span className="bg-[color-mix(in_srgb,var(--amber)_14%,transparent)] px-1.5 text-amber-fg">
                in {days} {days === 1 ? "day" : "days"}
              </span>
            ) : (
              <span className="bg-gold-soft px-1.5 text-gold-fg">playable</span>
            )}
          </p>
        )}
        {f.status === "submitted" && f.submitted_at && (
          <p className="text-label text-fg-3">Filed {new Date(f.submitted_at).toISOString().slice(0, 10)}</p>
        )}
        {f.status === "edited" && (
          <p className="text-label text-fg-2">
            {f.approved_at ? `Approved by ${f.approver ?? "point person"}` : "Waiting for point person"}
          </p>
        )}
        {f.note && (
          <p className="border border-line bg-surface-1 px-2 py-1.5 text-label text-amber-fg">{f.note}</p>
        )}
        {f.clearance_ref && <p className="text-label text-fg-3">MCMC ref {f.clearance_ref}</p>}
        {f.ai_drafted && <AiLabel checked={f.status !== "scripting"} />}

        <div className="flex flex-wrap gap-1.5 empty:hidden">
          {can.edit && f.status === "scripting" && (
            <Button size="sm" loading={pending} onClick={() => go(() => markEditedAction(f.id))}>
              Mark edited
            </Button>
          )}
          {can.approve && f.status === "edited" && !f.approved_at && (
            <>
              <Button
                size="sm"
                variant="gold"
                loading={pending}
                onClick={() => go(() => decideFilmAction(f.id, "approve"))}
              >
                <Check /> Approve
              </Button>
              <Button size="sm" disabled={pending} onClick={() => setOpen("back")}>
                <Undo2 /> Send back
              </Button>
            </>
          )}
          {can.mcmc && f.status === "edited" && f.approved_at && (
            <Button size="sm" loading={pending} onClick={() => go(() => submitMcmcAction(f.id))}>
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
            <Button size="sm" disabled={pending} onClick={() => setOpen("schedule")}>
              Schedule
            </Button>
          )}
          {can.mcmc && f.status === "cleared" && (
            <Button
              size="sm"
              variant="ghost"
              loading={pending}
              onClick={() => go(() => expireFilmAction(f.id))}
            >
              Expire
            </Button>
          )}
        </div>

        {(open === "back" || open === "reject") && (
          <div className="flex flex-col gap-2 animate-enter">
            <Textarea
              aria-label={open === "back" ? "What needs to change" : "MCMC reason"}
              className="min-h-16"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="primary"
                loading={pending}
                disabled={!note.trim()}
                onClick={() =>
                  go(() =>
                    open === "back"
                      ? decideFilmAction(f.id, "send_back", note)
                      : rejectFilmAction(f.id, note),
                  )
                }
              >
                {open === "back" ? "Send back" : "Mark rejected"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setOpen(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {open === "clear" && (
          <div className="flex flex-col gap-2 animate-enter">
            <label className="flex flex-col gap-1 text-label text-fg-2">
              Cleared on
              <Input
                type="date"
                max={today}
                value={clearedOn}
                onChange={(e) => setClearedOn(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-label text-fg-2">
              MCMC ref
              <Input aria-label="MCMC ref" value={ref} onChange={(e) => setRef(e.target.value)} />
            </label>
            <p className="text-label text-fg-3">
              Earliest play date will be {clearedOn ? addDays(clearedOn, leadDays) : "?"}.
            </p>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="gold"
                loading={pending}
                disabled={!ref.trim()}
                onClick={() => go(() => clearFilmAction(f.id, clearedOn, ref))}
              >
                Save clearance
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setOpen(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {open === "schedule" && (
          <form
            className="flex flex-col gap-2 animate-enter"
            aria-label="Schedule film"
            onSubmit={(e) => {
              e.preventDefault();
              go(() => scheduleFilmAction(f.id, screenId, playDate, slot));
            }}
          >
            <Select aria-label="Screen" value={screenId} onChange={(e) => setScreenId(e.target.value)}>
              {usable.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.seat_number ? `${s.seat_number} · ` : ""}
                  {s.label} ({s.size}
                  {s.status !== "active" ? `, ${s.status}` : ""})
                </option>
              ))}
            </Select>
            {/* The date picker allows any day on purpose: the server enforces rule 6 and says why. */}
            <Input
              aria-label="Play date"
              type="date"
              value={playDate}
              onChange={(e) => setPlayDate(e.target.value)}
            />
            <Select aria-label="Slot" value={slot} onChange={(e) => setSlot(e.target.value)}>
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
            </Select>
            <div className="flex gap-1.5">
              <Button size="sm" variant="primary" type="submit" loading={pending} disabled={!screenId}>
                Book slot
              </Button>
              <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
        {msg && (
          <p role="status" className={cn("text-label", msg.ok ? "text-gold-fg" : "text-accent")}>
            {msg.text}
          </p>
        )}
      </div>

      <div aria-live="polite" className="pointer-events-none absolute inset-x-2 top-2 z-10">
        {why && (
          <p className="border border-line-strong bg-surface-3 px-2.5 py-2 text-label text-fg animate-float-in">
            {why}
          </p>
        )}
      </div>
    </article>
  );
}
