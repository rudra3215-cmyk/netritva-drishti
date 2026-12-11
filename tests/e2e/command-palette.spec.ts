import AxeBuilder from "@axe-core/playwright";
import { expect, hydrated, test } from "./fixtures";

test("command palette jumps to a seat by number or Hindi name, and opens pages", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Point person/ }).click();
  await page.waitForURL((u) => u.pathname === "/");
  await hydrated(page);

  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  await expect(dialog).toBeVisible();
  const box = dialog.getByRole("combobox");
  await expect(box).toBeFocused();

  await box.fill("174");
  await expect(dialog.getByRole("option", { name: /174 Lucknow Central/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/seats\/174$/);
  await expect(dialog).toBeHidden();

  await page.keyboard.press("Control+k");
  await box.fill("वाराणसी कैंट");
  await expect(dialog.getByRole("option", { name: /390 Varanasi Cantt/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/seats\/390$/);

  await page.keyboard.press("Control+k");
  await box.fill("approvals");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/approvals$/);

  // Escape closes and hands focus back.
  await page.getByRole("button", { name: /Jump to/ }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: /Jump to/ })).toBeFocused();

  // A point person cannot run the pipeline, so that action is not offered.
  await page.keyboard.press("Control+k");
  await box.fill("run");
  await expect(dialog.getByRole("option", { name: "Run tonight's cycle" })).toHaveCount(0);
});

test("command palette offers a field worker only their own page and no seats", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Field worker/ }).click();
  await page.waitForURL(/\/report/);
  await hydrated(page);
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  const pages = dialog.getByRole("group", { name: "Pages" }).getByRole("option");
  await expect(pages).toHaveCount(1);
  await expect(pages).toHaveText(/Field report/);
  await dialog.getByRole("combobox").fill("174");
  await expect(dialog.getByRole("group", { name: "Seats" })).toHaveCount(0);
});

for (const theme of ["dark", "light"] as const) {
  test(`command palette has no WCAG A or AA problems while open (${theme} theme)`, async ({ page, baseURL }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Admin/ }).click();
    await page.waitForURL((u) => u.pathname === "/");
    await page.context().addCookies([{ name: "drishti_theme", value: theme, url: baseURL! }]);
    await page.goto("/");
    await hydrated(page);
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", { name: "Command palette" });
    await dialog.getByRole("combobox").fill("lucknow");
    await expect(dialog.getByRole("option", { name: /174 Lucknow Central/ })).toBeVisible();
    // Let the open animation settle so colours are final.
    await page.waitForTimeout(400);
    const r = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(r.violations.map((v) => `${v.id} on ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
  });
}
