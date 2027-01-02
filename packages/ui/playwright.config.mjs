import { defineConfig, devices } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PW_UI_PORT || 4179);

// Specs with explicit phone/narrow (360 px) or touch/responsive layout coverage (D-107).
// On pull requests (PW_NARROW=responsive), the narrow project runs only these specs;
// release tags, nightly runs, and local runs execute the full narrow suite.
export const RESPONSIVE_NARROW_SPECS = [
  "app-bar.spec.mjs",
  "balance-hero.spec.mjs",
  "chat-messages.spec.mjs",
  "color-field.spec.mjs",
  "date-picker-range.spec.mjs",
  "date-picker.spec.mjs",
  "dialog-drawer.spec.mjs",
  "file-browser.spec.mjs",
  "flame-graph.spec.mjs",
  "layout.spec.mjs",
  "markets.spec.mjs",
  "multiselect.spec.mjs",
  "popover.spec.mjs",
  "sidebar-nav.spec.mjs",
  "split-button.spec.mjs",
  "tables.spec.mjs",
  "tabs.spec.mjs",
];

const narrowOnlyResponsive = process.env.PW_NARROW === "responsive";

export default defineConfig({
  testDir: path.join(pkgRoot, "tests/browser"),
  outputDir: path.join(pkgRoot, "../../test-results/ui"),
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 30_000,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    headless: true,
    browserName: "chromium",
    channel: process.env.PW_CHANNEL || undefined,
  },
  webServer: {
    command: `pnpm --filter @j3w1/ui exec vite --config vite.browser.config.ts --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}/tests/browser/harness.html`,
    reuseExistingServer: !process.env.CI,
    timeout: 20_000,
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
      metadata: { viewport: { width: 1280, height: 800 }, javaScript: true },
    },
    {
      name: "narrow",
      ...(narrowOnlyResponsive ? { testMatch: RESPONSIVE_NARROW_SPECS } : {}),
      use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 740 } },
      metadata: { viewport: { width: 360, height: 740 }, javaScript: true },
    },
  ],
});
