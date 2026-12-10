import { expect, signIn, test } from "./fixtures";

test("admin runs tonight's cycle and watches every automated step finish", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, /^Admin/);
  await page.goto("/admin");
  const progress = page.getByTestId("pipeline-progress");
  // If an earlier run is still going, the button follows it instead of starting a second one. Let it finish first.
  await expect(progress).not.toHaveAttribute("data-status", /queued|running/, { timeout: 90_000 });
  const before = await progress.getAttribute("data-run-id");
  await page.getByRole("button", { name: "Run tonight's cycle" }).click();
  // A new run appears (not the one from the seed or an earlier test).
  await expect(progress).not.toHaveAttribute("data-run-id", before ?? "", { timeout: 15_000 });
  // It moves through the steps in front of us (each step takes a few seconds in demo mode).
  await expect(progress.locator('[data-step="ingest"]')).toHaveAttribute("data-step-status", /running|done/, { timeout: 20_000 });
  await expect(progress).toHaveAttribute("data-status", "succeeded", { timeout: 90_000 });
  for (const step of ["ingest", "classify", "cluster_rank", "forecast", "draft"]) {
    await expect(progress.locator(`[data-step="${step}"]`)).toHaveAttribute("data-step-status", "done");
  }
  // People come next: the cycle stops before review and approval.
  await expect(progress.locator('[data-step="review"]')).toHaveAttribute("data-step-status", "waiting");
  await expect(progress.locator('[data-step="send"]')).toHaveAttribute("data-step-status", "pending");
  await expect(progress.getByText(/^\d+ briefs drafted$/)).toBeVisible();

  // The run is recorded and audited.
  await page.reload();
  await expect(page.getByRole("table").getByText("succeeded").first()).toBeVisible();
  await expect(page.getByText(/pipeline\.run/).first()).toBeVisible();

  // The home bar shows the same run, and the seat radar carries tonight's issues.
  await page.goto("/");
  await expect(page.getByTestId("pipeline-progress")).toHaveAttribute("data-status", "succeeded");
  await page.getByRole("link", { name: /^Seat 390 Varanasi Cantt/ }).click();
  await page.waitForURL(/\/seats\/390$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 3 }).first()).toContainText("doctor");
});

test("roles without pipeline rights cannot open admin", async ({ page }) => {
  await signIn(page, /Point person/);
  await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
  await page.goto("/admin");
  await expect(page.getByText(/could not be found|not found/i).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Run tonight's cycle" })).toHaveCount(0);
});

test("admin adds a public RSS feed; a bad address is refused", async ({ page }) => {
  await signIn(page, /^Admin/);
  await page.goto("/admin");
  await expect(page.getByTestId("ai-status")).toHaveAttribute("data-provider", "mock");
  const form = page.getByRole("form", { name: "Add a news feed" });
  await form.getByLabel("Name").fill("Sample test feed");
  await form.getByLabel("RSS address").fill("ftp://example.invalid/feed");
  await form.getByRole("button", { name: "Add feed" }).click();
  await expect(form.getByRole("status")).toContainText("http or https");
  await form.getByLabel("RSS address").fill("https://example.invalid/rss.xml");
  await form.getByRole("button", { name: "Add feed" }).click();
  await expect(form.getByRole("status")).toContainText("Feed added");
  await expect(page.getByText("https://example.invalid/rss.xml")).toBeVisible();
});
