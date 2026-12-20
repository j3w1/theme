#!/usr/bin/env node
/* Scripted README screenshot capture and SHA-256 hash verifier (E-prep #320).
   Usage:
     node scripts/readme/capture.mjs --url http://127.0.0.1:4179   # capture PNGs & write manifest
     node scripts/readme/capture.mjs --check                       # verify committed PNGs match manifest
*/

import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sha256, stableJson } from "../lib/fs.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const outDir = path.join(repoRoot, "docs/assets/readme");
const manifestPath = path.join(outDir, "manifest.json");

export const CAPTURES = [
  {
    id: "showcase-desktop",
    file: "showcase-desktop.png",
    route: "/tests/browser/button.html",
    viewport: { width: 1280, height: 720 },
    alt: "j3w1/ui desktop showcase showing buttons, status chips, fields, switches and typography on the true-black canvas with crimson accent controls",
  },
  {
    id: "showcase-mobile",
    file: "showcase-mobile.png",
    route: "/tests/browser/display.html",
    viewport: { width: 390, height: 844 },
    alt: "j3w1/ui mobile showcase at 390 px width showing compact dark controls, labels and status indicators",
  },
];

export function verifyManifest() {
  assert.ok(existsSync(manifestPath), `Missing screenshot manifest: ${manifestPath}`);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.captures.length, CAPTURES.length, "Manifest capture count must match CAPTURES");
  for (const spec of CAPTURES) {
    const entry = manifest.captures.find((c) => c.id === spec.id);
    assert.ok(entry, `Manifest missing capture entry: ${spec.id}`);
    assert.equal(entry.file, spec.file);
    assert.deepEqual(entry.viewport, spec.viewport);
    const pngPath = path.join(outDir, spec.file);
    assert.ok(existsSync(pngPath), `Missing screenshot file: ${pngPath}`);
    const bytes = readFileSync(pngPath);
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${spec.file} must be a valid PNG`);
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
      await page.goto(`${baseUrl.replace(/\/+$/, "")}${spec.route}`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts?.ready);
      const pngPath = path.join(outDir, spec.file);
      await page.screenshot({ path: pngPath, fullPage: false });
      await context.close();
      const bytes = readFileSync(pngPath);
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
