import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL ?? "postgres://drishti:drishti@localhost:5432/drishti", { max: 1 });
test.afterAll(async () => sql.end());

async function signIn(page: Page, role: RegExp) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByRole("button", { name: role }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

// A tiny valid PNG (1x1), for photo uploads.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

test("field form works offline and syncs when the network returns", async ({ page, context }) => {
  await signIn(page, /^Field/);
  await page.goto("/report");
  // Let the service worker take over, then load once more so it caches the page and its files.
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.getByTestId("net-status")).toHaveAttribute("data-online", "true");
  const note = `ऑफ़लाइन जांच ${Date.now()}: बूथ के पास नाली टूटी है`;

  await context.setOffline(true);
  await expect(page.getByTestId("net-status")).toHaveAttribute("data-online", "false");
  await page.getByLabel("क्या देखा या सुना").fill(note);
  await page.getByRole("button", { name: "पानी" }).click();
  await page.getByRole("button", { name: "रिपोर्ट भेजें" }).click();
  await expect(page.getByRole("status")).toContainText("नेटवर्क नहीं है");
  await expect(page.getByTestId("queue-count")).toHaveText("1");
  expect((await sql`select count(*)::int n from field_reports where text = ${note}`)[0]!.n).toBe(0);

  // Reload with no network: the page comes from the service worker cache and the
  // report is still queued, because it lives in IndexedDB, not in memory.
  await page.reload();
  await expect(page.getByRole("heading", { name: "ज़मीनी रिपोर्ट" })).toBeVisible();
  await expect(page.getByTestId("queue-count")).toHaveText("1");

  await context.setOffline(false);
  await expect(page.getByTestId("queue-count")).toHaveText("0", { timeout: 15_000 });
  await expect(page.getByTestId("sent-count")).toHaveText("1");
  const rows = await sql`select tags, client_ref from field_reports where text = ${note}`;
  expect(rows).toHaveLength(1);
  expect(rows[0]!.tags).toEqual(["water"]);

  // Sending the same report again (a retry after a dropped line) does not make a second row.
  const booth = await page.getByLabel("बूथ").inputValue();
  const again = await page.request.post("/api/field-reports", { data: { client_ref: rows[0]!.client_ref, booth_id: booth, text: note, tags: ["water"] } });
  expect(again.status()).toBe(200);
  expect((await again.json()).duplicate).toBe(true);
  expect((await sql`select count(*)::int n from field_reports where text = ${note}`)[0]!.n).toBe(1);
});

test("turnout: a booth's count cannot go down between reports", async ({ page }) => {
  await signIn(page, /^Field/);
  await page.goto("/report");
  const booth = await page.getByLabel("बूथ").inputValue();
  const ok = await page.request.post("/api/turnout", { data: { booth_id: booth, slot: "15:00", votes_polled: 700 } });
  expect(ok.status()).toBe(201);
  const down = await page.request.post("/api/turnout", { data: { booth_id: booth, slot: "17:00", votes_polled: 500 } });
  expect(down.status()).toBe(422);
  expect((await down.json()).error).toContain("cannot go down");
  const late = await page.request.post("/api/turnout", { data: { booth_id: booth, slot: "16:30", votes_polled: 800 } });
  expect(late.status()).toBe(422);
});

test("screens: dark screens are flagged and proof of play can be added", async ({ page }) => {
  await signIn(page, /^Compliance/);
  await page.goto("/screens");
  await expect(page.getByRole("alert", { name: "Screens to chase" }).locator("[data-dark-screen]").first()).toBeVisible();
  const missing = page.locator("[data-play-id]", { has: page.getByText("Add proof") }).first();
  const id = await missing.getAttribute("data-play-id");
  await missing.locator('input[type="file"]').setInputFiles({ name: "proof.png", mimeType: "image/png", buffer: PNG });
  await expect(page.locator(`[data-play-id="${id}"] img`)).toBeVisible({ timeout: 15_000 });
  const [row] = await sql`select proof_photo_url from screen_plays where id = ${id!}`;
  expect(row!.proof_photo_url).toMatch(/^\/api\/uploads\/proof-/);
  const img = await page.request.get(row!.proof_photo_url as string);
  expect(img.status()).toBe(200);
});

test("scorecard: book an expense to one seat, see the level, export CSV", async ({ page }) => {
  await signIn(page, /^Compliance/);
  await page.goto("/scorecard");
  const row322 = page.locator('tr[data-seat="322"]');
  await expect(row322).toHaveAttribute("data-spend-level", "near");
  const form = page.getByRole("form", { name: "Book an expense" });
  await form.getByLabel("Candidate seat").selectOption({ label: "322 Gorakhpur Urban" });
  await form.getByLabel("Item").fill("Stage for ward meeting");
  await form.getByLabel("Vendor").fill("Sample tent house");
  await form.getByLabel("Amount (₹)").fill("150000");
  await form.getByRole("button", { name: "Book expense" }).click();
  await expect(form.getByRole("status")).toContainText("near the limit", { timeout: 20_000 });

  const csv = await page.request.get("/api/scorecard");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  const lines = (await csv.text()).trim().split("\n");
  expect(lines[0]).toContain("spend_pct_of_limit");
  expect(lines.length).toBe(1 + 28);
  expect(lines.some((l) => l.includes(",322,"))).toBe(true);
});

test("roll watch and polling day render from aggregates", async ({ page }) => {
  await signIn(page, /^War room lead/);
  await page.goto("/roll-watch");
  await expect(page.getByRole("table", { name: "Roll changes by seat" })).toBeVisible();
  await expect(page.locator('tr[data-flagged="true"]').first()).toBeVisible();
  await expect(page.getByText("Aggregates only")).toBeVisible();

  await page.goto("/polling-day");
  await expect(page.getByRole("img", { name: /Turnout by reporting time/ })).toBeVisible();
  await expect(page.getByRole("table", { name: "Seats on polling day" }).locator("tbody tr")).toHaveCount(3);
  await expect(page.getByRole("table", { name: "Booths behind target" })).toBeVisible();
});
