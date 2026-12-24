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
import { svgBoxes, svgCaptures } from "./parity-svg-aa.mjs";
import { assertVisualBrowser, assertVisualEnvironment, pixelDifference, visualClock, visualOptions, visualSystem } from "../ci/visual.mjs";
import {
  captureFacts, cardCropNote, checkOutput, chooseCropMargin, collectZeroMarginPaintSnapshot, compareBackdrops, compareValues, cropBox, cropCardEdges, CropOverflow, cropSheetRows, declaredProps, driveOf, evaluateCardPaint, evaluateSheetPaint, hasPartEdge, hasWholeTop, holderWidth, isWholeDevicePixelOrigin, judge, KIT_MOTION_CSS, kitProps,
  loadComponent, loadPreviousSummary, MARGIN, matrixName, MEASURED_STYLE_PROPERTIES, NOT_COMPARABLE_OVERFLOW, parityBrowserArgs, parseArgs, planCapture, plannedCaptures, positionInsideLimit, profileName, profiles, readReference,
  rectDeltas, Refusal, runnerClassOf, sameCardBox, scrollerContentSize, sheetCropNote, splitInputs, fixtureInputs, REFERENCE_SHA256, repoRoot, summarizeNotApplicable, summarizeRasterOnly,
  summarizeShiftCompares, summaryMarkdown, targetOf, partsOf, viewportOf, placementAfterFocus, wholePixelShift,
  resetVisualViewport,
} from "./parity-lib.mjs";

const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const V138_PAGE = "/__parity/v138/index.html";
const V138_FONTS = "/__parity/v138/dist/theme-5.0.0-v1.38/fonts/";
const KIT_FONTS = "/__parity/fonts/";
const PROPERTIES = [...MEASURED_STYLE_PROPERTIES];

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
async function measure(page, selector, parts, families, target = "root") {
  await loadPartFonts(page, selector, parts);
  return page.evaluate(({ selector, parts, properties, families, target }) => {
    const matches = document.querySelectorAll(selector);
    if (matches.length !== 1) throw new Error(`${selector} matched ${matches.length}, expected 1`);
    const root = matches[0];
    if (!root.checkVisibility({ visibilityProperty: true, opacityProperty: false })) throw new Error(`${selector} is hidden`);
    const values = {};
    // Every listed part's rect in the viewport, which both sides share once the kit root sits where v1.38's does (B6).
    const rects = {};
    const nodes = {};
    for (const [name, partSelector] of Object.entries(parts)) {
      const found = partSelector === ":scope" ? [root] : [...root.querySelectorAll(partSelector)];
      if (found.length !== 1) throw new Error(`Part ${name} (${partSelector}) matched ${found.length}, expected 1`);
      nodes[name] = found[0];
      const style = getComputedStyle(found[0]);
      const { x: left, y: top, width, height } = found[0].getBoundingClientRect();
      rects[name] = { x: left, y: top, width, height };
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
    // The input facts of the part a state drives, when that is not the root.
    const node = nodes[target];
    const driven = target === "root" ? null : {
      part: target, hover: String(node.matches(":hover")), focus: String(node === active || node.contains(active)),
      "focus-visible": String((node === active || node.contains(active)) && active.matches(":focus-visible")), active: String(node.matches(":active")),
    };
    const { x, y, width, height } = root.getBoundingClientRect();
    return { values, rects, driven, rect: { x, y, width, height }, viewport: { width: innerWidth, height: innerHeight } };
  }, { selector, parts, properties: PROPERTIES, families, target });
}

/** Whether a driven state reached its input fact, on the root or on the state's target part. */
const reachedOn = (result, how) => (result.driven ?? result.values.input)[REACHED[how]] === "true";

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

/** The middle of an element's first line of text, in the page, or null when it draws none (A213). */
function firstLineMiddle(element) {
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const range = element.ownerDocument.createRange();
  const rects = [];
  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode);
    rects.push(...[...range.getClientRects()].filter(({ width, height }) => width > 0 && height > 0));
  }
  if (!rects.length) return null;
  const [{ top, bottom }] = rects;
  const line = rects.filter(rect => { const middle = (rect.top + rect.bottom) / 2; return middle > top && middle < bottom; });
  return { x: (Math.min(...line.map(rect => rect.left)) + Math.max(...line.map(rect => rect.right))) / 2, y: (top + bottom) / 2 };
}

/**
 * Real input: a pointer move for hover, Shift+Tab then Tab for keyboard focus, a held button for pressed, on the root
 * or on the listed part the state names as its target. The mouse goes to the middle of the part's box, or with
 * hoverPoint "first-line" to the middle of its first line; that point is returned, for values.json.
 */
export async function drive(page, selector, how, partSelector = ":scope", hoverPoint) {
  const part = await page.locator(selector).evaluateHandle((root, partSelector) => {
    const found = partSelector === ":scope" ? [root] : [...root.querySelectorAll(partSelector)];
    if (found.length !== 1) throw new Error(`Drive target ${partSelector} matched ${found.length}, expected 1`);
    return found[0];
  }, partSelector);
  let point = null;
  if (how === "hover" || how === "pressed") {
    if (hoverPoint === "first-line") {
      point = await part.evaluate(firstLineMiddle);
      if (!point) throw new Error(`hoverPoint "first-line": ${partSelector} draws no line box`);
      await page.mouse.move(point.x, point.y);
    } else {
      const box = await part.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    }
    if (how === "pressed") await page.mouse.down();
  }
  if (how === "focus") {
    await part.evaluate(element => element.focus());
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
  }
  await settle(page);
  return point;
}

/**
 * Moves the v1.38 specimen to the nearest whole device pixel without touching any layout: the shift goes on its
 * nearest ancestor that is already position: relative (the States card is), as a relative offset, which moves only
 * paint and makes no new containing block or stacking context. The kit root is then placed at the same whole-pixel
 * point, so the same content cannot rasterise differently by sub-pixel position. When no such ancestor exists, or the
 * specimen does not land exactly, the shift is undone and the capture keeps the fractional point, recorded as such.
 * The exact offset is kept on the host for a second placement: Chromium serialises lengths to six significant digits,
 * and adding to 1.82812 instead of 1.828125 lands 1/64 px off.
 * `inside` names the whole position to use instead on an axis where the viewport limits the kit's card (A237).
 */
async function wholePixel(page, selector, dpr, inside = null) {
  const before = await page.evaluate(selector => {
    const { x, y } = document.querySelector(selector).getBoundingClientRect();
    return { x, y };
  }, selector);
  const { dx, dy, step } = wholePixelShift(before, dpr);
  return page.evaluate(({ selector, dx, dy, step, before, inside }) => {
    const node = document.querySelector(selector);
    const nodeStyle = getComputedStyle(node);
    // Floating top-layer popovers are position:fixed with inline top/left (not bottom-anchored sheets).
    // Snap them to an integer CSS pixel that is also a whole device pixel (max(step, 1)), because Playwright's
    // screenshot clip rounds non-integer CSS coordinates and at margin 0 a 0.5 CSS px clip captures 1 device px
    // outside the panel's top border.
    const fixedFloating = nodeStyle.position === "fixed" && (node.style.top !== "" || node.style.left !== "");
    const effectiveStep = fixedFloating ? Math.max(step, 1) : step;
    const effDx = fixedFloating ? (inside?.x?.position ?? Math.round(before.x / effectiveStep) * effectiveStep) - before.x : dx;
    const effDy = fixedFloating ? (inside?.y?.position ?? Math.round(before.y / effectiveStep) * effectiveStep) - before.y : dy;
    const result = { from: before, step: effectiveStep };
    if (!effDx && !effDy) return { ...result, to: before, whole: true, shifted: null };
    let host = fixedFloating ? node : node.parentElement;
    if (!fixedFloating) {
      while (host && getComputedStyle(host).position !== "relative") host = host.parentElement;
    }
    if (!host) return { ...result, to: before, whole: false, reason: "no relatively positioned ancestor" };
    const style = getComputedStyle(host);
    const old = { top: host.style.top, left: host.style.left };
    const size = node.getBoundingClientRect();
    let moved = null;
    if (fixedFloating) {
      // Use exact viewport rect minus margins (not getComputedStyle top/left, which Chromium truncates to 6 sig figs).
      const marginTop = parseFloat(style.marginTop) || 0;
      const marginLeft = parseFloat(style.marginLeft) || 0;
      host.style.top = `${before.y + effDy - marginTop}px`;
      host.style.left = `${before.x + effDx - marginLeft}px`;
    } else {
      const topPx = host.parityOffset?.top ?? parseFloat(style.top);
      const leftPx = host.parityOffset?.left ?? parseFloat(style.left);
      if (!Number.isFinite(topPx) || !Number.isFinite(leftPx)) {
        return { ...result, to: before, whole: false, reason: "host top/left is not numeric" };
      }
      host.style.top = `${topPx + effDy}px`;
      host.style.left = `${leftPx + effDx}px`;
      moved = { top: topPx + effDy, left: leftPx + effDx };
    }
    const after = node.getBoundingClientRect();
    const name = `${host.localName}${host.id ? `#${host.id}` : ""}${[...host.classList].map(item => `.${item}`).join("")}`;
    if (after.x !== before.x + effDx || after.y !== before.y + effDy || after.width !== size.width || after.height !== size.height) {
      Object.assign(host.style, old);
      if (host.parityOffset) {
        host.style.top = `${host.parityOffset.top}px`;
        host.style.left = `${host.parityOffset.left}px`;
      }
      return { ...result, to: before, whole: false, reason: `shifting ${name} did not land the specimen exactly` };
    }
    if (moved) host.parityOffset = moved;
    return { ...result, to: { x: after.x, y: after.y }, whole: true, shifted: { host: name, dx: effDx, dy: effDy } };
  }, { selector, dx, dy, step, before, inside });
}

/** The kit's card stopped at the viewport's limit; `inside` holds the whole positions both sides can use (A237). */
class PositionLimited extends Error {
  constructor(message, inside) {
    super(message);
    this.inside = inside;
  }
}

function crop(rect, viewport, side, margin = MARGIN, referenceSheet = null) {
  const box = cropBox(rect, viewport, margin, referenceSheet);
  // Only a v1.38 reference crop exceeding the viewport is not comparable (A32.4); if v1.38 fit and kit overflowed,
  // the kit grew past the reference and must fail.
  if (box.overflow && side === "v138") throw new CropOverflow(side, box);
  if (box.overflow || box.outOfBounds) {
    throw new Error(`The crop ${JSON.stringify(box.clip)} leaves the ${viewport.width} x ${viewport.height} viewport`);
  }
  return box.clip;
}

/** Collects the A141 zero-margin paint containment snapshot via parity-lib's shared DOM collector (a1.1). */
const inspectZeroMarginPaint = (page, selector) => page.evaluate(collectZeroMarginPaintSnapshot, selector);

/**
 * The crop is measured in the layout viewport, so an offset of the visual one is cleared first, on both sides (#597).
 * Returns the cleared offset for values.json, or null when there was none.
 */
async function clearVisualViewport(page) {
  const was = await page.evaluate(resetVisualViewport, null);
  if (was.top === 0 && was.left === 0) return null;
  await settle(page);
  return was;
}

const shot = (page, clip) => page.screenshot({ clip, animations: "disabled", caret: "hide", scale: "device" });

/**
 * An open anchored card's crop at exactly its border box. With a fractional right or bottom edge (A237) the screenshot
 * reaches past both edges and is cut at the last whole device row and column, each proved to be the card's border.
 */
async function shotCard(page, selector, rect, viewport, dpr, side) {
  const clip = crop(rect, viewport, side, 0);
  if (!hasPartEdge(rect)) return shot(page, clip);
  const borders = await page.$eval(selector, card => {
    const style = getComputedStyle(card);
    return Object.fromEntries(["right", "bottom"].map(edge => [edge, {
      width: style.getPropertyValue(`border-${edge}-width`), style: style.getPropertyValue(`border-${edge}-style`),
      color: style.getPropertyValue(`border-${edge}-color`), fill: style.backgroundColor,
    }]));
  });
  const past = {
    x: rect.x, y: rect.y,
    width: Math.min(Math.ceil(rect.width) + 2, viewport.width - rect.x), height: Math.min(Math.ceil(rect.height) + 2, viewport.height - rect.y),
  };
  return cropCardEdges(await shot(page, past), { rect, dpr, borders });
}

/**
 * A live sheet's crop. With a fractional top (A210) the screenshot starts at the screen's top and the rows above the
 * sheet are cut off, because Playwright rounds a clip's height down to a whole CSS pixel and would lose the last rows.
 */
export async function shotSheet(page, selector, clip, viewport, dpr) {
  if (hasWholeTop(clip)) return shot(page, clip);
  const border = await page.$eval(selector, sheet => {
    const { borderTopWidth: width, borderTopStyle: style, borderTopColor: color, backgroundColor: fill } = getComputedStyle(sheet);
    return { width, style, color, fill };
  });
  return cropSheetRows(await shot(page, { ...clip, y: 0, height: viewport.height }), { top: clip.y, dpr, border });
}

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
  // The largest per-channel colour delta over the changed pixels (B6); a pixel only one crop holds counts 255.
  let maxChannelDelta = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      const inA = x < a.width && y < a.height;
      const inB = x < b.width && y < b.height;
      const ia = (y * a.width + x) * 4;
      const differs = same ? changed.has(y * width + x) : !(inA && inB) || a.data.readUInt32BE(ia) !== b.data.readUInt32BE((y * b.width + x) * 4);
      if (differs) {
        count++;
        out.data.set([255, 0, 255, 255], o);
        const ib = (y * b.width + x) * 4;
        for (let channel = 0; channel < 4; channel++) {
          maxChannelDelta = Math.max(maxChannelDelta, inA && inB ? Math.abs(a.data[ia + channel] - b.data[ib + channel]) : 255);
        }
        continue;
      }
      const grey = Math.round((a.data[ia] * 0.299 + a.data[ia + 1] * 0.587 + a.data[ia + 2] * 0.114) * 0.35);
      out.data.set([grey, grey, grey, 255], o);
    }
  }
  return { changed: count, maxChannelDelta, png: PNG.sync.write(out), v138Size: `${a.width}x${a.height}`, kitSize: `${b.width}x${b.height}` };
}

async function context(browser, profile, origin, state) {
  const { browserName, headless, ...options } = visualOptions;
  void browserName; void headless;
  const result = await browser.newContext({
    ...options, deviceScaleFactor: profile.dpr, baseURL: origin,
    viewport: viewportOf(profile, state), hasTouch: profile.touch, isMobile: profile.touch,
  });
  return result;
}

// A152: measure layout separately from A29 pseudo-element paint. Run only
// after the screenshot. The reference did not change. In the kit, removing
// just the fence modifier reconstructs the pre-correction title rule.
export function proseLayout(root, side) {
  const kit = side === "kit";
  const fences = [...root.querySelectorAll(kit ? ".j3-prose-code" : ".source")];
  const read = () => {
    const origin = root.getBoundingClientRect();
    const rect = el => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return { x: x - origin.x, y: y - origin.y, width, height };
    };
    const boxes = (el, selector) => [...el.querySelectorAll(selector)].map(rect);
    const result = {
      rules: boxes(root, "h2, h3[data-rule], hr"),
      fences: fences.map(el => ({
        box: rect(el),
        bars: boxes(el, kit ? ".j3-code-bar" : ".source-bar"),
        lines: boxes(el, kit ? ".j3-code-line" : ".code-line"),
      })),
    };
    if (!result.fences.length || result.fences.some(f => !f.bars.length || !f.lines.length)) {
      throw new Error("Missing Markdown fence, header or code line in " + side);
    }
    return result;
  };
  const after = read();
  if (!kit) return { before: after, after };
  const modifier = "j3-prose-code--fence";
  const changed = fences.filter(el => el.classList.contains(modifier));
  try {
    for (const el of changed) el.classList.remove(modifier);
    return { before: read(), after };
  } finally {
    for (const el of changed) el.classList.add(modifier);
  }
}

const markdownLayout = (page, component, state, side) =>
  component.id === "j3prose" && state === component.states.markdown
    ? page.$eval(state[side], proseLayout, side) : undefined;

/**
 * A245: makes v1.38's scroll areas measure again. Their thumb is sized from scrollWidth, but v1.38 watches only the
 * viewport and the content box, so a table that widens inside them when a font arrives leaves the thumb at the old
 * length in some runs. A viewport 1 px narrower for two frames, then restored, lets v1.38's own code size it from the
 * final width. Returns every thumb's length before and after, and v1.38's formula (ScrollArea.vue rail) for the current
 * widths, which the length after must equal. The viewport and the scroll position must come back as they were.
 */
export async function remeasureScrollAreas(root, selector) {
  const views = [...root.querySelectorAll(selector)];
  if (!views.length) throw new Error(`v138Remeasure ${selector} matched nothing in the v1.38 specimen`);
  const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const geometry = view => [view.clientWidth, view.clientHeight, view.scrollWidth, view.scrollHeight, view.scrollLeft, view.scrollTop].join(" ");
  const thumbs = view => [...view.parentElement.querySelectorAll(":scope > .gutter > .thumb")].map(thumb => {
    const across = thumb.parentElement.classList.contains("across");
    return { axis: across ? "x" : "y", length: parseFloat(across ? thumb.style.width : thumb.style.height) };
  });
  const formula = (view, axis) => {
    const [size, total] = axis === "x" ? [view.clientWidth, view.scrollWidth] : [view.clientHeight, view.scrollHeight];
    const run = size - 2 * (size < 160 ? 4 : 16);
    return Math.min(run, Math.max(24, run * size / total));
  };
  const was = views.map(view => ({ geometry: geometry(view), thumbs: thumbs(view), style: view.getAttribute("style") }));
  for (const view of views) view.style.setProperty("width", `${view.getBoundingClientRect().width - 1}px`, "important");
  await frames();
  views.forEach((view, i) => was[i].style === null ? view.removeAttribute("style") : view.setAttribute("style", was[i].style));
  await frames();
  return views.flatMap((view, i) => {
    if (geometry(view) !== was[i].geometry) throw new Error(`v138Remeasure changed the scroll area from ${was[i].geometry} to ${geometry(view)}`);
    const now = thumbs(view);
    const scrolls = view.scrollWidth - view.clientWidth > 1 || view.scrollHeight - view.clientHeight > 1;
    if (now.length !== was[i].thumbs.length || (scrolls && !now.length)) throw new Error(`v138Remeasure found ${now.length} scroll thumbs, ${was[i].thumbs.length} before`);
    return now.map(({ axis, length }, n) => {
      const expected = formula(view, axis);
      // Chromium writes a style length with six significant digits.
      if (!(Math.abs(length - expected) <= expected * 1e-5)) throw new Error(`v138Remeasure left the ${axis} thumb at ${length} px, not ${expected} px`);
      return { axis, before: was[i].thumbs[n].length, after: length, formula: expected };
    });
  });
}

/**
 * A168: where a live sheet draws text, icons and lines, relative to the sheet, so changed pixels can be counted per
 * element. Structural, so v1.38 and the kit are read by the same rule whatever their class names are.
 */
export function sheetLayout(root) {
  const origin = root.getBoundingClientRect();
  const marks = [];
  const add = (kind, { x, y, width, height }) => {
    if (width > 0 && height > 0) marks.push({ kind, x: x - origin.x, y: y - origin.y, width, height });
  };
  const visit = el => {
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return;
    const box = el.getBoundingClientRect();
    if (box.width <= 1 && box.height <= 1 && style.overflowX !== "visible") return; // visually hidden text
    if (el.localName === "svg") return add("icon", box);
    const bordered = ["Top", "Right", "Bottom", "Left"].some(edge =>
      parseFloat(style[`border${edge}Width`]) > 0 && !["none", "hidden"].includes(style[`border${edge}Style`]));
    if (el === root) add("frame", box);
    else if (box.height > 0 && box.height <= 2 && box.width > 20) add("divider", box);
    else if (bordered) add(box.height > 24 ? "field" : "key", box);
    // A list's selected row is a filled box without a border: its edge is one more line (A217).
    else if (el.getAttribute("aria-selected") === "true" && style.backgroundColor !== "rgba(0, 0, 0, 0)") add("row", box);
    for (const node of el.childNodes) {
      if (node.nodeType === 1) visit(node);
      else if (node.nodeType === 3 && node.textContent.trim()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) add("text", rect);
      }
    }
  };
  visit(root);
  return marks.sort((a, b) => a.y - b.y || a.x - b.x || a.kind.localeCompare(b.kind));
}

/** Throws unless a live sheet passes A168's paint containment; a sheet has no wider crop to fall back to. */
function requireSheetPaint(snapshot, rect, side) {
  const paint = evaluateSheetPaint(snapshot, { expectedRect: rect });
  if (!paint.eligible) throw new Error(`${side} live sheet paint is not contained: ${paint.reasons.join("; ")}`);
  return { paint, backdrop: snapshot.backdrop };
}

/**
 * Opens v1.38's live trigger: a tap on touch profiles, a mouse click on the others. With pointer: "touch" (A182) the
 * others get a finger's pointerdown and a click made in the page, because Playwright's click presses the mouse, and
 * v1.38 then follows a trigger that is a link instead of opening its card.
 */
export async function openV138Trigger(trigger, open, profile) {
  if (profile.touch) await trigger.tap();
  else if (open.pointer === "touch") {
    // Vue drops an event that is not later than the handler it reaches, and the page's clock stands still.
    await trigger.page().clock.setFixedTime(visualClock + 1);
    await trigger.evaluate(element => {
      const { x, y, width, height } = element.getBoundingClientRect();
      element.dispatchEvent(new element.ownerDocument.defaultView.PointerEvent("pointerdown", {
        bubbles: true, cancelable: true, composed: true, isPrimary: true, pointerType: "touch",
        clientX: x + width / 2, clientY: y + height / 2,
      }));
      element.click();
    });
  } else await trigger.click();
}

async function captureV138(browser, { origin, reference, fonts, component, state, profile, inside = null }) {
  const ctx = await context(browser, profile, origin, state);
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
    const hash = state.v138Hash ?? component.v138.hash;
    await page.goto(`${V138_PAGE}#${hash}`);
    await page.locator(`main[data-page="${hash}"]`).waitFor({ state: "visible", timeout: 15_000 });
    await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr });
    const root = await prepare(page, profile.scale);
    let v138Selector = state.v138;
    let openedViaTrigger = false;
    if (state.v138Open) {
      const shouldOpen = state.v138Open.whenHidden === false || await page.evaluate(selector => {
        const node = document.querySelector(selector);
        return !node || !node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
      }, state.v138);
      if (shouldOpen) {
        const triggerLoc = page.locator(state.v138Open.trigger);
        const triggerCount = await triggerLoc.count();
        if (triggerCount !== 1) {
          throw new Error(`v1.38 open trigger ${state.v138Open.trigger} matched ${triggerCount}, expected 1`);
        }
        await triggerLoc.scrollIntoViewIfNeeded();
        await openV138Trigger(triggerLoc, state.v138Open, profile);
        openedViaTrigger = true;
        v138Selector = state.v138Open.selector ?? state.v138;
        await page.locator(v138Selector).waitFor({ state: "visible", timeout: 5_000 });
        await settle(page);
        if (driveOf(state, "v138") === "rest") {
          // Clear focus/hover left by clicking the live trigger so rest captures match the kit's blurred rest state.
          await page.evaluate(() => { document.activeElement?.blur?.(); });
          if (!profile.touch) await page.mouse.move(0, 0);
          // A click also shows v1.38's scrollbars for a second (its ScrollArea timer); rest starts once they are gone (A447).
          await page.waitForFunction(selector => !document.querySelector(selector)?.querySelector(".gutter.shown"), v138Selector, { timeout: 5_000 });
          await settle(page);
        }
      }
    }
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
    }, v138Selector);
    await centre();
    let placement = await wholePixel(page, v138Selector, profile.dpr, inside);
    // The width of the specimen's parent content box, which kit.width "container" gives the kit (A15), and the
    // specimen's own margin box, recorded only: it is never given to the kit (#214 review a2.1).
    const widths = component.kit.width ? await page.evaluate(selector => {
      const node = document.querySelector(selector);
      const parent = node.parentElement;
      const own = getComputedStyle(node);
      const box = getComputedStyle(parent);
      const edges = ["border-left-width", "border-right-width", "padding-left", "padding-right"].reduce((sum, key) => sum + parseFloat(box.getPropertyValue(key)), 0);
      const scrollbar = parent.offsetWidth - parent.clientWidth - parseFloat(box.borderLeftWidth) - parseFloat(box.borderRightWidth);
      return {
        container: parent.getBoundingClientRect().width - edges - Math.max(0, scrollbar),
        specimen: node.getBoundingClientRect().width + parseFloat(own.marginLeft) + parseFloat(own.marginRight),
      };
    }, v138Selector) : null;
    await loadPartFonts(page, v138Selector, partsOf(component, state));
    const copy = await page.evaluate(({ selector, parts, copy }) => {
      const root = document.querySelector(selector);
      return Object.fromEntries(Object.entries(copy).map(([name, { part, attribute, text }]) => {
        const node = parts[part] === ":scope" ? root : root.querySelector(parts[part]);
        return [name, (text ? node?.textContent : node?.getAttribute(attribute)) ?? null];
      }));
    }, { selector: v138Selector, parts: partsOf(component, state), copy: component.kit.copy ?? {} });
    const how = driveOf(state, "v138");
    const target = targetOf(state, "v138");
    const hoverPoint = await drive(page, v138Selector, how, partsOf(component, state)[target], state.hoverPoint);
    // Keyboard focus may scroll the page; bring the specimen back to the middle without moving focus. That can leave it
    // off the whole device pixel, so measure and place it again (A175).
    if (how === "focus") { await centre(); placement = placementAfterFocus(placement, await wholePixel(page, v138Selector, profile.dpr, inside)); await settle(page); }
    const visualOffset = await clearVisualViewport(page);
    const result = await measure(page, v138Selector, partsOf(component, state), fonts.families, target);
    if (state.v138Remeasure) {
      const scrollThumbs = await page.$eval(v138Selector, remeasureScrollAreas, state.v138Remeasure);
      const again = await measure(page, v138Selector, partsOf(component, state), fonts.families, target);
      if (JSON.stringify(again) !== JSON.stringify(result)) throw new Error("v138Remeasure changed a value or box of the v1.38 specimen");
      result.scrollThumbs = scrollThumbs;
    }
    if (state.svgSelectors) result.svgBoxes = await page.evaluate(svgBoxes, {
      root: v138Selector, selectors: state.svgSelectors, badge: state.badge, margin: MARGIN, dpr: profile.dpr,
    });
    if (REACHED[how] && !reachedOn(result, how)) throw new Error(`v1.38 specimen did not reach ${how} by real input${target === "root" ? "" : ` on ${target}`}`);
    // The specimen's nearest scroller that scrolls, which the kit fixture reproduces at the same place and offset.
    const scroller = await page.evaluate(selector => {
      for (let node = document.querySelector(selector).parentElement; node && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (!/(auto|scroll|overlay)/.test(style.overflowX + style.overflowY)) continue;
        if (node.scrollHeight <= node.clientHeight && node.scrollWidth <= node.clientWidth) continue;
        const { x, y } = node.getBoundingClientRect();
        return {
          x: x + node.clientLeft, y: y + node.clientTop, width: node.clientWidth, height: node.clientHeight,
          top: node.scrollTop, left: node.scrollLeft, scrollWidth: node.scrollWidth, scrollHeight: node.scrollHeight,
        };
      }
      return null;
    }, v138Selector);
    // Inspect zero-margin paint containment BEFORE requestsClean so no request failure during that await can be
    // swallowed by a subsequent CropOverflow classification (#267 a3.3, #520 a1.7).
    const zeroMarginSnap = openedViaTrigger ? await inspectZeroMarginPaint(page, v138Selector) : null;
    requestsClean("v1.38");
    let png = null;
    let png0 = null;
    let zeroMargin = null;
    let overflow4 = null;
    let outOfBounds4 = null;
    // A168: a live touch sheet is cropped at exactly its border box; its scrim is compared by value.
    const referenceSheet = openedViaTrigger && profile.touch && result.rect.y + result.rect.height === result.viewport.height
      ? result.rect : null;
    let sheet = null;
    if (referenceSheet) {
      sheet = requireSheetPaint(zeroMarginSnap, result.rect, "v1.38");
      png0 = await shotSheet(page, v138Selector, crop(result.rect, result.viewport, "v138", 0, referenceSheet), result.viewport, profile.dpr);
      sheet.layout = await page.$eval(v138Selector, sheetLayout);
    } else if (openedViaTrigger) {
      // a2.4: verify the post-input measured origin sits on the whole-device-pixel grid (not just pre-drive placement.whole).
      zeroMargin = evaluateCardPaint(zeroMarginSnap, {
        expectedRect: result.rect,
        placementWhole: placement.whole === true && isWholeDevicePixelOrigin(result.rect, profile.dpr),
      });
      const box4 = cropBox(result.rect, result.viewport, MARGIN);
      if (zeroMargin.eligible) {
        png0 = await shotCard(page, v138Selector, result.rect, result.viewport, profile.dpr, "v138");
        if (!box4.overflow && !box4.outOfBounds) png = await shot(page, box4.clip);
        else if (box4.overflow) overflow4 = box4;
        else outOfBounds4 = box4;
      } else {
        png = await shot(page, crop(result.rect, result.viewport, "v138", MARGIN));
      }
    } else {
      png = await shot(page, crop(result.rect, result.viewport, "v138", MARGIN));
    }
    requestsClean("v1.38");
    return {
      ...result, ...(hoverPoint ? { hoverPoint } : {}), ...(visualOffset ? { visualOffset } : {}), prose: await markdownLayout(page, component, state, "v138"), png, png0, openedViaTrigger, referenceSheet, ...(sheet ? { sheet } : {}), ...(zeroMargin ? { zeroMargin } : {}), overflow4, outOfBounds4,
      copy, scroller, root, placement, ...(widths ? { widths } : {}), blocked, fonts: [...served].sort(),
    };
  } finally {
    await ctx.close();
  }
}

/** Hands split props and fixture inputs to the browser page with a frozen declared-props list (#267 R1, A3). */
export async function mountFixtureInPage(page, { component, state, copy, at, scroller, width, declared }) {
  // The state's props over kit.props, then the copied values; one named slot becomes the default slot's text.
  const { slot = component.kit.slot, ...copied } = copy;
  // A fixture's own inputs travel apart from the props, so a fixture that forwards its props cannot pass one on.
  const { props, inputs } = splitInputs(kitProps(component, state, copied), fixtureInputs(component.kit.fixture));
  try {
    await page.evaluate(async ({ input, fixture, declaredProps: allowed }) => {
      Object.defineProperty(window, "__parityDeclaredProps", {
        value: Object.freeze([...allowed]),
        writable: false,
        configurable: false,
      });
      window.parityInput = input;
      await import(fixture);
    }, { input: { component: component.kit.component, props, inputs, slot, at, scroller, width }, fixture: component.kit.fixture, declaredProps: [...declared] });
  } catch (error) {
    const refusal = await page.evaluate(() => window.__parityRefusal ?? null).catch(() => null);
    const text = refusal ?? String(error.message ?? error);
    const marker = text.indexOf("PARITY_REFUSAL: ");
    if (refusal || marker >= 0) {
      const detail = refusal ?? text.slice(marker + "PARITY_REFUSAL: ".length).split("\n")[0];
      throw new Refusal(`Parity mount refused for ${component.kit.component}: ${detail}`);
    }
    throw error;
  }
}

/**
 * In the page: moves the kit holder until the kit root sits at the v1.38 root's point, and returns where it landed.
 * An open anchored card is position: fixed and stays behind when its holder moves; with follow, a resize makes it
 * place itself again before each reading of the root. KIT_MOTION_CSS moves holder and card by a 0.01 ms transition, so
 * both are read at the old place until it is finished.
 */
export function placeKitRoot({ selector, at, scroller, contentSize, follow = false }) {
  const finish = () => {
    for (const animation of document.getAnimations()) {
      if (Number.isFinite(animation.effect?.getComputedTiming().endTime ?? Infinity)) animation.finish();
    }
  };
  const reposition = () => {
    if (!follow) return;
    finish();
    window.dispatchEvent(new Event("resize"));
    finish();
  };
  const root = document.querySelector(selector);
  const holder = document.getElementById("parity-at");
  if (!root || !holder) throw new Error(`Kit ${selector} is missing`);
  const scrollerEl = document.getElementById("parity-scroller");
  const contentEl = document.getElementById("parity-content");
  if (scroller && contentSize && scrollerEl && contentEl) {
    contentEl.style.width = `${contentSize.width}px`;
    contentEl.style.height = `${contentSize.height}px`;
    scrollerEl.scrollTop = scroller.top;
    scrollerEl.scrollLeft = scroller.left;
  }
  // Correct by the measured offset from the exact numbers the fixture recorded, never from the style text,
  // which Chromium serialises to six significant digits.
  reposition();
  const now = root.getBoundingClientRect();
  if (now.x !== at.x || now.y !== at.y) {
    holder.dataset.x = String(Number(holder.dataset.x) + at.x - now.x);
    holder.dataset.y = String(Number(holder.dataset.y) + at.y - now.y);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    reposition();
  }
  const { x, y } = root.getBoundingClientRect();
  return { x, y };
}

async function captureKit(browser, {
  origin, fonts, component, state, profile, at, scroller, copy, width, breakKitBorder, declared,
  openedViaTrigger = false, referenceSheet = null, v138ZeroMargin = null, v138HasPng4 = true, v138Overflow4 = null, v138OutOfBounds4 = null, v138Viewport = null,
  v138Rect = null, v138Placement = null,
}) {
  const ctx = await context(browser, profile, origin, state);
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
    await page.addStyleTag({ content: KIT_MOTION_CSS });
    await mountFixtureInPage(page, { component, state, copy, at, scroller, width, declared });
    await page.locator('#parity[data-parity-ready="true"]').waitFor({ state: "attached", timeout: 15_000 });
    await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr });
    const root = await prepare(page, profile.scale);
    await page.evaluate(async selector => {
      await Promise.all([...(document.querySelector(selector)?.querySelectorAll("img") ?? [])].map(image => image.decode()));
    }, state.kit);
    await loadPartFonts(page, state.kit, partsOf(component, state));
    // Put the kit root exactly where the v1.38 root sits, and preserve v1.38's scrollable dimensions on #parity-content
    // even when scrollTop/scrollLeft are 0 (A59b), so both crops share the same composited scroll layer and sub-pixel phase.
    const contentSize = scroller ? scrollerContentSize(scroller) : null;
    const placed = await page.evaluate(placeKitRoot, {
      selector: state.kit, at, scroller, contentSize, follow: state.v138Open?.pointer === "touch",
    });
    if (Math.abs(placed.x - at.x) > 1e-3 || Math.abs(placed.y - at.y) > 1e-3) {
      const message = `Kit root could not be placed at ${at.x}, ${at.y} (got ${placed.x}, ${placed.y})`;
      const inside = openedViaTrigger && !referenceSheet && v138Placement?.whole ?
        positionInsideLimit({ wish: at, got: placed, natural: v138Placement.from, step: v138Placement.step }) : null;
      throw inside ? new PositionLimited(message, inside) : new Error(message);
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
    const target = targetOf(state, "kit");
    const hoverPoint = await drive(page, state.kit, how, partsOf(component, state)[target], state.hoverPoint);
    const visualOffset = await clearVisualViewport(page);
    const result = await measure(page, state.kit, partsOf(component, state), fonts.families, target);
    if (state.svgSelectors) result.svgBoxes = await page.evaluate(svgBoxes, {
      root: state.kit, selectors: state.svgSelectors, badge: state.badge, margin: MARGIN, dpr: profile.dpr,
    });
    // The kit must reach its driven state by real input too, also when the v1.38 side is a held copy (#193 a2.4).
    if (REACHED[how] && !reachedOn(result, how)) throw new Error(`Kit ${target} did not reach ${how} by real input`);
    // The holder's measured width and the reduced motion the holder reads, recorded for values.json.
    const holder = await page.evaluate(selector => {
      const root = document.querySelector(selector);
      return {
        width: document.getElementById("parity-at").getBoundingClientRect().width,
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches, transitionDuration: getComputedStyle(root).transitionDuration,
      };
    }, state.kit);
    if (result.rect.x !== placed.x || result.rect.y !== placed.y) {
      throw new Error(`Kit root moved from ${placed.x}, ${placed.y} to ${result.rect.x}, ${result.rect.y} after placement`);
    }
    const zeroMarginSnap = openedViaTrigger ? await inspectZeroMarginPaint(page, state.kit) : null;
    requestsClean("Kit");
    const sheet = referenceSheet ? requireSheetPaint(zeroMarginSnap, result.rect, "Kit") : null;
    const zeroMargin = openedViaTrigger && !sheet
      ? evaluateCardPaint(zeroMarginSnap, {
          expectedRect: result.rect,
          placementWhole: isWholeDevicePixelOrigin(result.rect, profile.dpr),
        })
      : null;
    const cropMargin = sheet ? 0 : chooseCropMargin({
      openedViaTrigger, v138ZeroMargin, kitZeroMargin: zeroMargin, sameBox: !v138Rect || sameCardBox(v138Rect, result.rect),
    });
    // Classify deferred v1.38 4 px reference overflow/out-of-bounds BEFORE attempting kit crop (#520 a1.7).
    if (cropMargin !== 0 && !v138HasPng4) {
      if (v138Overflow4) throw new CropOverflow("v138", v138Overflow4);
      throw new Error(`The crop ${JSON.stringify(v138OutOfBounds4?.clip)} leaves the ${v138Viewport?.width} x ${v138Viewport?.height} viewport`);
    }
    const png = !sheet && cropMargin === 0 ? await shotCard(page, state.kit, result.rect, result.viewport, profile.dpr, "kit") :
      await (clip => sheet ? shotSheet(page, state.kit, clip, result.viewport, profile.dpr) : shot(page, clip))(
        crop(result.rect, result.viewport, "kit", cropMargin, referenceSheet));
    if (sheet) sheet.layout = await page.$eval(state.kit, sheetLayout);
    requestsClean("Kit");
    return { ...result, ...(hoverPoint ? { hoverPoint } : {}), ...(visualOffset ? { visualOffset } : {}), prose: await markdownLayout(page, component, state, "kit"), png, cropMargin, ...(sheet ? { sheet } : {}), ...(zeroMargin ? { zeroMargin } : {}), root, holder: { ...holder, given: width }, blocked, fonts: [...served].sort() };
  } finally {
    await ctx.close();
  }
}

async function run(argv) {
  const options = parseArgs(argv);
  const out = checkOutput(options.out, { reference: options.reference });
  const reference = readReference(options.reference);
  const component = await loadComponent(options.component);
  const declared = declaredProps(component.kit.component);
  const stateNames = options.states ?? Object.keys(component.states);
  for (const name of stateNames) if (!component.states[name]) throw new Refusal(`${component.id} has no state ${name}`);
  const previous = options.previous ? loadPreviousSummary(options.previous) : null;
  const fonts = realFonts();

  const { chromium } = await import("@playwright/test");
  const { createServer } = await import("vite");
  // Vite's dependency cache goes to a directory of this run under the OS temp folder, never into the repository.
  const cacheDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-parity-vite-"));
  const origin = `http://127.0.0.1:${options.port}`;
  const captures = [];
  const artifacts = new Map();
  let environment;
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
    const browserArgs = parityBrowserArgs(component.id);
    browser = await chromium.launch({ headless: true, args: browserArgs });
    assertVisualBrowser(browser);
    const sys = visualSystem();
    const runnerClass = runnerClassOf(sys.os?.[2]);
    environment = {
      browser: browser.version(), browserArgs, ...sys, runnerClass, clock: visualClock, locale: visualOptions.locale,
      timezoneId: visualOptions.timezoneId, reducedMotion: visualOptions.reducedMotion, colorScheme: visualOptions.colorScheme,
      fonts: fonts.digest, reference: REFERENCE_SHA256,
    };
    for (const [name, profile] of plannedCaptures(component, stateNames, options)) {
      const svg = svgCaptures[`${component.id}/${name}/${profileName(profile)}`];
      const state = svg ? { ...component.states[name], svgSelectors: svg.selectors, badge: svg.badge } : component.states[name];
      const capture = planCapture(component, name, profile);
      captures.push(capture);
      if (capture.status) {
        capture.record = { environment };
        continue;
      }
      let v138 = null;
      try {
        const take = async (inside = null) => {
          v138 = await captureV138(browser, { origin, reference, fonts, component, state, profile, inside });
          for (const [axis, { position }] of Object.entries(inside ?? {})) {
            if (v138.rect[axis] !== position) throw new Error(`v1.38 did not land at ${axis} ${position} inside the limit (got ${v138.rect[axis]})`);
          }
          return captureKit(browser, {
            origin, fonts, component, state, profile, at: { x: v138.rect.x, y: v138.rect.y }, scroller: v138.scroller, copy: v138.copy,
            width: holderWidth(component, v138.widths), breakKitBorder: options.breakKitBorder, declared,
            openedViaTrigger: v138.openedViaTrigger, referenceSheet: v138.referenceSheet, v138ZeroMargin: v138.zeroMargin,
            v138HasPng4: Boolean(v138.png), v138Overflow4: v138.overflow4, v138OutOfBounds4: v138.outOfBounds4, v138Viewport: v138.viewport,
            v138Rect: v138.rect, v138Placement: v138.placement,
          });
        };
        // A237: where the viewport limits the card, both sides are taken again at the next whole position inside it.
        const kit = await take().catch(error => {
          if (!(error instanceof PositionLimited)) throw error;
          capture.clamped = error.inside;
          return take(error.inside);
        });
        if (svg && kit.cropMargin !== MARGIN) throw new Error("D-082 requires the standard crop margin");
        if (kit.cropMargin !== 0 && !v138.png) {
          if (v138.overflow4) throw new CropOverflow("v138", v138.overflow4);
          throw new Error(`The crop ${JSON.stringify(v138.outOfBounds4?.clip)} leaves the ${v138.viewport.width} x ${v138.viewport.height} viewport`);
        }
        const v138Png = kit.cropMargin === 0 ? v138.png0 : v138.png;
        const diff = diffImages(v138Png, kit.png);
        artifacts.set(capture, { v138: v138Png, kit: kit.png, diff: diff.png });
        // A held v1.38 copy is at rest while the kit is driven, so their input facts are not compared.
        const held = driveOf(state, "v138") !== driveOf(state, "kit");
        capture.differences = compareValues(v138.values, kit.values, { skip: held ? ["input"] : [] });
        if (v138.sheet) {
          const scrim = compareBackdrops(v138.sheet.backdrop, kit.sheet.backdrop);
          capture.backdrop = { v138: v138.sheet.backdrop, kit: kit.sheet.backdrop, equal: scrim.length === 0 };
          capture.differences.push(...scrim);
          const cropNote = sheetCropNote(v138.rect.y, profile.dpr);
          if (cropNote) capture.cropNote = cropNote;
        }
        if (v138.openedViaTrigger && !v138.sheet && kit.cropMargin === 0) {
          const cropNote = cardCropNote(v138.rect, profile.dpr);
          if (cropNote) capture.cropNote = cropNote;
        }
        capture.pixels = {
          changed: diff.changed, maxChannelDelta: diff.maxChannelDelta, v138Size: diff.v138Size, kitSize: diff.kitSize,
          v138Sha256: sha(v138Png), kitSha256: sha(kit.png),
          ...(kit.prose ? { proseLayout: { v138: v138.prose, kit: kit.prose } } : {}),
          ...(v138.sheet ? { sheetLayout: { v138: v138.sheet.layout, kit: kit.sheet.layout } } : {}),
        };
        if (v138.scrollThumbs) capture.scrollThumbs = v138.scrollThumbs;
        capture.facts = captureFacts(capture.differences, v138.rects, kit.rects, capture.pixels);
        capture.rectDeltas = rectDeltas(v138.rects, kit.rects);
        const side = ({ png, png0, overflow4, outOfBounds4, copy, ...rest }) => {
          void png; void png0; void overflow4; void outOfBounds4; void copy; return rest;
        };
        capture.record = { environment, cropMargin: kit.cropMargin, v138: side(v138), kit: side(kit) };
      } catch (error) {
        if (error instanceof Refusal) throw error;
        if (error instanceof CropOverflow) {
          capture.status = NOT_COMPARABLE_OVERFLOW;
          capture.notComparable = error;
          capture.record = { environment };
        } else {
          capture.error = String(error?.message ?? error).trim().split("\n")[0] || "Capture failed without a diagnostic";
          if (v138) {
            const { png, png0, overflow4, outOfBounds4, copy, ...rest } = v138;
            void png; void png0; void overflow4; void outOfBounds4; void copy;
            capture.record = { environment, v138: rest };
          }
        }
      }
    }
  } finally {
    await browser?.close();
    await server?.close();
    rmSync(cacheDir, { recursive: true, force: true });
  }
  const matrix = matrixName(options, stateNames, Object.keys(component.states), component.states);
  const verdict = judge(captures, component.allow, stateNames, {
    spec: component, images: artifacts, runnerClass: environment.runnerClass, profiles: profiles(options),
  });
  const rasterOnly = summarizeRasterOnly(captures, { componentId: component.id, browser: environment.browser, previous, states: stateNames, matrix });
  const shiftedCompares = summarizeShiftCompares(captures);
  const notApplicable = summarizeNotApplicable(captures);
  for (const capture of captures) {
    if (capture.notApplicable) continue; // Never taken, so it has no folder.
    const dir = path.join(out, capture.state, profileName(capture.profile));
    mkdirSync(dir, { recursive: true });
    const pngs = artifacts.get(capture);
    if (pngs) {
      writeFileSync(path.join(dir, "v138.png"), pngs.v138);
      writeFileSync(path.join(dir, "kit.png"), pngs.kit);
      writeFileSync(path.join(dir, "diff.png"), pngs.diff);
    }
    const { record, ...rest } = capture;
    writeFileSync(path.join(dir, "values.json"),
      JSON.stringify({ component: component.id, ...rest, ...record }, null, 2) + "\n");
  }
  const fontsUsed = "Hack Nerd Font and the rest of fonts/fonts.css from the repository's fonts/ (every file checked against " +
    "fonts/manifest.json), served to v1.38 at its own ./dist/theme-5.0.0-v1.38/fonts/fonts.css link and to the kit as the same stylesheet.";
  const summary = summaryMarkdown({
    component, options, states: stateNames, captures, verdict, fonts: fontsUsed, browser: environment.browser, previous,
    runnerClass: environment.runnerClass, kernel: environment.os?.[2],
  });
  writeFileSync(path.join(out, "summary.md"), summary);
  writeFileSync(path.join(out, "summary.json"), JSON.stringify({
    component: component.id, environment, matrix,
    pass: verdict.pass, problems: verdict.problems, rasterOnly, shiftedCompares, ...(notApplicable.count ? { notApplicable } : {}),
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
