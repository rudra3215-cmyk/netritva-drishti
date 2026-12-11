import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { brandRules, pairs } from "@/styles/contrast";
import { tokens } from "@/styles/tokens";

const css = readFileSync(path.resolve("src/styles/tokens.css"), "utf8");

/** Variables declared in one block of tokens.css (".light {" or ".dark {"). */
function block(selector: ".light" | ".dark"): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]));
}

function lum(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

describe("design tokens", () => {
  it("tokens.ts matches tokens.css for both themes", () => {
    const light = block(".light");
    const dark = block(".dark");
    for (const [k, v] of Object.entries(tokens.light)) expect(light[k], `light --${k}`).toBe(v);
    for (const [k, v] of Object.entries(tokens.dark)) expect(dark[k], `dark --${k}`).toBe(v);
  });

  it("every small-text colour passes AA (4.5:1) on every surface of its theme", () => {
    for (const theme of ["light", "dark"] as const) {
      const t = tokens[theme];
      const surfaces = [t.bg, t["surface-1"], t["surface-2"], t["surface-3"]];
      for (const name of ["text", "text-2", "text-3-fg", "red-fg", "gold-fg", "amber-fg", "blue-fg"] as const) {
        for (const s of surfaces) expect(ratio(t[name], s), `${theme} ${name} on ${s}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("every text colour passes AA on every surface, tint and fill it sits on (docs/ui-audit/contrast.md)", () => {
    const all = pairs();
    expect(all.length).toBeGreaterThan(100);
    const fails = all.filter((p) => p.ratio < p.need).map((p) => `${p.theme} ${p.text} on ${p.on}: ${p.ratio.toFixed(2)}`);
    expect(fails).toEqual([]);
  });

  it("keeps the RedRay colour rules: no small red text on Night, no gold on red", () => {
    expect(brandRules()).toEqual([]);
  });
});

describe("no raw hex colours in screens and components", () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = path.join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(tsx?|css)$/.test(f)) files.push(p);
    }
  };
  walk("src/components");
  walk("src/app");

  it.each(files)("%s", (file) => {
    const src = readFileSync(file, "utf8")
      // The Tailwind theme block may name white and black.
      .replace(/--color-(white|black): #[0-9a-f]+;/g, "");
    const hits = src.match(/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b(?![\w-])/g) ?? [];
    // Keep entity references and URL fragments out: a colour has a quote, space, colon or paren before it.
    const colours = hits.filter((h) => new RegExp(`["'\\s:(,[]${h}\\b`).test(src));
    expect(colours, `use a token from src/styles instead of ${colours.join(", ")}`).toEqual([]);
  });
});
