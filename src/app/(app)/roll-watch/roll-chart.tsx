"use client";

import { useState } from "react";

type Period = { period_start: string; period_end: string; form6: number; form7: number; form8: number };

const SERIES = [
  { key: "form6", label: "Added (Form 6)", color: "var(--text)" },
  { key: "form7", label: "Deleted (Form 7)", color: "var(--blue)" },
  { key: "form8", label: "Corrected (Form 8)", color: "var(--gold)" },
] as const;

const short = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const d = (iso: string) => short.format(new Date(`${iso}T00:00:00Z`));

/** Roll changes per revision period for one seat, as grouped bars. Neutral colours: a change is not good or bad by itself. */
export function RollChart({ periods, seat }: { periods: Period[]; seat: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const data = [...periods].reverse(); // oldest first
  const W = 880;
  const H = 260;
  const pad = { l: 52, r: 16, t: 16, b: 32 };
  const max = Math.max(10, ...data.flatMap((p) => [p.form6, p.form7, p.form8]));
  const step = 10 ** Math.floor(Math.log10(max));
  const top = Math.ceil(max / step) * step;
  const y = (v: number) => H - pad.b - (v / top) * (H - pad.t - pad.b);
  const group = (W - pad.l - pad.r) / Math.max(1, data.length);
  const bw = Math.min(28, (group * 0.7) / 3);
  const hp = hover === null ? null : data[hover]!;
  return (
    <figure className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`Roll changes by period in ${seat}`}
        onMouseLeave={() => setHover(null)}
      >
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad.l} x2={W - pad.r} y1={y(top * f)} y2={y(top * f)} stroke="var(--line)" />
            <text x={pad.l - 10} y={y(top * f) + 4} textAnchor="end" fontSize="12" fill="var(--text-3)">
              {Math.round(top * f).toLocaleString("en-IN")}
            </text>
          </g>
        ))}
        {data.map((p, i) => {
          const gx = pad.l + i * group + (group - bw * 3 - 4) / 2;
          return (
            <g key={p.period_end} onMouseEnter={() => setHover(i)}>
              <rect
                x={pad.l + i * group}
                y={pad.t}
                width={group}
                height={H - pad.t - pad.b}
                fill={hover === i ? "var(--surface-3)" : "transparent"}
              />
              {SERIES.map((s, k) => (
                <rect
                  key={s.key}
                  x={gx + k * (bw + 2)}
                  y={y(p[s.key])}
                  width={bw}
                  height={Math.max(0, H - pad.b - y(p[s.key]))}
                  rx="2"
                  fill={s.color}
                  opacity={s.key === "form6" ? 0.85 : 1}
                />
              ))}
              <text
                x={pad.l + i * group + group / 2}
                y={H - 10}
                textAnchor="middle"
                fontSize="12"
                fill={hover === i ? "var(--text)" : "var(--text-3)"}
              >
                {d(p.period_end)}
              </text>
            </g>
          );
        })}
      </svg>
      {hp && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-52 -translate-x-1/2 border border-line-strong bg-surface-3 p-3 text-label"
          style={{ left: `${((pad.l + hover! * group + group / 2) / W) * 100}%` }}
          aria-hidden
        >
          <div className="mb-1.5 font-semibold text-fg">
            {d(hp.period_start)} to {d(hp.period_end)}
          </div>
          {SERIES.map((s) => (
            <div key={s.key} className="flex items-center justify-between gap-2 text-fg-2">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2" style={{ background: s.color }} /> {s.label}
              </span>
              <span className="tabular text-fg">{hp[s.key].toLocaleString("en-IN")}</span>
            </div>
          ))}
        </div>
      )}
      <figcaption className="mt-2 flex flex-wrap gap-5 text-label text-fg-2">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-2">
            <span className="size-2.5" style={{ background: s.color }} aria-hidden /> {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
