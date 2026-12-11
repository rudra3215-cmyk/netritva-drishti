"use client";

import { useCallback, useEffect, useState } from "react";
import { Camera, Check, CloudOff, RefreshCw, Send, Trash2, Wifi } from "lucide-react";
import { Button } from "@/components/ui-premium/button";
import { Card } from "@/components/ui-premium/card";
import { cn } from "@/lib/utils";
import { enqueue, listQueue, removeItem, shrinkPhoto, syncQueue, type QueueItem } from "@/lib/offline-queue";

type Seat = {
  id: string;
  number: number;
  name: string;
  name_hi: string | null;
  booths: { id: string; number: number; name: string; electors: number | null }[];
};

/** Shared look for the big, thumb friendly controls on this phone screen. */
const FIELD =
  "h-12 w-full border border-line bg-surface-2 px-3 text-[17px] text-fg transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus)]";
const LABEL = "deva text-[17px] font-semibold text-fg";

const SLOT_HI: Record<string, string> = {
  "09:00": "सुबह 9",
  "11:00": "सुबह 11",
  "13:00": "दोपहर 1",
  "15:00": "दोपहर 3",
  "17:00": "शाम 5",
};

export function FieldForm({
  seats,
  topics,
  slots,
  canTurnout,
}: {
  seats: Seat[];
  topics: { key: string; hi: string; en: string }[];
  slots: string[];
  canTurnout: boolean;
}) {
  const [tab, setTab] = useState<"field" | "turnout">("field");
  const [online, setOnline] = useState(true);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [sentCount, setSentCount] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [seatId, setSeatId] = useState(seats[0]?.id ?? "");
  const seat = seats.find((s) => s.id === seatId);
  const [boothId, setBoothId] = useState(seat?.booths[0]?.id ?? "");
  const booth = seat?.booths.find((b) => b.id === boothId);

  const refresh = useCallback(async () => setQueue(await listQueue()), []);
  const sync = useCallback(async () => {
    const r = await syncQueue();
    if (r.sent) setSentCount((n) => n + r.sent);
    await refresh();
  }, [refresh]);

  useEffect(() => {
    setOnline(navigator.onLine);
    void sync();
    const on = () => (setOnline(true), void sync());
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    // The page itself is cached for offline use by a small service worker (public/sw.js).
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js", { scope: "/report" }).catch(() => {});
    const t = setInterval(() => navigator.onLine && void sync(), 20_000);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      clearInterval(t);
    };
  }, [sync]);

  const add = async (item: Omit<QueueItem, "queued_at" | "client_ref"> & { client_ref?: string }) => {
    const client_ref = item.client_ref ?? crypto.randomUUID();
    await enqueue({
      ...item,
      client_ref,
      payload: { ...item.payload, ...(item.kind === "field" ? { client_ref } : {}) },
      queued_at: new Date().toISOString(),
    });
    await refresh();
    setNotice(navigator.onLine ? "भेजा जा रहा है…" : "नेटवर्क नहीं है। रिपोर्ट फ़ोन में रखी है, नेटवर्क आते ही चली जाएगी।");
    if (navigator.onLine) {
      await sync();
      setNotice("रिपोर्ट भेज दी गई।");
    }
  };

  if (!seats.length)
    return <Card className="deva p-6 text-[17px]">आपके नाम कोई सीट नहीं है। वॉर रूम से संपर्क करें।</Card>;

  return (
    <div className="deva flex flex-col gap-5 pb-4 text-[17px]" lang="hi">
      <div className="flex items-center justify-between gap-3">
        <h1 className="deva font-display text-[28px] font-extrabold leading-tight text-fg">ज़मीनी रिपोर्ट</h1>
        <span
          data-testid="net-status"
          data-online={online}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 px-3 text-[15px] font-semibold",
            online
              ? "bg-gold-soft text-gold-fg"
              : "bg-[color-mix(in_srgb,var(--amber)_14%,transparent)] text-amber-fg",
          )}
        >
          {online ? (
            <Wifi className="size-4" strokeWidth={1.75} aria-hidden />
          ) : (
            <CloudOff className="size-4" strokeWidth={1.75} aria-hidden />
          )}{" "}
          {online ? "ऑनलाइन" : "ऑफ़लाइन"}
        </span>
      </div>

      {!online && (
        <div className="flex items-start gap-3 border border-[color-mix(in_srgb,var(--amber)_45%,transparent)] bg-[color-mix(in_srgb,var(--amber)_8%,var(--surface-1))] p-4 animate-enter">
          <CloudOff className="mt-0.5 size-5 shrink-0 text-amber-fg" strokeWidth={1.75} aria-hidden />
          <div>
            <p className="font-semibold text-fg">नेटवर्क नहीं है, कोई बात नहीं।</p>
            <p className="mt-0.5 text-[15px] text-fg-2">
              रिपोर्ट इसी फ़ोन में सेव होगी और नेटवर्क आते ही अपने आप चली जाएगी। अभी रुकी हुई:{" "}
              <b className="tabular text-fg">{queue.length}</b>
            </p>
            <p lang="en" className="mt-1 font-sans text-label text-fg-3">
              Saved on this phone, will send when online.
            </p>
          </div>
        </div>
      )}

      {canTurnout && (
        <div
          role="tablist"
          aria-label="क्या भेजना है"
          className="grid grid-cols-2 gap-1 border border-line bg-surface-2 p-1"
        >
          {(["field", "turnout"] as const).map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn(
                "h-12 text-[16px] font-semibold transition-colors",
                tab === k ? "bg-surface-3 text-fg" : "text-fg-2 hover:text-fg",
              )}
            >
              {k === "field" ? "जो देखा, लिखें" : "मतदान (हर 2 घंटे)"}
            </button>
          ))}
        </div>
      )}

      <Card className="flex flex-col gap-4 p-4">
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>सीट</span>
          <select
            aria-label="सीट"
            className={FIELD}
            value={seatId}
            onChange={(e) => {
              setSeatId(e.target.value);
              setBoothId(seats.find((s) => s.id === e.target.value)?.booths[0]?.id ?? "");
            }}
          >
            {seats.map((s) => (
              <option key={s.id} value={s.id}>
                {s.number} {s.name_hi ?? s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>बूथ</span>
          <select
            aria-label="बूथ"
            className={FIELD}
            value={boothId}
            onChange={(e) => setBoothId(e.target.value)}
          >
            {seat?.booths.map((b) => (
              <option key={b.id} value={b.id}>
                {b.number}. {b.name}
              </option>
            ))}
          </select>
        </label>
      </Card>

      {tab === "field" ? (
        <ReportForm
          topics={topics}
          boothId={boothId}
          boothLabel={booth ? `बूथ ${booth.number}` : ""}
          onQueue={add}
        />
      ) : (
        <TurnoutForm
          slots={slots}
          boothId={boothId}
          electors={booth?.electors ?? null}
          boothLabel={booth ? `बूथ ${booth.number}` : ""}
          onQueue={add}
        />
      )}

      {notice && (
        <p
          role="status"
          className="flex items-center gap-2 border border-line bg-surface-1 p-4 text-[16px] text-fg animate-enter"
        >
          {notice}
        </p>
      )}

      <section aria-label="भेजने के लिए बाकी" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="deva text-[17px] font-semibold text-fg">
            भेजने के लिए बाकी: <span data-testid="queue-count">{queue.length}</span>
          </h2>
          <Button className="h-11" onClick={() => void sync()} disabled={!online || !queue.length}>
            <RefreshCw /> अभी भेजें
          </Button>
        </div>
        {queue.map((q) => (
          <Card
            key={q.client_ref}
            className="flex items-start justify-between gap-2 p-4 text-[16px]"
            data-queued={q.kind}
          >
            <div>
              <p>{q.label}</p>
              <p className="text-[14px] text-fg-3">
                {new Date(q.queued_at).toLocaleTimeString("hi-IN", { hour: "2-digit", minute: "2-digit" })}
              </p>
              {q.error && <p className="text-[14px] text-accent">रुका: {q.error}</p>}
            </div>
            {q.error && (
              <Button
                variant="ghost"
                size="icon"
                className="size-12"
                aria-label="हटाएं"
                onClick={() => void removeItem(q.client_ref).then(refresh)}
              >
                <Trash2 />
              </Button>
            )}
          </Card>
        ))}
        <p className="text-[15px] text-fg-2">
          इस बार भेजी गईं: <span data-testid="sent-count">{sentCount}</span>
        </p>
      </section>
      <p lang="en" className="font-sans text-label text-fg-3">
        Field reports are the party&apos;s own observations. Do not write any voter&apos;s name, phone number,
        caste or religion.
      </p>
    </div>
  );
}

function ReportForm({
  topics,
  boothId,
  boothLabel,
  onQueue,
}: {
  topics: { key: string; hi: string }[];
  boothId: string;
  boothLabel: string;
  onQueue: (i: Omit<QueueItem, "queued_at" | "client_ref">) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex flex-col gap-5"
      aria-label="ज़मीनी रिपोर्ट"
      onSubmit={async (e) => {
        e.preventDefault();
        if (text.trim().length < 3 || !boothId) return;
        setBusy(true);
        await onQueue({
          kind: "field",
          label: `${boothLabel}: ${text.trim().slice(0, 60)}`,
          payload: {
            booth_id: boothId,
            text: text.trim(),
            tags,
            photo,
            written_at: new Date().toISOString(),
          },
        });
        setText("");
        setTags([]);
        setPhoto(null);
        setBusy(false);
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>क्या देखा या सुना?</span>
        <textarea
          aria-label="क्या देखा या सुना"
          className={cn(FIELD, "h-auto min-h-36 py-3 leading-relaxed")}
          placeholder="जैसे: पानी की टंकी तीन दिन से खाली है"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <fieldset className="flex flex-wrap gap-2">
        <legend className={cn(LABEL, "mb-2")}>विषय</legend>
        {topics.map((t) => {
          const on = tags.includes(t.key);
          return (
            <button
              type="button"
              key={t.key}
              aria-pressed={on}
              onClick={() => setTags(on ? tags.filter((x) => x !== t.key) : [...tags, t.key].slice(0, 6))}
              className={cn(
                "inline-flex min-h-12 items-center gap-1.5 border px-4 text-[16px] transition-[transform,background-color,border-color] duration-[var(--dur-1)] motion-safe:active:scale-[0.97]",
                on
                  ? "border-red bg-red text-cream"
                  : "border-line bg-surface-2 text-fg hover:border-line-strong",
              )}
            >
              {on && <Check className="size-4" strokeWidth={2} aria-hidden />}
              {t.hi}
            </button>
          );
        })}
      </fieldset>
      <label className="flex min-h-14 cursor-pointer items-center gap-3 border border-dashed border-line-strong bg-surface-1 px-4 text-[16px] text-fg transition-colors hover:bg-surface-2 focus-within:outline-2 focus-within:outline-[var(--focus)]">
        <span className="grid size-10 place-items-center rounded-full bg-surface-3">
          <Camera className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        {photo ? "फ़ोटो जुड़ गई, बदलने के लिए छुएं" : "फ़ोटो जोड़ें (ज़रूरी नहीं)"}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={async (e) => e.target.files?.[0] && setPhoto(await shrinkPhoto(e.target.files[0]))}
        />
      </label>
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="जोड़ी गई फ़ोटो" className="max-h-48 w-fit border border-line" />
      )}
      <div className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-bg px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="h-14 w-full text-[18px]"
          loading={busy}
          disabled={text.trim().length < 3 || !boothId}
        >
          <Send /> रिपोर्ट भेजें
        </Button>
      </div>
    </form>
  );
}

function TurnoutForm({
  slots,
  boothId,
  electors,
  boothLabel,
  onQueue,
}: {
  slots: string[];
  boothId: string;
  electors: number | null;
  boothLabel: string;
  onQueue: (i: Omit<QueueItem, "queued_at" | "client_ref">) => Promise<void>;
}) {
  const [slot, setSlot] = useState(slots[0]!);
  const [votes, setVotes] = useState("");
  const n = Number(votes);
  const pct = electors && votes ? Math.round((n / electors) * 1000) / 10 : null;
  return (
    <form
      className="flex flex-col gap-5"
      aria-label="मतदान प्रतिशत"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!Number.isInteger(n) || n < 0) return;
        await onQueue({
          kind: "turnout",
          label: `${boothLabel}, ${SLOT_HI[slot] ?? slot}: ${n} वोट`,
          payload: { booth_id: boothId, slot, votes_polled: n },
        });
        setVotes("");
      }}
    >
      <fieldset className="grid grid-cols-3 gap-2">
        <legend className={cn(LABEL, "mb-2")}>समय</legend>
        {slots.map((s) => (
          <button
            type="button"
            key={s}
            aria-pressed={slot === s}
            onClick={() => setSlot(s)}
            className={cn(
              "h-12 border text-[16px] transition-colors",
              slot === s
                ? "border-red bg-red text-cream"
                : "border-line bg-surface-2 text-fg hover:border-line-strong",
            )}
          >
            {SLOT_HI[s] ?? s}
          </button>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>अब तक कुल वोट पड़े</span>
        <input
          aria-label="अब तक कुल वोट"
          inputMode="numeric"
          pattern="[0-9]*"
          className={cn(FIELD, "tabular h-16 font-display text-[28px]")}
          value={votes}
          onChange={(e) => setVotes(e.target.value.replace(/\D/g, ""))}
        />
      </label>
      {electors !== null && (
        <p className="text-[16px] text-fg-2">
          कुल मतदाता {electors.toLocaleString("en-IN")}
          {pct !== null && ` · ${pct}%`}
        </p>
      )}
      <div className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-bg px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="h-14 w-full text-[18px]"
          disabled={!votes || !boothId}
        >
          <Send /> मतदान भेजें
        </Button>
      </div>
    </form>
  );
}
