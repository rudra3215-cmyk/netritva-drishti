import { test as base, expect, type Page } from "@playwright/test";

/** Waits until React has hydrated, so a click or key press is never lost on a slow dev compile. */
export async function hydrated(page: Page) {
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === "true", undefined, { timeout: 30_000 });
}

/**
 * Signs in through the demo role picker. Leaves the page first, so no late
 * response from the previous page (a link prefetch, a refresh) can put the
 * old session cookie back after it was cleared.
 */
export async function signIn(page: Page, role: RegExp) {
  await leave(page);
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByRole("button", { name: role }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

const leaveFns = new WeakMap<Page, () => Promise<unknown>>();
async function leave(page: Page) {
  await leaveFns.get(page)?.();
}

export const test = base.extend({
  page: async ({ page }, provide) => {
    const goto = page.goto.bind(page);
    leaveFns.set(page, () => goto("about:blank"));
    page.goto = async (...args: Parameters<Page["goto"]>) => {
      const res = await goto(...args);
      await hydrated(page);
      return res;
    };
    const reload = page.reload.bind(page);
    page.reload = async (...args: Parameters<Page["reload"]>) => {
      const res = await reload(...args);
      await hydrated(page);
      return res;
    };
    await provide(page);
  },
});
export { expect };
