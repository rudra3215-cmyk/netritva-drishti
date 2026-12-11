"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, CornerDownLeft, LogOut, MapPin, Play, Repeat, Search, SunMoon } from "lucide-react";
import type { NavItem } from "@/lib/nav";
import { runCycleAction } from "@/app/(app)/admin/actions";
import { paletteSeatsAction, type PaletteSeat } from "@/app/(app)/palette-actions";
import { dur, ease } from "@/styles/motion";
import { cn } from "@/lib/utils";
import { NavIcon } from "@/components/shell/icon";

const STATE_LABEL: Record<string, string> = { UP: "Uttar Pradesh", UK: "Uttarakhand" };
const MAX_SEATS = 8;

type Entry = {
  id: string;
  group: "Actions" | "Pages" | "Seats";
  label: string;
  hi?: string | null;
  hint?: string | null;
  icon: React.ReactNode;
  words: string;
  run: () => void;
};

export type PaletteProps = {
  items: NavItem[];
  canRun: boolean;
  campaign: string;
  campaigns: { id: string; state: string }[];
  actions: { setCampaign: (f: FormData) => void; toggleTheme: () => void; signOut: () => void };
  dark: boolean;
};

/** Lowercase, and Devanagari left as it is, so "lucknow", "लखनऊ" and "174" all match. */
const norm = (s: string) => s.toLocaleLowerCase("en-IN").normalize("NFC").trim();

/**
 * Cmd/Ctrl + K: jump to any seat by number or name (Hindi or English), any
 * page this role can open, or run an action. It lists only what the sidebar
 * already allows, and every action goes through the same server checks.
 */
export function CommandPalette(props: PaletteProps) {
  const [open, setOpen] = useState(false);
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);
  const opener = useRef<HTMLElement | null>(null);

  const show = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }, []);
  const hide = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus?.());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) hide();
        else show();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, show, hide]);

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap border border-line bg-surface-2 px-2.5 text-body-sm text-fg-2 transition-colors duration-[var(--dur-1)] hover:border-line-strong hover:text-fg md:pr-1.5"
      >
        <Search className="size-4" strokeWidth={1.75} aria-hidden />
        <span className="hidden lg:inline">Jump to</span>
        <span className="sr-only lg:hidden">Jump to a seat, page or action</span>
        <kbd
          className="hidden h-6 items-center whitespace-nowrap border border-line bg-surface-1 px-1.5 font-sans text-label text-fg-3 md:inline-flex"
          aria-hidden
        >
          {mac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>
      <AnimatePresence>{open && <Palette {...props} onClose={hide} />}</AnimatePresence>
    </>
  );
}

function Palette({
  items,
  canRun,
  campaign,
  campaigns,
  actions,
  dark,
  onClose,
}: PaletteProps & { onClose: () => void }) {
  const router = useRouter();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [seats, setSeats] = useState<PaletteSeat[] | null>(null);
  const [, start] = useTransition();
  const showsSeats = items.some((i) => i.href === "/seats");

  useEffect(() => {
    input.current?.focus();
    if (showsSeats) paletteSeatsAction().then(setSeats, () => setSeats([]));
  }, [showsSeats]);

  const go = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router],
  );

  const base = useMemo<Entry[]>(() => {
    const out: Entry[] = [];
    if (canRun)
      out.push({
        id: "run",
        group: "Actions",
        label: "Run tonight's cycle",
        icon: <Play />,
        words: "run cycle pipeline tonight start",
        run: () => {
          onClose();
          start(async () => {
            const r = await runCycleAction();
            if (!r.ok) return void toast.error(r.error);
            toast.success(
              r.reused
                ? "A run is already going. Following it on the war room."
                : "Tonight's cycle has started.",
            );
            router.push("/");
            router.refresh();
          });
        },
      });
    for (const c of campaigns.filter((c) => c.id !== campaign))
      out.push({
        id: `campaign-${c.id}`,
        group: "Actions",
        label: `Switch to ${STATE_LABEL[c.state] ?? c.state}`,
        icon: <Repeat />,
        words: `switch campaign state ${c.state} ${STATE_LABEL[c.state] ?? ""}`,
        run: () => {
          onClose();
          const f = new FormData();
          f.set("campaign", c.id);
          start(() => actions.setCampaign(f));
        },
      });
    out.push({
      id: "theme",
      group: "Actions",
      label: dark ? "Switch to light theme" : "Switch to dark theme",
      icon: <SunMoon />,
      words: "theme dark light mode",
      run: () => {
        onClose();
        start(() => actions.toggleTheme());
      },
    });
    out.push({
      id: "signout",
      group: "Actions",
      label: "Sign out",
      icon: <LogOut />,
      words: "sign out log out logout",
      run: () => {
        onClose();
        start(() => actions.signOut());
      },
    });
    for (const n of items)
      out.push({
        id: `page-${n.href}`,
        group: "Pages",
        label: `Open ${n.label}`,
        hi: n.labelHi,
        icon: <NavIcon name={n.icon} />,
        words: `${n.label} ${n.labelHi} ${n.href}`,
        run: () => go(n.href),
      });
    return out;
  }, [canRun, campaigns, campaign, dark, items, actions, onClose, go, router]);

  const results = useMemo<Entry[]>(() => {
    const t = norm(q);
    const fixed = t ? base.filter((e) => norm(`${e.label} ${e.words}`).includes(t)) : base;
    if (!seats || !t) return fixed;
    const digits = /^\d+$/.test(t);
    const hits = seats
      .filter((s) =>
        digits
          ? String(s.number).startsWith(t)
          : norm(`${s.name} ${s.nameHi ?? ""} ${s.district ?? ""} ${s.districtHi ?? ""}`).includes(t),
      )
      .slice(0, MAX_SEATS)
      .map<Entry>((s) => ({
        id: `seat-${s.number}`,
        group: "Seats",
        label: `${s.number} ${s.name}`,
        hi: s.nameHi,
        hint: s.district,
        icon: <MapPin />,
        words: "",
        run: () => go(`/seats/${s.number}`),
      }));
    // A seat number typed on its own is almost always a jump to that seat.
    return digits ? [...hits, ...fixed] : [...fixed, ...hits];
  }, [q, base, seats, go]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    list.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (results.length ? (a + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (results.length ? (a - 1 + results.length) % results.length : 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(Math.max(0, results.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      results[active]?.run();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "Tab") {
      // The input is the only stop inside the dialog; keep focus here.
      e.preventDefault();
    }
  };

  const groups = (["Actions", "Pages", "Seats"] as const)
    .map((g) => ({ g, rows: results.map((r, i) => ({ r, i })).filter(({ r }) => r.group === g) }))
    .filter((x) => x.rows.length);
  const activeId = results[active] ? `${listId}-${results[active]!.id}` : undefined;
  const seatsLoading = showsSeats && seats === null && norm(q).length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[12vh]" onKeyDown={onKeyDown}>
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-black/70"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: dur[2], ease }}
        onMouseDown={onClose}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative flex max-h-[min(560px,76vh)] w-full max-w-xl flex-col overflow-hidden border border-line-strong bg-surface-3"
        initial={{ opacity: 0, y: 4, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 4, scale: 0.98 }}
        transition={{ duration: dur[2], ease }}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-5 shrink-0 text-fg-3" strokeWidth={1.75} aria-hidden />
          <input
            ref={input}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            aria-label="Jump to a seat, page or action"
            placeholder="Seat number or name, a page, or an action"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-14 min-w-0 flex-1 bg-transparent text-body text-fg outline-none placeholder:text-fg-3 palette-input"
          />
          <kbd className="hidden h-6 items-center border border-line px-1.5 font-sans text-label text-fg-3 sm:inline-flex">
            Esc
          </kbd>
        </div>

        <div
          ref={list}
          id={listId}
          role="listbox"
          aria-label="Results"
          className="flex-1 overflow-y-auto p-2"
        >
          {groups.map(({ g, rows }) => (
            <div key={g} role="group" aria-labelledby={`${listId}-${g}`} className="pb-1">
              <div id={`${listId}-${g}`} className="px-2 pb-1 pt-2 text-label text-fg-3">
                {g}
              </div>
              {rows.map(({ r, i }) => (
                <div
                  key={r.id}
                  id={`${listId}-${r.id}`}
                  role="option"
                  aria-selected={i === active}
                  data-index={i}
                  onMouseMove={() => i !== active && setActive(i)}
                  onClick={() => r.run()}
                  className={cn(
                    "flex h-11 cursor-pointer items-center gap-3 px-2 text-body-sm text-fg-2",
                    "[&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:stroke-[1.75]",
                    i === active && "bg-surface-3 text-fg",
                  )}
                >
                  {r.icon}
                  <span className="min-w-0 truncate text-fg">{r.label}</span>
                  {r.hi && (
                    <span lang="hi" className="min-w-0 truncate text-fg-3">
                      {r.hi}
                    </span>
                  )}
                  <span className="ml-auto flex shrink-0 items-center gap-2 text-label text-fg-3">
                    {r.hint}
                    {i === active &&
                      (r.group === "Actions" ? (
                        <CornerDownLeft className="size-3.5" strokeWidth={1.75} aria-hidden />
                      ) : (
                        <ArrowRight className="size-3.5" strokeWidth={1.75} aria-hidden />
                      ))}
                  </span>
                </div>
              ))}
            </div>
          ))}
          {!results.length && (
            <p className="px-3 py-8 text-center text-body-sm text-fg-3">
              {seatsLoading
                ? "Looking through seats…"
                : "Nothing matches. Try a seat number, a district or a page name."}
            </p>
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-label text-fg-3">
          <span>
            <kbd className="font-sans">↑ ↓</kbd> move
          </span>
          <span>
            <kbd className="font-sans">Enter</kbd> open
          </span>
          {showsSeats && <span className="ml-auto">Seats by number or name, in Hindi or English</span>}
        </div>
      </motion.div>
    </div>
  );
}
