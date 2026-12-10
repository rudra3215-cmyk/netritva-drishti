import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, role: RegExp) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByRole("button", { name: role }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

const ist = (offsetDays = 0) => new Date(Date.now() + 330 * 60_000 + offsetDays * 86_400_000).toISOString().slice(0, 10);

test("rule 6: a film cannot be scheduled before its earliest play date", async ({ page }) => {
  await signIn(page, /^Compliance/);
  await page.goto("/films");
  const card = page.locator("[data-film-id]", { hasText: "Roll camp reminder" });
  await expect(card).toHaveAttribute("data-status", "cleared");
  await expect(card.getByTestId("earliest-play")).toContainText(ist(1));
  await expect(card.getByTestId("earliest-play")).toContainText("in 1 day");

  // Through the UI: today is refused, with the reason.
  await card.getByRole("button", { name: "Schedule" }).click();
  await card.getByLabel("Play date").fill(ist(0));
  await card.getByRole("button", { name: "Book slot" }).click();
  await expect(card.getByRole("status")).toContainText("Too early");

  // Through the API as well: the server enforces it, not just the form.
  const filmId = await card.getAttribute("data-film-id");
  const screenId = await card.getByLabel("Screen").inputValue();
  const early = await page.request.post(`/api/films/${filmId}/schedule`, { data: { screen_id: screenId, play_date: ist(0), slot: "morning" } });
  expect(early.status()).toBe(422);
  expect((await early.json()).error).toContain("Too early");

  // On the earliest play date it books. Sample bookings fill some slots, so take the first free one.
  await card.getByLabel("Play date").fill(ist(1));
  const screensToTry = await card.getByLabel("Screen").locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  let booked = false;
  for (const sc of screensToTry) {
    for (const slot of ["morning", "afternoon", "evening"]) {
      await card.getByLabel("Screen").selectOption(sc);
      await card.getByLabel("Slot").selectOption(slot);
      await card.getByRole("button", { name: "Book slot" }).click();
      const status = card.getByRole("status");
      await expect(status).toContainText(/Scheduled for|already has a film|not active/);
      if ((await status.textContent())?.includes(`Scheduled for ${ist(1)}`)) {
        booked = true;
        break;
      }
      // A refusal keeps the form open; a success closes it.
    }
    if (booked) break;
  }
  expect(booked).toBe(true);

  // A film still with the MCMC cannot be booked at all.
  const submitted = page.locator('[data-film-id][data-status="submitted"]').first();
  const sid = await submitted.getAttribute("data-film-id");
  const res = await page.request.post(`/api/films/${sid}/schedule`, { data: { screen_id: screenId, play_date: ist(5), slot: "evening" } });
  expect(res.status()).toBe(422);
});

test("native review: only a reader of the language can check a local language draft", async ({ page }) => {
  await signIn(page, /^Analyst/); // reads Hindi, Awadhi, Bhojpuri (not Bundeli)
  await page.goto("/messages");
  const awadhi = page.locator('[data-language="awa"][data-channel="whatsapp_text"]');
  const bundeli = page.locator('[data-language="bns"][data-channel="whatsapp_text"]');
  await expect(awadhi.getByText("Needs native review")).toBeVisible();
  await expect(bundeli.getByLabel("Native review Bundeli")).toBeDisabled();
  await expect(bundeli.getByText("Needs a Bundeli reader")).toBeVisible();

  await awadhi.getByLabel("Native review Awadhi").check();
  await expect(awadhi).toHaveAttribute("data-status", "checked");
  await expect(awadhi.getByText("AI drafted, human checked")).toBeVisible();

  // The content lead reads Bundeli and can check it.
  await signIn(page, /^Content/);
  await page.goto("/messages");
  await bundeli.getByLabel("Native review Bundeli").check();
  await expect(bundeli).toHaveAttribute("data-status", "checked");

  // Editing a checked draft sends it back for review.
  await bundeli.getByRole("button", { name: "Edit" }).click();
  await bundeli.getByLabel("Edit Bundeli draft").fill("संशोधित संदेश, फिर से जांच के लिए।");
  await bundeli.getByRole("button", { name: "Save" }).click();
  await expect(bundeli).toHaveAttribute("data-status", "draft");
  await expect(bundeli.getByText("Needs native review")).toBeVisible();
});

test("script to screen: make a film, approve it, file it, clear it", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, /^Content/);
  await page.goto("/messages");
  const second = page.getByRole("navigation", { name: "Issues" }).getByRole("link").nth(1);
  await second.click();
  await expect(second).toHaveAttribute("aria-current", "page");
  const script = page.locator('[data-language="hi"][data-channel="script"]');
  await script.getByLabel("Native review Hindi").check();
  await expect(script).toHaveAttribute("data-status", "checked");
  await script.getByRole("button", { name: "Make film" }).click();
  await script.getByRole("link", { name: "Open in film bank" }).click();
  await page.waitForURL(/\/films/);
  const id = new URL(page.url()).hash.replace("#film-", "");
  const card = page.locator(`[data-film-id="${id}"]`);
  await expect(card).toHaveAttribute("data-status", "scripting");
  await card.getByRole("button", { name: "Mark edited" }).click();
  await expect(card).toHaveAttribute("data-status", "edited");

  // Compliance cannot file it before the point person approves.
  await signIn(page, /^Compliance/);
  await page.goto("/films");
  await expect(card.getByRole("button", { name: "Submit to MCMC" })).toHaveCount(0);

  await signIn(page, /^Point person/);
  await page.goto("/approvals");
  const waiting = page.getByRole("region", { name: "Films waiting" }).locator(`[data-film-id="${id}"]`);
  await waiting.getByRole("button", { name: "Approve" }).click();
  await expect(waiting).toHaveCount(0);

  await signIn(page, /^Compliance/);
  await page.goto("/films");
  await card.getByRole("button", { name: "Submit to MCMC" }).click();
  await expect(card).toHaveAttribute("data-status", "submitted");
  await card.getByRole("button", { name: "Record clearance" }).click();
  await card.getByLabel("MCMC ref").fill("TEST/123");
  await card.getByRole("button", { name: "Save clearance" }).click();
  await expect(card).toHaveAttribute("data-status", "cleared");
  await expect(card.getByTestId("earliest-play")).toContainText(ist(2));
});

test("film bank warns about live seats short of cleared films", async ({ page }) => {
  await signIn(page, /^War room lead/);
  await page.goto("/films");
  const alert = page.getByRole("alert", { name: "Film shortage" });
  await expect(alert).toBeVisible();
  await expect(alert.locator('[data-seat-short="390"]')).toHaveCount(1);
  await expect(alert.locator('[data-seat-short="174"]')).toHaveCount(0);
});
