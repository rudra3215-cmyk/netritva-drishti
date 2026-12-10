import { expect, test } from "@playwright/test";

test("demo role picker signs in and the campaign switcher changes state", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
  await page.getByRole("button", { name: /Point person/ }).click();
  await expect(page.getByText("Viewing as Point person")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Uttar Pradesh");
  await expect(page.getByText("Demo mode · Sample data")).toBeVisible();

  await page.getByLabel("Campaign", { exact: true }).selectOption("uk-2027");
  await page.getByRole("button", { name: "Switch campaign" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Uttarakhand");
  await expect(page.getByText(/70 seats · majority 36/)).toBeVisible();

  // put it back for the next run
  await page.getByLabel("Campaign", { exact: true }).selectOption("up-2027");
  await page.getByRole("button", { name: "Switch campaign" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Uttar Pradesh");
});

test("field worker only sees the field report entry", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Field worker/ }).click();
  await expect(page).toHaveURL(/\/report/);
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link")).toHaveCount(1);
});
