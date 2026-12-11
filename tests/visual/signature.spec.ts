import type { Page } from "@playwright/test";
import { expect, signIn, test } from "../e2e/fixtures";

/**
 * The five signature screens in both themes. Dates, the brief countdown and
 * other text that changes with the clock are masked, so only the look is compared.
 */
const MONTH = "(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*";

function dynamic(page: Page) {
  return [page.locator("[role=timer]"), page.locator("time")];
}

async function theme(page: Page, t: "dark" | "light") {
  const url = new URL(page.url());
  await page.context().addCookies([{ name: "drishti_theme", value: t, domain: url.hostname, path: "/" }]);
  await page.reload();
}

/** Writes fixed text over clock times and dates, including the faint per reader watermark. */
async function steady(page: Page) {
  await page.evaluate((month) => {
    const date = new RegExp(`\\b\\d{1,2} ${month}( 20\\d\\d)?\\b`, "g");
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.parentElement?.closest("[role=timer]")) continue;
      n.textContent = n
        .textContent!.replace(date, (m) => `1 ${m.split(" ")[1]}${/ 20\d\d$/.test(m) ? " 2027" : ""}`)
        .replace(/\b20\d\d-\d\d-\d\d\b/g, "2027-01-01")
        .replace(/\b\d{1,2}:\d\d(:\d\d)?\b/g, (m) => (m.length > 5 ? "07:00:00" : "07:00"));
    }
  }, MONTH);
}

async function shot(page: Page, name: string) {
  for (const t of ["dark", "light"] as const) {
    await theme(page, t);
    await page.evaluate(() => document.fonts.ready);
    await steady(page);
    await expect(page).toHaveScreenshot(`${name}--${t}.png`, { fullPage: true, mask: dynamic(page) });
  }
}

async function firstBrief(page: Page) {
  await page.goto("/briefs");
  const href = await page.getByRole("table", { name: "Morning briefs" }).getByRole("link").first().getAttribute("href");
  return href!;
}

test("login", async ({ page }) => {
  await page.goto("/login");
  await shot(page, "login");
});

test("war room home", async ({ page }) => {
  await signIn(page, /^Point person/);
  await page.goto("/");
  await shot(page, "war-room");
});

test("brief editor", async ({ page }) => {
  await signIn(page, /^Point person/);
  await page.goto(await firstBrief(page));
  await shot(page, "brief-editor");
});

test("approvals", async ({ page }) => {
  await signIn(page, /^Point person/);
  await page.goto("/approvals");
  await shot(page, "approvals");
});

test("whatsapp preview", async ({ page }) => {
  await signIn(page, /^Point person/);
  await page.goto(`${await firstBrief(page)}/preview`);
  await shot(page, "whatsapp-preview");
});
