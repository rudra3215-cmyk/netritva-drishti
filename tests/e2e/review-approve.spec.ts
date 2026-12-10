import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, role: RegExp) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByRole("button", { name: role }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

async function runCycle(page: Page) {
  await signIn(page, /^Admin/);
  await page.goto("/admin");
  const progress = page.getByTestId("pipeline-progress");
  await expect(progress).not.toHaveAttribute("data-status", /queued|running/, { timeout: 90_000 });
  const before = await progress.getAttribute("data-run-id");
  await page.getByRole("button", { name: "Run tonight's cycle" }).click();
  await expect(progress).not.toHaveAttribute("data-run-id", before ?? "", { timeout: 15_000 });
  await expect(progress).toHaveAttribute("data-status", "succeeded", { timeout: 90_000 });
}

test("full night: run the cycle, check every line, approve, send, see it in the outbox", async ({ page }) => {
  test.setTimeout(180_000);
  await runCycle(page);

  // Analyst checks every line with the keyboard (j / c), then sends for approval.
  await signIn(page, /^Analyst/);
  await page.goto("/briefs");
  await page.getByRole("link", { name: "390 Varanasi Cantt." }).click();
  await page.waitForURL(/\/briefs\/[0-9a-f-]{36}$/);
  const briefUrl = page.url();
  const lines = page.locator("li[data-line-id]");
  const count = await lines.count();
  expect(count).toBeGreaterThan(2);
  const send = page.getByRole("button", { name: "Send for approval" });
  await expect(send).toBeDisabled();
  await lines.first().focus();
  for (let i = 0; i < count; i++) {
    await page.keyboard.press("c");
    await expect(lines.nth(i)).toHaveAttribute("data-checked", "true");
    await expect(lines.nth(i).getByText("AI drafted, human checked")).toBeVisible();
    if (i < count - 1) await page.keyboard.press("j");
  }
  await expect(page.getByTestId("lines-checked")).toContainText(`${count} / ${count}`);
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page.getByText("Waiting for approval").first()).toBeVisible();

  // Point person approves from the approval view, then the 7 am send goes out.
  await signIn(page, /Point person/);
  await page.goto("/approvals");
  const card = page.getByRole("region", { name: "Briefs waiting for approval" }).locator("[data-brief-id]").filter({ hasText: "390 Varanasi Cantt." });
  await card.getByRole("button", { name: "Approve" }).click();
  const ready = page.getByRole("region", { name: "Approved, ready to send" }).locator("[data-brief-id]").filter({ hasText: "390 Varanasi Cantt." });
  await ready.getByRole("button", { name: /Send now/ }).click();
  await expect(ready.getByText(/Sent to \d+ readers?/)).toBeVisible();

  // The outbox holds one watermarked copy per reader. Nothing left the system.
  await page.goto(`${briefUrl}/preview`);
  const outbox = page.getByRole("table", { name: "Outbox" });
  await expect(outbox.getByText("Demo Cluster lead").first()).toBeVisible();
  await expect(outbox.getByText(/Confidential · Demo Cluster lead · .* IST/)).toBeVisible();
  await expect(page.getByTestId("phone-preview")).toContainText("AI drafted, human checked");
  await expect(page.getByTestId("watermark-text")).toContainText("Confidential");

  // The seat now shows as brief approved on the war room grid.
  await page.goto("/");
  await expect(page.getByTestId("pipeline-progress").locator('[data-step="send"]')).toHaveAttribute("data-step-status", /running|done/);
});

test("a brief line without a source blocks approval, in the screen and in the API", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, /^Analyst/);
  await page.goto("/briefs");
  await page.getByRole("link", { name: "Statewide" }).click();
  await page.waitForURL(/\/briefs\/[0-9a-f-]{36}$/);
  const briefId = page.url().split("/").pop()!;
  const bare = page.locator("li[data-line-id]").filter({ has: page.getByText("No source", { exact: true }) }).first();
  await expect(bare).toBeVisible();
  // Cannot be checked, and the brief cannot go for approval.
  await expect(bare.getByRole("button", { name: /^Check line/ })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Send for approval" })).toBeDisabled();

  // Even a direct call to the API refuses to approve it.
  await signIn(page, /Point person/);
  const res = await page.request.post(`/api/briefs/${briefId}/decision`, { data: { action: "approve" } });
  expect(res.status()).toBe(422);
  const body = await res.json();
  expect(body.problems.map((p: { code: string }) => p.code)).toContain("no_source");

  // The analyst fixes it by linking a source; then the line can be checked.
  await signIn(page, /^Analyst/);
  await page.goto(`/briefs/${briefId}`);
  await bare.click();
  await page.getByRole("list", { name: "Sources" }).getByRole("button", { name: /^Link to line/ }).first().click();
  await expect(bare).toHaveCount(0);
});

test("PDF export is watermarked for the reader", async ({ page }) => {
  await signIn(page, /^Analyst/);
  await page.goto("/briefs");
  await page.getByRole("link", { name: "174 Lucknow Central" }).click();
  await page.waitForURL(/\/briefs\/[0-9a-f-]{36}$/);
  const briefId = page.url().split("/").pop()!;
  await page.goto(`/print/briefs/${briefId}`);
  await expect(page.getByText(/Confidential · Demo Analyst · .* IST/).first()).toBeVisible();
  const pdf = await page.request.get(`/api/briefs/${briefId}/pdf`);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
});
