/**
 * The same colours as tokens.css, for code that cannot read CSS variables:
 * Leaflet markers, SVG charts drawn on the server, generated images.
 * tests/unit/tokens.test.ts fails if this drifts from tokens.css.
 * Prefer var(--token) wherever the browser can resolve it.
 */
export const tokens = {
  light: {
    bg: "#f0eee2",
    "surface-1": "#ffffff",
    "surface-2": "#f7f5ec",
    "surface-3": "#e8e5d6",
    text: "#1e1e1e",
    "text-2": "#4a4743",
    "text-3": "#8a877d",
    red: "#cb2525",
    gold: "#7a7618",
    amber: "#b87a18",
    blue: "#2f63c9",
    cream: "#f0eee2",
    white: "#ffffff",
    ink: "#1e1e1e",
    "text-3-fg": "#5f5d56",
    "red-fg": "#b42020",
    "gold-fg": "#5c5912",
    "amber-fg": "#7d5210",
    "blue-fg": "#2e60c3",
  },
  dark: {
    bg: "#0a0a0a",
    "surface-1": "#111111",
    "surface-2": "#161616",
    "surface-3": "#1e1e1e",
    text: "#f0eee2",
    "text-2": "#a8a69c",
    "text-3": "#6e6c64",
    red: "#cb2525",
    gold: "#d8d355",
    amber: "#e0a040",
    blue: "#5b8def",
    "text-3-fg": "#8a8881",
    "red-fg": "#ffffff",
    "gold-fg": "#d8d355",
    "amber-fg": "#e0a040",
    "blue-fg": "#5b8def",
  },
} as const;

export type Theme = keyof typeof tokens;
export type ColorToken = keyof (typeof tokens)["dark"];

/** A token's colour for one theme (dark is the default). */
export function color(name: ColorToken, theme: Theme = "dark"): string {
  return (tokens[theme] as Record<string, string>)[name] ?? tokens.dark[name];
}

/** Chart series in the brief's fixed order: cream (the text colour), blue, gold, then greys. */
export const SERIES: ColorToken[] = ["text", "blue", "gold", "text-2", "text-3"];

/** Leaflet maps are dark in both themes (UI_BRIEF.md 4.3): their colours come from the dark set. */
export const map = {
  background: tokens.dark["surface-2"],
  edge: tokens.dark.bg,
  ring: tokens.dark.text,
  none: tokens.dark["text-3"],
  /** 2022 margin, best to worst: well ahead, just ahead, just behind, well behind. */
  margin: [tokens.dark.gold, tokens.dark["text-2"], tokens.dark.amber, tokens.dark.red],
  report: tokens.dark.gold,
  screen: { active: tokens.dark["text-2"], dark: tokens.dark.red, maintenance: tokens.dark.amber },
} as const;

/** Colours of the generated "proof photo" placeholders: an illustration, not UI. */
export const art = {
  sky: {
    evening: ["#1c2140", "#3b2a4d"],
    afternoon: ["#7fb2d9", "#d9e7f0"],
    morning: ["#f2c48d", "#bcd6e8"],
  },
  road: "#3a3a36",
  pole: "#2b2b2b",
  frame: "#111111",
  frameEdge: "#555555",
  screen: tokens.dark.red,
  lane: tokens.dark.gold,
  white: "#ffffff",
  cream: tokens.light.cream,
  shade: "#000000",
} as const;
