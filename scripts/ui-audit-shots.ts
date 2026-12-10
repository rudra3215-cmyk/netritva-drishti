/**
 * UI audit screenshots (UI_BRIEF.md, Phase 1 and Phase 6).
 * Every route, as four roles, at 1440x900 dark, 1440x900 light and 390x844 phone.
 *
 *   pnpm ui:shots                       -> docs/ui-audit/before/
 *   pnpm ui:shots docs/ui-audit/after   -> another folder
 *
 * Needs the app running (BASE_URL, default http://localhost:3000) in demo mode.
 * Writes a manifest.json next to the pictures: where each route landed and how long it took.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium, type Browser, type Page } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = path.resolve(process.argv[2] ?? "docs/ui-audit/before");

const ROLES = [
  { id: "point-person", button: /^Point person/ },
  { id: "analyst", button: /^Analyst/ },
  { id: "seat-lead", button: /^Seat lead/ },
  { id: "field", button: /^Field worker/ },
] as const;

const VIEWS = [
  { id: "dark", width: 1440, height: 900, theme: "dark" },
  { id: "light", width: 1440, height: 900, theme: "light" },
  { id: "mobile", width: 390, height: 844, theme: "dark" },
] as const;

const STATIC_ROUTES = [
  "/", "/seats", "/briefs", "/approvals", "/messages", "/films", "/screens",
  "/roll-watch", "/polling-day", "/scorecard", "/report", "/admin", "/demo",
];

type Shot = { role: string; view: string; route: string; landed: string; status: number; ms: number; file: string };
const shots: Shot[] = [];

const slug = (route: string) => (route === "/" ? "home" : route.slice(1).replace(/[^a-z0-9]+/gi, "-").replace(/-+$/, ""));
const ready = (p: Page) =>
  p.waitForFunction(() => document.documentElement.dataset.hydrated === "true", undefined, { timeout: 15000 }).catch(() => {});

async function firstLink(p: Page, from: string, pattern: RegExp): Promise<string | null> {
  await p.goto(BASE + from);
  const hrefs = await p.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
  return hrefs.find((h) => pattern.test(h)) ?? null;
}

async function shoot(browser: Browser, role: (typeof ROLES)[number] | null) {
  for (const view of VIEWS) {
    const ctx = await browser.newContext({ viewport: { width: view.width, height: view.height }, deviceScaleFactor: 1 });
    await ctx.addCookies([{ name: "drishti_theme", value: view.theme, url: BASE }]);
    // Map tiles come from the internet. Where that is blocked (CI, sandboxes) the
    // requests hang until they time out, so skip them: the maps show their plain background.
    if (process.env.UI_SHOTS_TILES !== "1") await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
    const p = await ctx.newPage();
    const who = role?.id ?? "signed-out";
    const dir = path.join(OUT, who);
    mkdirSync(dir, { recursive: true });

    const snap = async (route: string, name = slug(route)) => {
      const t = Date.now();
      const r = await p.goto(BASE + route, { waitUntil: "load", timeout: 60000 }).catch(() => null);
      await ready(p);
      await p.waitForTimeout(600); // let charts and maps settle
      const ms = Date.now() - t;
      const file = `${name}--${view.id}.jpg`;
      await p.screenshot({ path: path.join(dir, file), fullPage: true, type: "jpeg", quality: 72 });
      const landed = new URL(p.url()).pathname;
      shots.push({ role: who, view: view.id, route, landed, status: r?.status() ?? 0, ms, file: `${who}/${file}` });
      console.log(who.padEnd(13), view.id.padEnd(7), route.padEnd(28), "->", landed);
    };

    if (!role) {
      await snap("/login", "login");
      await ctx.close();
      continue;
    }

    await p.goto(BASE + "/login");
    await p.getByRole("button", { name: role.button }).click();
    await p.waitForURL((u) => !u.pathname.startsWith("/login"));

    for (const route of STATIC_ROUTES) await snap(route);
    // Dynamic screens, found from the lists this role can see.
    // Prefer the demo story's seat and brief (live, with issues, not yet checked).
    const story = async (step: number, re: RegExp) => {
      await p.goto(`${BASE}/demo/go/${step}`);
      const at = new URL(p.url()).pathname;
      return re.test(at) ? at : null;
    };
    const seat = (await story(2, /^\/seats\/\d+$/)) ?? (await firstLink(p, "/seats", /^\/seats\/\d+$/));
    if (seat) await snap(seat, "seat");
    const brief = (await story(4, /^\/briefs\/[0-9a-f-]{36}$/)) ?? (await firstLink(p, "/briefs", /^\/briefs\/[0-9a-f-]{36}$/));
    if (brief) {
      await snap(brief, "brief-editor");
      await snap(`${brief}/preview`, "brief-preview");
      await snap(brief.replace("/briefs/", "/print/briefs/"), "brief-print");
    }
    await ctx.close();
  }
}

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined });
mkdirSync(OUT, { recursive: true });
await shoot(browser, null);
for (const role of ROLES) await shoot(browser, role);
await browser.close();
writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify({ base: BASE, taken: new Date().toISOString(), shots }, null, 2));
console.log(`${shots.length} screenshots in ${OUT}`);
