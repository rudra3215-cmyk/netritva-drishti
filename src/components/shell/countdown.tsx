"use client";

import { useEffect, useState } from "react";

/** Minutes until the next HH:MM in India Standard Time (UTC+5:30, no DST). */
function msUntil(hhmm: string, now: Date): number {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  const IST = 330 * 60_000;
  const istNow = new Date(now.getTime() + IST);
  const target = new Date(Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate(), h, m));
  let diff = target.getTime() - istNow.getTime();
  if (diff <= 0) diff += 24 * 3600_000;
  return diff;
}

export function Countdown({ at, label }: { at: string; label: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const ms = now ? msUntil(at, now) : null;
  const hh = ms === null ? "--" : String(Math.floor(ms / 3600_000)).padStart(2, "0");
  const mm = ms === null ? "--" : String(Math.floor((ms % 3600_000) / 60_000)).padStart(2, "0");
  const ss = ms === null ? "--" : String(Math.floor((ms % 60_000) / 1000)).padStart(2, "0");
  return (
    <div className="text-right">
      <div className="text-[10px] font-bold uppercase tracking-widest text-muted">{label}</div>
      <div className="tabular text-2xl font-bold text-gold-fg" aria-live="off">
        {hh}:{mm}:{ss}
      </div>
    </div>
  );
}
