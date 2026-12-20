#!/usr/bin/env node
// Theme 5.0 page-check harness (D2-06, #372):
// 1. Route-to-v1.38 page map inspection (--list-map).
// 2. Page compare: runs a built site page against its pinned docs-site-v1.38.html #<id>
//    under P5's rules (A48 raster-only, A55.1 scrollLayer, A59a rectDelta, A61.1 allow data).
// 3. A61 docs-CSS leak check: compares a component's computed values inside its site page
//    against its standalone @j3w1/ui harness values through P5's compareValues().
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PNG } from "pngjs";
import {
  buildPageMap,
  findPageMapEntry,
  verifyPageMap,
} from "../../site/lib/page-map.mjs";
import {
  evaluateLeakCheck,
  formatPageCheckJson,
  formatPageCheckMarkdown,
  judgePageCaptures,
  parsePageCheckArgs,
  validatePageAllowList,
} from "../../site/lib/page-check.mjs";
import { SITE_BASE } from "../../site/lib/routes.mjs";
import {
  assertVisualBrowser,
  assertVisualEnvironment,
  pixelDifference,
  visualClock,
  visualOptions,
  visualSystem,
} from "../ci/visual.mjs";
import { mountFixtureInPage } from "./parity.mjs";
import {
  captureFacts,
  checkOutput,
  compareValues,
  declaredProps,
  driveOf,
  KIT_MOTION_CSS,
  loadComponent,
  loadPreviousSummary,
  matrixName,
  profileName,
  profiles,
  readReference,
  rectDeltas,
  REFERENCE_SHA256,
  Refusal,
  repoRoot,
} from "./parity-lib.mjs";
import { listen, serveTree } from "./static-server.mjs";

const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const V138_PAGE = "/__parity/v138/index.html";
const V138_FONTS = "/__parity/v138/dist/theme-5.0.0-v1.38/fonts/";
const KIT_FONTS = "/__parity/fonts/";

const PROPERTIES = [
  "padding-top", "padding-right", "padding-bottom", "padding-left",
  ...["top", "right", "bottom", "left"].flatMap((side) => [
    `border-${side}-width`, `border-${side}-style`, `border-${side}-color`,
  ]),
  "border-top-left-radius", "border-top-right-radius",
  "border-bottom-right-radius", "border-bottom-left-radius",
  "outline-style", "outline-width", "outline-color", "outline-offset",
  "font-family", "font-size", "font-weight", "font-style", "line-height", "color",
  "background-color", "background-image", "box-shadow", "opacity",
];

const PAGE_PARTS = Object.freeze({
  main: ":scope",
  h1: "h1",
});

function realFonts() {
  const manifest = JSON.parse(readFileSync(path.join(repoRoot, "fonts/manifest.json"), "utf8"));
  const files = new Map();
  for (const file of manifest.families.flatMap((family) => family.files)) {
    const bytes = readFileSync(path.join(repoRoot, "fonts", file.path));
    assert.equal(sha(bytes), file.sha256, `${file.path} differs from fonts/manifest.json`);
    files.set(file.path, { bytes, type: file.format === "woff2" ? "font/woff2" : "font/ttf" });
  }
  const css = readFileSync(path.join(repoRoot, "fonts/fonts.css"));
  const urls = [...css.toString().matchAll(/url\("\.\/([^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(urls.length && urls.every((u) => files.has(u)), "fonts/fonts.css names a file outside the manifest");
  const listing = urls.map((u) => `${u} ${sha(files.get(u).bytes)}`).join("\n");
  const families = [...new Set([...css.toString().matchAll(/font-family:\s*"([^"]+)"/g)].map((m) => m[1]))];
  assert.ok(families.length, "fonts/fonts.css declares no font family");
  return { css, files, families, digest: sha(`${sha(css)}\n${listing}`) };
}

function serveFont(fonts, route, relative, served, blocked) {
  if (relative === "fonts.css") return route.fulfill({ contentType: "text/css", body: fonts.css });
  const file = fonts.files.get(relative);
  if (!file) {
    blocked.push(route.request().url());
    return route.abort();
  }
  served.add(relative);
  return route.fulfill({ contentType: file.type, body: file.bytes });
}

async function settle(page) {
  await page.evaluate(async () => {
    for (const animation of document.getAnimations()) {
      if (Number.isFinite(animation.effect?.getComputedTiming().endTime ?? Infinity)) animation.finish();
    }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function prepare(page, scale) {
  const faces = await page.evaluate(async (textScale) => {
    const loaded = await document.fonts.load('400 16px "Hack Nerd Font"');
    await document.fonts.ready;
    if (loaded.length !== 1 || loaded[0].status !== "loaded") {
      throw new Error("Hack Nerd Font did not load from fonts.css");
    }
    const failed = [...document.fonts].filter((face) => face.status === "error");
    if (failed.length) throw new Error(`Font faces failed: ${failed.map((f) => f.family).join(", ")}`);
    const root = document.documentElement;
    const base = parseFloat(getComputedStyle(root).fontSize);
    if (textScale !== 1) root.style.fontSize = `${base * textScale}px`;
    return { base, root: getComputedStyle(root).fontSize };
  }, scale);
  await settle(page);
  return faces;
}

async function loadPartFonts(page, rootSelector, parts) {
  await page.evaluate(async ({ rootSelector: sel, parts: partMap }) => {
    const root = document.querySelector(sel);
    if (!root) return;
    for (const partSel of Object.values(partMap)) {
      const node = partSel === ":scope" ? root : root.querySelector(partSel);
      if (!node) continue;
      const style = getComputedStyle(node);
      const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const text = node.textContent;
      await (text ? document.fonts.load(font, text) : document.fonts.load(font));
    }
    await document.fonts.ready;
  }, { rootSelector, parts });
  await settle(page);
}

function watchRequests(ctx, blocked) {
  const failed = [];
  ctx.on("requestfailed", (req) => failed.push(`${req.url()} (${req.failure()?.errorText ?? "failed"})`));
  ctx.on("response", (res) => {
    if (res.status() >= 400) failed.push(`${res.url()} (HTTP ${res.status()})`);
  });
  return (side) => {
    const problems = [...new Set([...blocked.map((u) => `${u} (blocked)`), ...failed])];
    if (problems.length) throw new Error(`${side} requests blocked or failed: ${problems.join(", ")}`);
  };
}

async function measureParts(page, rootSelector, parts, families, { optionalParts = [] } = {}) {
  await loadPartFonts(page, rootSelector, parts);
  return page.evaluate(
    ({ rootSelector: sel, parts: partMap, properties, families: fontFamilies, optionalParts: optional }) => {
      const root = document.querySelector(sel);
      if (!root) return { found: false, values: {}, rects: {} };
      const values = {};
      const rects = {};
      for (const [name, partSel] of Object.entries(partMap)) {
        const node = partSel === ":scope" ? root : root.querySelector(partSel);
        if (!node) {
          if (optional.includes(name)) continue;
          throw new Error(`Part ${name} (${partSel}) not found under ${sel}`);
        }
        const style = getComputedStyle(node);
        const { x, y, width, height } = node.getBoundingClientRect();
        rects[name] = { x, y, width, height };
        values[name] = {
          width,
          height,
          ...Object.fromEntries(properties.map((p) => [p, style.getPropertyValue(p)])),
        };
        const first = style.fontFamily.split(",")[0].trim().replace(/^(["'])(.*)\1$/, "$2");
        values[name]["font-face"] = fontFamilies.includes(first) ? first : `system font (${first})`;
      }
      return {
        found: true,
        values,
        rects,
        viewport: { width: innerWidth, height: innerHeight },
      };
    },
    { rootSelector, parts, properties: PROPERTIES, families, optionalParts },
  );
}

function diffImages(v138Png, sitePng) {
  const a = PNG.sync.read(v138Png);
  const b = PNG.sync.read(sitePng);
  const width = Math.max(a.width, b.width);
  const height = Math.max(a.height, b.height);
  const same = a.width === b.width && a.height === b.height;
  const changed = new Set(same ? pixelDifference(v138Png, sitePng).changed : []);
  const out = new PNG({ width, height });
  let count = 0;
  let maxChannelDelta = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * 4;
      const inA = x < a.width && y < a.height;
      const inB = x < b.width && y < b.height;
      const ia = (y * a.width + x) * 4;
      const differs = same
        ? changed.has(y * width + x)
        : !(inA && inB) || a.data.readUInt32BE(ia) !== b.data.readUInt32BE((y * b.width + x) * 4);
      if (differs) {
        count += 1;
        out.data.set([255, 0, 255, 255], o);
        const ib = (y * b.width + x) * 4;
        for (let ch = 0; ch < 4; ch += 1) {
          maxChannelDelta = Math.max(
            maxChannelDelta,
            inA && inB ? Math.abs(a.data[ia + ch] - b.data[ib + ch]) : 255,
          );
        }
        continue;
      }
      const grey = Math.round((a.data[ia] * 0.299 + a.data[ia + 1] * 0.587 + a.data[ia + 2] * 0.114) * 0.35);
      out.data.set([grey, grey, grey, 255], o);
    }
  }
  return {
    changed: count,
    maxChannelDelta,
    png: PNG.sync.write(out),
    v138Size: `${a.width}x${a.height}`,
    kitSize: `${b.width}x${b.height}`,
  };
}

async function openContext(browser, profile, origin) {
  const { browserName, headless, ...options } = visualOptions;
  void browserName;
  void headless;
  return browser.newContext({
    ...options,
    deviceScaleFactor: profile.dpr,
    baseURL: origin,
    viewport: { width: profile.width, height: profile.touch ? 915 : 900 },
    hasTouch: profile.touch,
    isMobile: profile.touch,
  });
}

async function captureV138Page(browser, { origin, reference, fonts, v138Hash, profile }) {
  const ctx = await openContext(browser, profile, origin);
  const blocked = [];
  const served = new Set();
  const requestsClean = watchRequests(ctx, blocked);
  await ctx.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin && url.pathname === V138_PAGE) {
      return route.fulfill({ contentType: "text/html", body: reference });
    }
    if (url.origin === origin && url.pathname.startsWith(V138_FONTS)) {
      return serveFont(fonts, route, url.pathname.slice(V138_FONTS.length), served, blocked);
    }
    if (!url.href.startsWith("data:")) blocked.push(url.href);
    return route.abort();
  });
  try {
    const page = await ctx.newPage();
    await page.clock.setFixedTime(visualClock);
    await page.goto(`${V138_PAGE}#${v138Hash}`);
    await page.locator(`main[data-page="${v138Hash}"]`).waitFor({ state: "visible", timeout: 15_000 });
    await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr });
    await prepare(page, profile.scale);
    const measured = await measureParts(page, `main[data-page="${v138Hash}"]`, PAGE_PARTS, fonts.families, {
      optionalParts: ["h1"],
    });
    const png = await page.screenshot({ animations: "disabled", caret: "hide", scale: "device" });
    requestsClean("v1.38");
    return { ...measured, png, blocked, fonts: [...served].sort() };
  } finally {
    await ctx.close();
  }
}

async function captureSitePage(browser, { origin, fonts, fullPath, profile, leakSelector, leakParts }) {
  const ctx = await openContext(browser, profile, origin);
  const blocked = [];
  const served = new Set();
  const requestsClean = watchRequests(ctx, blocked);
  await ctx.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin && url.pathname.startsWith(KIT_FONTS)) {
      return serveFont(fonts, route, url.pathname.slice(KIT_FONTS.length), served, blocked);
    }
    if (url.origin === origin) return route.continue();
    if (!url.href.startsWith("data:")) blocked.push(url.href);
    return route.abort();
  });
  try {
    const page = await ctx.newPage();
    await page.clock.setFixedTime(visualClock);
    const response = await page.goto(fullPath, { waitUntil: "networkidle" });
    if (!response || response.status() >= 400) {
      throw new Error(`Site route ${fullPath} returned HTTP ${response ? response.status() : "no response"}`);
    }
    await page.addStyleTag({ url: `${KIT_FONTS}fonts.css` });
    await page.addStyleTag({ content: KIT_MOTION_CSS });
    await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr });
    await prepare(page, profile.scale);

    const chromeMode = await page.evaluate(() => {
      if (document.querySelector(".j3-docs-placeholder, .j3-placeholder-main, [data-docs-chrome='placeholder']")) {
        return "placeholder";
      }
      const sheets = [...document.styleSheets].map((s) => s.href || "");
      if (sheets.some((h) => h.includes("placeholder"))) return "placeholder";
      return "docs-chrome";
    });

    const measured = await measureParts(page, "main, #main", PAGE_PARTS, fonts.families, {
      optionalParts: ["h1"],
    });
    const leak = leakSelector
      ? await measureParts(page, leakSelector, leakParts ?? { root: ":scope" }, fonts.families)
      : null;
    const png = await page.screenshot({ animations: "disabled", caret: "hide", scale: "device" });
    requestsClean("Site");
    return { ...measured, leak, chromeMode, png, blocked, fonts: [...served].sort() };
  } finally {
    await ctx.close();
  }
}

async function captureStandaloneComponent(browser, { harnessOrigin, fonts, component, state, profile, declared }) {
  const ctx = await openContext(browser, profile, harnessOrigin);
  const blocked = [];
  const served = new Set();
  const requestsClean = watchRequests(ctx, blocked);
  await ctx.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === harnessOrigin && url.pathname.startsWith(KIT_FONTS)) {
      return serveFont(fonts, route, url.pathname.slice(KIT_FONTS.length), served, blocked);
    }
    if (url.origin === harnessOrigin && !url.pathname.startsWith("/__parity/")) return route.continue();
    if (!url.href.startsWith("data:")) blocked.push(url.href);
    return route.abort();
  });
  try {
    const page = await ctx.newPage();
    await page.clock.setFixedTime(visualClock);
    await page.goto("/tests/browser/harness.html");
    await page.addStyleTag({ url: `${KIT_FONTS}fonts.css` });
    await page.addStyleTag({ content: KIT_MOTION_CSS });
    await mountFixtureInPage(page, {
      component,
      state,
      copy: {},
      at: { x: 16, y: 16 },
      scroller: null,
      width: null,
      declared,
    });
    await page.locator('#parity[data-parity-ready="true"]').waitFor({ state: "attached", timeout: 15_000 });
    await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr });
    await prepare(page, profile.scale);
    const measured = await measureParts(page, state.kit, component.parts, fonts.families);
    if (!measured.found) {
      throw new Error(`Standalone fixture selector ${state.kit} not found for ${component.id}`);
    }
    requestsClean("Standalone");
    return measured;
  } finally {
    await ctx.close();
  }
}

function loadAllowFile(allowPath) {
  if (!allowPath) return [];
  const resolved = path.resolve(allowPath);
  let raw;
  try {
    raw = JSON.parse(readFileSync(resolved, "utf8"));
  } catch (error) {
    throw new Refusal(`Cannot read --allow ${allowPath}: ${error.message}`);
  }
  return validatePageAllowList(raw, { file: allowPath }).entries;
}

export async function run(argv) {
  const options = parsePageCheckArgs(argv);
  const pageMap = await buildPageMap();
  const mapCheck = verifyPageMap(pageMap);

  if (options.listMap) {
    const report = {
      ok: mapCheck.ok,
      mode: "list-map",
      diagnostics: mapCheck.errors,
      pageMap: {
        schemaVersion: pageMap.schemaVersion,
        referenceSha256: pageMap.referenceSha256,
        counts: pageMap.counts,
        noV138Reference: pageMap.noV138Reference,
        routes: pageMap.routes,
      },
    };
    if (options.asJson) {
      process.stdout.write(formatPageCheckJson(report));
    } else {
      process.stdout.write(
        `Route-to-v1.38 map: ${pageMap.counts.mapped}/${pageMap.counts.total} mapped, ${pageMap.counts.noV138Reference} no-v1.38-reference (A47.2)\n`,
      );
      for (const entry of pageMap.routes) {
        const target = entry.status === "mapped" ? `#${entry.v138Hash}` : `no-v1.38-reference (${entry.noV138Reason})`;
        process.stdout.write(`  ${entry.path} -> ${target}\n`);
      }
    }
    return mapCheck.ok ? 0 : 1;
  }

  const routeEntry = findPageMapEntry(options.route, pageMap);
  if (!routeEntry) {
    throw new Refusal(`Unknown route ${JSON.stringify(options.route)}; run with --list-map to inspect canonical routes`);
  }

  const runPageCompare = options.mode === "page" || options.mode === "both";
  const componentId = options.component ?? (routeEntry.kind === "component" ? routeEntry.id : null);
  const runLeakCheck = options.mode === "leak" || (options.mode === "both" && Boolean(componentId));

  if (options.mode === "leak" && !componentId) {
    throw new Refusal(`--mode leak on non-component route ${routeEntry.path} requires --component <j3id>`);
  }

  const needsV138 = runPageCompare && routeEntry.status === "mapped";
  if (needsV138 && !options.reference) {
    throw new Refusal("Missing --v138 <docs-site-v1.38.html> for page compare");
  }
  if (!options.out) {
    throw new Refusal("Missing --out <evidence-directory>");
  }

  const distDir = path.resolve(options.dist ?? path.join(repoRoot, "dist"));
  if (!existsSync(distDir)) {
    throw new Refusal(`Site dist directory does not exist: ${distDir} (build the site first)`);
  }

  const outDir = checkOutput(options.out, { reference: options.reference ?? undefined });
  const reference = needsV138 ? readReference(options.reference) : null;
  const allowEntries = loadAllowFile(options.allow);
  const previous = options.previous ? loadPreviousSummary(options.previous) : null;
  const fonts = realFonts();

  let componentSpec = null;
  let componentDeclared = null;
  let leakStateName = null;
  let leakState = null;
  if (runLeakCheck) {
    componentSpec = await loadComponent(componentId);
    componentDeclared = declaredProps(componentSpec.kit.component);
    const stateKeys = Object.keys(componentSpec.states);
    if (options.state) {
      if (!componentSpec.states[options.state]) {
        throw new Refusal(`${componentId} has no parity state ${JSON.stringify(options.state)}`);
      }
      leakStateName = options.state;
    } else {
      leakStateName = stateKeys.find((k) => driveOf(componentSpec.states[k], "kit") === "rest") ?? stateKeys[0];
    }
    leakState = componentSpec.states[leakStateName];
  }

  const { chromium } = await import("@playwright/test");
  const siteServer = serveTree({ root: distDir, base: SITE_BASE });
  let harnessServer = null;
  let cacheDir = null;
  let browser = null;

  const pageCaptures = [];
  const artifacts = new Map();
  let detectedChromeMode = "docs-chrome";
  let leakCheckResult = null;
  let environment = null;

  try {
    await listen(siteServer, options.port, "127.0.0.1", "page-check site server");
    const siteOrigin = `http://127.0.0.1:${options.port}`;

    let harnessOrigin = null;
    if (runLeakCheck) {
      const { createServer } = await import("vite");
      cacheDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-pagecheck-vite-"));
      harnessServer = await createServer({
        configFile: path.join(repoRoot, "packages/ui/vite.browser.config.ts"),
        cacheDir,
        server: { host: "127.0.0.1", port: 0, strictPort: false, hmr: false },
        logLevel: "warn",
        clearScreen: false,
      });
      await harnessServer.listen();
      const addr = harnessServer.httpServer.address();
      harnessOrigin = `http://127.0.0.1:${addr.port}`;
    }

    browser = await chromium.launch({ headless: true });
    assertVisualBrowser(browser);
    environment = {
      browser: browser.version(),
      ...visualSystem(),
      clock: visualClock,
      locale: visualOptions.locale,
      timezoneId: visualOptions.timezoneId,
      reducedMotion: visualOptions.reducedMotion,
      colorScheme: visualOptions.colorScheme,
      fonts: fonts.digest,
      reference: needsV138 ? REFERENCE_SHA256 : null,
    };

    const profileList = profiles(options);
    const leakSelector = runLeakCheck
      ? options.selector ??
        (leakState.kit && !leakState.kit.startsWith("#")
          ? leakState.kit
          : `[data-j3-component="${componentSpec.kit.component}"]`)
      : null;
    const leakProfiles = [];
    const siteHtmlRel = path.join("dist", routeEntry.path === "/" ? "index.html" : `${routeEntry.path.slice(1)}index.html`);

    for (const profile of profileList) {
      const pName = profileName(profile);
      let siteCap = null;
      let siteError = null;
      try {
        siteCap = await captureSitePage(browser, {
          origin: siteOrigin,
          fonts,
          fullPath: routeEntry.fullPath,
          profile,
          leakSelector: runLeakCheck ? leakSelector : null,
          leakParts: componentSpec?.parts,
        });
        detectedChromeMode = siteCap.chromeMode;
      } catch (error) {
        siteError = String(error.message ?? error).split("\n")[0];
      }

      if (runPageCompare && routeEntry.status === "mapped") {
        const capture = {
          state: "page",
          profile,
          differences: [],
          pixels: { changed: 0 },
        };
        pageCaptures.push(capture);
        if (siteError) {
          capture.error = siteError;
        } else {
          try {
            const v138Cap = await captureV138Page(browser, {
              origin: siteOrigin,
              reference,
              fonts,
              v138Hash: routeEntry.v138Hash,
              profile,
            });
            const diff = diffImages(v138Cap.png, siteCap.png);
            artifacts.set(capture, { v138: v138Cap.png, site: siteCap.png, diff: diff.png });
            capture.differences = compareValues(v138Cap.values, siteCap.values);
            capture.pixels = {
              changed: diff.changed,
              maxChannelDelta: diff.maxChannelDelta,
              v138Size: diff.v138Size,
              kitSize: diff.kitSize,
              v138Sha256: sha(v138Cap.png),
              kitSha256: sha(siteCap.png),
            };
            capture.facts = captureFacts(capture.differences, v138Cap.rects, siteCap.rects, capture.pixels);
            capture.rectDeltas = rectDeltas(v138Cap.rects, siteCap.rects);
            capture.record = {
              environment,
              chromeMode: siteCap.chromeMode,
              v138: { values: v138Cap.values, rects: v138Cap.rects, fonts: v138Cap.fonts },
              site: { values: siteCap.values, rects: siteCap.rects, fonts: siteCap.fonts },
            };
          } catch (error) {
            capture.error = String(error.message ?? error).split("\n")[0];
          }
        }
      }

      if (runLeakCheck) {
        if (siteError) {
          leakProfiles.push({
            profile: pName,
            ok: false,
            chromeMode: detectedChromeMode,
            differences: [],
            diagnostics: [
              {
                file: siteHtmlRel,
                line: 1,
                rule: "a61-site-error",
                component: componentId,
                route: routeEntry.path,
                state: leakStateName,
                message: `Site capture failed at ${pName}: ${siteError}`,
              },
            ],
          });
        } else if (!siteCap.leak || !siteCap.leak.found) {
          leakProfiles.push({
            profile: pName,
            ok: false,
            chromeMode: siteCap.chromeMode,
            differences: [],
            diagnostics: [
              {
                file: siteHtmlRel,
                line: 1,
                rule: "a61-component-not-mounted",
                component: componentId,
                route: routeEntry.path,
                state: leakStateName,
                message: `Component selector ${JSON.stringify(leakSelector)} not found inside ${routeEntry.path} at ${pName} (chromeMode=${siteCap.chromeMode})`,
              },
            ],
          });
        } else {
          const standalone = await captureStandaloneComponent(browser, {
            harnessOrigin,
            fonts,
            component: componentSpec,
            state: leakState,
            profile,
            declared: componentDeclared,
          });
          const res = evaluateLeakCheck({
            componentId,
            route: routeEntry.path,
            state: leakStateName,
            standaloneValues: standalone.values,
            sitePageValues: siteCap.leak.values,
            chromeMode: siteCap.chromeMode,
            file: siteHtmlRel,
          });
          leakProfiles.push({
            profile: pName,
            ok: res.ok,
            chromeMode: res.chromeMode,
            differences: res.differences.map((d) => ({ ...d, profile: pName })),
            diagnostics: res.diagnostics.map((d) => ({ ...d, profile: pName })),
          });
        }
      }
    }

    if (runLeakCheck) {
      const allDiffs = leakProfiles.flatMap((p) => p.differences);
      const allDiags = leakProfiles.flatMap((p) => p.diagnostics);
      leakCheckResult = {
        ok: leakProfiles.length > 0 && leakProfiles.every((p) => p.ok),
        component: componentId,
        route: routeEntry.path,
        state: leakStateName,
        chromeMode: detectedChromeMode,
        gateEligible: detectedChromeMode === "docs-chrome",
        profiles: leakProfiles,
        differences: allDiffs,
        diagnostics: allDiags,
      };
    }
  } finally {
    await browser?.close();
    await harnessServer?.close();
    await new Promise((resolve) => siteServer.close(() => resolve()));
    if (cacheDir) rmSync(cacheDir, { recursive: true, force: true });
  }

  const matrix = matrixName(options, ["page"], ["page"]);
  const pageCompare = runPageCompare
    ? judgePageCaptures({
        routeEntry,
        captures: pageCaptures,
        allow: allowEntries,
        statesRun: ["page"],
        browser: environment?.browser ?? null,
        previous,
        matrix,
      })
    : null;

  mkdirSync(outDir, { recursive: true });
  for (const capture of pageCaptures) {
    const dir = path.join(outDir, capture.state, profileName(capture.profile));
    mkdirSync(dir, { recursive: true });
    const pngs = artifacts.get(capture);
    if (pngs) {
      writeFileSync(path.join(dir, "v138.png"), pngs.v138);
      writeFileSync(path.join(dir, "site.png"), pngs.site);
      writeFileSync(path.join(dir, "diff.png"), pngs.diff);
    }
    const { record, ...rest } = capture;
    writeFileSync(
      path.join(dir, "values.json"),
      `${JSON.stringify({ route: routeEntry.path, ...rest, ...record }, null, 2)}\n`,
    );
  }

  const diagnostics = [
    ...(pageCompare?.diagnostics ?? []),
    ...(leakCheckResult?.diagnostics ?? []),
  ];
  const ok =
    (pageCompare ? pageCompare.pass : true) &&
    (leakCheckResult ? leakCheckResult.ok : true);

  const report = {
    ok,
    mode: options.mode,
    route: routeEntry.path,
    routeId: routeEntry.id,
    v138Hash: routeEntry.v138Hash,
    chromeMode: detectedChromeMode,
    environment,
    matrix,
    pageCompare: pageCompare
      ? {
          ...pageCompare,
          captures: pageCompare.captures.map(({ record, ...rest }) => {
            void record;
            return rest;
          }),
        }
      : null,
    leakCheck: leakCheckResult,
    diagnostics,
  };

  const md = formatPageCheckMarkdown(report);
  const json = formatPageCheckJson(report);
  writeFileSync(path.join(outDir, "summary.md"), md);
  writeFileSync(path.join(outDir, "summary.json"), json);

  if (options.asJson) {
    process.stdout.write(json);
  } else {
    process.stdout.write(md);
  }
  return ok ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const argv = process.argv.slice(2);
  const wantsJson = argv.includes("--json");
  run(argv).then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      const isRefusal = error instanceof Refusal;
      const message = String(error?.message ?? error);
      if (wantsJson) {
        process.stdout.write(
          formatPageCheckJson({
            ok: false,
            mode: "error",
            diagnostics: [
              {
                file: "scripts/tooling/page-check.mjs",
                line: 1,
                rule: isRefusal ? "refusal" : "runtime-error",
                message,
              },
            ],
          }),
        );
      } else {
        process.stderr.write(`page-check: ${message}\n`);
      }
      process.exitCode = isRefusal ? 2 : 1;
    },
  );
}
