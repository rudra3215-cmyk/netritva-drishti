/**
 * WCAG contrast for the design tokens (UI_BRIEF.md Phase 6). Used by the unit
 * test that enforces AA and by scripts/contrast-report.ts, which writes the
 * table in docs/ui-audit/contrast.md. Both read the values from tokens.css,
 * the one place they are written down, with tokensFromCss below.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

type Theme = "light" | "dark";
export type TokenMap = Record<string, string>;

/** The variables of the ".light" and ".dark" blocks of tokens.css; dark inherits what it does not set. */
export function tokensFromCss(file = path.resolve("src/styles/tokens.css")): Record<Theme, TokenMap> {
  const css = readFileSync(file, "utf8");
  const block = (selector: string): TokenMap => {
    const start = css.indexOf(`${selector} {`);
    const body = css.slice(start, css.indexOf("\n}", start));
    return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]));
  };
  const light = block(".light");
  return { light, dark: { ...light, ...block(".dark") } };
}

type RGBA = [number, number, number, number];

export function parse(c: string): RGBA {
  const hex = c.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1]!.slice(i, i + 2), 16)).concat(1) as RGBA;
  const rgba = c.match(/^rgba?\(([^)]+)\)$/);
  if (rgba) {
    const [r, g, b, a = "1"] = rgba[1]!.split(",").map((s) => s.trim());
    return [Number(r), Number(g), Number(b), Number(a)];
  }
  throw new Error(`Cannot read colour ${c}`);
}

/** A see-through colour laid over an opaque one, as the screen shows it. */
export function over(top: RGBA, under: RGBA): RGBA {
  const a = top[3];
  return [0, 1, 2].map((i) => Math.round(top[i]! * a + under[i]! * (1 - a))).concat(1) as RGBA;
}

/** CSS color-mix(in srgb, colour p%, transparent): the colour at p% opacity. */
export const mix = (c: string, pct: number): RGBA => {
  const [r, g, b] = parse(c);
  return [r, g, b, pct / 100];
};

function lum([r, g, b]: RGBA) {
  const l = [r, g, b].map((v) => v / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * l[0]! + 0.7152 * l[1]! + 0.0722 * l[2]!;
}

export function ratio(a: RGBA, b: RGBA) {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export type Pair = { theme: Theme; text: string; on: string; ratio: number; need: number; use: string };

/** Every pairing of a text colour with what it sits on, in both themes. */
export function pairs(all: Record<Theme, TokenMap> = tokensFromCss()): Pair[] {
  const out: Pair[] = [];
  for (const theme of ["light", "dark"] as const) {
    const t = all[theme];
    // var(--x) points at another token.
    for (const [k, v] of Object.entries(t)) {
      const ref = v.match(/^var\(--([\w-]+)\)$/);
      if (ref) t[k] = t[ref[1]!]!;
    }
    const surfaces = ["bg", "surface-1", "surface-2", "surface-3"] as const;
    const add = (text: string, on: string, fg: RGBA, bg: RGBA, use: string, need = 4.5) =>
      out.push({ theme, text, on, ratio: ratio(fg, bg), need, use });

    // 1. Every text colour on every plain surface.
    const texts = [
      ["text", "Body and headings"],
      ["text-2", "Secondary text"],
      ["text-3-fg", "Labels, hints, placeholders"],
      ["red-fg", "Eyebrows, errors, links on hover"],
      ["gold-fg", "Done, approved, positive"],
      ["amber-fg", "Behind, warnings"],
      ["blue-fg", "In review"],
    ] as const;
    for (const [name, use] of texts) for (const s of surfaces) add(name, s, parse(t[name]!), parse(t[s]!), use);

    // 2. Coloured text on its own soft tint, laid over each surface (pills, chips, banners).
    const tints: [string, string, RGBA, string][] = [
      ["gold-fg", "gold-soft", parse(t["gold-soft"]!), "Approved pills, online chip"],
      ["red-fg", "red-soft", parse(t["red-soft"]!), "No source pill, failed run"],
      ["amber-fg", "amber 14%", mix(t.amber!, 14), "Behind pills, offline chip"],
      ["amber-fg", "amber 8%", mix(t.amber!, 8), "Amber banners"],
      ["text", "amber 8%", mix(t.amber!, 8), "Amber banner body"],
      ["text-2", "amber 8%", mix(t.amber!, 8), "Amber banner hint"],
    ];
    for (const [name, tint, rgba, use] of tints)
      for (const s of surfaces) add(name, `${tint} on ${s}`, parse(t[name]!), over(rgba, parse(t[s]!)), use);

    // 3. Text on solid fills (buttons, selected chips).
    add("cream", "red", parse(t.cream!), parse(t.red!), "Primary button, chosen topic chip");
    add("on-gold", "gold", parse(t["on-gold"]!), parse(t.gold!), "Gold button");
  }
  return out;
}
