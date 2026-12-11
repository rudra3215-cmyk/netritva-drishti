import type { Locator, Page } from "@playwright/test";
import { expect, hydrated, signIn, test } from "./fixtures";

/**
 * Moves focus with Tab (or Shift+Tab) until it lands on the target, the way a
 * keyboard user would, and checks the focus is visible there.
 */
async function tabTo(page: Page, target: Locator, { back = false, max = 120 } = {}) {
  if (back) await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
    if (await target.evaluate((el) => el === document.activeElement)) {
      expect(await target.evaluate((el) => el.matches(":focus-visible")), "focus is visible").toBe(true);
      return;
    }
  }
  throw new Error(`Could not reach ${target} with the keyboard in ${max} presses`);
}

async function step(page: Page, url: RegExp) {
  await tabTo(page, page.getByTestId("demo-next"), { back: true });
  await page.keyboard.press("Enter");
  await page.waitForURL(url);
  await hydrated(page);
}

test("keyboard only: the demo script runs start to finish", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, /Admin/);
  await page.goto("/demo");

  await tabTo(page, page.getByTestId("demo-start"));
  await page.keyboard.press("Enter");
  await page.waitForURL((u) => u.pathname === "/");
  await hydrated(page);
  const bar = page.getByTestId("demo-bar");
  await expect(bar).toHaveAttribute("data-step", "1");

  await step(page, /\/seats\/\d+$/);
  await step(page, /\/seats\/\d+#forecast$/);
  await step(page, /\/briefs\/[0-9a-f-]{36}$/);
  await step(page, /\/approvals$/);
  await step(page, /\/briefs\/[0-9a-f-]{36}\/preview$/);
  await step(page, /\/films$/);
  await step(page, /\/scorecard$/);
  await expect(bar).toHaveAttribute("data-step", "8");

  await tabTo(page, bar.getByRole("link", { name: "Finish" }), { back: true });
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/demo$/);
  await expect(page.getByTestId("demo-bar")).toHaveCount(0);
});
