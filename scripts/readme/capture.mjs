#!/usr/bin/env node
/* Scripted README screenshot capture and SHA-256 hash verifier (E-prep #320).
   Usage:
     node scripts/readme/capture.mjs --url http://127.0.0.1:4186   # capture PNGs & write manifest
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
    route: "/tests/browser/harness.html",
    viewport: { width: 1280, height: 720 },
    alt: "j3w1/ui desktop placeholder showcase showing J3Button variants (primary, secondary, tertiary, danger, disabled) and selection-rule text on the true-black canvas",
  },
  {
    id: "showcase-mobile",
    file: "showcase-mobile.png",
    route: "/tests/browser/harness.html",
    viewport: { width: 390, height: 844 },
    alt: "j3w1/ui mobile placeholder showcase at 390 px width showing wrapped J3Button variants and selection-rule text on the true-black canvas",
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
        colorScheme: "dark",
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const targetUrl = `${baseUrl.replace(/\/+$/, "")}${spec.route}`;
      const response = await page.goto(targetUrl, { waitUntil: "networkidle" });
      assert.ok(response && response.ok(), `Navigation to ${targetUrl} failed with status ${response?.status()}`);
      await page.locator("[data-j3-cmp]").first().waitFor({ state: "visible", timeout: 10000 });
      await page.evaluate(() => {
        const bg = getComputedStyle(document.body).backgroundColor;
        if (bg === "rgba(0, 0, 0, 0)" || bg === "rgb(255, 255, 255)") {
          document.documentElement.style.background = "var(--color-v5-canvas, #000)";
          document.body.style.background = "var(--color-v5-canvas, #000)";
          document.body.style.margin = "0";
        }
        // Wrap single-row flex button strips so narrow mobile viewports do not clip controls.
        for (const el of document.querySelectorAll("#app div")) {
          if (getComputedStyle(el).display === "flex") {
            el.style.flexWrap = "wrap";
          }
        }
      });
      await page.evaluate(() => document.fonts?.ready);
      const clipped = await page.evaluate((vw) => {
        const issues = [];
        for (const el of document.querySelectorAll("[data-j3-cmp]")) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && (r.left < 0 || r.right > vw + 0.5)) {
            issues.push({ cmp: el.getAttribute("data-j3-cmp"), text: el.textContent?.trim(), left: r.left, right: r.right, vw });
          }
        }
        return issues;
      }, spec.viewport.width);
      assert.equal(clipped.length, 0, `${spec.file} clipped controls at ${spec.viewport.width}px: ${JSON.stringify(clipped)}`);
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
    placeholder: true,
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
