import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, hydrated, signIn, test } from "./fixtures";

/** Clicks a demo bar link (a full page load) and waits for the new page. */
async function next(page: Page, url: RegExp) {
  await page.getByTestId("demo-next").click();
  await page.waitForURL(url);
  await hydrated(page);
}

test("the demo script walks the whole story on the real screens", async ({ page }) => {
  await signIn(page, /Admin/);
  await page.goto("/demo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The story in five minutes");
  await page.getByTestId("demo-start").click();
  await page.waitForURL((u) => u.pathname === "/");
  await hydrated(page);

  const bar = page.getByTestId("demo-bar");
  await expect(bar).toHaveAttribute("data-step", "1");
  await expect(bar).toContainText("It is 8 pm in Lucknow.");

  await next(page, /\/seats\/\d+$/);
  await expect(bar).toContainText("Drishti found tonight's issue.");
  await expect(page.getByText(/\d+ sources/).first()).toBeVisible();

  await next(page, /\/seats\/\d+#forecast$/);
  await expect(page.locator("#forecast")).toBeInViewport();

  await next(page, /\/briefs\/[0-9a-f-]{36}$/);
  await expect(bar).toContainText("It drafts, people check.");

  await next(page, /\/approvals$/);
  await next(page, /\/briefs\/[0-9a-f-]{36}\/preview$/);
  await expect(bar).toContainText("7 am.");

  await next(page, /\/films$/);
  await expect(bar.getByRole("link", { name: "Screens map" })).toBeVisible();

  // The place survives clicking elsewhere and a reload.
  await page.goto("/seats");
  await expect(bar).toHaveAttribute("data-step", "7");

  await next(page, /\/scorecard$/);
  await expect(bar).toContainText("Every week, a scorecard.");
  await bar.getByRole("button", { name: "Make the bar smaller" }).click();
  await expect(bar).not.toContainText("Each seat's week");

  await bar.getByRole("link", { name: "Finish" }).click();
  await page.waitForURL(/\/demo$/);
  await expect(page.getByTestId("demo-bar")).toHaveCount(0);
});

const PAGES = ["/", "/seats", "/seats/390", "/briefs", "/approvals", "/messages", "/films", "/screens", "/roll-watch", "/polling-day", "/scorecard", "/admin", "/demo", "/report"];

for (const theme of ["dark", "light"] as const) {
  test(`no WCAG A or AA problems on any screen (${theme} theme)`, async ({ page, baseURL }) => {
    test.setTimeout(120_000);
    await signIn(page, /Admin/);
    await page.context().addCookies([{ name: "drishti_theme", value: theme, url: baseURL! }]);
    await page.goto("/briefs");
    const brief = await page.locator('a[href^="/briefs/"]').first().getAttribute("href");
    // With the demo bar showing, so it is checked too.
    await page.evaluate(() => window.localStorage.setItem("drishti_demo_step", "4"));
    const problems: string[] = [];
    for (const path of [...PAGES, brief!, `${brief}/preview`]) {
      await page.goto(path);
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      for (const v of r.violations) problems.push(`${path}: ${v.id} on ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`);
    }
    expect(problems).toEqual([]);
  });
}

test("keyboard: skip link and visible focus", async ({ page }) => {
  await signIn(page, /Analyst/);
  await page.goto("/briefs");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  const outline = await skip.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).toBe("solid");
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});
