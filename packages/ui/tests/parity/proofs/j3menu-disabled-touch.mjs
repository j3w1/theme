// Offline parity proof for J3Menu disabled state at w412-touch (Analyst rulings A55.4 / A90 / A91; removalTrigger #451).
//
// Why offline: scripts/tooling/parity.mjs unconditionally requires the kit root to land at v1.38's exact viewport
// coordinates (scripts/tooling/parity.mjs:469-471), aborting all 20 w412-touch disabled captures before measure()
// because J3Menu opens as a P1 bottom sheet at (0, 869) under (pointer: coarse) while v1.38 draws a static in-flow
// popup at (24..26, 464..467).
//
// Two modes:
//   --capture --v138 <docs-site-v1.38.html> --out <evidence-dir> [--record <record.json>] [--port 4189]
//     Captures all 20 w412-touch disabled profiles (DPR 1, 1.25, 1.5, 2 x scales 0.8, 1, 1.15, 1.3, 2) on both sides
//     in locked Chromium with the real fonts/manifest.json fonts, saves v138.png, kit.png and values.json under
//     <evidence-dir>, verifies every interior invariant and D-055 backdrop, and writes the compact proof record.
//   --verify [--record <record.json>] [--evidence <evidence-dir>] [--json]
//     Pure offline verification of a recorded proof dataset (and, when --evidence is given, byte-for-byte SHA-256
//     verification of every v138.png and kit.png on disk). Also imported by packages/ui/tests/menu.test.ts.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PNG } from "pngjs";

const DPRS = [1, 1.25, 1.5, 2];
const TEXT_SCALES = [0.8, 1, 1.15, 1.3, 2];
const TOUCH_WIDTH = 412;
const profileName = ({ width, touch, dpr, scale }) => `w${width}${touch ? "-touch" : ""}-dpr${dpr}-s${scale}`;
const getRepoRoot = () => path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");

export const PROOF_SCRIPT_PATH = "packages/ui/tests/parity/proofs/j3menu-disabled-touch.mjs";
export const PROOF_RECORD_PATH = "packages/ui/tests/parity/proofs/j3menu-disabled-touch-record.json";
export const PROOF_MODE = "offline, tool limit";
export const REMOVAL_TRIGGER = 451;
export const D055_BACKDROP = "rgba(0, 0, 0, 0.65)";
export const EXPECTED_TOUCH_VIEWPORT = { width: 412, height: 915 };
export const EXPECTED_DISABLED_OPACITY = "0.38";
export const EXPECTED_DISABLED_CURSOR = "not-allowed";
export const EXPECTED_ROW_HEIGHT = 24;

export const INTERIOR_PROPERTIES = [
  "padding-top", "padding-right", "padding-bottom", "padding-left",
  "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
  "border-top-style", "border-right-style", "border-bottom-style", "border-left-style",
  "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
  "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius",
  "outline-style",
  "font-family", "font-size", "font-weight", "font-style", "line-height",
  "color", "background-color", "background-image", "box-shadow", "opacity", "cursor",
];

const V138_PAGE = "/__parity/v138/index.html";
const V138_FONTS = "/__parity/v138/dist/theme-5.0.0-v1.38/fonts/";
const KIT_FONTS = "/__parity/fonts/";
const V138_SELECTOR = "#states .state-grid > .state-unit:nth-child(2) > .state-render > .open-sample .j3-fly";
const KIT_SELECTOR = "#parity-menu .j3-popover-panel";
const PARTS = {
  root: ":scope",
  item: ':scope [role="menu"] > [role="menuitem"]:first-child',
  icon: ':scope [role="menu"] > [role="menuitem"]:first-child > span:first-child',
  kbd: ':scope [role="menu"] > [role="menuitem"]:first-child kbd:first-child',
};
const DISABLED_PROPS = {
  id: "parity-menu",
  label: "Actions",
  items: [{ label: "Paste", value: "paste", icon: "copy", keys: ["Ctrl", "V"], disabled: true }],
};

export const sha256Hex = bytes => createHash("sha256").update(bytes).digest("hex");

export function expectedProfiles() {
  const list = [];
  for (const dpr of DPRS) {
    for (const scale of TEXT_SCALES) {
      list.push({ width: TOUCH_WIDTH, touch: true, dpr, scale, name: profileName({ width: TOUCH_WIDTH, touch: true, dpr, scale }) });
    }
  }
  return list;
}

/**
 * Computes panel-content-relative and row-relative geometry from measured rects and panel box insets.
 * The phone sheet (data-sheet) uses P1 sheet padding (8 12 12 12) and full phone width (412 px), whereas v1.38
 * uses anchored 2 px padding and 156 px width; interior item height, icon box/offset, and kbd height/offset
 * inside the row must match exactly.
 */
export function computeRelativeGeometry(side) {
  const root = side.rects.root;
  const item = side.rects.item;
  const icon = side.rects.icon;
  const kbd = side.rects.kbd;
  const rootStyle = side.values.root;
  const contentLeft = root.x + parseFloat(rootStyle["border-left-width"]) + parseFloat(rootStyle["padding-left"]);
  const contentTop = root.y + parseFloat(rootStyle["border-top-width"]) + parseFloat(rootStyle["padding-top"]);
  const contentWidth = root.width
    - parseFloat(rootStyle["border-left-width"]) - parseFloat(rootStyle["border-right-width"])
    - parseFloat(rootStyle["padding-left"]) - parseFloat(rootStyle["padding-right"]);
  const round = n => Math.round(n * 1e6) / 1e6;
  return {
    itemInPanel: {
      relX: round(item.x - root.x),
      relY: round(item.y - root.y),
      contentRelX: round(item.x - contentLeft),
      contentRelY: round(item.y - contentTop),
      fillsContentWidth: Math.abs(item.width - contentWidth) <= 0.01,
      width: round(item.width),
      height: round(item.height),
    },
    iconInRow: {
      relX: round(icon.x - item.x),
      relY: round(icon.y - item.y),
      width: round(icon.width),
      height: round(icon.height),
    },
    kbdInRow: {
      relY: round(kbd.y - item.y),
      width: round(kbd.width),
      height: round(kbd.height),
    },
  };
}

/**
 * Verifies one captured disabled/w412-touch profile (pure function, no browser required).
 * Returns { ok, profile, errors, metrics }.
 */
export function verifyProfileEntry(entry, { pngPair = null, expectedPin = null } = {}) {
  const errors = [];
  const p = entry?.profile;
  if (!p || typeof p !== "string") return { ok: false, profile: String(p), errors: ["missing profile name"], metrics: null };
  if (!entry.v138 || !entry.kit) return { ok: false, profile: p, errors: ["missing v138 or kit measurements"], metrics: null };

  // 1. Raster SHA-256 and size pins (any raster change voids the proof).
  for (const side of ["v138", "kit"]) {
    const sha = entry[`${side}Sha256`];
    const size = entry[`${side}Size`];
    if (typeof sha !== "string" || !/^[0-9a-f]{64}$/.test(sha)) errors.push(`${side}Sha256 invalid`);
    if (typeof size !== "string" || !/^\d+x\d+$/.test(size)) errors.push(`${side}Size invalid`);
  }
  if (pngPair) {
    for (const side of ["v138", "kit"]) {
      const bytes = pngPair[side];
      if (!bytes) { errors.push(`missing ${side}.png on disk`); continue; }
      const actualSha = sha256Hex(bytes);
      const decoded = PNG.sync.read(bytes);
      const actualSize = `${decoded.width}x${decoded.height}`;
      if (actualSha !== entry[`${side}Sha256`]) errors.push(`${side}.png SHA-256 mismatch (${actualSha} != ${entry[`${side}Sha256`]})`);
      if (actualSize !== entry[`${side}Size`]) errors.push(`${side}.png size mismatch (${actualSize} != ${entry[`${side}Size`]})`);
    }
  }
  if (expectedPin) {
    if (expectedPin.v138Sha256 !== entry.v138Sha256) errors.push(`pin v138Sha256 mismatch (${expectedPin.v138Sha256} != ${entry.v138Sha256})`);
    if (expectedPin.kitSha256 !== entry.kitSha256) errors.push(`pin kitSha256 mismatch (${expectedPin.kitSha256} != ${entry.kitSha256})`);
    if (expectedPin.v138Size !== entry.v138Size) errors.push(`pin v138Size mismatch (${expectedPin.v138Size} != ${entry.v138Size})`);
    if (expectedPin.kitSize !== entry.kitSize) errors.push(`pin kitSize mismatch (${expectedPin.kitSize} != ${entry.kitSize})`);
  }

  // 2. Interior computed values match v1.38 exactly (item, icon, kbd) including disabled look and cursor (A26).
  const valueDiffs = [];
  for (const part of ["item", "icon", "kbd"]) {
    const a = entry.v138.values?.[part];
    const b = entry.kit.values?.[part];
    if (!a || !b) { errors.push(`missing values.${part}`); continue; }
    for (const prop of INTERIOR_PROPERTIES) {
      if (a[prop] !== b[prop]) {
        valueDiffs.push({ part, property: prop, v138: a[prop], kit: b[prop] });
      }
    }
    if (a["font-face"] !== b["font-face"] || String(a["font-face"] ?? "").startsWith("system font")) {
      valueDiffs.push({ part, property: "font-face", v138: a["font-face"], kit: b["font-face"] });
    }
  }
  if (valueDiffs.length) {
    errors.push(`interior value diffs: ${valueDiffs.map(d => `${d.part}.${d.property} (${d.v138} vs ${d.kit})`).join("; ")}`);
  }

  // Explicitly assert disabled look + cursor (A26).
  const kitItem = entry.kit.values?.item;
  if (kitItem?.opacity !== EXPECTED_DISABLED_OPACITY) errors.push(`kit item opacity ${kitItem?.opacity} != ${EXPECTED_DISABLED_OPACITY}`);
  if (kitItem?.cursor !== EXPECTED_DISABLED_CURSOR) errors.push(`kit item cursor ${kitItem?.cursor} != ${EXPECTED_DISABLED_CURSOR}`);
  if (entry.v138.values?.item?.cursor !== EXPECTED_DISABLED_CURSOR) errors.push(`v138 item cursor ${entry.v138.values?.item?.cursor} != ${EXPECTED_DISABLED_CURSOR}`);

  // 3. Relative interior geometry (row height, content-box origin, icon offset/size, kbd offset/size).
  const vGeom = computeRelativeGeometry(entry.v138);
  const kGeom = computeRelativeGeometry(entry.kit);
  if (vGeom.itemInPanel.height !== EXPECTED_ROW_HEIGHT || kGeom.itemInPanel.height !== EXPECTED_ROW_HEIGHT) {
    errors.push(`row height v138=${vGeom.itemInPanel.height} kit=${kGeom.itemInPanel.height} (expected ${EXPECTED_ROW_HEIGHT})`);
  }
  if (kGeom.itemInPanel.contentRelX !== 0 || kGeom.itemInPanel.contentRelY !== 0 || !kGeom.itemInPanel.fillsContentWidth) {
    errors.push(`kit item does not fill sheet content box (${JSON.stringify(kGeom.itemInPanel)})`);
  }
  if (vGeom.itemInPanel.contentRelX !== 0 || vGeom.itemInPanel.contentRelY !== 0 || !vGeom.itemInPanel.fillsContentWidth) {
    errors.push(`v138 item does not fill panel content box (${JSON.stringify(vGeom.itemInPanel)})`);
  }
  for (const key of ["relX", "relY", "width", "height"]) {
    if (Math.abs(vGeom.iconInRow[key] - kGeom.iconInRow[key]) > 0.01) {
      errors.push(`iconInRow.${key} mismatch (${vGeom.iconInRow[key]} vs ${kGeom.iconInRow[key]})`);
    }
  }
  for (const key of ["relY", "width", "height"]) {
    if (Math.abs(vGeom.kbdInRow[key] - kGeom.kbdInRow[key]) > 0.01) {
      errors.push(`kbdInRow.${key} mismatch (${vGeom.kbdInRow[key]} vs ${kGeom.kbdInRow[key]})`);
    }
  }

  // 4. Approved P1 bottom-sheet placement and D-055 backdrop.
  if (entry.kit.sheet?.dataSheet !== true) errors.push("kit panel missing data-sheet attribute");
  const kRoot = entry.kit.rects?.root;
  if (!kRoot || kRoot.x !== 0 || kRoot.width !== EXPECTED_TOUCH_VIEWPORT.width || Math.round(kRoot.y + kRoot.height) !== EXPECTED_TOUCH_VIEWPORT.height) {
    errors.push(`kit sheet placement unexpected: ${JSON.stringify(kRoot)}`);
  }
  const backdropColor = entry.kit.backdrop?.backgroundColor;
  if (backdropColor !== D055_BACKDROP) {
    errors.push(`D-055 backdrop mismatch: ${backdropColor} != ${D055_BACKDROP}`);
  }

  return {
    ok: errors.length === 0,
    profile: p,
    errors,
    metrics: {
      v138RootRect: entry.v138.rects.root,
      kitRootRect: entry.kit.rects.root,
      v138ItemInPanel: vGeom.itemInPanel,
      kitItemInPanel: kGeom.itemInPanel,
      iconInRow: kGeom.iconInRow,
      kbdInRow: kGeom.kbdInRow,
      disabledColor: kitItem?.color,
      disabledOpacity: kitItem?.opacity,
      disabledCursor: kitItem?.cursor,
      backdrop: backdropColor,
      interiorValueDiffs: valueDiffs.length,
    },
  };
}

/**
 * Verifies the full 20-capture w412-touch disabled proof record against optional evidence PNGs and parity pins.
 */
export function verifyProofRecord(record, { evidenceDir = null, parityAllowEntry = null } = {}) {
  const problems = [];
  if (!record || typeof record !== "object") return { ok: false, count: 0, passed: 0, problems: ["invalid record"], results: [] };
  if (record.component !== "j3menu") problems.push(`component ${record.component} != j3menu`);
  if (record.state !== "disabled") problems.push(`state ${record.state} != disabled`);
  if (record.proofMode !== PROOF_MODE) problems.push(`proofMode ${record.proofMode} != ${PROOF_MODE}`);
  if (record.removalTrigger !== REMOVAL_TRIGGER) problems.push(`removalTrigger ${record.removalTrigger} != ${REMOVAL_TRIGGER}`);
  if (record.script !== PROOF_SCRIPT_PATH) problems.push(`script ${record.script} != ${PROOF_SCRIPT_PATH}`);

  const expected = expectedProfiles().map(p => p.name);
  const byName = new Map((record.captures ?? []).map(c => [c.profile, c]));
  const results = [];

  for (const name of expected) {
    const entry = byName.get(name);
    if (!entry) {
      problems.push(`missing profile ${name}`);
      continue;
    }
    let pngPair = null;
    if (evidenceDir) {
      const dir = path.join(evidenceDir, name);
      pngPair = {
        v138: existsSync(path.join(dir, "v138.png")) ? readFileSync(path.join(dir, "v138.png")) : null,
        kit: existsSync(path.join(dir, "kit.png")) ? readFileSync(path.join(dir, "kit.png")) : null,
      };
    }
    const expectedPin = parityAllowEntry?.pixels?.[name] ?? null;
    const res = verifyProfileEntry(entry, { pngPair, expectedPin });
    results.push(res);
    if (!res.ok) problems.push(`${name}: ${res.errors.join("; ")}`);
  }

  for (const name of byName.keys()) {
    if (!expected.includes(name)) problems.push(`unexpected extra profile ${name}`);
  }

  if (parityAllowEntry) {
    if (parityAllowEntry.removalTrigger !== REMOVAL_TRIGGER) {
      problems.push(`allow entry removalTrigger ${parityAllowEntry.removalTrigger} != ${REMOVAL_TRIGGER}`);
    }
    if (!String(parityAllowEntry.cause ?? "").includes(PROOF_SCRIPT_PATH)) {
      problems.push(`allow entry cause missing script path ${PROOF_SCRIPT_PATH}`);
    }
    if (!String(parityAllowEntry.cause ?? "").includes(PROOF_MODE)) {
      problems.push(`allow entry cause missing proof mode "${PROOF_MODE}"`);
    }
    const pinKeys = Object.keys(parityAllowEntry.pixels ?? {}).sort();
    if (pinKeys.length !== expected.length) {
      problems.push(`allow entry pixels count ${pinKeys.length} != ${expected.length}`);
    }
  }

  return {
    ok: problems.length === 0 && results.length === expected.length,
    count: results.length,
    passed: results.filter(r => r.ok).length,
    problems,
    summary: {
      script: PROOF_SCRIPT_PATH,
      proofMode: PROOF_MODE,
      removalTrigger: REMOVAL_TRIGGER,
      captures: results.length,
      interiorValueDiffs: results.reduce((sum, r) => sum + (r.metrics?.interiorValueDiffs ?? 0), 0),
      rowHeight: EXPECTED_ROW_HEIGHT,
      disabledOpacity: EXPECTED_DISABLED_OPACITY,
      disabledCursor: EXPECTED_DISABLED_CURSOR,
      backdrop: D055_BACKDROP,
    },
    results,
  };
}

// --- Capture mode (runs only when invoked explicitly with --capture) ---

function realFonts() {
  const repoRoot = getRepoRoot();
  const manifest = JSON.parse(readFileSync(path.join(repoRoot, "fonts/manifest.json"), "utf8"));
  const files = new Map();
  for (const file of manifest.families.flatMap(family => family.files)) {
    const bytes = readFileSync(path.join(repoRoot, "fonts", file.path));
    assert.equal(sha256Hex(bytes), file.sha256, `${file.path} differs from fonts/manifest.json`);
    files.set(file.path, { bytes, type: file.format === "woff2" ? "font/woff2" : "font/ttf" });
  }
  const css = readFileSync(path.join(repoRoot, "fonts/fonts.css"));
  const urls = [...css.toString().matchAll(/url\("\.\/([^"]+)"\)/g)].map(m => m[1]);
  const listing = urls.map(u => `${u} ${sha256Hex(files.get(u).bytes)}`).join("\n");
  const families = [...new Set([...css.toString().matchAll(/font-family:\s*"([^"]+)"/g)].map(m => m[1]))];
  return { css, files, families, digest: sha256Hex(`${sha256Hex(css)}\n${listing}`) };
}

function serveFont(fonts, route, relative) {
  if (relative === "fonts.css") return route.fulfill({ contentType: "text/css", body: fonts.css });
  const file = fonts.files.get(relative);
  if (!file) return route.abort();
  return route.fulfill({ contentType: file.type, body: file.bytes });
}

async function settle(page) {
  await page.evaluate(async () => {
    for (const animation of document.getAnimations()) {
      if (Number.isFinite(animation.effect?.getComputedTiming().endTime ?? Infinity)) animation.finish();
    }
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function prepare(page, scale) {
  await page.evaluate(async scale => {
    await document.fonts.load('400 16px "Hack Nerd Font"');
    await document.fonts.ready;
    const root = document.documentElement;
    const base = parseFloat(getComputedStyle(root).fontSize);
    if (scale !== 1) root.style.fontSize = `${base * scale}px`;
  }, scale);
  await settle(page);
}

async function measureSide(page, selector, families, includeSheet) {
  return page.evaluate(({ selector, parts, properties, families, includeSheet }) => {
    const root = document.querySelector(selector);
    if (!root) throw new Error(`${selector} not found`);
    const values = {};
    const rects = {};
    for (const [name, partSel] of Object.entries(parts)) {
      const el = partSel === ":scope" ? root : root.querySelector(partSel);
      if (!el) throw new Error(`Part ${name} (${partSel}) not found`);
      const style = getComputedStyle(el);
      const { x, y, width, height } = el.getBoundingClientRect();
      rects[name] = { x, y, width, height };
      values[name] = {
        width, height,
        ...Object.fromEntries(properties.map(p => [p, style.getPropertyValue(p)])),
      };
      const first = style.fontFamily.split(",")[0].trim().replace(/^(["'])(.*)\1$/, "$2");
      values[name]["font-face"] = families.includes(first) ? first : `system font (${first})`;
    }
    const out = { values, rects };
    if (includeSheet) {
      out.sheet = { dataSheet: root.hasAttribute("data-sheet") };
      const bd = getComputedStyle(root, "::backdrop");
      out.backdrop = { backgroundColor: bd.backgroundColor };
    }
    return out;
  }, { selector, parts: PARTS, properties: INTERIOR_PROPERTIES, families, includeSheet });
}

async function captureAll({ v138Path, outDir, recordPath, port }) {
  const repoRoot = getRepoRoot();
  const { assertVisualBrowser, assertVisualEnvironment, visualClock, visualOptions, visualSystem } = await import("../../../../../scripts/ci/visual.mjs");
  const { KIT_MOTION_CSS, readReference, REFERENCE_SHA256 } = await import("../../../../../scripts/tooling/parity-lib.mjs");
  const reference = readReference(v138Path);
  const fonts = realFonts();
  const { chromium } = await import("@playwright/test");
  const { createServer } = await import("vite");
  const cacheDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-menu-proof-vite-"));
  const origin = `http://127.0.0.1:${port}`;
  mkdirSync(outDir, { recursive: true });
  const captures = [];
  let server;
  let browser;
  let environment;
  try {
    server = await createServer({
      configFile: path.join(repoRoot, "packages/ui/vite.browser.config.ts"),
      cacheDir,
      server: { host: "127.0.0.1", port, strictPort: true, hmr: false },
      logLevel: "warn", clearScreen: false,
    });
    await server.listen();
    browser = await chromium.launch({ headless: true });
    assertVisualBrowser(browser);
    environment = {
      browser: browser.version(), ...visualSystem(), clock: visualClock,
      locale: visualOptions.locale, timezoneId: visualOptions.timezoneId,
      reducedMotion: visualOptions.reducedMotion, colorScheme: visualOptions.colorScheme,
      fonts: fonts.digest, reference: REFERENCE_SHA256,
    };
    const { browserName, headless, ...baseOpts } = visualOptions;
    void browserName; void headless;

    for (const prof of expectedProfiles()) {
      const ctxOpts = {
        ...baseOpts, deviceScaleFactor: prof.dpr, baseURL: origin,
        viewport: { ...EXPECTED_TOUCH_VIEWPORT }, hasTouch: true, isMobile: true,
      };
      // Capture v1.38 side
      const vCtx = await browser.newContext(ctxOpts);
      let v138Data;
      let v138Png;
      try {
        await vCtx.route("**/*", route => {
          const url = new URL(route.request().url());
          if (url.origin === origin && url.pathname === V138_PAGE) return route.fulfill({ contentType: "text/html", body: reference });
          if (url.origin === origin && url.pathname.startsWith(V138_FONTS)) return serveFont(fonts, route, url.pathname.slice(V138_FONTS.length));
          return route.abort();
        });
        const page = await vCtx.newPage();
        await page.clock.setFixedTime(visualClock);
        await page.goto(`${V138_PAGE}#j3menu`);
        await page.locator('main[data-page="j3menu"]').waitFor({ state: "visible", timeout: 15_000 });
        await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: prof.dpr });
        await prepare(page, prof.scale);
        await page.evaluate(sel => document.querySelector(sel)?.scrollIntoView({ block: "center", inline: "nearest" }), V138_SELECTOR);
        await settle(page);
        v138Data = await measureSide(page, V138_SELECTOR, fonts.families, false);
        const r = v138Data.rects.root;
        v138Png = await page.screenshot({
          clip: { x: Math.max(0, r.x), y: Math.max(0, r.y), width: r.width, height: r.height },
          animations: "disabled", caret: "hide", scale: "device",
        });
      } finally {
        await vCtx.close();
      }

      // Capture kit side (bottom sheet on touch)
      const kCtx = await browser.newContext(ctxOpts);
      let kitData;
      let kitPng;
      try {
        await kCtx.route("**/*", route => {
          const url = new URL(route.request().url());
          if (url.origin === origin && url.pathname.startsWith(KIT_FONTS)) return serveFont(fonts, route, url.pathname.slice(KIT_FONTS.length));
          if (url.origin === origin && !url.pathname.startsWith("/__parity/")) return route.continue();
          return route.abort();
        });
        const page = await kCtx.newPage();
        await page.clock.setFixedTime(visualClock);
        await page.goto("/tests/browser/harness.html");
        await page.addStyleTag({ url: `${KIT_FONTS}fonts.css` });
        await page.addStyleTag({ content: KIT_MOTION_CSS });
        await page.evaluate(async input => {
          window.parityInput = input;
          await import("/tests/browser/parity-menu.ts");
        }, {
          component: "J3Menu",
          props: DISABLED_PROPS,
          inputs: { anchorWidth: 156 },
          at: { x: v138Data.rects.root.x, y: v138Data.rects.root.y },
          scroller: null,
        });
        await page.locator('#parity[data-parity-ready="true"]').waitFor({ state: "attached", timeout: 15_000 });
        await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: prof.dpr });
        await prepare(page, prof.scale);
        kitData = await measureSide(page, KIT_SELECTOR, fonts.families, true);
        const kr = kitData.rects.root;
        kitPng = await page.screenshot({
          clip: { x: Math.max(0, kr.x), y: Math.max(0, kr.y), width: kr.width, height: kr.height },
          animations: "disabled", caret: "hide", scale: "device",
        });
      } finally {
        await kCtx.close();
      }

      const vDec = PNG.sync.read(v138Png);
      const kDec = PNG.sync.read(kitPng);
      const profDir = path.join(outDir, prof.name);
      mkdirSync(profDir, { recursive: true });
      writeFileSync(path.join(profDir, "v138.png"), v138Png);
      writeFileSync(path.join(profDir, "kit.png"), kitPng);
      const captureEntry = {
        profile: prof.name,
        v138Size: `${vDec.width}x${vDec.height}`,
        kitSize: `${kDec.width}x${kDec.height}`,
        v138Sha256: sha256Hex(v138Png),
        kitSha256: sha256Hex(kitPng),
        v138: v138Data,
        kit: kitData,
      };
      writeFileSync(path.join(profDir, "values.json"), JSON.stringify(captureEntry, null, 2) + "\n");
      captures.push(captureEntry);
    }
  } finally {
    await browser?.close();
    await server?.close();
    rmSync(cacheDir, { recursive: true, force: true });
  }

  const record = {
    component: "j3menu",
    state: "disabled",
    ruling: "Analyst A55.4 / A90 / A91 (owner approval 326)",
    proofMode: PROOF_MODE,
    removalTrigger: REMOVAL_TRIGGER,
    script: PROOF_SCRIPT_PATH,
    environment,
    captures,
  };
  const verification = verifyProofRecord(record, { evidenceDir: outDir });
  writeFileSync(path.join(outDir, "proof-verification.json"), JSON.stringify(verification, null, 2) + "\n");
  if (recordPath) {
    writeFileSync(recordPath, JSON.stringify(record, null, 2) + "\n");
  }
  if (!verification.ok) {
    throw new Error(`Offline proof failed:\n${verification.problems.join("\n")}`);
  }
  return { record, verification };
}

async function main(argv) {
  const repoRoot = getRepoRoot();
  let mode = "verify";
  let v138Path = null;
  let outDir = null;
  let evidenceDir = null;
  let recordPath = path.join(repoRoot, PROOF_RECORD_PATH);
  let port = 4189;
  let asJson = false;
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === "--capture") mode = "capture";
    else if (flag === "--verify") mode = "verify";
    else if (flag === "--v138") v138Path = argv[++i];
    else if (flag === "--out") outDir = path.resolve(argv[++i]);
    else if (flag === "--evidence") evidenceDir = path.resolve(argv[++i]);
    else if (flag === "--record") recordPath = path.resolve(argv[++i]);
    else if (flag === "--port") port = Number(argv[++i]);
    else if (flag === "--json") asJson = true;
    else throw new Error(`Unknown flag ${flag}`);
  }
  if (mode === "capture") {
    if (!v138Path || !outDir) throw new Error("--capture requires --v138 <path> and --out <dir>");
    const { verification } = await captureAll({ v138Path, outDir, recordPath, port });
    process.stdout.write(asJson ? JSON.stringify(verification, null, 2) + "\n" : `PASS: ${verification.passed}/${verification.count} w412-touch disabled profiles verified.\n`);
    return 0;
  }
  const record = JSON.parse(readFileSync(recordPath, "utf8"));
  const spec = (await import(pathToFileURL(path.join(repoRoot, "packages/ui/tests/parity/j3menu.mjs")).href)).default;
  const allowEntry = spec.allow.find(e => e.id === "a55-4-disabled-touch-bottom-sheet") ?? null;
  const verification = verifyProofRecord(record, { evidenceDir, parityAllowEntry: allowEntry });
  if (asJson) {
    process.stdout.write(JSON.stringify(verification, null, 2) + "\n");
  } else {
    process.stdout.write(`${verification.ok ? "PASS" : "FAIL"}: ${verification.passed}/${verification.count} profiles verified (${PROOF_MODE}, removalTrigger #${REMOVAL_TRIGGER}).\n`);
    if (verification.problems.length) process.stdout.write(verification.problems.map(p => `- ${p}`).join("\n") + "\n");
  }
  return verification.ok ? 0 : 1;
}

if (import.meta.url.startsWith("file:") && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(code => { process.exitCode = code; }, err => {
    process.stderr.write(`j3menu-disabled-touch proof: ${err.message}\n`);
    process.exitCode = 1;
  });
}
