"use client";

import { useId, useState } from "react";

type Point = { slot: string; actual: number | null; expected: number | null };

/**
 * Turnout through the day against the 2022 pace. Plain SVG, no chart library, works offline.
 * Thin lines, a soft fill under the reported line, faint horizontal guides, a dashed target.
 */
export function TurnoutChart({ points }: { points: Point[] }) {
  const id = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const W = 880;
  const H = 300;
  const pad = { l: 44, r: 20, t: 24, b: 32 };
  const max = Math.max(10, ...points.flatMap((p) => [p.actual ?? 0, p.expected ?? 0]));
  const top = Math.ceil(max / 20) * 20;
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, points.length - 1);
  const y = (v: number) => H - pad.b - (v / top) * (H - pad.t - pad.b);
  const pts = (key: "actual" | "expected") =>
    points.map((p, i) => (p[key] === null ? null : ([x(i), y(p[key]!)] as const))).filter((p) => p !== null);
  const line = (key: "actual" | "expected") =>
    pts(key)
      .map(([px, py], i) => `${i ? "L" : "M"}${px},${py}`)
      .join(" ");
  const actual = pts("actual");
  const area =
    actual.length > 1
      ? `${line("actual")} L${actual.at(-1)![0]},${H - pad.b} L${actual[0]![0]},${H - pad.b} Z`
      : "";
  const colW = (W - pad.l - pad.r) / Math.max(1, points.length - 1);
  const hp = hover === null ? null : points[hover]!;

  return (
    <figure className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Turnout by reporting time, reported against the 2022 pace"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={`fill-${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--red)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--red)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line
              x1={pad.l}
              x2={W - pad.r}
              y1={y(top * f)}
              y2={y(top * f)}
              stroke="var(--line)"
              strokeWidth="1"
            />
            <text x={pad.l - 10} y={y(top * f) + 4} textAnchor="end" fontSize="12" fill="var(--text-3)">
              {Math.round(top * f)}%
            </text>
          </g>
        ))}
        {points.map((p, i) => (
          <text
            key={p.slot}
            x={x(i)}
            y={H - 10}
            textAnchor="middle"
            fontSize="12"
            fill={hover === i ? "var(--text)" : "var(--text-3)"}
          >
            {p.slot}
          </text>
        ))}
        {hover !== null && (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1={pad.t}
            y2={H - pad.b}
            stroke="var(--line-strong)"
            strokeWidth="1"
          />
        )}
        {area && <path d={area} fill={`url(#fill-${id})`} className="animate-fade" />}
        <path d={line("expected")} fill="none" stroke="var(--gold)" strokeWidth={1.5} strokeDasharray="5 5" />
        <path
          d={line("actual")}
          fill="none"
          stroke="var(--red)"
          strokeWidth={1.5}
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray="1"
          className="animate-draw"
        />
        {points.map((p, i) =>
          p.actual === null ? null : (
            <circle
              key={p.slot}
              cx={x(i)}
              cy={y(p.actual)}
              r={hover === i ? 5 : 3.5}
              fill="var(--bg)"
              stroke="var(--red)"
              strokeWidth={1.5}
            />
          ),
        )}
        {points.map((p, i) => (
          <rect
            key={p.slot}
            x={x(i) - colW / 2}
            y={pad.t}
            width={colW}
            height={H - pad.t - pad.b}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
      </svg>
      {hp && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-48 -translate-x-1/2 border border-line-strong bg-surface-3 p-3 text-label"
          style={{ left: `${(x(hover!) / W) * 100}%` }}
          aria-hidden
        >
          <div className="mb-1.5 font-semibold text-fg">At {hp.slot}</div>
          <div className="flex justify-between text-fg-2">
            <span>Reported</span>
            <span className="tabular text-fg">{hp.actual === null ? "not yet" : `${hp.actual}%`}</span>
          </div>
          <div className="flex justify-between text-fg-2">
            <span>2022 pace</span>
            <span className="tabular text-fg">{hp.expected === null ? "n/a" : `${hp.expected}%`}</span>
          </div>
        </div>
      )}
      <figcaption className="mt-2 flex flex-wrap gap-5 text-label text-fg-2">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-[1.5px] w-5 bg-red" aria-hidden /> Reported so far
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block w-5 border-t-[1.5px] border-dashed border-gold" aria-hidden /> Same
          booths at the 2022 pace
        </span>
      </figcaption>
    </figure>
  );
}
