import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Point person/ }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
});

test("war room home shows seats and ranked statewide issues from seed data", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /^Seat \d+ / })).toHaveCount(403);
  const issues = page.getByRole("region", { name: "Top statewide issues" }).or(page.locator("ol").filter({ hasText: "sources" }).first());
  await expect(issues).toBeVisible();
  await expect(page.getByText("Sample data").first()).toBeVisible();
});

test("seat page shows radar with sources, forecast, tasks and booth map", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /^Seat 390 Varanasi Cantt/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Varanasi Cantt");
  await expect(page.getByRole("heading", { level: 3 }).first()).toContainText("doctor");
  await expect(page.getByText(/\d+ sources/).first()).toBeVisible();
  await expect(page.getByText("Next 3 to 5 days")).toBeVisible();
  // booth markers render even with no map tiles (offline)
  await expect(page.locator(".leaflet-interactive")).toHaveCount(280, { timeout: 20_000 });
  // score breakdown is reachable by keyboard
  await page.getByRole("button", { name: /^Score \d+ out of 100/ }).first().focus();
  await expect(page.getByRole("tooltip").first()).toBeVisible();
});

test("seats table filters and sorts", async ({ page }) => {
  await page.goto("/seats");
  await expect(page.getByText("403 of 403 seats")).toBeVisible();
  await page.getByLabel("Status").selectOption("live");
  await expect(page.getByText(/^\d+ of 403 seats/)).not.toHaveText("403 of 403 seats");
  await page.getByLabel("Search").fill("Lucknow");
  await expect(page.getByRole("link", { name: "Lucknow Central" })).toBeVisible();
});

test("Uttarakhand uses Garhwal and Kumaon", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Campaign", { exact: true }).selectOption("uk-2027");
  await page.getByRole("button", { name: "Switch campaign" }).click();
  await expect(page.getByRole("link", { name: /^Seat \d+ / })).toHaveCount(70);
  await expect(page.getByRole("region", { name: /^Garhwal: 41 seats/ })).toBeVisible();
  await expect(page.getByRole("region", { name: /^Kumaon: 29 seats/ })).toBeVisible();
  await page.getByLabel("Campaign", { exact: true }).selectOption("up-2027");
  await page.getByRole("button", { name: "Switch campaign" }).click();
  await expect(page.getByRole("link", { name: /^Seat \d+ / })).toHaveCount(403);
});
