"use client";

import { useCallback, useEffect, useState } from "react";
import { Camera, CloudOff, RefreshCw, Trash2, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { enqueue, listQueue, removeItem, shrinkPhoto, syncQueue, type QueueItem } from "@/lib/offline-queue";

type Seat = { id: string; number: number; name: string; name_hi: string | null; booths: { id: string; number: number; name: string; electors: number | null }[] };

const SLOT_HI: Record<string, string> = { "09:00": "सुबह 9", "11:00": "सुबह 11", "13:00": "दोपहर 1", "15:00": "दोपहर 3", "17:00": "शाम 5" };

export function FieldForm({ seats, topics, slots, canTurnout }: { seats: Seat[]; topics: { key: string; hi: string; en: string }[]; slots: string[]; canTurnout: boolean }) {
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
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js", { scope: "/report" }).catch(() => {});
    const t = setInterval(() => navigator.onLine && void sync(), 20_000);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      clearInterval(t);
    };
  }, [sync]);

  const add = async (item: Omit<QueueItem, "queued_at" | "client_ref"> & { client_ref?: string }) => {
    const client_ref = item.client_ref ?? crypto.randomUUID();
    await enqueue({ ...item, client_ref, payload: { ...item.payload, ...(item.kind === "field" ? { client_ref } : {}) }, queued_at: new Date().toISOString() });
    await refresh();
    setNotice(navigator.onLine ? "भेजा जा रहा है…" : "नेटवर्क नहीं है। रिपोर्ट फ़ोन में रखी है, नेटवर्क आते ही चली जाएगी।");
    if (navigator.onLine) {
      await sync();
      setNotice("रिपोर्ट भेज दी गई।");
    }
  };

  if (!seats.length) return <Card className="p-6 text-lg">आपके नाम कोई सीट नहीं है। वॉर रूम से संपर्क करें।</Card>;

  return (
    <div className="flex flex-col gap-4 text-lg" lang="hi">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">ज़मीनी रिपोर्ट</h1>
        <span data-testid="net-status" data-online={online} className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-sm font-semibold ${online ? "bg-ok/15 text-ok" : "bg-warn/15 text-warn"}`}>
          {online ? <Wifi className="size-4" /> : <CloudOff className="size-4" />} {online ? "ऑनलाइन" : "ऑफ़लाइन"}
        </span>
      </div>

      {canTurnout && (
        <div role="tablist" aria-label="क्या भेजना है" className="grid grid-cols-2 overflow-hidden rounded-md border border-line">
          {(["field", "turnout"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`py-3 font-bold ${tab === k ? "bg-brand text-white" : "hover:bg-panel-2"}`}>
              {k === "field" ? "जो देखा, लिखें" : "मतदान (हर 2 घंटे)"}
            </button>
          ))}
        </div>
      )}

      <Card className="flex flex-col gap-3 p-4">
        <label className="flex flex-col gap-1">
          <span className="text-base font-semibold">सीट</span>
          <select
            aria-label="सीट"
            className="rounded-md border border-line bg-bg p-3"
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
        <label className="flex flex-col gap-1">
          <span className="text-base font-semibold">बूथ</span>
          <select aria-label="बूथ" className="rounded-md border border-line bg-bg p-3" value={boothId} onChange={(e) => setBoothId(e.target.value)}>
            {seat?.booths.map((b) => (
              <option key={b.id} value={b.id}>
                {b.number}. {b.name}
              </option>
            ))}
          </select>
        </label>
      </Card>

      {tab === "field" ? (
        <ReportForm topics={topics} boothId={boothId} boothLabel={booth ? `बूथ ${booth.number}` : ""} onQueue={add} />
      ) : (
        <TurnoutForm slots={slots} boothId={boothId} electors={booth?.electors ?? null} boothLabel={booth ? `बूथ ${booth.number}` : ""} onQueue={add} />
      )}

      {notice && (
        <p role="status" className="rounded-md bg-panel-2 p-3 text-base">
          {notice}
        </p>
      )}

      <section aria-label="भेजने के लिए बाकी" className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">
            भेजने के लिए बाकी: <span data-testid="queue-count">{queue.length}</span>
          </h2>
          <Button variant="outline" size="sm" onClick={() => void sync()} disabled={!online || !queue.length}>
            <RefreshCw /> अभी भेजें
          </Button>
        </div>
        {queue.map((q) => (
          <Card key={q.client_ref} className="flex items-start justify-between gap-2 p-3 text-base" data-queued={q.kind}>
            <div>
              <p>{q.label}</p>
              <p className="text-sm text-muted">{new Date(q.queued_at).toLocaleTimeString("hi-IN", { hour: "2-digit", minute: "2-digit" })}</p>
              {q.error && <p className="text-sm text-bad">रुका: {q.error}</p>}
            </div>
            {q.error && (
              <Button variant="ghost" size="sm" aria-label="हटाएं" onClick={() => void removeItem(q.client_ref).then(refresh)}>
                <Trash2 />
              </Button>
            )}
          </Card>
        ))}
        <p className="text-sm text-muted">
          इस बार भेजी गईं: <span data-testid="sent-count">{sentCount}</span>
        </p>
      </section>
      <p className="text-xs text-muted">
        Field reports are the party&apos;s own observations. Do not write any voter&apos;s name, phone number, caste or religion.
      </p>
    </div>
  );
}

function ReportForm({ topics, boothId, boothLabel, onQueue }: { topics: { key: string; hi: string }[]; boothId: string; boothLabel: string; onQueue: (i: Omit<QueueItem, "queued_at" | "client_ref">) => Promise<void> }) {
  const [text, setText] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex flex-col gap-3"
      aria-label="ज़मीनी रिपोर्ट"
      onSubmit={async (e) => {
        e.preventDefault();
        if (text.trim().length < 3 || !boothId) return;
        setBusy(true);
        await onQueue({
          kind: "field",
          label: `${boothLabel}: ${text.trim().slice(0, 60)}`,
          payload: { booth_id: boothId, text: text.trim(), tags, photo, written_at: new Date().toISOString() },
        });
        setText("");
        setTags([]);
        setPhoto(null);
        setBusy(false);
      }}
    >
      <label className="flex flex-col gap-1">
        <span className="text-base font-semibold">क्या देखा या सुना?</span>
        <textarea aria-label="क्या देखा या सुना" className="min-h-36 rounded-md border border-line bg-bg p-3" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-1 text-base font-semibold">विषय</legend>
        {topics.map((t) => {
          const on = tags.includes(t.key);
          return (
            <button
              type="button"
              key={t.key}
              aria-pressed={on}
              onClick={() => setTags(on ? tags.filter((x) => x !== t.key) : [...tags, t.key].slice(0, 6))}
              className={`rounded-full border px-3 py-1.5 text-base ${on ? "border-brand bg-brand text-white" : "border-line"}`}
            >
              {t.hi}
            </button>
          );
        })}
      </fieldset>
      <label className="inline-flex cursor-pointer items-center gap-2 text-base">
        <Camera className="size-5" /> {photo ? "फ़ोटो जुड़ गई" : "फ़ोटो जोड़ें (ज़रूरी नहीं)"}
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={async (e) => e.target.files?.[0] && setPhoto(await shrinkPhoto(e.target.files[0]))} />
      </label>
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="जोड़ी गई फ़ोटो" className="max-h-40 w-fit rounded-md" />
      )}
      <Button type="submit" size="lg" className="h-14 text-lg" disabled={busy || text.trim().length < 3 || !boothId}>
        रिपोर्ट भेजें
      </Button>
    </form>
  );
}

function TurnoutForm({ slots, boothId, electors, boothLabel, onQueue }: { slots: string[]; boothId: string; electors: number | null; boothLabel: string; onQueue: (i: Omit<QueueItem, "queued_at" | "client_ref">) => Promise<void> }) {
  const [slot, setSlot] = useState(slots[0]!);
  const [votes, setVotes] = useState("");
  const n = Number(votes);
  const pct = electors && votes ? Math.round((n / electors) * 1000) / 10 : null;
  return (
    <form
      className="flex flex-col gap-3"
      aria-label="मतदान प्रतिशत"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!Number.isInteger(n) || n < 0) return;
        await onQueue({ kind: "turnout", label: `${boothLabel}, ${SLOT_HI[slot] ?? slot}: ${n} वोट`, payload: { booth_id: boothId, slot, votes_polled: n } });
        setVotes("");
      }}
    >
      <fieldset className="grid grid-cols-3 gap-2">
        <legend className="mb-1 text-base font-semibold">समय</legend>
        {slots.map((s) => (
          <button type="button" key={s} aria-pressed={slot === s} onClick={() => setSlot(s)} className={`rounded-md border py-2 ${slot === s ? "border-brand bg-brand text-white" : "border-line"}`}>
            {SLOT_HI[s] ?? s}
          </button>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1">
        <span className="text-base font-semibold">अब तक कुल वोट पड़े</span>
        <input aria-label="अब तक कुल वोट" inputMode="numeric" pattern="[0-9]*" className="rounded-md border border-line bg-bg p-3 text-2xl tabular" value={votes} onChange={(e) => setVotes(e.target.value.replace(/\D/g, ""))} />
      </label>
      {electors !== null && (
        <p className="text-base text-muted">
          कुल मतदाता {electors.toLocaleString("en-IN")}
          {pct !== null && ` · ${pct}%`}
        </p>
      )}
      <Button type="submit" size="lg" className="h-14 text-lg" disabled={!votes || !boothId}>
        मतदान भेजें
      </Button>
    </form>
  );
}
