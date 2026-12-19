#!/usr/bin/env node
// The v1.38 parity tool (docs/ci.md#v138-parity-tool). It renders one component's inventory states on the pinned
// v1.38 docs page and on a kit fixture in the @j3w1/ui browser harness, in the same locked Chromium as
// scripts/ci/visual.mjs but with the real fonts from fonts/manifest.json on both sides, and compares the computed
// values of the listed parts and a crop with a 4 px margin. Every difference must be named by the component's
// allow-list ruling. The paired images, diffs and values go to the directory given on the command line; CI never
// runs this, because it needs the pinned page, which the repository does not hold.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PNG } from "pngjs";
import { assertVisualBrowser, assertVisualEnvironment, pixelDifference, visualClock, visualOptions, visualSystem } from "../ci/visual.mjs";
import {
  checkOutput, compareValues, driveOf, judge, loadComponent, MARGIN, matrixName, parseArgs, profileName, profiles, readReference,
  Refusal, REFERENCE_SHA256, repoRoot, summaryMarkdown,
} from "./parity-lib.mjs";

const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const V138_PAGE = "/__parity/v138/index.html";
const V138_FONTS = "/__parity/v138/dist/theme-5.0.0-v1.38/fonts/";
const KIT_FONTS = "/__parity/fonts/";
const PROPERTIES = [
  "padding-top", "padding-right", "padding-bottom", "padding-left",
  ...["top", "right", "bottom", "left"].flatMap(side => [`border-${side}-width`, `border-${side}-style`, `border-${side}-color`]),
  "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius",
  "outline-style", "outline-width", "outline-color", "outline-offset",
  "font-family", "font-size", "font-weight", "font-style", "line-height", "color",
  "background-color", "background-image", "box-shadow", "opacity",
];

/** fonts/fonts.css and every manifest file, each checked against its manifest SHA-256. */
function realFonts() {
  const manifest = JSON.parse(readFileSync(path.join(repoRoot, "fonts/manifest.json")));
  const files = new Map();
  for (const file of manifest.families.flatMap(family => family.files)) {
    const bytes = readFileSync(path.join(repoRoot, "fonts", file.path));
    assert.equal(sha(bytes), file.sha256, `${file.path} differs from fonts/manifest.json`);
    files.set(file.path, { bytes, type: file.format === "woff2" ? "font/woff2" : "font/ttf" });
  }
  const css = readFileSync(path.join(repoRoot, "fonts/fonts.css"));
  const urls = [...css.toString().matchAll(/url\("\.\/([^"]+)"\)/g)].map(match => match[1]);
  assert.ok(urls.length && urls.every(url => files.has(url)), "fonts/fonts.css names a file outside the manifest");
  const listing = urls.map(url => `${url} ${sha(files.get(url).bytes)}`).join("\n");
  // The families fonts.css declares: a part whose first family is not one of them draws in a host face.
  const families = [...new Set([...css.toString().matchAll(/font-family:\s*"([^"]+)"/g)].map(match => match[1]))];
  assert.ok(families.length, "fonts/fonts.css declares no font family");
  return { css, files, families, digest: sha(`${sha(css)}\n${listing}`) };
}

function serveFont(fonts, route, relative, served, blocked) {
  if (relative === "fonts.css") return route.fulfill({ contentType: "text/css", body: fonts.css });
  const file = fonts.files.get(relative);
  if (!file) { blocked.push(route.request().url()); return route.abort(); }
  served.add(relative);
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

/** Real fonts loaded, then the text scale applied through the root font size, the same way on both sides. */
async function prepare(page, scale) {
  const faces = await page.evaluate(async scale => {
    const loaded = await document.fonts.load('400 16px "Hack Nerd Font"');
    await document.fonts.ready;
    if (loaded.length !== 1 || loaded[0].status !== "loaded") throw new Error("Hack Nerd Font did not load from fonts.css");
    const failed = [...document.fonts].filter(face => face.status === "error");
    if (failed.length) throw new Error(`Font faces failed: ${failed.map(face => face.family).join(", ")}`);
    const root = document.documentElement;
    const base = parseFloat(getComputedStyle(root).fontSize);
    if (scale !== 1) root.style.fontSize = `${base * scale}px`;
    return { base, root: getComputedStyle(root).fontSize };
  }, scale);
  await settle(page);
  return faces;
}

/** Load the faces each listed part draws its own text with now, so no late swap moves or repaints it. */
async function loadPartFonts(page, selector, parts) {
  await page.evaluate(async ({ selector, parts }) => {
    const root = document.querySelector(selector);
    for (const partSelector of Object.values(parts)) {
      const node = partSelector === ":scope" ? root : root?.querySelector(partSelector);
      if (!node) continue;
      const style = getComputedStyle(node);
      const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      // Faces limited by unicode-range load only for the characters the part draws.
      const text = node.textContent;
      await (text ? document.fonts.load(font, text) : document.fonts.load(font));
    }
    await document.fonts.ready;
  }, { selector, parts });
  await settle(page);
}

/**
 * The computed values, geometry and input state of the root and its listed parts. font-face is the part's first
 * family when fonts/fonts.css declares it, otherwise "system font (<family>)", which is always a difference:
 * document.fonts.check is true for a host face, so it proves nothing on its own.
 */
async function measure(page, selector, parts, families) {
  await loadPartFonts(page, selector, parts);
  return page.evaluate(({ selector, parts, properties, families }) => {
    const matches = document.querySelectorAll(selector);
    if (matches.length !== 1) throw new Error(`${selector} matched ${matches.length}, expected 1`);
    const root = matches[0];
    if (!root.checkVisibility({ visibilityProperty: true, opacityProperty: false })) throw new Error(`${selector} is hidden`);
    const values = {};
    for (const [name, partSelector] of Object.entries(parts)) {
      const found = partSelector === ":scope" ? [root] : [...root.querySelectorAll(partSelector)];
      if (found.length !== 1) throw new Error(`Part ${name} (${partSelector}) matched ${found.length}, expected 1`);
      const style = getComputedStyle(found[0]);
      const { width, height } = found[0].getBoundingClientRect();
      values[name] = { width, height, ...Object.fromEntries(properties.map(property => [property, style.getPropertyValue(property)])) };
      const first = style.fontFamily.split(",")[0].trim().replace(/^(["'])(.*)\1$/, "$2");
      values[name]["font-face"] = families.includes(first) ? first : `system font (${first})`;
      const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const text = found[0].textContent;
      if (!(text ? document.fonts.check(font, text) : document.fonts.check(font))) throw new Error(`Part ${name} font ${font} is not loaded`);
    }
    const active = document.activeElement;
    const focused = active === root || root.contains(active);
    values.input = {
      hover: String(root.matches(":hover")), focus: String(focused),
      "focus-visible": String(focused && active.matches(":focus-visible")), active: String(root.matches(":active")),
    };
    const { x, y, width, height } = root.getBoundingClientRect();
    return { values, rect: { x, y, width, height }, viewport: { width: innerWidth, height: innerHeight } };
  }, { selector, parts, properties: PROPERTIES, families });
}

// The input fact a driven state must show on each side.
const REACHED = { hover: "hover", pressed: "active", focus: "focus-visible" };

/** Records every request the route blocked and every request that failed or answered 400 or more. */
function watchRequests(ctx, blocked) {
  const failed = [];
  ctx.on("requestfailed", request => failed.push(`${request.url()} (${request.failure()?.errorText ?? "failed"})`));
  ctx.on("response", response => { if (response.status() >= 400) failed.push(`${response.url()} (HTTP ${response.status()})`); });
  return side => {
    const problems = [...new Set([...blocked.map(url => `${url} (blocked)`), ...failed])];
    if (problems.length) throw new Error(`${side} requests blocked or failed: ${problems.join(", ")}`);
  };
}

/** Real input: a pointer move for hover, Shift+Tab then Tab for keyboard focus, a held button for pressed. */
async function drive(page, selector, how) {
  const center = async () => {
    const box = await page.locator(selector).boundingBox();
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  if (how === "hover") await page.mouse.move(...await center());
  if (how === "pressed") { await page.mouse.move(...await center()); await page.mouse.down(); }
  if (how === "focus") {
    await page.locator(selector).evaluate(element => element.focus());
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
  }
  await settle(page);
}

function crop(rect, viewport) {
  const clip = { x: rect.x - MARGIN, y: rect.y - MARGIN, width: rect.width + 2 * MARGIN, height: rect.height + 2 * MARGIN };
  if (clip.x < 0 || clip.y < 0 || clip.x + clip.width > viewport.width || clip.y + clip.height > viewport.height) {
    throw new Error(`The crop ${JSON.stringify(clip)} leaves the ${viewport.width} x ${viewport.height} viewport`);
  }
  return clip;
}

const shot = (page, clip) => page.screenshot({ clip, animations: "disabled", caret: "hide", scale: "device" });

/** Changed pixels and a diff image: changed pixels magenta over the dimmed v1.38 crop; size differences count. */
function diffImages(v138Png, kitPng) {
  const a = PNG.sync.read(v138Png);
  const b = PNG.sync.read(kitPng);
  const width = Math.max(a.width, b.width);
  const height = Math.max(a.height, b.height);
  const same = a.width === b.width && a.height === b.height;
  const changed = new Set(same ? pixelDifference(v138Png, kitPng).changed : []);
  const out = new PNG({ width, height });
  let count = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      const inA = x < a.width && y < a.height;
      const inB = x < b.width && y < b.height;
      const ia = (y * a.width + x) * 4;
      const differs = same ? changed.has(y * width + x) : !(inA && inB) || a.data.readUInt32BE(ia) !== b.data.readUInt32BE((y * b.width + x) * 4);
      if (differs) { count++; out.data.set([255, 0, 255, 255], o); continue; }
      const grey = Math.round((a.data[ia] * 0.299 + a.data[ia + 1] * 0.587 + a.data[ia + 2] * 0.114) * 0.35);
      out.data.set([grey, grey, grey, 255], o);
    }
  }
  return { changed: count, png: PNG.sync.write(out), v138Size: `${a.width}x${a.height}`, kitSize: `${b.width}x${b.height}` };
}

async function context(browser, profile, origin) {
  const { browserName, headless, ...options } = visualOptions;
  void browserName; void headless;
  const result = await browser.newContext({
    ...options, deviceScaleFactor: profile.dpr, baseURL: origin,
    viewport: { width: profile.width, height: profile.touch ? 915 : 900 }, hasTouch: profile.touch, isMobile: profile.touch,
  });
  return result;
}

async function captureV138(browser, { origin, reference, fonts, component, state, profile }) {
  const ctx = await context(browser, profile, origin);
  const blocked = [];
  const served = new Set();
  const requestsClean = watchRequests(ctx, blocked);
  await ctx.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === origin && url.pathname === V138_PAGE) return route.fulfill({ contentType: "text/html", body: reference });
    if (url.origin === origin && url.pathname.startsWith(V138_FONTS)) return serveFont(fonts, route, url.pathname.slice(V138_FONTS.length), served, blocked);
    if (!url.href.startsWith("data:")) blocked.push(url.href);
    return route.abort();
  });
  try {
    const page = await ctx.newPage();
    await page.clock.setFixedTime(visualClock);
    await page.goto(`${V138_PAGE}#${component.v138.hash}`);
    await page.locator(`main[data-page="${component.v138.hash}"]`).waitFor({ state: "visible", timeout: 15_000 });
    await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr });
    const root = await prepare(page, profile.scale);
    const centre = () => page.evaluate(async selector => {
      const matches = document.querySelectorAll(selector);
      if (matches.length !== 1) throw new Error(`v1.38 ${selector} matched ${matches.length}, expected 1`);
      matches[0].scrollIntoView({ block: "center", inline: "nearest" });
      // Whole device-pixel scroll offsets, so the scrolled layer rasterises at the same phase as the kit's root
      // layer: at DPR 1.25 an offset of 685 CSS px would shift the paint by a quarter device pixel.
      let step = 1;
      while (!Number.isInteger(step * devicePixelRatio) && step < 64) step++;
      for (let node = matches[0].parentElement; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (node !== document.scrollingElement && !/(auto|scroll|overlay)/.test(style.overflowX + style.overflowY)) continue;
        node.scrollTop = Math.round(node.scrollTop / step) * step;
        node.scrollLeft = Math.round(node.scrollLeft / step) * step;
      }
      await Promise.all([...matches[0].querySelectorAll("img")].map(image => image.decode()));
    }, state.v138);
    await centre();
    await loadPartFonts(page, state.v138, component.parts);
    const copy = await page.evaluate(({ selector, parts, copy }) => {
      const root = document.querySelector(selector);
      return Object.fromEntries(Object.entries(copy).map(([name, { part, attribute, text }]) => {
        const node = parts[part] === ":scope" ? root : root.querySelector(parts[part]);
        return [name, (text ? node?.textContent : node?.getAttribute(attribute)) ?? null];
      }));
    }, { selector: state.v138, parts: component.parts, copy: component.kit.copy ?? {} });
    const how = driveOf(state, "v138");
    await drive(page, state.v138, how);
    // Keyboard focus may scroll the page; bring the specimen back to the middle without moving focus.
    if (how === "focus") { await centre(); await settle(page); }
    const result = await measure(page, state.v138, component.parts, fonts.families);
    const reached = REACHED[how];
    if (reached && result.values.input[reached] !== "true") throw new Error(`v1.38 specimen did not reach ${how} by real input`);
    // The specimen's nearest scroller that scrolls, which the kit fixture reproduces at the same place and offset.
    const scroller = await page.evaluate(selector => {
      for (let node = document.querySelector(selector).parentElement; node && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (!/(auto|scroll|overlay)/.test(style.overflowX + style.overflowY)) continue;
        if (node.scrollHeight <= node.clientHeight && node.scrollWidth <= node.clientWidth) continue;
        const { x, y } = node.getBoundingClientRect();
        return { x: x + node.clientLeft, y: y + node.clientTop, width: node.clientWidth, height: node.clientHeight, top: node.scrollTop, left: node.scrollLeft };
      }
      return null;
    }, state.v138);
    const png = await shot(page, crop(result.rect, result.viewport));
    requestsClean("v1.38");
    return { ...result, png, copy, scroller, root, blocked, fonts: [...served].sort() };
  } finally {
    await ctx.close();
  }
}

async function captureKit(browser, { origin, fonts, component, state, profile, at, scroller, copy, breakKitBorder }) {
  const ctx = await context(browser, profile, origin);
  const blocked = [];
  const served = new Set();
  // The kit side's own 404s and failures count too (#193 a2.3).
  const requestsClean = watchRequests(ctx, blocked);
  await ctx.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === origin && url.pathname.startsWith(KIT_FONTS)) return serveFont(fonts, route, url.pathname.slice(KIT_FONTS.length), served, blocked);
    if (url.origin === origin && !url.pathname.startsWith("/__parity/")) return route.continue();
    if (!url.href.startsWith("data:")) blocked.push(url.href);
    return route.abort();
  });
  try {
    const page = await ctx.newPage();
    await page.clock.setFixedTime(visualClock);
    await page.goto("/tests/browser/harness.html");
    await page.addStyleTag({ url: `${KIT_FONTS}fonts.css` });
    // Copied values become props; one named slot becomes the default slot's text.
    const { slot = component.kit.slot, ...copied } = copy;
    const props = { ...component.kit.props, ...copied };
    await page.evaluate(async ({ input, fixture }) => {
      window.parityInput = input;
      await import(fixture);
    }, { input: { component: component.kit.component, props, slot, at, scroller }, fixture: component.kit.fixture });
    await page.locator('#parity[data-parity-ready="true"]').waitFor({ state: "attached", timeout: 15_000 });
    await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr });
    const root = await prepare(page, profile.scale);
    await page.evaluate(async selector => {
      await Promise.all([...(document.querySelector(selector)?.querySelectorAll("img") ?? [])].map(image => image.decode()));
    }, state.kit);
    await loadPartFonts(page, state.kit, component.parts);
    // Put the kit root exactly where the v1.38 root sits, so both crops share the same sub-pixel phase.
    const placed = await page.evaluate(({ selector, at }) => {
      const root = document.querySelector(selector);
      const holder = document.getElementById("parity-at");
      if (!root || !holder) throw new Error(`Kit ${selector} is missing`);
      // Correct by the measured offset from the exact numbers the fixture recorded, never from the style text,
      // which Chromium serialises to six significant digits.
      const now = root.getBoundingClientRect();
      if (now.x !== at.x || now.y !== at.y) {
        holder.dataset.x = String(Number(holder.dataset.x) + at.x - now.x);
        holder.dataset.y = String(Number(holder.dataset.y) + at.y - now.y);
        holder.style.left = `${holder.dataset.x}px`;
        holder.style.top = `${holder.dataset.y}px`;
      }
      const { x, y } = root.getBoundingClientRect();
      return { x, y };
    }, { selector: state.kit, at });
    if (Math.abs(placed.x - at.x) > 1e-3 || Math.abs(placed.y - at.y) > 1e-3) {
      throw new Error(`Kit root could not be placed at ${at.x}, ${at.y} (got ${placed.x}, ${placed.y})`);
    }
    if (breakKitBorder) {
      // The self-test: a deliberately broken kit fixture, its border 1 px wider than the component draws it.
      await page.evaluate(selector => {
        const root = document.querySelector(selector);
        root.style.borderWidth = `${parseFloat(getComputedStyle(root).borderTopWidth) + 1}px`;
      }, state.kit);
    }
    await settle(page);
    const how = driveOf(state, "kit");
    await drive(page, state.kit, how);
    const result = await measure(page, state.kit, component.parts, fonts.families);
    // The kit must reach its driven state by real input too, also when the v1.38 side is a held copy (#193 a2.4).
    const reached = REACHED[how];
    if (reached && result.values.input[reached] !== "true") throw new Error(`Kit root did not reach ${how} by real input`);
    if (result.rect.x !== placed.x || result.rect.y !== placed.y) {
      throw new Error(`Kit root moved from ${placed.x}, ${placed.y} to ${result.rect.x}, ${result.rect.y} after placement`);
    }
    const png = await shot(page, crop(result.rect, result.viewport));
    requestsClean("Kit");
    return { ...result, png, root, blocked, fonts: [...served].sort() };
  } finally {
    await ctx.close();
  }
}

async function run(argv) {
  const options = parseArgs(argv);
  const out = checkOutput(options.out, { reference: options.reference });
  const reference = readReference(options.reference);
  const component = await loadComponent(options.component);
  const stateNames = options.states ?? Object.keys(component.states);
  for (const name of stateNames) if (!component.states[name]) throw new Refusal(`${component.id} has no state ${name}`);
  const fonts = realFonts();

  const { chromium } = await import("@playwright/test");
  const { createServer } = await import("vite");
  // Vite's dependency cache goes to a directory of this run under the OS temp folder, never into the repository.
  const cacheDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-parity-vite-"));
  const origin = `http://127.0.0.1:${options.port}`;
  const captures = [];
  let server;
  let browser;
  try {
    server = await createServer({
      configFile: path.join(repoRoot, "packages/ui/vite.browser.config.ts"),
      cacheDir,
      server: { host: "127.0.0.1", port: options.port, strictPort: true, hmr: false },
      logLevel: "warn", clearScreen: false,
    });
    await server.listen();
    browser = await chromium.launch({ headless: true });
    assertVisualBrowser(browser);
    const environment = {
      browser: browser.version(), ...visualSystem(), clock: visualClock, locale: visualOptions.locale,
      timezoneId: visualOptions.timezoneId, reducedMotion: visualOptions.reducedMotion, colorScheme: visualOptions.colorScheme,
      fonts: fonts.digest, reference: REFERENCE_SHA256,
    };
    for (const profile of profiles(options)) {
      for (const name of stateNames) {
        const state = component.states[name];
        const capture = { state: name, inventory: state.inventory, profile, differences: [], pixels: { changed: 0 } };
        captures.push(capture);
        const dir = path.join(out, name, profileName(profile));
        mkdirSync(dir, { recursive: true });
        try {
          const v138 = await captureV138(browser, { origin, reference, fonts, component, state, profile });
          const kit = await captureKit(browser, {
            origin, fonts, component, state, profile, at: { x: v138.rect.x, y: v138.rect.y }, scroller: v138.scroller, copy: v138.copy,
            breakKitBorder: options.breakKitBorder,
          });
          const diff = diffImages(v138.png, kit.png);
          writeFileSync(path.join(dir, "v138.png"), v138.png);
          writeFileSync(path.join(dir, "kit.png"), kit.png);
          writeFileSync(path.join(dir, "diff.png"), diff.png);
          // A held v1.38 copy is at rest while the kit is driven, so their input facts are not compared.
          const held = driveOf(state, "v138") !== driveOf(state, "kit");
          capture.differences = compareValues(v138.values, kit.values, { skip: held ? ["input"] : [] });
          capture.pixels = {
            changed: diff.changed, v138Size: diff.v138Size, kitSize: diff.kitSize, v138Sha256: sha(v138.png), kitSha256: sha(kit.png),
          };
          const side = ({ png, copy, ...rest }) => { void png; void copy; return rest; };
          capture.record = { environment, v138: side(v138), kit: side(kit) };
        } catch (error) {
          capture.error = String(error.message ?? error).split("\n")[0];
        }
      }
    }
  } finally {
    await browser?.close();
    await server?.close();
    rmSync(cacheDir, { recursive: true, force: true });
  }
  const verdict = judge(captures, component.allow, stateNames);
  for (const capture of captures) {
    const { record, ...rest } = capture;
    writeFileSync(path.join(out, capture.state, profileName(capture.profile), "values.json"),
      JSON.stringify({ component: component.id, ...rest, ...record }, null, 2) + "\n");
  }
  const fontsUsed = "Hack Nerd Font and the rest of fonts/fonts.css from the repository's fonts/ (every file checked against " +
    "fonts/manifest.json), served to v1.38 at its own ./dist/theme-5.0.0-v1.38/fonts/fonts.css link and to the kit as the same stylesheet.";
  const summary = summaryMarkdown({ component, options, states: stateNames, captures, verdict, fonts: fontsUsed });
  writeFileSync(path.join(out, "summary.md"), summary);
  writeFileSync(path.join(out, "summary.json"), JSON.stringify({
    component: component.id, matrix: matrixName(options, stateNames, Object.keys(component.states)), pass: verdict.pass, problems: verdict.problems,
    captures: captures.map(({ record, ...rest }) => { void record; return rest; }),
  }, null, 2) + "\n");
  process.stdout.write(summary);
  return verdict.pass ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  run(process.argv.slice(2)).then(code => { process.exitCode = code; }, error => {
    process.stderr.write(`parity: ${error.message}\n`);
    process.exitCode = error instanceof Refusal ? 2 : 1;
  });
}

export { run };
