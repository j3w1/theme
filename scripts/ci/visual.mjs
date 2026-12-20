import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import os from "node:os";
import { PNG } from "pngjs";

// Use the ui-browser Playwright projects. The project supplies the viewport.
export const visualOptions = {
  browserName: "chromium", headless: true, deviceScaleFactor: 1,
  locale: "en-US", timezoneId: "Asia/Shanghai", reducedMotion: "reduce", colorScheme: "dark",
};
export const visualClock = Date.UTC(2026, 0, 1);
const clock = visualClock;
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const read = path => readFileSync(new URL("../../" + path, import.meta.url));
const face = JSON.parse(read("fonts/manifest.json")).families
  .flatMap(family => family.files).find(file => file.path === "hack-nerd-font/woff2/HackNerdFont-Regular.woff2");
const font = read("fonts/" + face.path);
assert.equal(digest(font), face.sha256, "Visual fixture font differs from the manifest");
const tokens = read("exports/tokens.css").toString();

// Static, self-contained specimens. Supply the same JSON data for both renders.
// The specimen sets data-visual-ready after its final DOM update.
export async function captureVisual(page, { html, data, selectors }) {
  assert.ok(Array.isArray(selectors) && selectors.length, "No visual checks requested");
  const browser = page.context().browser();
  assertVisualBrowser(browser);
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  await page.clock.setFixedTime(clock);
  const body = `<!doctype html>
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src 'self'; img-src data:">
    <style>
      ${tokens}
      @font-face { font-family: VisualFixture; src: url("../../fonts/hack-nerd-font/woff2/HackNerdFont-Regular.woff2") }
      * { font-family: VisualFixture !important; animation: none !important; transition: none !important }
      body { margin: 0; background: var(--color-surface-canvas); color: var(--color-text-default) }
    </style>
    <script>window.visualData = Object.freeze(${json})</script>
    <body>${html}</body>`;
  // Intercept both requests on the UI project's local origin. No Vite transforms.
  const url = "/scripts/ci/visual.html";
  await page.route(url, route => route.fulfill({ contentType: "text/html", body }), { times: 1 });
  await page.route("/fonts/" + face.path, route => route.fulfill({ contentType: "font/woff2", body: font }), { times: 1 });
  await page.goto(url);
  await page.locator('[data-visual-ready="true"]').waitFor({ state: "visible", timeout: 3000 });
  await assertVisualEnvironment(page, visualOptions);
  const boxes = await page.evaluate(async ({ selectors }) => {
    const loaded = await document.fonts.load("16px VisualFixture");
    await document.fonts.ready;
    if (loaded.length !== 1 || loaded[0].status !== "loaded") throw new Error("Missing visual font");
    await Promise.all(Array.from(document.images, image => image.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return selectors.map(selector => {
      const matches = document.querySelectorAll(selector);
      if (matches.length !== 1) throw new Error(`${selector} matched ${matches.length}, expected 1`);
      const { x, y, width, height } = matches[0].getBoundingClientRect();
      if (!width || !height || !matches[0].checkVisibility({ visibilityProperty: true, opacityProperty: true })) {
        throw new Error(`${selector} is hidden`);
      }
      return { selector, x, y, width, height };
    });
  }, { selectors });
  const fingerprint = {
    ...visualOptions, version: browser.version(), viewport: page.viewportSize(),
    ...visualSystem(), font: face.sha256, clock, data: digest(json),
  };
  const png = await page.screenshot({ animations: "disabled", caret: "hide" });
  return { fingerprint, boxes, png };
}

export function assertVisual(expected, actual) {
  assert.ok(expected.fingerprint && actual.fingerprint, "Missing visual fingerprint");
  assert.deepEqual(actual.fingerprint, expected.fingerprint, "Visual fingerprint mismatch");
  assert.ok(expected.boxes.length && actual.boxes.length, "No visual checks matched");
  assert.deepEqual(actual.boxes, expected.boxes, "Visual geometry mismatch");
  const { changed } = pixelDifference(expected.png, actual.png);
  assert.equal(changed.length, 0, `Visual pixel mismatch (${changed.length} changed)`);
}

// Shared with the v1.38 parity tool (scripts/tooling/parity.mjs), which renders with the real fonts instead.

/** The bundled Playwright 1.66.0 Chromium, never a channel build. */
export function assertVisualBrowser(browser) {
  assert.equal(browser.browserType().name(), "chromium");
  assert.equal(browser.version(), "160.0.8195.19", "Expected Playwright 1.66.0 Chromium");
  assert.ok(!process.env.PW_CHANNEL, "Use the bundled Chromium for visual checks");
}

/** The page runs with the fixed clock and the given scale, locale, time zone, reduced motion and dark scheme. */
export async function assertVisualEnvironment(page, options) {
  await page.evaluate(({ clock, options }) => {
    if (Date.now() !== clock || devicePixelRatio !== options.deviceScaleFactor ||
        navigator.language !== options.locale || Intl.DateTimeFormat().resolvedOptions().timeZone !== options.timezoneId ||
        !matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(prefers-color-scheme: dark)").matches) {
      throw new Error("Visual environment differs from the fixture settings");
    }
  }, { clock, options });
}

/** The host part of a capture fingerprint. */
export function visualSystem() {
  return {
    os: [os.type(), os.version(), os.release(), os.arch(),
      process.platform === "linux" ? digest(readFileSync("/etc/os-release")) : null],
    image: process.env.VISUAL_RUNNER_IMAGE ?? null,
  };
}

/** Exact RGBA comparison of two equal-sized PNGs: the indexes of the pixels that differ. */
export function pixelDifference(expectedPng, actualPng) {
  const before = PNG.sync.read(expectedPng);
  const after = PNG.sync.read(actualPng);
  assert.equal(after.width, before.width, "Screenshot width mismatch");
  assert.equal(after.height, before.height, "Screenshot height mismatch");
  const changed = [];
  for (let i = 0; i < before.data.length; i += 4) {
    if (before.data.readUInt32BE(i) !== after.data.readUInt32BE(i)) changed.push(i / 4);
  }
  return { width: before.width, height: before.height, changed, before, after };
}
