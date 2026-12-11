"use client";

import { useEffect, useState } from "react";

/** Milliseconds until the next HH:MM in India Standard Time (UTC+5:30, no DST). */
export function msUntil(hhmm: string, now: Date): number {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  const IST = 330 * 60_000;
  const istNow = new Date(now.getTime() + IST);
  const target = new Date(Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate(), h, m));
  let diff = target.getTime() - istNow.getTime();
  if (diff <= 0) diff += 24 * 3600_000;
  return diff;
}

/** "07:00 brief in 05:34:49", ticking. Tabular, so it never changes width. */
export function BriefCountdown({ at }: { at: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const ms = now ? msUntil(at, now) : null;
  const pad = (n: number) => String(n).padStart(2, "0");
  const text =
    ms === null
      ? "--:--:--"
      : `${pad(Math.floor(ms / 3600_000))}:${pad(Math.floor((ms % 3600_000) / 60_000))}:${pad(Math.floor((ms % 60_000) / 1000))}`;
  return (
    <div
      className="flex items-baseline gap-2 whitespace-nowrap"
      aria-label={`Time until the ${at} brief`}
      role="timer"
      aria-live="off"
    >
      <span className="hidden text-caption text-fg-2 sm:inline">{at} brief in</span>
      <span className="text-title font-extrabold tracking-[-0.02em] tabular-nums text-figure md:text-[1.75rem] md:leading-none">
        {text}
      </span>
    </div>
  );
}
