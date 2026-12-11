/**
 * Writes docs/ui-audit/contrast.md: every text colour against every surface,
 * tint and fill it sits on, in both themes. Run with `pnpm ui:contrast`.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { pairs } from "../src/styles/contrast";

const all = pairs();
const fails = all.filter((p) => p.ratio < p.need);
const lines = [
  "# Contrast check",
  "",
  "Every text colour in the design tokens, measured against every surface, tint and solid fill it sits on, in the light and the dark theme. The target is WCAG AA: 4.5 to 1 for normal text.",
  "",
  `Pairs checked: ${all.length}. Pairs below the target: ${fails.length}.`,
  "",
  "The unit test in `tests/unit/tokens.test.ts` runs the same check, so a token change that breaks a pair fails the build. Regenerate this page with `pnpm ui:contrast`.",
  "",
];
for (const theme of ["light", "dark"] as const) {
  lines.push(`## ${theme === "light" ? "Light" : "Dark"} theme`, "", "| Text | Sits on | Ratio | Result | Where it is used |", "| --- | --- | ---: | --- | --- |");
  for (const p of all.filter((x) => x.theme === theme))
    lines.push(`| ${p.text} | ${p.on} | ${p.ratio.toFixed(2)} | ${p.ratio >= p.need ? "Pass" : "**Fail**"} | ${p.use} |`);
  lines.push("");
}
mkdirSync("docs/ui-audit", { recursive: true });
writeFileSync("docs/ui-audit/contrast.md", lines.join("\n"));
console.log(`${all.length} pairs, ${fails.length} below AA`);
