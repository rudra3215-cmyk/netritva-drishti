/** Turnout through the day against the 2022 pace. Plain SVG, no chart library, works offline. */
export function TurnoutChart({ points }: { points: { slot: string; actual: number | null; expected: number | null }[] }) {
  const W = 560;
  const H = 220;
  const pad = { l: 40, r: 16, t: 14, b: 28 };
  const max = Math.max(10, ...points.flatMap((p) => [p.actual ?? 0, p.expected ?? 0]));
  const top = Math.ceil(max / 20) * 20;
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, points.length - 1);
  const y = (v: number) => H - pad.b - (v / top) * (H - pad.t - pad.b);
  const path = (key: "actual" | "expected") =>
    points
      .map((p, i) => (p[key] === null ? null : `${x(i)},${y(p[key]!)}`))
      .filter(Boolean)
      .map((pt, i) => `${i ? "L" : "M"}${pt}`)
      .join(" ");
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Turnout by reporting time, reported against the 2022 pace">
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line x1={pad.l} x2={W - pad.r} y1={y(top * f)} y2={y(top * f)} stroke="currentColor" opacity={0.12} />
            <text x={pad.l - 6} y={y(top * f) + 3} textAnchor="end" fontSize="10" fill="currentColor" opacity={0.6}>
              {Math.round(top * f)}%
            </text>
          </g>
        ))}
        {points.map((p, i) => (
          <text key={p.slot} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="currentColor" opacity={0.6}>
            {p.slot}
          </text>
        ))}
        <path d={path("expected")} fill="none" className="stroke-gold" strokeWidth={2} strokeDasharray="5 4" />
        <path d={path("actual")} fill="none" className="stroke-red" strokeWidth={3} />
        {points.map((p, i) =>
          p.actual === null ? null : (
            <g key={p.slot}>
              <circle cx={x(i)} cy={y(p.actual)} r={4} className="fill-red" />
              <text x={x(i)} y={y(p.actual) - 8} textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">
                {p.actual}%
              </text>
            </g>
          ),
        )}
      </svg>
      <figcaption className="mt-1 flex gap-4 text-xs text-muted">
        <span>
          <span className="mr-1 inline-block h-0.5 w-4 bg-brand align-middle" /> Reported so far
        </span>
        <span>
          <span className="mr-1 inline-block h-0.5 w-4 bg-gold align-middle" /> Same booths at the 2022 pace
        </span>
      </figcaption>
    </figure>
  );
}
