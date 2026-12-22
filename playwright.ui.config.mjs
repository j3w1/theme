// Site-independent browser tests retained on v5 (Windows port CSS/styler
// specimens rendered via page.setContent; no 4.0 Astro dist/ server needed).
// The @j3w1/ui Vue Playwright suite runs via packages/ui/playwright.config.mjs.

import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  testMatch: ["windows-markdown.spec.js", "windows-search.spec.js", "site-speed.spec.js", "rc-site-quality.spec.js"],
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 30_000,
  reporter: [["list"]],
  use: {
    headless: true,
    browserName: "chromium",
    channel: process.env.PW_CHANNEL || undefined,
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
      metadata: { viewport: { width: 1280, height: 800 }, javaScript: true },
    },
  ],
});
