// Site-independent and docs browser tests.
// The @j3w1/ui Vue Playwright suite runs via packages/ui/playwright.config.mjs.

import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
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
  // These build the site for themselves, so they wait until site-speed has finished taking its timings.
  projects: [
    { name: "desktop", testMatch: ["windows-markdown.spec.js", "windows-search.spec.js", "site-speed.spec.js", "rc-site-quality.spec.js"] },
    { name: "docs-shell", testMatch: ["docs-shell.spec.js"], dependencies: ["desktop"] },
    { name: "site-css-leak", testMatch: ["site-css-leak.spec.js"], dependencies: ["desktop", "docs-shell"] },
    { name: "site-links", testMatch: ["site-links.spec.js"], dependencies: ["desktop"] },
    { name: "nojs", testMatch: ["site-links.spec.js"], dependencies: ["desktop"], javaScript: false },
  ].map(({ javaScript = true, ...project }) => ({
    ...project,
    use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, javaScriptEnabled: javaScript },
    metadata: { viewport: { width: 1280, height: 800 }, javaScript },
  })),
});
