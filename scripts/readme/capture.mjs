#!/usr/bin/env node
/* Takes the README's screenshots from the built docs site and checks their SHA-256 hashes (#320, #566).
   Usage, on a hosted runner after `pnpm --filter @j3w1/ui build` and `pnpm run site:build`:
     node tests/browser/serve-dist.mjs 4186 &
     node scripts/readme/capture.mjs --url http://localhost:4186/theme --source "docs site <version>"   # capture PNGs & write manifest
     node scripts/readme/capture.mjs --check                       # verify committed PNGs match manifest
*/

import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import { sha256, stableJson } from "../lib/fs.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const outDir = path.join(repoRoot, "docs/assets/readme");
const manifestPath = path.join(outDir, "manifest.json");

export const CAPTURES = [
  {
    id: "showcase-desktop",
    file: "showcase-desktop.png",
    route: "/dashboards/",
    viewport: { width: 1440, height: 900 },
    alt: "The Dashboards page of the j3w1/theme docs: sidebar, order pipeline, receivables by age and two waterfall charts in rose, green and red on black",
  },
  {
    id: "showcase-mobile",
    file: "showcase-mobile.png",
    route: "/components/j3button/",
    viewport: { width: 412, height: 844 },
    alt: "The J3Button page of the j3w1/theme docs on a phone: page actions, a sample with buttons of each kind, and the import line",
  },
];

function assertNonBlankDarkPng(bytes, label, viewport) {
  assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${label} must be a valid PNG`);
  const png = PNG.sync.read(bytes);
  assert.equal(png.width, viewport.width, `${label} width mismatch`);
  assert.equal(png.height, viewport.height, `${label} height mismatch`);
  const uniqueColors = new Set();
  let darkPixels = 0;
  const total = png.width * png.height;
  for (let i = 0; i < png.data.length; i += 4) {
    const r = png.data[i];
    const g = png.data[i + 1];
    const b = png.data[i + 2];
    if (uniqueColors.size < 32) uniqueColors.add((r << 16) | (g << 8) | b);
    if (r < 32 && g < 32 && b < 32) darkPixels += 1;
  }
  assert.ok(uniqueColors.size >= 8, `${label} looks blank/solid (${uniqueColors.size} unique colors)`);
  assert.ok(darkPixels / total >= 0.4, `${label} does not show the dark j3w1 canvas (${Math.round((darkPixels / total) * 100)}% dark)`);
}

export function verifyManifest() {
  assert.ok(existsSync(manifestPath), `Missing screenshot manifest: ${manifestPath}`);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.captures.length, CAPTURES.length, "Manifest capture count must match CAPTURES");
  for (const spec of CAPTURES) {
    const entry = manifest.captures.find((c) => c.id === spec.id);
    assert.ok(entry, `Manifest missing capture entry: ${spec.id}`);
    assert.equal(entry.file, spec.file);
    assert.equal(entry.route, spec.route);
    assert.deepEqual(entry.viewport, spec.viewport);
    const pngPath = path.join(outDir, spec.file);
    assert.ok(existsSync(pngPath), `Missing screenshot file: ${pngPath}`);
    const bytes = readFileSync(pngPath);
    assertNonBlankDarkPng(bytes, spec.file, spec.viewport);
    const actualSha = sha256(bytes);
    assert.equal(actualSha, entry.sha256, `Hash mismatch for ${spec.file}: ${actualSha} !== ${entry.sha256}`);
    assert.equal(bytes.length, entry.bytes, `Byte length mismatch for ${spec.file}`);
  }
  return manifest;
}

async function captureAll(baseUrl, sourceLabel) {
  const { chromium } = await import("@playwright/test");
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const records = [];
  try {
    for (const spec of CAPTURES) {
      const context = await browser.newContext({
        viewport: spec.viewport,
        deviceScaleFactor: 1,
        // A phone's own layout: one column and the bar for touch.
        ...(spec.viewport.width <= 430 ? { hasTouch: true, isMobile: true } : {}),
        colorScheme: "dark",
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const targetUrl = `${baseUrl.replace(/\/+$/, "")}${spec.route}`;
      const response = await page.goto(targetUrl, { waitUntil: "networkidle" });
      assert.ok(response && response.ok(), `Navigation to ${targetUrl} failed with status ${response?.status()}`);
      await page.locator("main h1").waitFor({ state: "visible", timeout: 10000 });
      await page.evaluate(() => document.fonts?.ready);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(wide <= 0, `${spec.route} is ${wide} px wider than ${spec.viewport.width} px`);
      const pngPath = path.join(outDir, spec.file);
      await page.screenshot({ path: pngPath, fullPage: false });
      await context.close();
      const bytes = readFileSync(pngPath);
      assertNonBlankDarkPng(bytes, spec.file, spec.viewport);
      records.push({
        id: spec.id,
        file: spec.file,
        route: spec.route,
        viewport: spec.viewport,
        alt: spec.alt,
        bytes: bytes.length,
        sha256: sha256(bytes),
      });
      console.log(`Captured ${spec.file} (${spec.viewport.width}x${spec.viewport.height}, ${bytes.length} B, ${records.at(-1).sha256})`);
    }
  } finally {
    await browser.close();
  }
  const manifest = {
    source: sourceLabel,
    captures: records,
  };
  writeFileSync(manifestPath, stableJson(manifest));
  console.log(`Wrote ${manifestPath}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes("--check")) {
    const manifest = verifyManifest();
    console.log(`Verified ${manifest.captures.length} README screenshots against ${path.relative(repoRoot, manifestPath)}`);
  } else {
    const urlIdx = args.indexOf("--url");
    const baseUrl = urlIdx >= 0 ? args[urlIdx + 1] : null;
    if (!baseUrl) {
      console.error("Usage: node scripts/readme/capture.mjs --url <base-url> [--source <label>] | --check");
      process.exit(2);
    }
    const srcIdx = args.indexOf("--source");
    const sourceLabel = srcIdx >= 0 ? args[srcIdx + 1] : "local-docs-build";
    await captureAll(baseUrl, sourceLabel);
  }
}
