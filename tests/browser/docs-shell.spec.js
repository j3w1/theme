import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test, expect } from "./evidence-fixture.mjs";
import { verification } from "./verification.mjs";
import { repoRoot } from "../../scripts/lib/fs.mjs";
import { serveTree } from "../../scripts/tooling/static-server.mjs";

let scratchDir = "";
let server;
let origin = "";

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  test.setTimeout(180_000);
  const { withVitePressBuildLock } = await import("../../site/lib/build-lock.mjs");
  scratchDir = await fs.mkdtemp(path.join(tmpdir(), "docs-shell-browser-"));
  const dist = path.join(scratchDir, "dist");
  const res = await withVitePressBuildLock(() =>
    spawnSync(
      "pnpm",
      ["exec", "vitepress", "build", "site", "--outDir", dist, "--cacheDir", path.join(scratchDir, "cache")],
      { cwd: repoRoot, encoding: "utf8" },
    ),
  );
  expect(res.status, `vitepress build failed:\n${res.stdout}\n${res.stderr}`).toBe(0);
  server = serveTree({ root: dist, base: "/theme/" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${server.address().port}/theme/`;
});

test.afterAll(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (scratchDir) await fs.rm(scratchDir, { recursive: true, force: true });
});

const scope = (states, note) =>
  verification({ component: "page", category: "enhancements", states, variants: ["docs-shell"], note });
const article = (page) => page.locator(".docs-article .j3-scroll-area-viewport").first();
const articleTop = (page) => article(page).evaluate((el) => Math.round(el.scrollTop));
const windowOverflow = (page) =>
  page.evaluate(() => {
    const root = document.documentElement;
    return [root.scrollHeight - window.innerHeight, root.scrollWidth - window.innerWidth, window.scrollY];
  });

test(
  "the article column scrolls, the outline follows it and the window stays still",
  scope(["default"], "Outline link, active section and marker at 1440 px. No screen reader."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    const active = page.locator('.docs-outline a[data-active="true"]');
    await expect(active).toHaveText("Example");
    await page.locator(".docs-outline").getByRole("link", { name: "API", exact: true }).click();
    await expect(active).toHaveText("API");
    expect(await articleTop(page)).toBeGreaterThan(200);
    expect(await windowOverflow(page)).toEqual([0, 0, 0]);
    await page.getByRole("button", { name: "Back to top" }).click();
    await expect.poll(() => articleTop(page)).toBe(0);
  },
);

test(
  "a new page opens at its top and Back returns to the same place, also after a section link",
  scope(["default"], "Pager link then browser Back from an address with a #section, at 1440 px."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/#api`, { waitUntil: "networkidle" });
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    // A place that is not the section itself, so the browser's own jump to #api cannot pass for a restore.
    await article(page).evaluate((el) => { el.scrollTop = 150; });
    await expect.poll(() => articleTop(page)).toBe(150);
    await page.locator(".docs-footer a").last().dispatchEvent("click");
    await expect(page).toHaveURL(/j3buttongroup\/$/);
    await expect.poll(() => articleTop(page)).toBe(0);
    await page.goBack();
    await expect(page).toHaveURL(/j3button\/#api$/);
    await expect.poll(() => articleTop(page)).toBe(150);
  },
);

test(
  "phones browse the docs in a drawer and jump through the Contents menu",
  scope(["default", "expanded"], "Drawer and Contents menu at 412 px with a fine pointer."),
  async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 900 });
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    expect(await windowOverflow(page)).toEqual([0, 0, 0]);
    await page.getByRole("button", { name: "Contents" }).click();
    await page.getByRole("menuitem", { name: "API", exact: true }).click();
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    await page.getByRole("button", { name: "Open navigation" }).click();
    const drawer = page.locator("dialog[open]");
    await expect(drawer).toBeVisible();
    await drawer.getByRole("link", { name: "Principles", exact: true }).click();
    await expect(page).toHaveURL(/principles\/$/);
    await expect(drawer).toHaveCount(0);
  },
);

test(
  "turning Motion off in Settings reaches the whole page",
  scope(["default"], "Settings popover switch and the provider's motion mark."),
  async ({ page }) => {
    await page.goto(`${origin}introduction/`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("switch", { name: "Motion" }).click();
    await expect(page.locator(".docs-app")).toHaveAttribute("data-j3-motion", "reduce");
  },
);
