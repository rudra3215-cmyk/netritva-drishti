import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/** The checks of brand/BRAND_BRIEF.md section 5 that code can make. */
const files: string[] = [];
const walk = (dir: string) => {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|css)$/.test(f)) files.push(p);
  }
};
walk("src");
/** The file without comments, so prose about corners or shadows is not read as code. */
const read = (f: string) =>
  readFileSync(f, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");

describe("brand rules", () => {
  it.each(files.filter((f) => /\.(tsx|css)$/.test(f)))("%s is square: no radius but 0 or round dots and avatars", (file) => {
    const src = read(file);
    const classes = src.match(/(?<![\w-])(?:[a-z-]+:)*rounded(?:-[\w[\]().%/-]+)?(?![\w-])/g) ?? [];
    const css = src.match(/border-radius:\s*[^;]+;/g) ?? [];
    const bad = [...classes.filter((c) => !/rounded-full$/.test(c) && !/^(\w+:)*rounded-none$/.test(c)), ...css.filter((d) => !/border-radius:\s*(0|50%)\s*;/.test(d))];
    expect(bad, "square corners only (BRAND_BRIEF.md 3.4)").toEqual([]);
  });

  it.each(files)("%s has no shadows, glows or gradients", (file) => {
    const src = read(file);
    const hits = [
      ...(src.match(/(?<![\w-])(?:[a-z-]+:)*shadow-(?!none\b)[\w[\]().%/,_-]+/g) ?? []),
      ...(src.match(/(?:box|drop|text)-shadow\s*[:(]/g) ?? []),
      ...(src.match(/backdrop-blur/g) ?? []),
      ...(src.match(/(?:linear|radial|conic)-gradient|bg-gradient-/g) ?? []),
    ];
    expect(hits, "solid fields and hairlines only (BRAND_BRIEF.md 3.4)").toEqual([]);
  });

  it("loads no Latin face but Montserrat", () => {
    const fonts = read("src/app/fonts.ts");
    expect(fonts).not.toMatch(/inter/i);
    expect(read("src/app/globals.css")).not.toMatch(/font-inter/);
  });

  it("uses the logo files, not a typed placeholder mark", () => {
    const hits = files.filter((f) => f.endsWith(".tsx") && />\s*N\s*</.test(read(f)));
    expect(hits).toEqual([]);
  });

  it("uses the Drishti eye for every app icon, never the Netritva monogram", () => {
    const icons = read("src/app/layout.tsx") + read("src/app/manifest.ts");
    const paths = icons.match(/\/icons\/[\w.-]+/g) ?? [];
    expect(paths.length).toBeGreaterThan(0);
    expect(paths.filter((p) => !p.startsWith("/icons/drishti-"))).toEqual([]);
    expect(files.filter((f) => f.endsWith(".tsx") && /kind="monogram"/.test(read(f)))).toEqual([]);
  });
});
