import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

/**
 * Visual regression snapshots of the five signature screens (UI_BRIEF.md Phase 6).
 * Kept apart from the E2E run: pictures depend on the browser build and fonts of
 * the machine that made them, so they are checked on purpose, not on every run.
 *
 *   pnpm e2e:visual                     -> compare with tests/visual/__screenshots__
 *   pnpm e2e:visual --update-snapshots  -> accept a deliberate look change
 */
export default defineConfig({
  ...base,
  testDir: "tests/visual",
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: "disabled", caret: "hide" } },
  use: { ...base.use, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", colorScheme: "dark" },
});
