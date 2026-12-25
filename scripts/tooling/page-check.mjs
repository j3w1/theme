#!/usr/bin/env node
// Theme 5.0 page-check harness (D2-06, #372):
// 1. Route-to-v1.38 page map inspection (--list-map).
// 2. Full-page compare (above + below fold): runs a built site page against its pinned
//    docs-site-v1.38.html #<id> under P5's rules (A48 raster-only, A55.1 localized
//    scrollLayer, A59a rectDelta, A61.1 allow data, A61.3 scrollport-clipped stitching).
// 3. A61 docs-CSS leak check: compares a single visible state-specific component specimen
//    inside its site page against its standalone @j3w1/ui harness values through P5's
//    compareValues(), extracting v1.38 fixture inputs from the component spec's own hash,
//    scrolling driven targets into view, and requiring affirmative J3DocsLayout + <main>
//    + J3Prose context for gate eligibility.
//
// A52 boundary: only Node built-ins are imported statically so malformed repo inputs
// (such as theme.json, packages/ui/package.json, exports/ui/components.json, or
// fonts/manifest.json) are caught inside the --json handler with exact file and line.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const V138_PAGE = "/__parity/v138/index.html";
const V138_FONTS = "/__parity/v138/dist/theme-5.0.0-v1.38/fonts/";
const KIT_FONTS = "/__parity/fonts/";
// A page in its own scroller is captured one screen at a time, so only memory limits it: v1.38's Components overview is
// 23,237 px high at 412. A scrolling document is one browser screenshot, which stops near 16,384 px.
const MAX_FULL_PAGE_CSS_HEIGHT = 32_000;
const MAX_DOCUMENT_CSS_HEIGHT = 16_000;

/* The components that have no packages/ui/tests/parity/<id>.mjs. A new component needs the file, not a line here. */
export const NO_PARITY_FILE = Object.freeze([
  "j3cluster", "j3grid", "j3icon", "j3kbd", "j3match", "j3provider", "j3scrollarea", "j3stack", "j3status",
  "j3tooltip", "j3virtuallist",
]);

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

const REACHED = { hover: "hover", pressed: "active", focus: "focus-visible" };

export const KIT_MOTION_CSS_INLINE =
  "@media (prefers-reduced-motion: reduce) { #parity *, #parity *::before, #parity *::after, main *, main *::before, main *::after { " +
  "transition-duration: 0.01ms !important; transition-delay: 0s !important; } }";

// Matches v1.38 docs-site App.vue heading rules plus VitePress .j3-prose/section headings (a2.4).
const LANDMARK_HEADING_SELECTOR =
  ":scope > h2, :scope > section > h2, .ds > h2, .specimen > h2, .special-guide > h2, .special-guide > .block-title > h2, .page-body > section > h2, .j3-prose h2, h2[id], section[id] > h2";

function displayPath(filePath) {
  const resolved = path.resolve(filePath);
  const rel = path.relative(REPO_ROOT, resolved);
  if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) {
    return rel.split(path.sep).join("/");
  }
  return resolved.split(path.sep).join("/");
}

/** Convert a 0-based character offset to a 1-based line number. */
function lineOfOffset(text, offset, fallbackLine = 1) {
  if (typeof offset !== "number" || offset < 0) return fallbackLine;
  return text.slice(0, offset).split("\n").length;
}

/**
 * Locate a DIRECT property key inside the JSON object whose opening `{` is at objectStartOffset
 * (after optional whitespace). Returns null immediately if the token at objectStartOffset is not
 * an object, never skips forward into a sibling object, never descends into nested objects/arrays,
 * and stops at the closing `}` of this object (a6.3, a7.2).
 * Returns `{ keyOffset, valueOffset }` or `null`.
 */
function findDirectObjectKeyEntry(text, objectStartOffset, targetKey) {
  let openIdx = Math.max(0, objectStartOffset);
  while (openIdx < text.length && /\s/.test(text[openIdx])) openIdx += 1;
  if (text[openIdx] !== "{") return null;

  let depth = 0;
  let i = openIdx;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '"') {
      const strStart = i;
      i += 1;
      let escaped = false;
      while (i < text.length) {
        const c = text[i];
        if (escaped) {
          escaped = false;
        } else if (c === "\\") {
          escaped = true;
        } else if (c === '"') {
          break;
        }
        i += 1;
      }
      const strEnd = i;
      i += 1;
      if (depth === 1) {
        let j = i;
        while (j < text.length && /\s/.test(text[j])) j += 1;
        if (text[j] === ":") {
          let parsedKey = null;
          try {
            parsedKey = JSON.parse(text.slice(strStart, strEnd + 1));
          } catch {
            parsedKey = null;
          }
          if (parsedKey === targetKey) {
            j += 1;
            while (j < text.length && /\s/.test(text[j])) j += 1;
            return { keyOffset: strStart, valueOffset: j };
          }
        }
      }
      continue;
    }
    if (ch === "{" || ch === "[") {
      depth += 1;
    } else if (ch === "}" || ch === "]") {
      depth -= 1;
      if (depth === 0) break;
    }
    i += 1;
  }
  return null;
}

/**
 * Find the 1-based line of a DIRECT property key inside the JSON object at objectStartOffset.
 * If the token at objectStartOffset is an object `{...}`, defaults missing direct keys strictly
 * to that object's opening `{` line; if it is not an object (e.g. null), returns fallbackLine
 * (or the token's own line) without scanning forward into another object (a6.3, a7.2).
 */
export function findDirectObjectKeyLine(text, objectStartOffset, targetKey, fallbackLine = null) {
  let pos = Math.max(0, objectStartOffset);
  while (pos < text.length && /\s/.test(text[pos])) pos += 1;
  if (text[pos] !== "{") {
    return fallbackLine ?? lineOfOffset(text, pos, 1);
  }
  const objectOpenLine = lineOfOffset(text, pos, 1);
  const entry = findDirectObjectKeyEntry(text, pos, targetKey);
  return entry ? lineOfOffset(text, entry.keyOffset, objectOpenLine) : objectOpenLine;
}

/** Backwards-compatible alias kept for tests; strictly scoped to the object at fromIndex (a6.3, a7.2). */
export function findJsonKeyLine(text, key, fallbackLine = 1, fromIndex = 0) {
  return findDirectObjectKeyLine(text, fromIndex, key, fallbackLine);
}

/** Find the character offset of the Nth top-level element of a JSON array whose opening `[` is at arrayStartOffset. */
function findJsonArrayItemOffsetAt(text, arrayStartOffset, targetIndex) {
  let openIdx = Math.max(0, arrayStartOffset);
  while (openIdx < text.length && /\s/.test(text[openIdx])) openIdx += 1;
  if (text[openIdx] !== "[") return -1;

  let depth = 0;
  let inString = false;
  let escaped = false;
  let currentItem = 0;
  let itemStart = -1;
  for (let i = openIdx + 1; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      if (depth === 0 && itemStart === -1) itemStart = i;
      inString = true;
      continue;
    }
    if (ch === "{" || ch === "[") {
      if (depth === 0 && itemStart === -1) itemStart = i;
      depth += 1;
      continue;
    }
    if (ch === "}" || ch === "]") {
      if (depth === 0) break;
      depth -= 1;
      continue;
    }
    if (depth === 0 && ch === ",") {
      if (currentItem === targetIndex && itemStart !== -1) {
        return itemStart;
      }
      currentItem += 1;
      itemStart = -1;
      continue;
    }
    if (depth === 0 && itemStart === -1 && !/\s/.test(ch)) {
      itemStart = i;
    }
  }
  if (currentItem === targetIndex && itemStart !== -1) {
    return itemStart;
  }
  return openIdx;
}

/** Find the character offset of the Nth top-level element of a DIRECT JSON array property of the object at objectStartOffset. */
function findJsonArrayItemOffset(text, arrayKey, targetIndex, objectStartOffset = 0) {
  const entry = findDirectObjectKeyEntry(text, objectStartOffset, arrayKey);
  if (!entry) return -1;
  return findJsonArrayItemOffsetAt(text, entry.valueOffset, targetIndex);
}

/** Find the 1-based line number of the Nth top-level element of a DIRECT JSON array property. */
export function findJsonArrayItemLine(text, arrayKey, targetIndex, objectStartOffset = 0) {
  const offset = findJsonArrayItemOffset(text, arrayKey, targetIndex, objectStartOffset);
  return lineOfOffset(text, offset, 1);
}

/**
 * Read and parse a repository JSON input while preserving its exact path and 1-based error line (a2.8, a3.5).
 */
function readRepoJsonInputWithText(relPath, { fileRefusal, jsonErrorLine }) {
  const absPath = path.join(REPO_ROOT, relPath);
  let text;
  try {
    text = readFileSync(absPath, "utf8");
  } catch (error) {
    throw fileRefusal(`Cannot read ${relPath}: ${error.message}`, relPath, 1);
  }
  try {
    return { data: JSON.parse(text), text };
  } catch (error) {
    throw fileRefusal(`Cannot parse ${relPath}: ${error.message}`, relPath, jsonErrorLine(text, error));
  }
}

function readRepoJsonInput(relPath, deps) {
  return readRepoJsonInputWithText(relPath, deps).data;
}

/**
 * Validate a parsed component contract JSON payload + text before handing it to P5 loadComponent/declaredProps (a4.3, a6.3).
 */
export function validateComponentContractData(data, text, contractRel, expectedComponentName, { fileRefusal }) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw fileRefusal(`Invalid ${contractRel}: expected a JSON object`, contractRel, 1);
  }
  const compEntry = findDirectObjectKeyEntry(text, 0, "component");
  const compLine = compEntry ? lineOfOffset(text, compEntry.keyOffset, 1) : 1;
  if (!data.component || typeof data.component !== "object" || Array.isArray(data.component)) {
    throw fileRefusal(`Invalid ${contractRel}: component must be an object`, contractRel, compLine);
  }
  const compObjOffset = compEntry ? compEntry.valueOffset : 0;
  if (
    typeof data.component.name !== "string" ||
    !data.component.name ||
    (expectedComponentName && data.component.name !== expectedComponentName)
  ) {
    throw fileRefusal(
      expectedComponentName
        ? `Invalid ${contractRel}: component.name is ${JSON.stringify(data.component.name)}, expected ${JSON.stringify(expectedComponentName)}`
        : `Invalid ${contractRel}: component.name must be a non-empty string`,
      contractRel,
      findDirectObjectKeyLine(text, compObjOffset, "name", compLine),
    );
  }
  if (
    !data.component.props ||
    typeof data.component.props !== "object" ||
    Array.isArray(data.component.props)
  ) {
    throw fileRefusal(
      `Invalid ${contractRel}: component.props must be an object`,
      contractRel,
      findDirectObjectKeyLine(text, compObjOffset, "props", compLine),
    );
  }
  return data;
}

export function validateComponentContractJson(contractRel, expectedComponentName, { fileRefusal, jsonErrorLine }) {
  const { data, text } = readRepoJsonInputWithText(contractRel, { fileRefusal, jsonErrorLine });
  return validateComponentContractData(data, text, contractRel, expectedComponentName, { fileRefusal });
}

/**
 * Validate exports/ui/components.json entries against theme.json site prefix with direct-key
 * line scoping per component object (a5.3, a6.3).
 */
export function validateComponentsExportData(componentsExport, text, expectedSitePrefix, { fileRefusal }) {
  const rel = "exports/ui/components.json";
  if (!componentsExport || typeof componentsExport !== "object" || !Array.isArray(componentsExport.components)) {
    throw fileRefusal(
      `Invalid ${rel}: components must be an array`,
      rel,
      findDirectObjectKeyLine(text, 0, "components", 1),
    );
  }
  for (let i = 0; i < componentsExport.components.length; i += 1) {
    const comp = componentsExport.components[i];
    const itemOffset = findJsonArrayItemOffset(text, "components", i, 0);
    const itemLine = lineOfOffset(text, itemOffset, 1);
    if (!comp || typeof comp !== "object" || Array.isArray(comp)) {
      throw fileRefusal(`Invalid ${rel}: components[${i}] must be an object`, rel, itemLine);
    }
    if (typeof comp.id !== "string" || !/^j3[a-z0-9]+$/.test(comp.id)) {
      throw fileRefusal(
        `Invalid ${rel}: components[${i}].id must match /^j3[a-z0-9]+$/`,
        rel,
        findDirectObjectKeyLine(text, itemOffset, "id", itemLine),
      );
    }
    if (typeof comp.name !== "string" || !comp.name) {
      throw fileRefusal(
        `Invalid ${rel}: components[${i}].name must be a non-empty string`,
        rel,
        findDirectObjectKeyLine(text, itemOffset, "name", itemLine),
      );
    }
    if (typeof comp.group !== "string" || !comp.group) {
      throw fileRefusal(
        `Invalid ${rel}: components[${i}].group must be a non-empty string`,
        rel,
        findDirectObjectKeyLine(text, itemOffset, "group", itemLine),
      );
    }
    const expectedDocsUrl = `${expectedSitePrefix}components/${comp.id}/`;
    const expectedMarkdownUrl = `${expectedSitePrefix}components/${comp.id}.md`;
    if (typeof comp.docsUrl !== "string" || comp.docsUrl !== expectedDocsUrl) {
      throw fileRefusal(
        `Invalid ${rel}: components[${i}] (${comp.name}) docsUrl ${JSON.stringify(comp.docsUrl)} does not match ${expectedDocsUrl}`,
        rel,
        findDirectObjectKeyLine(text, itemOffset, "docsUrl", itemLine),
      );
    }
    if (typeof comp.markdownUrl !== "string" || comp.markdownUrl !== expectedMarkdownUrl) {
      throw fileRefusal(
        `Invalid ${rel}: components[${i}] (${comp.name}) markdownUrl ${JSON.stringify(comp.markdownUrl)} does not match ${expectedMarkdownUrl}`,
        rel,
        findDirectObjectKeyLine(text, itemOffset, "markdownUrl", itemLine),
      );
    }
  }
  return componentsExport;
}

function realFonts(repoRoot, { fileRefusal, jsonErrorLine }) {
  const manifestInput = readRepoJsonInputWithText("fonts/manifest.json", { fileRefusal, jsonErrorLine });
  const manifest = manifestInput.data;
  if (!manifest || typeof manifest !== "object" || !Array.isArray(manifest.families)) {
    throw fileRefusal(
      "Invalid fonts/manifest.json: families must be an array",
      "fonts/manifest.json",
      findDirectObjectKeyLine(manifestInput.text, 0, "families", 1),
    );
  }
  const files = new Map();
  for (let fi = 0; fi < manifest.families.length; fi += 1) {
    const family = manifest.families[fi];
    const familyOffset = findJsonArrayItemOffset(manifestInput.text, "families", fi, 0);
    const familyLine = lineOfOffset(manifestInput.text, familyOffset, 1);
    if (!family || typeof family !== "object" || !Array.isArray(family.files)) {
      throw fileRefusal(
        `Invalid fonts/manifest.json: families[${fi}].files must be an array`,
        "fonts/manifest.json",
        findDirectObjectKeyLine(manifestInput.text, familyOffset, "files", familyLine),
      );
    }
    for (let fileIdx = 0; fileIdx < family.files.length; fileIdx += 1) {
      const file = family.files[fileIdx];
      const fileOffset = findJsonArrayItemOffset(
        manifestInput.text,
        "files",
        fileIdx,
        Math.max(0, familyOffset),
      );
      const fileLine = lineOfOffset(manifestInput.text, fileOffset, familyLine);
      if (!file || typeof file !== "object" || typeof file.path !== "string" || typeof file.sha256 !== "string") {
        throw fileRefusal(
          `Invalid fonts/manifest.json: families[${fi}].files[${fileIdx}] must define string path and sha256`,
          "fonts/manifest.json",
          fileLine,
        );
      }
      const fontRel = `fonts/${file.path}`;
      let bytes;
      try {
        bytes = readFileSync(path.join(repoRoot, "fonts", file.path));
      } catch (error) {
        throw fileRefusal(`Cannot read ${fontRel}: ${error.message}`, fontRel, 1);
      }
      if (sha(bytes) !== file.sha256) {
        throw fileRefusal(
          `${file.path} differs from fonts/manifest.json`,
          "fonts/manifest.json",
          findDirectObjectKeyLine(manifestInput.text, fileOffset, "sha256", fileLine),
        );
      }
      files.set(file.path, { bytes, type: file.format === "woff2" ? "font/woff2" : "font/ttf" });
    }
  }
  let css;
  try {
    css = readFileSync(path.join(repoRoot, "fonts/fonts.css"));
  } catch (error) {
    throw fileRefusal(`Cannot read fonts/fonts.css: ${error.message}`, "fonts/fonts.css", 1);
  }
  const cssText = css.toString("utf8");
  const urlMatches = [...cssText.matchAll(/url\("\.\/([^"]+)"\)/g)];
  if (!urlMatches.length) {
    throw fileRefusal("fonts/fonts.css declares no local font URLs", "fonts/fonts.css", 1);
  }
  for (const match of urlMatches) {
    if (!files.has(match[1])) {
      const line = cssText.slice(0, match.index ?? 0).split("\n").length;
      throw fileRefusal(
        `fonts/fonts.css names a file outside fonts/manifest.json: ${match[1]}`,
        "fonts/fonts.css",
        line,
      );
    }
  }
  const urls = urlMatches.map((m) => m[1]);
  const listing = urls.map((u) => `${u} ${sha(files.get(u).bytes)}`).join("\n");
  const families = [...new Set([...cssText.matchAll(/font-family:\s*"([^"]+)"/g)].map((m) => m[1]))];
  if (!families.length) {
    throw fileRefusal("fonts/fonts.css declares no font family", "fonts/fonts.css", 1);
  }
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

export function watchRequests(ctx, blocked) {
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

/**
 * Create a Playwright browser context within the run deadline, closing it automatically
 * if it resolves after its own race times out OR after the run aborts (a2.10, a3.3).
 */
async function openContextWithDeadline(
  browser,
  profile,
  origin,
  visualOptions,
  { remaining, withDeadline, activeContexts, isAborted },
) {
  const { browserName, headless, ...options } = visualOptions;
  void browserName;
  void headless;
  let expired = false;
  const ctxPromise = browser.newContext({
    ...options,
    deviceScaleFactor: profile.dpr,
    baseURL: origin,
    viewport: { width: profile.width, height: profile.touch ? 915 : 900 },
    hasTouch: profile.touch,
    isMobile: profile.touch,
  });
  ctxPromise.then(
    (lateCtx) => {
      if (expired || isAborted()) lateCtx.close().catch(() => {});
    },
    () => {},
  );
  try {
    const ctx = await withDeadline(ctxPromise, remaining(), "browser-new-context");
    activeContexts.add(ctx);
    return ctx;
  } catch (error) {
    expired = true;
    throw error;
  }
}

/**
 * Dispose a Playwright JSHandle/ElementHandle within a tight bounded timeout so a stuck
 * dispose never blocks context or browser cleanup (a3.3).
 */
export async function disposeHandleBounded(handle, cleanupTimeoutMs, withDeadline) {
  if (!handle) return;
  try {
    await withDeadline(handle.dispose(), Math.min(cleanupTimeoutMs, 250), "handle-dispose");
  } catch {
    // Bounded context teardown will release any remaining remote handles.
  }
}

/**
 * Close a Playwright browser context with a bounded timeout so a stuck context close
 * cannot block outer runCleanupAll (a2.10).
 */
async function closeContextBounded(ctx, { activeContexts, cleanupTimeoutMs, withDeadline, cleanupErrors }) {
  if (!ctx) return;
  activeContexts.delete(ctx);
  try {
    await withDeadline(ctx.close(), cleanupTimeoutMs, "ctx-close");
  } catch (error) {
    cleanupErrors.push({ label: "ctx-close", error: String(error?.message ?? error) });
  }
}

async function settle(page, remaining, withDeadline) {
  await withDeadline(
    page.evaluate(async () => {
      for (const animation of document.getAnimations()) {
        if (Number.isFinite(animation.effect?.getComputedTiming().endTime ?? Infinity)) animation.finish();
      }
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }),
    remaining(),
    "settle",
  );
}

/**
 * Wait until a page's height has stayed the same for a whole second. v1.38's Vue page loads a sample 650 ms after it
 * opens and then gets shorter, which left the capture heading for a scroll position that no longer existed. A page
 * that still changes after five seconds is captured but reported as not covered.
 */
export async function waitForSteadyHeight(readHeight, { quietMs = 1000, limitMs = 5000, stepMs = 100, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) } = {}) {
  let height = await readHeight();
  let quiet = 0;
  for (let waited = 0; waited < limitMs && quiet < quietMs; waited += stepMs) {
    await sleep(stepMs);
    const next = await readHeight();
    quiet = next === height ? quiet + stepMs : 0;
    height = next;
  }
  return { height, steady: quiet >= quietMs };
}

export const steadyPage = (page, rootSelector, remaining, withDeadline) =>
  waitForSteadyHeight(() =>
    withDeadline(
      page.evaluate((selector) => {
        const heights = [];
        for (let node = document.querySelector(selector); node; node = node.parentElement) heights.push(node.scrollHeight);
        return heights.join();
      }, rootSelector),
      remaining(),
      "read-page-height",
    ),
  );

/* A block of the site that is drawn only when the reader comes near has to be there before the page is measured. */
export const drawLateBlocks = (page, remaining, withDeadline) =>
  withDeadline(
    page.evaluate(async () => {
      const late = "[data-docs-late]";
      const waiting = [...document.querySelectorAll(late)];
      if (!waiting.length) return;
      const end = performance.now() + 5000;
      for (const block of waiting) {
        block.scrollIntoView();
        while (block.matches(late)) {
          if (performance.now() > end) throw new Error("A late block of the page was never drawn");
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      }
      for (let node = waiting[0]; node; node = node.parentElement) node.scrollTop = 0;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }),
    remaining(),
    "draw-late-blocks",
  );

/* A capture of a page that never settled may miss rows, so it does not count as covered. */
export function requireSteady(capture, { steady }) {
  if (capture && !steady) {
    capture.belowFoldCovered = false;
    capture.coverageError ??= "The page height still changed after five seconds";
  }
  return capture;
}

export async function prepare(page, scale, remaining, withDeadline) {
  const faces = await withDeadline(
    page.evaluate(async (textScale) => {
      const loaded = await document.fonts.load('400 16px "Hack Nerd Font"');
      await document.fonts.ready;
      if (loaded.length !== 1 || loaded[0].status !== "loaded") {
        throw new Error(`Hack Nerd Font 400 must load from exactly one face, found ${loaded.length} (${loaded.map((f) => f.status).join(", ")})`);
      }
      const failed = [...document.fonts].filter((face) => face.status === "error");
      if (failed.length) throw new Error(`Font faces failed: ${failed.map((f) => f.family).join(", ")}`);
      const root = document.documentElement;
      const base = parseFloat(getComputedStyle(root).fontSize);
      if (textScale !== 1) root.style.fontSize = `${base * textScale}px`;
      return { base, root: getComputedStyle(root).fontSize };
    }, scale),
    remaining(),
    "prepare-fonts",
  );
  await settle(page, remaining, withDeadline);
  return faces;
}

async function loadPartFonts(page, rootSelector, parts, remaining, withDeadline, { scopeSelector = null } = {}) {
  await withDeadline(
    page.evaluate(async ({ rootSelector: sel, parts: partMap, scopeSelector: scopeSel }) => {
      const scope = scopeSel ? document.querySelector(scopeSel) : document;
      const root = scope ? scope.querySelector(sel) : null;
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
    }, { rootSelector, parts, scopeSelector }),
    remaining(),
    "load-part-fonts",
  );
  await settle(page, remaining, withDeadline);
}

async function loadPartFontsOnHandle(page, rootHandle, parts, remaining, withDeadline) {
  await withDeadline(
    rootHandle.evaluate(async (root, partMap) => {
      for (const partSel of Object.values(partMap)) {
        const node = partSel === ":scope" ? root : root.querySelector(partSel);
        if (!node) continue;
        const style = getComputedStyle(node);
        const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const text = node.textContent;
        await (text ? document.fonts.load(font, text) : document.fonts.load(font));
      }
      await document.fonts.ready;
    }, parts),
    remaining(),
    "load-part-fonts-handle",
  );
  await settle(page, remaining, withDeadline);
}

/** The breadcrumb's box in CSS px and its level names, or null unless the page has exactly one (A491). Runs in the page. */
export function readBreadcrumb(selector) {
  const found = [...document.querySelectorAll(selector)].filter((node) => node.getClientRects().length);
  if (found.length !== 1) return null;
  const { x, y, width, height } = found[0].getBoundingClientRect();
  const levels = [...found[0].querySelectorAll("li")].map((level) => level.textContent.replace(/\s+/g, " ").trim());
  return { box: [x, y, width, height], levels };
}
export const V138_BREADCRUMB = ".page-head .crumb";
export const SITE_BREADCRUMB = ".docs-page-head .j3-breadcrumbs";

/** The texts our page shows where v1.38 has a version or a date: a list per place, so a missing or doubled one is seen. */
export function readReleaseTexts() {
  const texts = (selector) => [...document.querySelectorAll(selector)].map((node) => node.textContent.replace(/\s+/g, " ").trim());
  const footer = texts(".docs-footer-meta > span");
  const dated = (text) => text.startsWith("Last updated");
  return {
    "version switch": texts(".docs-version .j3-menu-trigger-label"),
    "sidebar foot": texts(".docs-side-foot"),
    "footer version": footer.filter((text) => !dated(text)),
    "footer date": footer.filter(dated),
  };
}

/**
 * Write our release texts into v1.38's loaded page before anything is measured, and take its own "v1.38" stamp out of the
 * top bar (A491). Our page is never touched. A place v1.38 does not have on this page is left out; one that it or our page
 * has more than once, or that only v1.38 has, is an error. Our page may show no date: then v1.38's goes too. Returns what
 * was written, `null` for a removed text. Runs in the page.
 */
export function writeReleaseTexts(ours) {
  const all = (selector) => [...document.querySelectorAll(selector)];
  const footer = all(".doc-footer .footer-meta > span");
  const dated = (node) => node.textContent.startsWith("Last updated");
  const places = {
    "version switch": all(".top .vchip > .j3-anchor > .btn"),
    "sidebar foot": all(".side-foot"),
    "footer version": footer.filter((node) => !dated(node)),
    "footer date": footer.filter(dated),
    "version stamp": all(".top .stamp"),
  };
  const written = [];
  for (const [place, nodes] of Object.entries(places)) {
    if (!nodes.length) continue;
    if (nodes.length > 1) throw new Error(`v1.38 has the ${place} ${nodes.length} times`);
    const texts = ours[place] ?? [];
    const removed = place === "version stamp" || (place === "footer date" && !texts.length);
    if (!removed && texts.length !== 1) throw new Error(`The page has the ${place} ${texts.length} times, v1.38 once`);
    if (removed) {
      nodes[0].remove();
    } else {
      // Only the text changes: the icon beside it stays, and a second piece of text goes.
      const walker = document.createTreeWalker(nodes[0], NodeFilter.SHOW_TEXT);
      const pieces = [];
      while (walker.nextNode()) if (walker.currentNode.data.trim()) pieces.push(walker.currentNode);
      if (!pieces.length) throw new Error(`v1.38's ${place} has no text`);
      pieces[0].data = texts[0];
      for (const piece of pieces.slice(1)) (piece.parentNode === nodes[0] ? piece : piece.parentNode).remove();
    }
    written.push({ place, text: removed ? null : texts[0] });
  }
  return written;
}

/**
 * Measure full-page landmarks (main, h1, and every visible section heading across the
 * full document including below-fold sections and guide .special-guide headings, a2.4).
 */
export async function measurePageLandmarks(page, rootSelector, families, remaining, withDeadline) {
  await loadPartFonts(page, rootSelector, { main: ":scope", h1: "h1" }, remaining, withDeadline);
  return withDeadline(
    page.evaluate(
      ({ rootSelector: sel, headingSelector, properties, families: fontFamilies }) => {
        const root = document.querySelector(sel);
        if (!root) return { found: false, values: {}, rects: {}, sectionCount: 0, sectionKeys: [] };
        // The pictures start at the top of the page, so the places are read there too: v1.38 opens its Playground scrolled down.
        for (let node = root; node; node = node.parentElement) node.scrollTop = 0;

        const recordNode = (name, node, values, rects) => {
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
        };

        const isVisibleHeading = (el) => {
          if (!el.getClientRects().length) return false;
          const st = getComputedStyle(el);
          if (st.display === "none" || st.visibility === "hidden") return false;
          if (typeof el.checkVisibility === "function") {
            return el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true });
          }
          return true;
        };

        const slugify = (text) =>
          String(text || "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");

        const values = {};
        const rects = {};
        recordNode("main", root, values, rects);
        const h1 = root.querySelector("h1");
        if (h1 && isVisibleHeading(h1)) recordNode("h1", h1, values, rects);

        // Reuse v1.38 heading rules + VitePress prose/section headings, filter hidden headings,
        // and reserve every emitted key so explicit section-name-2 never collides (a2.4, a3.6).
        const seenNodes = new Set();
        const usedKeys = new Set();
        const keyCounts = new Map();
        const sectionKeys = [];
        let idx = 0;
        for (const heading of root.querySelectorAll(headingSelector)) {
          if (seenNodes.has(heading)) continue;
          seenNodes.add(heading);
          // A heading inside a gallery sample belongs to the component, not to the page.
          if (heading.closest(".spec-live, .docs-gallery-live") || !isVisibleHeading(heading)) continue;

          const explicitHeadingId = heading.id && !/^section-\d+$/.test(heading.id) ? heading.id : "";
          const parent = heading.parentElement;
          const parentIsSection = Boolean(
            parent && parent.matches(".ds, .specimen, .page-body > section, section[id]"),
          );
          const explicitParentId =
            parentIsSection && parent.id && !/^section-\d+$/.test(parent.id) ? parent.id : "";
          const textSlug = slugify(heading.textContent);
          // v1.38 writes a component's name into some ids (sample-J3Page); the site's ids are lower case.
          const baseKey = (
            explicitHeadingId ||
            explicitParentId ||
            textSlug ||
            heading.id ||
            (parentIsSection ? parent.id : "") ||
            `section-${idx}`
          ).toLowerCase();

          let stableKey = baseKey;
          if (usedKeys.has(stableKey)) {
            let n = Math.max(2, (keyCounts.get(baseKey) ?? 1) + 1);
            while (usedKeys.has(`${baseKey}-${n}`)) n += 1;
            stableKey = `${baseKey}-${n}`;
            keyCounts.set(baseKey, n);
          } else {
            keyCounts.set(baseKey, 1);
          }
          usedKeys.add(stableKey);
          recordNode(`section:${stableKey}`, heading, values, rects);
          sectionKeys.push(stableKey);
          idx += 1;
        }

        return {
          found: true,
          values,
          rects,
          sectionCount: sectionKeys.length,
          sectionKeys,
          viewport: { width: innerWidth, height: innerHeight },
        };
      },
      { rootSelector, headingSelector: LANDMARK_HEADING_SELECTOR, properties: PROPERTIES, families },
    ),
    remaining(),
    "measure-page-landmarks",
  );
}

/**
 * Let the browser draw v1.38's whole page again, once before a view's picture. It keeps what it drew while the page still
 * loaded, and soft edges then come out in one of two forms by chance. Hidden for a moment and shown again, it draws all of
 * it anew. `visibility` keeps every box, unlike `display`. A page that comes back with another scroll place, focus or box is
 * refused (A538). The wait lets a scrollbar's thumb hide again: that takes 1 s, also after the page has opened.
 * Our page is not redrawn: its picture does not depend on it, and Chromium drops the row colours of our tables.
 */
async function redraw(page, rootSelector, remaining, withDeadline) {
  await withDeadline(
    page.evaluate(async (selector) => {
      const root = document.documentElement;
      const drawn = async () => {
        // v1.38's scrollbars have a transition on visibility.
        for (const animation of document.getAnimations()) {
          if (Number.isFinite(animation.effect?.getComputedTiming().endTime ?? Infinity)) animation.finish();
        }
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      };
      const focused = document.activeElement;
      const all = [...document.querySelectorAll("*")];
      const content = [...document.querySelectorAll(`${selector}, :is(${selector}) *`)].filter((el) => el instanceof HTMLElement);
      const read = () => ({
        scroll: all.map((el) => `${el.scrollLeft} ${el.scrollTop}`),
        box: content.map((el) => `${el.offsetLeft} ${el.offsetTop} ${el.offsetWidth} ${el.offsetHeight}`),
      });
      const before = read();
      root.style.setProperty("visibility", "hidden", "important");
      await drawn();
      root.style.removeProperty("visibility");
      await drawn();
      // A hidden element cannot keep the focus.
      if (document.activeElement !== focused) {
        focused?.focus({ preventScroll: true });
        await drawn();
      }
      const after = read();
      const changed = Object.keys(before).filter((key) => before[key].some((value, n) => value !== after[key][n]));
      if (document.activeElement !== focused) changed.push("focus");
      if (changed.length) throw new Error(`The page changed while it was drawn anew: ${changed.join(", ")}`);
      await new Promise((resolve) => setTimeout(resolve, 1300));
    }, rootSelector),
    remaining(),
    "redraw",
  );
}

/**
 * Capture full scrollable page content (above + below fold) cleanly:
 * - Document scroller: fullPage screenshot when untruncated; fails coverage if truncated.
 * - Inner scroll container (e.g. v1.38 J3ScrollArea .main or final J3DocsLayout):
 *   captures Tile 0 as the full viewport (fixed chrome ONCE + top of scrollport) and
 *   Tiles 1..N clipped strictly to the scrollport rect, stitched in scrollport coordinates
 *   with overlap cropTop so fixed chrome is NEVER pasted over body pixels and height equals
 *   exact scrollport top + scrollHeight (a2.3). Also reports exact scrollLayerRect in device
 *   pixels for localized A55.1 checking (a2.2) and fails belowFoldCovered on any truncation
 *   or scroll gap.
 */
export async function captureFullScrollablePng(page, { rootSelector, dpr, remaining, withDeadline, stitchVerticalPngs, PNG, drawAnew = false }) {
  const scrollInfo = await withDeadline(
    page.evaluate(({ rootSelector: sel, maxCssHeight }) => {
      const root = document.querySelector(sel);
      let scroller = null;
      for (let node = root?.parentElement; node && node !== document.body; node = node.parentElement) {
        const st = getComputedStyle(node);
        if (/(auto|scroll|overlay)/.test(st.overflowY) && node.scrollHeight > node.clientHeight) {
          scroller = node;
          break;
        }
      }
      if (!scroller) scroller = document.scrollingElement || document.documentElement;
      const isDocument =
        scroller === document.scrollingElement ||
        scroller === document.documentElement ||
        scroller === document.body;

      const rawRect = isDocument
        ? { x: 0, y: 0, width: innerWidth, height: innerHeight }
        : scroller.getBoundingClientRect();
      const padX = isDocument ? 0 : rawRect.x + scroller.clientLeft;
      const padY = isDocument ? 0 : rawRect.y + scroller.clientTop;
      const padW = isDocument ? innerWidth : scroller.clientWidth;
      const padH = isDocument ? innerHeight : scroller.clientHeight;
      const clipX = Math.max(0, Math.round(padX));
      const clipY = Math.max(0, Math.round(padY));
      const clipWidth = Math.max(1, Math.min(innerWidth - clipX, Math.round(padW)));
      const clipHeight = Math.max(1, Math.min(innerHeight - clipY, Math.round(padH)));
      const clientHeight = clipHeight;
      const rawScrollHeight = Math.max(clientHeight, scroller.scrollHeight);
      const clampedHeight = Math.min(rawScrollHeight, maxCssHeight);

      // Parse body background color for filling non-scrolling side rails below viewport fold.
      const bg = getComputedStyle(document.body).backgroundColor || "rgb(0, 0, 0)";
      const rgbaMatch = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/.exec(bg);
      const fillRgba = rgbaMatch
        ? [
            Number(rgbaMatch[1]),
            Number(rgbaMatch[2]),
            Number(rgbaMatch[3]),
            rgbaMatch[4] === undefined ? 255 : Math.round(Number(rgbaMatch[4]) * 255),
          ]
        : [0, 0, 0, 255];

      return {
        isDocument,
        viewportWidth: innerWidth,
        viewportHeight: innerHeight,
        clipX,
        clipY,
        clipWidth,
        clipHeight,
        clientHeight,
        scrollHeight: rawScrollHeight,
        clampedHeight,
        truncated: rawScrollHeight > maxCssHeight,
        fillRgba,
      };
    }, { rootSelector, maxCssHeight: MAX_FULL_PAGE_CSS_HEIGHT }),
    remaining(),
    "measure-scroll-height",
  );

  if (drawAnew) await redraw(page, rootSelector, remaining, withDeadline);

  // If everything strictly fits in one viewport and is not truncated, take one clean screenshot (a4.1).
  if (scrollInfo.clampedHeight <= scrollInfo.clientHeight && !scrollInfo.truncated) {
    const png = await withDeadline(
      page.screenshot({ animations: "disabled", caret: "hide", scale: "device" }),
      remaining(),
      "screenshot-single",
    );
    return {
      png,
      fullHeight: scrollInfo.scrollHeight,
      tilesCaptured: 1,
      belowFoldCovered: true,
      coverageError: null,
      truncated: false,
      scrollLayerRect: null,
    };
  }

  // Document-level scrolling: Playwright's fullPage screenshot captures exact full content;
  // if truncated above MAX_DOCUMENT_CSS_HEIGHT, report coverage failure cleanly (a2.3).
  if (scrollInfo.isDocument) {
    if (scrollInfo.scrollHeight > MAX_DOCUMENT_CSS_HEIGHT) {
      const png = await withDeadline(
        page.screenshot({ animations: "disabled", caret: "hide", scale: "device" }),
        remaining(),
        "screenshot-truncated-doc",
      );
      return {
        png,
        fullHeight: scrollInfo.scrollHeight,
        tilesCaptured: 1,
        belowFoldCovered: false,
        coverageError: `Document scrollHeight ${scrollInfo.scrollHeight}px exceeds capture limit ${MAX_DOCUMENT_CSS_HEIGHT}px`,
        truncated: true,
        scrollLayerRect: null,
      };
    }
    const png = await withDeadline(
      page.screenshot({ fullPage: true, animations: "disabled", caret: "hide", scale: "device" }),
      remaining(),
      "screenshot-fullpage",
    );
    return {
      png,
      fullHeight: scrollInfo.scrollHeight,
      tilesCaptured: 1,
      belowFoldCovered: true,
      coverageError: null,
      truncated: false,
      scrollLayerRect: null,
    };
  }

  // Inner scroll container: Tile 0 is full viewport (fixed chrome ONCE + top of scrollport);
  // Tiles 1..N are clipped strictly to the scrollport rect so fixed chrome never repeats
  // over scrolled body pixels (a2.3). Measure actual scrollTop AFTER settle and require
  // continuous decoded device-pixel coverage with zero gaps through the final row (a3.1).
  const setInnerScroll = async (targetY, label) =>
    withDeadline(
      page.evaluate(({ rootSelector: sel, y }) => {
        const root = document.querySelector(sel);
        for (let node = root?.parentElement; node && node !== document.body; node = node.parentElement) {
          const st = getComputedStyle(node);
          if (/(auto|scroll|overlay)/.test(st.overflowY) && node.scrollHeight > node.clientHeight) {
            node.scrollTop = y;
            return node.scrollTop;
          }
        }
        return 0;
      }, { rootSelector, y: targetY }),
      remaining(),
      label,
    );

  const readInnerScroll = async (label) =>
    withDeadline(
      page.evaluate((sel) => {
        const root = document.querySelector(sel);
        for (let node = root?.parentElement; node && node !== document.body; node = node.parentElement) {
          const st = getComputedStyle(node);
          if (/(auto|scroll|overlay)/.test(st.overflowY) && node.scrollHeight > node.clientHeight) {
            return node.scrollTop;
          }
        }
        return 0;
      }, rootSelector),
      remaining(),
      label,
    );

  const tiles = [];
  await setInnerScroll(0, "scroll-tile-0");
  await settle(page, remaining, withDeadline);
  const actualStartScroll = await readInnerScroll("read-scroll-tile-0");
  const firstPng = await withDeadline(
    page.screenshot({ animations: "disabled", caret: "hide", scale: "device" }),
    remaining(),
    "screenshot-tile-0",
  );
  const firstImg = PNG.sync.read(firstPng);
  // Capture Tile 0's actual clipped scrollport raster so observedClipDev and coveredRowsDevice
  // are measured directly from the decoded scrollport PNG rather than guessed from CSS rounding (a6.1).
  const tile0ClipPng = await withDeadline(
    page.screenshot({
      clip: {
        x: scrollInfo.clipX,
        y: scrollInfo.clipY,
        width: scrollInfo.clipWidth,
        height: scrollInfo.clipHeight,
      },
      animations: "disabled",
      caret: "hide",
      scale: "device",
    }),
    remaining(),
    "screenshot-tile-0-clip",
  );
  const tile0ClipImg = PNG.sync.read(tile0ClipPng);

  // Common device-edge coordinate system for observed coverage, expected extent, canvas
  // height, and scroll-layer bounds across all integer and fractional DPRs (a4.1, a5.1, a6.1).
  const tileStepCss = scrollInfo.clipHeight;
  const viewportWidthDev = firstImg.width;
  const viewportHeightDev = firstImg.height;
  const clipXDev = Math.round(scrollInfo.clipX * dpr);
  const clipYDev = Math.round(scrollInfo.clipY * dpr);
  const clipWidthDev = tile0ClipImg.width;
  const maxClampedScrollCss = Math.max(0, scrollInfo.clampedHeight - tileStepCss);
  const maxFullScrollCss = Math.max(0, scrollInfo.scrollHeight - tileStepCss);
  let observedClipDev = tile0ClipImg.height;
  const expectedTargetExtent = () => Math.round(maxClampedScrollCss * dpr) + observedClipDev;
  const expectedFullExtent = () => Math.round(maxFullScrollCss * dpr) + observedClipDev;

  tiles.push({ png: firstPng, offsetX: 0, offsetY: 0, cropTop: 0 });
  tiles.push({ png: tile0ClipPng, offsetX: clipXDev, offsetY: clipYDev, cropTop: 0 });

  let prevActualScroll = actualStartScroll;
  let scrollGap = actualStartScroll > 0;
  let gapReason = scrollGap
    ? `Inner scroll container did not reset to 0 before tile 0 (scrollTop=${actualStartScroll}px)`
    : null;
  let coveredRowsDevice = Math.min(expectedTargetExtent(), observedClipDev);

  const maxSteps = Math.ceil(scrollInfo.clampedHeight / Math.max(1, tileStepCss)) + 4;
  let stepIdx = 1;
  while (!scrollGap && coveredRowsDevice < expectedTargetExtent() && stepIdx <= maxSteps) {
    // 2 px of overlap: a browser can land 1 px past the place asked for. cropTop cuts the overlap off again.
    const nextCssTarget = Math.max(0, Math.floor(coveredRowsDevice / dpr) - 2);
    const targetScroll = Math.min(nextCssTarget, maxClampedScrollCss);
    await setInnerScroll(targetScroll, `scroll-tile-${stepIdx}`);
    await settle(page, remaining, withDeadline);
    const actualScroll = await readInnerScroll(`read-scroll-tile-${stepIdx}`);

    if (actualScroll <= prevActualScroll) {
      scrollGap = true;
      gapReason = `Inner scroll container stalled at scrollTop=${actualScroll}px (target ${targetScroll}px, scrollHeight ${scrollInfo.scrollHeight}px)`;
      break;
    }

    const tileStartDev = Math.round(actualScroll * dpr);
    if (tileStartDev > coveredRowsDevice) {
      scrollGap = true;
      gapReason = `Inner scroll capture skipped ${tileStartDev - coveredRowsDevice} device rows at scrollTop=${actualScroll}px (covered ${coveredRowsDevice} device rows)`;
      break;
    }

    const tilePng = await withDeadline(
      page.screenshot({
        clip: {
          x: scrollInfo.clipX,
          y: scrollInfo.clipY,
          width: scrollInfo.clipWidth,
          height: scrollInfo.clipHeight,
        },
        animations: "disabled",
        caret: "hide",
        scale: "device",
      }),
      remaining(),
      `screenshot-tile-${stepIdx}`,
    );
    const tileImg = PNG.sync.read(tilePng);
    observedClipDev = tileImg.height;

    const cropTop = coveredRowsDevice - tileStartDev;
    const newRows = Math.max(0, tileImg.height - cropTop);
    if (newRows <= 0) {
      scrollGap = true;
      gapReason = `Inner scroll tile ${stepIdx} added 0 new device rows at scrollTop=${actualScroll}px (tileHeight=${tileImg.height}, cropTop=${cropTop})`;
      break;
    }

    tiles.push({
      png: tilePng,
      offsetX: clipXDev,
      offsetY: clipYDev + coveredRowsDevice,
      cropTop,
    });

    prevActualScroll = actualScroll;
    coveredRowsDevice = Math.min(expectedTargetExtent(), coveredRowsDevice + newRows);
    stepIdx += 1;
  }

  // Restore scrollTop to 0 after capture.
  await setInnerScroll(0, "restore-scroll");
  await settle(page, remaining, withDeadline);

  const targetScrollDeviceHeight = expectedTargetExtent();
  const fullScrollDeviceHeight = expectedFullExtent();
  const outputDeviceHeight = Math.max(viewportHeightDev, clipYDev + targetScrollDeviceHeight);
  const reachedEnd = coveredRowsDevice >= fullScrollDeviceHeight;
  const belowFoldCovered = !scrollInfo.truncated && !scrollGap && reachedEnd;
  let coverageError = null;
  if (scrollInfo.truncated) {
    coverageError = `Inner scrollHeight ${scrollInfo.scrollHeight}px exceeds capture limit ${MAX_FULL_PAGE_CSS_HEIGHT}px`;
  } else if (scrollGap) {
    coverageError = gapReason;
  } else if (!reachedEnd) {
    coverageError = `Inner scroll capture covered ${coveredRowsDevice} of ${fullScrollDeviceHeight} device rows`;
  }

  const stitched = stitchVerticalPngs(tiles, outputDeviceHeight, {
    width: viewportWidthDev,
    fillRgba: scrollInfo.fillRgba,
  });

  const scrollLayerRect = {
    x: clipXDev,
    y: clipYDev,
    width: clipWidthDev,
    height: targetScrollDeviceHeight,
  };

  return {
    png: stitched,
    fullHeight: scrollInfo.scrollHeight,
    tilesCaptured: tiles.length,
    belowFoldCovered,
    coverageError,
    truncated: scrollInfo.truncated,
    scrollLayerRect,
  };
}

/**
 * Build candidate CSS selectors for locating the exact state-specific component specimen
 * inside <main>. Never falls back to an unmarked generic component marker (a2.5, a3.2).
 */
export function buildLeakSpecimenSelectors(componentSpec, leakStateName, leakState, explicitSelector) {
  if (explicitSelector) return [explicitSelector];
  const compName = componentSpec.kit.component;
  const candidates = [`[data-j3-component="${compName}"][data-j3-state="${leakStateName}"]`];
  const stateList = Object.values(componentSpec.states ?? {});
  const isUniqueKitSelector =
    Boolean(leakState?.kit) &&
    leakState.kit !== "#parity" &&
    stateList.filter((st) => st?.kit === leakState.kit).length === 1;
  if (isUniqueKitSelector && !candidates.includes(leakState.kit)) {
    candidates.push(leakState.kit);
  }
  return candidates;
}

/**
 * Resolve EXACTLY ONE visible specimen inside scopeSelector (or document), returning an
 * ElementHandle so driving and computed-style measurement operate on the exact same node (a2.5).
 */
async function resolveUniqueVisibleSpecimen(page, candidates, remaining, withDeadline, { scopeSelector = null } = {}) {
  const probe = await withDeadline(
    page.evaluate(
      ({ selectors, scopeSel }) => {
        const scope = scopeSel ? document.querySelector(scopeSel) : document;
        if (!scope) return { found: false, ambiguous: false, matchedCount: 0, selector: selectors[0] };
        const isVisible = (el) => {
          if (!el.getClientRects().length) return false;
          const st = getComputedStyle(el);
          if (st.display === "none" || st.visibility === "hidden") return false;
          if (typeof el.checkVisibility === "function") {
            return el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true });
          }
          return true;
        };
        for (const sel of selectors) {
          let matches;
          try {
            matches = [...scope.querySelectorAll(sel)].filter(isVisible);
          } catch {
            continue;
          }
          if (matches.length === 1) {
            return { found: true, ambiguous: false, matchedCount: 1, selector: sel };
          }
          if (matches.length > 1) {
            return { found: false, ambiguous: true, matchedCount: matches.length, selector: sel };
          }
        }
        return { found: false, ambiguous: false, matchedCount: 0, selector: selectors[0] };
      },
      { selectors: candidates, scopeSel: scopeSelector },
    ),
    remaining(),
    "resolve-unique-specimen",
  );
  if (!probe.found) return { ...probe, handle: null };

  const jsHandle = await withDeadline(
    page.evaluateHandle(
      ({ sel, scopeSel }) => {
        const scope = scopeSel ? document.querySelector(scopeSel) : document;
        const isVisible = (el) => {
          if (!el.getClientRects().length) return false;
          const st = getComputedStyle(el);
          if (st.display === "none" || st.visibility === "hidden") return false;
          if (typeof el.checkVisibility === "function") {
            return el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true });
          }
          return true;
        };
        const matches = scope ? [...scope.querySelectorAll(sel)].filter(isVisible) : [];
        if (matches.length !== 1) {
          throw new Error(`Expected 1 visible specimen for ${sel}, found ${matches.length}`);
        }
        return matches[0];
      },
      { sel: probe.selector, scopeSel: scopeSelector },
    ),
    remaining(),
    "acquire-specimen-handle",
  );
  const handle = jsHandle.asElement();
  if (!handle) {
    await disposeHandleBounded(jsHandle, 250, withDeadline);
    throw new Error(`Resolved specimen for ${probe.selector} is not a DOM element`);
  }
  return { ...probe, handle };
}

/**
 * Drive interaction state on the exact resolved specimen ElementHandle, scrolling the target
 * into the viewport before computing bounding-box coordinates or sending input (a2.5, a3.3).
 */
async function driveSpecimenHandle(page, rootHandle, how, partSelector, remaining, withDeadline, { cleanupTimeoutMs = 250 } = {}) {
  if (!how || how === "rest") return;
  const partJsHandle = await withDeadline(
    rootHandle.evaluateHandle((root, partSel) => {
      const found = partSel === ":scope" ? [root] : [...root.querySelectorAll(partSel)];
      if (found.length !== 1) throw new Error(`Drive target ${partSel} matched ${found.length}, expected 1`);
      return found[0];
    }, partSelector),
    remaining(),
    `locate-drive-${how}`,
  );
  const part = partJsHandle.asElement();
  if (!part) {
    await disposeHandleBounded(partJsHandle, cleanupTimeoutMs, withDeadline);
    throw new Error(`Drive target ${partSelector} is not a DOM element`);
  }
  try {
    // Scroll target into view before measuring boundingBox or dispatching pointer/keyboard input (a2.5).
    await withDeadline(
      part.evaluate((el) => el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" })),
      remaining(),
      `scroll-into-view-${how}`,
    );
    await settle(page, remaining, withDeadline);

    const center = async () => {
      const box = await withDeadline(part.boundingBox(), remaining(), `bbox-${how}`);
      if (!box || box.width <= 0 || box.height <= 0) {
        throw new Error(`Drive target ${partSelector} has no visible bounding box after scrollIntoView`);
      }
      const vp = page.viewportSize();
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      if (vp && (cx < 0 || cx > vp.width || cy < 0 || cy > vp.height)) {
        throw new Error(`Drive target ${partSelector} center (${cx.toFixed(1)}, ${cy.toFixed(1)}) is outside viewport ${vp.width}x${vp.height}`);
      }
      return [cx, cy];
    };

    if (how === "hover") {
      const [cx, cy] = await center();
      await withDeadline(page.mouse.move(cx, cy), remaining(), "mouse-hover");
    } else if (how === "pressed") {
      const [cx, cy] = await center();
      await withDeadline(page.mouse.move(cx, cy), remaining(), "mouse-move-press");
      await withDeadline(page.mouse.down(), remaining(), "mouse-down");
    } else if (how === "focus") {
      await withDeadline(part.evaluate((el) => el.focus()), remaining(), "focus-el-initial");
      await withDeadline(page.keyboard.press("Shift+Tab"), remaining(), "shift-tab");
      await withDeadline(page.keyboard.press("Tab"), remaining(), "tab");
      const focusedNow = await withDeadline(
        part.evaluate((el) => document.activeElement === el || el.contains(document.activeElement)),
        remaining(),
        "check-focus",
      );
      if (!focusedNow) {
        await withDeadline(part.evaluate((el) => el.focus()), remaining(), "focus-el-keyboard");
      }
    }
    await settle(page, remaining, withDeadline);
  } finally {
    await disposeHandleBounded(partJsHandle, cleanupTimeoutMs, withDeadline);
  }
}

/**
 * Measure computed styles and affirmative A61/A62 chrome context on the exact resolved
 * specimen ElementHandle (a2.5).
 */
async function measureSpecimenHandle(page, rootHandle, parts, families, targetPart, remaining, withDeadline) {
  await loadPartFontsOnHandle(page, rootHandle, parts, remaining, withDeadline);
  return withDeadline(
    rootHandle.evaluate(
      (root, { parts: partMap, properties, families: fontFamilies, target }) => {
        const values = {};
        const rects = {};
        const nodes = {};
        for (const [name, partSel] of Object.entries(partMap)) {
          const found = partSel === ":scope" ? [root] : [...root.querySelectorAll(partSel)];
          if (found.length !== 1) {
            throw new Error(`Part ${name} (${partSel}) matched ${found.length}, expected 1`);
          }
          nodes[name] = found[0];
          const style = getComputedStyle(found[0]);
          const { x, y, width, height } = found[0].getBoundingClientRect();
          rects[name] = { x, y, width, height };
          values[name] = {
            width,
            height,
            ...Object.fromEntries(properties.map((p) => [p, style.getPropertyValue(p)])),
          };
          const first = style.fontFamily.split(",")[0].trim().replace(/^(["'])(.*)\1$/, "$2");
          values[name]["font-face"] = fontFamilies.includes(first) ? first : `system font (${first})`;
        }

        const active = document.activeElement;
        const focused = active === root || root.contains(active);
        values.input = {
          hover: String(root.matches(":hover")),
          focus: String(focused),
          "focus-visible": String(focused && Boolean(active?.matches?.(":focus-visible"))),
          active: String(root.matches(":active")),
        };
        const node = nodes[target];
        const driven =
          target === "root" || !node
            ? null
            : {
                part: target,
                hover: String(node.matches(":hover")),
                focus: String(node === active || node.contains(active)),
                "focus-visible": String(
                  (node === active || node.contains(active)) && Boolean(active?.matches?.(":focus-visible")),
                ),
                active: String(node.matches(":active")),
              };

        // Affirmative A61/A62 chrome context check on the specimen itself.
        const inPlaceholder = Boolean(
          document.querySelector(".j3-docs-placeholder, .j3-placeholder-main, [data-docs-chrome='placeholder']") ||
            [...document.styleSheets].some((s) => (s.href || "").includes("placeholder")),
        );
        const inDocsLayout = !inPlaceholder && Boolean(root.closest(".j3-docs-layout, [data-j3-docs-layout]"));
        const inMain = Boolean(root.closest("main, #main"));
        const inProse = Boolean(root.closest(".j3-prose, [data-j3-prose]"));
        const chromeMode = inPlaceholder ? "placeholder" : inDocsLayout ? "docs-chrome" : "unknown";

        return {
          found: true,
          values,
          rects,
          driven,
          context: { chromeMode, inDocsLayout, inMain, inProse },
        };
      },
      { parts, properties: PROPERTIES, families, target: targetPart },
    ),
    remaining(),
    "measure-specimen-handle",
  );
}

const reachedOn = (result, how) => (result.driven ?? result.values.input)?.[REACHED[how]] === "true";

/**
 * Diff two PNG buffers in a single decode and O(1) extra memory, localizing changed pixels
 * relative to scrollLayerRegion (a2.2, a3.7).
 */
export function diffImages(v138Png, sitePng, { PNG, scrollLayerRegion = null }) {
  const a = PNG.sync.read(v138Png);
  const b = PNG.sync.read(sitePng);
  const width = Math.max(a.width, b.width);
  const height = Math.max(a.height, b.height);
  const out = new PNG({ width, height });

  const hasRegion = Boolean(scrollLayerRegion && scrollLayerRegion.width > 0 && scrollLayerRegion.height > 0);
  const rx0 = hasRegion ? Math.floor(scrollLayerRegion.x) : 0;
  const ry0 = hasRegion ? Math.floor(scrollLayerRegion.y) : 0;
  const rx1 = hasRegion ? Math.ceil(scrollLayerRegion.x + scrollLayerRegion.width) : 0;
  const ry1 = hasRegion ? Math.ceil(scrollLayerRegion.y + scrollLayerRegion.height) : 0;

  let count = 0;
  let changedInsideScrollLayer = 0;
  let changedOutsideScrollLayer = 0;
  let maxChannelDelta = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * 4;
      const inA = x < a.width && y < a.height;
      const inB = x < b.width && y < b.height;
      const ia = (y * a.width + x) * 4;
      const ib = (y * b.width + x) * 4;
      const differs = !(inA && inB) || a.data.readUInt32BE(ia) !== b.data.readUInt32BE(ib);
      if (differs) {
        count += 1;
        if (hasRegion && x >= rx0 && x < rx1 && y >= ry0 && y < ry1) {
          changedInsideScrollLayer += 1;
        } else {
          changedOutsideScrollLayer += 1;
        }
        out.data.set([255, 0, 255, 255], o);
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
    changedInsideScrollLayer,
    changedOutsideScrollLayer,
    maxChannelDelta,
    png: PNG.sync.write(out),
    v138Size: `${a.width}x${a.height}`,
    kitSize: `${b.width}x${b.height}`,
  };
}

/** The first v1.38 value a fixture needs and did not get. An enabled control has no `disabled` attribute, so null is its value. */
export function missingCopyInput(copySpec, copy) {
  for (const [name, { attribute, text }] of Object.entries(copySpec ?? {})) {
    if ((copy[name] ?? null) !== null || (!text && attribute === "disabled")) continue;
    return `kit.copy.${name} produced null (${text ? "textContent" : `attribute ${attribute}`})`;
  }
  return null;
}

/**
 * Extract and strictly validate kit.copy and kit.width values from a loaded v1.38 page (a2.6).
 */
async function extractV138InputsFromPage(page, extractSpec, v138Hash, remaining, withDeadline) {
  const extracted = await withDeadline(
    page.evaluate(
      ({ selector, parts, copySpec, wantWidth, hash }) => {
        const root = document.querySelector(selector);
        if (!root) {
          return {
            ok: false,
            error: `v1.38 selector ${JSON.stringify(selector)} not found on #${hash}`,
            copy: {},
            containerWidth: null,
          };
        }
        const copy = {};
        for (const [name, { part, attribute, text }] of Object.entries(copySpec ?? {})) {
          const partSel = parts[part];
          if (!partSel) {
            return {
              ok: false,
              error: `kit.copy.${name} references unknown part ${JSON.stringify(part)}`,
              copy: {},
              containerWidth: null,
            };
          }
          const node = partSel === ":scope" ? root : root.querySelector(partSel);
          if (!node) {
            return {
              ok: false,
              error: `kit.copy.${name} part ${part} (${partSel}) not found under ${selector} on #${hash}`,
              copy: {},
              containerWidth: null,
            };
          }
          const val = (text ? node.textContent : node.getAttribute(attribute)) ?? null;
          copy[name] = val;
        }
        let containerWidth = null;
        if (wantWidth) {
          const parent = root.parentElement;
          if (!parent) {
            return {
              ok: false,
              error: `kit.width requested but ${selector} has no parentElement on #${hash}`,
              copy,
              containerWidth: null,
            };
          }
          const box = getComputedStyle(parent);
          const edges = ["border-left-width", "border-right-width", "padding-left", "padding-right"].reduce(
            (sum, key) => sum + parseFloat(box.getPropertyValue(key)),
            0,
          );
          const scrollbar =
            parent.offsetWidth - parent.clientWidth - parseFloat(box.borderLeftWidth) - parseFloat(box.borderRightWidth);
          containerWidth = parent.getBoundingClientRect().width - edges - Math.max(0, scrollbar);
          if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
            return {
              ok: false,
              error: `kit.width computed invalid container width (${containerWidth}) on #${hash}`,
              copy,
              containerWidth: null,
            };
          }
        }
        return { ok: true, error: null, copy, containerWidth };
      },
      {
        selector: extractSpec.v138Selector,
        parts: extractSpec.parts,
        copySpec: extractSpec.copySpec,
        wantWidth: Boolean(extractSpec.widthMode),
        hash: v138Hash,
      },
    ),
    remaining(),
    "v138-extract-inputs",
  );
  const missing = extracted.ok ? missingCopyInput(extractSpec.copySpec, extracted.copy) : null;
  return missing ? { ...extracted, ok: false, error: `${missing} on #${v138Hash}` } : extracted;
}

/**
 * Independently load the component spec's own v1.38 reference hash to extract validated
 * kit.copy and kit.width inputs (e.g. when running --mode leak on a guide route, a2.6).
 */
async function extractV138ComponentInputs(
  browser,
  {
    origin,
    reference,
    fonts,
    v138Hash,
    extractSpec,
    profile,
    visualClock,
    visualOptions,
    assertVisualEnvironment,
    remaining,
    withDeadline,
    activeContexts,
    isAborted,
    cleanupTimeoutMs,
    cleanupErrors,
  },
) {
  const ctx = await openContextWithDeadline(browser, profile, origin, visualOptions, {
    remaining,
    withDeadline,
    activeContexts,
    isAborted,
  });
  const blocked = [];
  const served = new Set();
  const requestsClean = watchRequests(ctx, blocked);
  try {
    await withDeadline(
      ctx.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.origin === origin && url.pathname === V138_PAGE) {
          return route.fulfill({ contentType: "text/html", body: reference });
        }
        if (url.origin === origin && url.pathname.startsWith(V138_FONTS)) {
          return serveFont(fonts, route, url.pathname.slice(V138_FONTS.length), served, blocked);
        }
        if (!url.href.startsWith("data:")) blocked.push(url.href);
        return route.abort();
      }),
      remaining(),
      "v138-inputs-route",
    );
    const page = await withDeadline(ctx.newPage(), remaining(), "v138-inputs-new-page");
    await withDeadline(page.clock.setFixedTime(visualClock), remaining(), "v138-inputs-clock");
    await withDeadline(page.goto(`${V138_PAGE}#${v138Hash}`), remaining(), "v138-inputs-goto");
    await withDeadline(
      page.locator(`main[data-page="${v138Hash}"]`).waitFor({ state: "visible", timeout: Math.min(15_000, remaining()) }),
      remaining(),
      "v138-inputs-wait-main",
    );
    await withDeadline(
      assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr }),
      remaining(),
      "v138-inputs-env",
    );
    await prepare(page, profile.scale, remaining, withDeadline);
    const extracted = await extractV138InputsFromPage(page, extractSpec, v138Hash, remaining, withDeadline);
    requestsClean("v1.38");
    return extracted;
  } finally {
    await closeContextBounded(ctx, { activeContexts, cleanupTimeoutMs, withDeadline, cleanupErrors });
  }
}

async function captureV138Page(
  browser,
  {
    origin,
    reference,
    fonts,
    v138Hash,
    releaseTexts,
    profile,
    visualClock,
    visualOptions,
    assertVisualEnvironment,
    remaining,
    withDeadline,
    stitchVerticalPngs,
    PNG,
    extractSpec,
    activeContexts,
    isAborted,
    cleanupTimeoutMs,
    cleanupErrors,
  },
) {
  const ctx = await openContextWithDeadline(browser, profile, origin, visualOptions, {
    remaining,
    withDeadline,
    activeContexts,
    isAborted,
  });
  const blocked = [];
  const served = new Set();
  const requestsClean = watchRequests(ctx, blocked);
  try {
    await withDeadline(
      ctx.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.origin === origin && url.pathname === V138_PAGE) {
          return route.fulfill({ contentType: "text/html", body: reference });
        }
        if (url.origin === origin && url.pathname.startsWith(V138_FONTS)) {
          return serveFont(fonts, route, url.pathname.slice(V138_FONTS.length), served, blocked);
        }
        if (!url.href.startsWith("data:")) blocked.push(url.href);
        return route.abort();
      }),
      remaining(),
      "v138-route",
    );
    const page = await withDeadline(ctx.newPage(), remaining(), "v138-new-page");
    await withDeadline(page.clock.setFixedTime(visualClock), remaining(), "v138-clock");
    await withDeadline(page.goto(`${V138_PAGE}#${v138Hash}`), remaining(), "v138-goto");
    await withDeadline(
      page.locator(`main[data-page="${v138Hash}"]`).waitFor({ state: "visible", timeout: Math.min(15_000, remaining()) }),
      remaining(),
      "v138-wait-main",
    );
    await withDeadline(
      assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr }),
      remaining(),
      "v138-env",
    );
    const written = await withDeadline(page.evaluate(writeReleaseTexts, releaseTexts), remaining(), "v138-release-texts");
    await prepare(page, profile.scale, remaining, withDeadline);

    let extractedInputs = null;
    if (extractSpec) {
      extractedInputs = await extractV138InputsFromPage(page, extractSpec, v138Hash, remaining, withDeadline);
    }

    const steadiness = await steadyPage(page, `main[data-page="${v138Hash}"]`, remaining, withDeadline);
    const measured = await measurePageLandmarks(page, `main[data-page="${v138Hash}"]`, fonts.families, remaining, withDeadline);
    const breadcrumb = await withDeadline(page.evaluate(readBreadcrumb, V138_BREADCRUMB), remaining(), "v138-breadcrumb");
    const full = await captureFullScrollablePng(page, {
      rootSelector: `main[data-page="${v138Hash}"]`,
      dpr: profile.dpr,
      remaining,
      withDeadline,
      stitchVerticalPngs,
      PNG,
      drawAnew: true,
    });
    requireSteady(full, steadiness);
    requestsClean("v1.38");
    return { ...measured, ...full, breadcrumb, written, extractedInputs, blocked, fonts: [...served].sort() };
  } finally {
    await closeContextBounded(ctx, { activeContexts, cleanupTimeoutMs, withDeadline, cleanupErrors });
  }
}

async function captureSitePage(
  browser,
  {
    origin,
    fonts,
    fullPath,
    profile,
    leakSelectors,
    leakParts,
    leakDrive,
    leakTargetPart,
    visualClock,
    visualOptions,
    assertVisualEnvironment,
    remaining,
    withDeadline,
    stitchVerticalPngs,
    PNG,
    needFullPng,
    activeContexts,
    isAborted,
    cleanupTimeoutMs,
    cleanupErrors,
  },
) {
  const ctx = await openContextWithDeadline(browser, profile, origin, visualOptions, {
    remaining,
    withDeadline,
    activeContexts,
    isAborted,
  });
  const blocked = [];
  const served = new Set();
  const requestsClean = watchRequests(ctx, blocked);
  try {
    await withDeadline(
      ctx.route("**/*", (route) => {
        const url = new URL(route.request().url());
        // The site ships its own fonts, so nothing is added here: a page without them must fail.
        if (url.origin === origin) {
          if (url.pathname.endsWith(".woff2")) served.add(url.pathname.split("/").at(-1));
          return route.continue();
        }
        if (!url.href.startsWith("data:")) blocked.push(url.href);
        return route.abort();
      }),
      remaining(),
      "site-route",
    );
    const page = await withDeadline(ctx.newPage(), remaining(), "site-new-page");
    await withDeadline(page.clock.setFixedTime(visualClock), remaining(), "site-clock");
    const response = await withDeadline(page.goto(fullPath, { waitUntil: "networkidle" }), remaining(), "site-goto");
    if (!response || response.status() >= 400) {
      throw new Error(`Site route ${fullPath} returned HTTP ${response ? response.status() : "no response"}`);
    }
    await withDeadline(page.addStyleTag({ content: KIT_MOTION_CSS_INLINE }), remaining(), "site-motion-css");
    await withDeadline(
      assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr }),
      remaining(),
      "site-env",
    );
    await prepare(page, profile.scale, remaining, withDeadline);

    const pageChromeMode = await withDeadline(
      page.evaluate(() => {
        if (
          document.querySelector(".j3-docs-placeholder, .j3-placeholder-main, [data-docs-chrome='placeholder']") ||
          [...document.styleSheets].some((s) => (s.href || "").includes("placeholder"))
        ) {
          return "placeholder";
        }
        if (document.querySelector(".j3-docs-layout, [data-j3-docs-layout]")) {
          return "docs-chrome";
        }
        return "unknown";
      }),
      remaining(),
      "detect-chrome",
    );

    await drawLateBlocks(page, remaining, withDeadline);
    const steadiness = await steadyPage(page, "main, #main", remaining, withDeadline);
    const measured = await measurePageLandmarks(page, "main, #main", fonts.families, remaining, withDeadline);
    const breadcrumb = await withDeadline(page.evaluate(readBreadcrumb, SITE_BREADCRUMB), remaining(), "site-breadcrumb");
    const releaseTexts = await withDeadline(page.evaluate(readReleaseTexts), remaining(), "site-release-texts");
    const full = needFullPng
      ? await captureFullScrollablePng(page, {
          rootSelector: "main, #main",
          dpr: profile.dpr,
          remaining,
          withDeadline,
          stitchVerticalPngs,
          PNG,
        })
      : {
          png: null,
          fullHeight: null,
          tilesCaptured: 0,
          belowFoldCovered: false,
          coverageError: null,
          truncated: false,
          scrollLayerRect: null,
        };
    if (needFullPng) requireSteady(full, steadiness);

    // A61 leak specimen: resolve EXACTLY ONE visible state-specific specimen inside <main>,
    // scroll into view before driving, and measure THAT EXACT element (a2.5).
    // Isolated in its own try/catch so a leak-driving/measurement failure in --mode both
    // never discards the already-captured full-page screenshot or skips v1.38 comparison (a7.3).
    let leak = null;
    if (Array.isArray(leakSelectors) && leakSelectors.length > 0) {
      try {
        const resolved = await resolveUniqueVisibleSpecimen(page, leakSelectors, remaining, withDeadline, {
          scopeSelector: "main, #main",
        });
        if (!resolved.found) {
          leak = {
            found: false,
            ambiguous: resolved.ambiguous,
            matchedCount: resolved.matchedCount,
            selector: resolved.selector,
            values: {},
            rects: {},
            context: { chromeMode: pageChromeMode, inDocsLayout: false, inMain: false, inProse: false },
          };
        } else {
          try {
            if (leakDrive && leakDrive !== "rest") {
              await driveSpecimenHandle(
                page,
                resolved.handle,
                leakDrive,
                leakParts?.[leakTargetPart] ?? ":scope",
                remaining,
                withDeadline,
                { cleanupTimeoutMs },
              );
            }
            leak = await measureSpecimenHandle(
              page,
              resolved.handle,
              leakParts ?? { root: ":scope" },
              fonts.families,
              leakTargetPart ?? "root",
              remaining,
              withDeadline,
            );
            leak.selector = resolved.selector;
            if (REACHED[leakDrive] && !reachedOn(leak, leakDrive)) {
              leak = {
                found: false,
                error: `Site specimen ${resolved.selector} did not reach ${leakDrive} by real input`,
                selector: resolved.selector,
                values: {},
                rects: {},
                context: leak.context ?? { chromeMode: pageChromeMode, inDocsLayout: false, inMain: false, inProse: false },
              };
            }
          } finally {
            await disposeHandleBounded(resolved.handle, cleanupTimeoutMs, withDeadline);
          }
        }
      } catch (error) {
        leak = {
          found: false,
          error: String(error?.message ?? error).split("\n")[0],
          values: {},
          rects: {},
          context: { chromeMode: pageChromeMode, inDocsLayout: false, inMain: false, inProse: false },
        };
      }
    }

    requestsClean("Site");
    return { ...measured, ...full, breadcrumb, releaseTexts, leak, chromeMode: pageChromeMode, blocked, fonts: [...served].sort() };
  } finally {
    await closeContextBounded(ctx, { activeContexts, cleanupTimeoutMs, withDeadline, cleanupErrors });
  }
}

async function captureStandaloneComponent(
  browser,
  {
    harnessOrigin,
    fonts,
    component,
    state,
    profile,
    declared,
    copy,
    containerWidth,
    how,
    targetPart,
    mountFixtureInPage,
    visualClock,
    visualOptions,
    assertVisualEnvironment,
    remaining,
    withDeadline,
    activeContexts,
    isAborted,
    cleanupTimeoutMs,
    cleanupErrors,
  },
) {
  const ctx = await openContextWithDeadline(browser, profile, harnessOrigin, visualOptions, {
    remaining,
    withDeadline,
    activeContexts,
    isAborted,
  });
  const blocked = [];
  const served = new Set();
  const requestsClean = watchRequests(ctx, blocked);
  try {
    await withDeadline(
      ctx.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.origin === harnessOrigin && url.pathname.startsWith(KIT_FONTS)) {
          return serveFont(fonts, route, url.pathname.slice(KIT_FONTS.length), served, blocked);
        }
        if (url.origin === harnessOrigin && !url.pathname.startsWith("/__parity/")) return route.continue();
        if (!url.href.startsWith("data:")) blocked.push(url.href);
        return route.abort();
      }),
      remaining(),
      "harness-route",
    );
    const page = await withDeadline(ctx.newPage(), remaining(), "harness-new-page");
    await withDeadline(page.clock.setFixedTime(visualClock), remaining(), "harness-clock");
    await withDeadline(page.goto("/tests/browser/harness.html"), remaining(), "harness-goto");
    await withDeadline(page.addStyleTag({ url: `${KIT_FONTS}fonts.css` }), remaining(), "harness-fonts-css");
    await withDeadline(page.addStyleTag({ content: KIT_MOTION_CSS_INLINE }), remaining(), "harness-motion-css");
    await withDeadline(
      mountFixtureInPage(page, {
        component,
        state,
        copy: copy ?? {},
        at: { x: 16, y: 16 },
        scroller: null,
        width: containerWidth ?? null,
        declared,
      }),
      remaining(),
      "harness-mount",
    );
    await withDeadline(
      page.locator('#parity[data-parity-ready="true"]').waitFor({ state: "attached", timeout: Math.min(15_000, remaining()) }),
      remaining(),
      "harness-ready",
    );
    await withDeadline(
      assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr }),
      remaining(),
      "harness-env",
    );
    await prepare(page, profile.scale, remaining, withDeadline);

    const resolved = await resolveUniqueVisibleSpecimen(page, [state.kit], remaining, withDeadline);
    if (!resolved.found) {
      throw new Error(
        resolved.ambiguous
          ? `Standalone fixture selector ${state.kit} matched ${resolved.matchedCount} visible elements for ${component.id}`
          : `Standalone fixture selector ${state.kit} not found for ${component.id}`,
      );
    }
    try {
      if (how && how !== "rest") {
        await driveSpecimenHandle(
          page,
          resolved.handle,
          how,
          component.parts[targetPart] ?? ":scope",
          remaining,
          withDeadline,
          { cleanupTimeoutMs },
        );
      }
      const measured = await measureSpecimenHandle(
        page,
        resolved.handle,
        component.parts,
        fonts.families,
        targetPart ?? "root",
        remaining,
        withDeadline,
      );
      if (REACHED[how] && !reachedOn(measured, how)) {
        throw new Error(`Standalone specimen ${component.id} (${state.kit}) did not reach ${how} by real input`);
      }
      requestsClean("Standalone");
      return measured;
    } finally {
      await disposeHandleBounded(resolved.handle, cleanupTimeoutMs, withDeadline);
    }
  } finally {
    await closeContextBounded(ctx, { activeContexts, cleanupTimeoutMs, withDeadline, cleanupErrors });
  }
}

export async function run(argv) {
  // Stage 1: load pure error/arg helpers first (no static JSON imports of repo data, a2.8).
  const pageCheckMod = await import("../../site/lib/page-check.mjs");
  const {
    aggregateLeakProfiles,
    evaluateLeakCheck,
    fileRefusal,
    formatPageCheckJson,
    formatPageCheckMarkdown,
    intersectRects,
    jsonErrorLine,
    judgePageCaptures,
    loadPreviousPageSummary,
    parsePageCheckArgs,
    runCleanupAll,
    stitchVerticalPngs,
    takeOffFrame,
    validateFrameList,
    validatePageAllowList,
    withDeadline,
  } = pageCheckMod;

  const options = parsePageCheckArgs(argv);
  const deadline = Date.now() + options.timeout;
  const remaining = () => Math.max(0, deadline - Date.now());
  const cleanupTimeoutMs = Math.min(5_000, Math.max(250, options.timeout));

  // Stage 2: pre-parse AND structurally validate all consumed repo JSON fields BEFORE importing
  // routes.mjs / page-map.mjs so malformed theme.json, packages/ui/package.json, or
  // exports/ui/components.json report exact file path and offending key/row line (a2.8, a3.5, a4.3).
  const manifestInput = readRepoJsonInputWithText("theme.json", { fileRefusal, jsonErrorLine });
  const manifest = manifestInput.data;
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw fileRefusal("Invalid theme.json: expected a JSON object", "theme.json", 1);
  }
  const siteEntry = findDirectObjectKeyEntry(manifestInput.text, 0, "site");
  const siteLine = siteEntry ? lineOfOffset(manifestInput.text, siteEntry.keyOffset, 1) : 1;
  if (!manifest.site || typeof manifest.site !== "object" || Array.isArray(manifest.site)) {
    throw fileRefusal("Invalid theme.json: site must be an object", "theme.json", siteLine);
  }
  const siteObjOffset = siteEntry ? siteEntry.valueOffset : 0;
  if (typeof manifest.site.url !== "string") {
    throw fileRefusal(
      "Invalid theme.json: site.url must be a valid URL string",
      "theme.json",
      findDirectObjectKeyLine(manifestInput.text, siteObjOffset, "url", siteLine),
    );
  }
  try {
    new URL(manifest.site.url);
  } catch (error) {
    throw fileRefusal(
      `Invalid site.url in theme.json: ${error.message}`,
      "theme.json",
      findDirectObjectKeyLine(manifestInput.text, siteObjOffset, "url", siteLine),
    );
  }
  if (typeof manifest.site.base !== "string") {
    throw fileRefusal(
      "Invalid theme.json: site.base must be a string",
      "theme.json",
      findDirectObjectKeyLine(manifestInput.text, siteObjOffset, "base", siteLine),
    );
  }

  const uiPkgInput = readRepoJsonInputWithText("packages/ui/package.json", { fileRefusal, jsonErrorLine });
  const uiPkg = uiPkgInput.data;
  if (!uiPkg || typeof uiPkg !== "object" || Array.isArray(uiPkg)) {
    throw fileRefusal("Invalid packages/ui/package.json: expected a JSON object", "packages/ui/package.json", 1);
  }
  if (typeof uiPkg.version !== "string" || !uiPkg.version) {
    throw fileRefusal(
      "Invalid packages/ui/package.json: version must be a non-empty string",
      "packages/ui/package.json",
      findDirectObjectKeyLine(uiPkgInput.text, 0, "version", 1),
    );
  }

  const componentsInput = readRepoJsonInputWithText("exports/ui/components.json", { fileRefusal, jsonErrorLine });
  const normalizedSiteBase = manifest.site.base.replace(/^\/+|\/+$/g, "");
  const expectedSitePrefix = `${new URL(manifest.site.url).origin}${normalizedSiteBase ? `/${normalizedSiteBase}/` : "/"}`;
  const componentsExport = validateComponentsExportData(
    componentsInput.data,
    componentsInput.text,
    expectedSitePrefix,
    { fileRefusal },
  );

  const [parityLib, pageMapMod, routesMod, visualMod, parityMod, staticServerMod, pngjsMod] =
    await Promise.all([
      import("./parity-lib.mjs"),
      import("../../site/lib/page-map.mjs"),
      import("../../site/lib/routes.mjs"),
      import("../ci/visual.mjs"),
      import("./parity.mjs"),
      import("./static-server.mjs"),
      import("pngjs"),
    ]);

  const {
    captureFacts,
    checkOutput,
    compareValues,
    PAGE_BROWSER_ARGS,
    declaredProps,
    driveOf,
    loadComponent,
    matrixName,
    profileName,
    profiles,
    readReference,
    rectDeltas,
    REFERENCE_SHA256,
    repoRoot,
    targetOf,
  } = parityLib;
  const { buildPageMap, findPageMapEntry, verifyPageMap } = pageMapMod;
  const { SITE_BASE } = routesMod;
  const { assertVisualBrowser, assertVisualEnvironment, visualClock, visualOptions, visualSystem } = visualMod;
  const { mountFixtureInPage } = parityMod;
  const { listen, serveTree } = staticServerMod;
  const { PNG } = pngjsMod;

  let pageMap;
  try {
    pageMap = await buildPageMap({ manifest, uiPkg, componentsExport });
  } catch (error) {
    const msg = String(error?.message ?? error);
    const file =
      msg.includes("components.json") ||
      msg.includes("Route URL mismatch") ||
      msg.includes("Markdown twin URL mismatch") ||
      msg.includes("Invalid component route id")
        ? "exports/ui/components.json"
        : msg.includes("theme.json") || msg.includes("site.url") || msg.includes("Invalid URL")
          ? "theme.json"
          : msg.includes("package.json")
            ? "packages/ui/package.json"
            : "site/lib/page-map.mjs";
    throw fileRefusal(msg, file, 1);
  }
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
        `Route-to-v1.38 map: ${pageMap.counts.mapped}/${pageMap.counts.total} current site routes mapped (${pageMap.counts.noV138Reference} no-v1.38-reference, A47.2)\n`,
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
    throw fileRefusal(
      `Unknown route ${JSON.stringify(options.route)}; run with --list-map to inspect canonical routes`,
      "site/lib/page-map.mjs",
      1,
    );
  }

  const runPageCompare = options.mode === "page" || options.mode === "both";
  const componentId = options.component ?? (routeEntry.kind === "component" ? routeEntry.id : null);
  // These components have no parity description, so nothing to compare their values with: the page is still compared,
  // and the leak check is reported as not run. Asking for the leak check itself, or for a component by name, still
  // refuses, and so does any other component whose file is missing.
  const leakNotRun =
    options.mode === "both" &&
    Boolean(componentId) &&
    !options.component &&
    NO_PARITY_FILE.includes(componentId)
      ? `packages/ui/tests/parity/${componentId}.mjs does not exist`
      : null;
  const runLeakCheck = options.mode === "leak" || (options.mode === "both" && Boolean(componentId) && !leakNotRun);

  if (options.mode === "leak" && !componentId) {
    throw fileRefusal(`--mode leak on non-component route ${routeEntry.path} requires --component <j3id>`);
  }

  let componentSpec = null;
  let componentSpecFile = null;
  let componentDeclared = null;
  let leakStateName = null;
  let leakState = null;
  let leakDrive = "rest";
  let leakTargetPart = "root";
  let needsV138ForCopy = false;

  if (runLeakCheck) {
    componentSpecFile = `packages/ui/tests/parity/${componentId}.mjs`;
    // Inspect the parity description's declared kit.component FIRST so we pre-parse AND
    // structurally validate its exact exports/ui/contracts/<kit>.json BEFORE P5 loadComponent()
    // runs (preserving contract file path & line for syntax or component.name defects, a4.3).
    const specAbsPath = path.join(REPO_ROOT, componentSpecFile);
    let expectedKitComponent = null;
    if (existsSync(specAbsPath)) {
      let rawSpecMod;
      try {
        rawSpecMod = await import(pathToFileURL(specAbsPath).href);
      } catch (error) {
        throw fileRefusal(error.message, componentSpecFile, 1);
      }
      const rawSpec = rawSpecMod?.default;
      if (typeof rawSpec?.kit?.component === "string" && rawSpec.kit.component) {
        expectedKitComponent = rawSpec.kit.component;
      }
    }
    const targetContractRel = expectedKitComponent
      ? `exports/ui/contracts/${expectedKitComponent.toLowerCase()}.json`
      : `exports/ui/contracts/${componentId}.json`;
    if (existsSync(path.join(REPO_ROOT, targetContractRel))) {
      validateComponentContractJson(targetContractRel, expectedKitComponent, { fileRefusal, jsonErrorLine });
    }
    try {
      componentSpec = await loadComponent(componentId);
    } catch (error) {
      throw fileRefusal(error.message, componentSpecFile, 1);
    }
    componentDeclared = declaredProps(componentSpec.kit.component);
    const stateKeys = Object.keys(componentSpec.states);
    if (options.state) {
      if (!componentSpec.states[options.state]) {
        throw fileRefusal(`${componentId} has no parity state ${JSON.stringify(options.state)}`, componentSpecFile, 1);
      }
      leakStateName = options.state;
    } else {
      leakStateName = stateKeys.find((k) => driveOf(componentSpec.states[k], "kit") === "rest") ?? stateKeys[0];
    }
    leakState = componentSpec.states[leakStateName];
    leakDrive = driveOf(leakState, "kit") ?? "rest";
    leakTargetPart = targetOf(leakState, "kit") ?? "root";
    const copyKeys = Object.keys(componentSpec.kit.copy ?? {});
    needsV138ForCopy = copyKeys.length > 0 || Boolean(componentSpec.kit.width);
    if (needsV138ForCopy && !options.reference) {
      throw fileRefusal(
        `A61 leak check for ${componentId} requires --v138 to extract equivalent fixture inputs (${copyKeys.length ? `kit.copy: ${copyKeys.join(", ")}` : `kit.width: ${componentSpec.kit.width}`})`,
        componentSpecFile,
        1,
      );
    }
    if (needsV138ForCopy && !componentSpec.v138?.hash) {
      throw fileRefusal(
        `A61 leak check for ${componentId} requires componentSpec.v138.hash to extract fixture inputs`,
        componentSpecFile,
        1,
      );
    }
  }

  const needsV138Page = runPageCompare && routeEntry.status === "mapped";
  const needsV138 = needsV138Page || needsV138ForCopy;
  if (needsV138 && !options.reference) {
    throw fileRefusal("Missing --v138 <docs-site-v1.38.html> for page compare");
  }
  if (!options.out) {
    throw fileRefusal("Missing --out <evidence-directory>");
  }

  const distDir = path.resolve(options.dist ?? path.join(repoRoot, "dist"));
  if (!existsSync(distDir)) {
    throw fileRefusal(`Site dist directory does not exist: ${distDir} (build the site first)`, displayPath(distDir), 1);
  }
  const siteHtmlFile = displayPath(
    path.join(distDir, routeEntry.outputHtml ?? (routeEntry.path === "/" ? "index.html" : `${routeEntry.path.slice(1)}index.html`)),
  );
  const referenceDisplay = options.reference ? displayPath(options.reference) : null;

  let outDir;
  try {
    outDir = checkOutput(options.out, { reference: options.reference ?? undefined });
  } catch (error) {
    throw fileRefusal(error.message, displayPath(options.out), 1);
  }

  let reference = null;
  if (needsV138) {
    try {
      reference = readReference(options.reference);
    } catch (error) {
      throw fileRefusal(error.message, referenceDisplay, 1);
    }
  }

  const readList = (flag, file) => {
    const resolved = path.resolve(file);
    const display = displayPath(resolved);
    let text;
    try {
      text = readFileSync(resolved, "utf8");
    } catch (error) {
      throw fileRefusal(`Cannot read ${flag} ${display}: ${error.message}`, display, 1);
    }
    try {
      return { list: JSON.parse(text), file: display };
    } catch (error) {
      throw fileRefusal(`Cannot parse ${flag} ${display}: ${error.message}`, display, jsonErrorLine(text, error));
    }
  };
  let allowEntries = [];
  if (options.allow) {
    const { list, file } = readList("--allow", options.allow);
    allowEntries = validatePageAllowList(list, { file }).entries;
  }
  let frameEntries = [];
  if (options.frame) {
    const { list, file } = readList("--frame", options.frame);
    frameEntries = validateFrameList(list, { file });
  }

  const previous = options.previous ? loadPreviousPageSummary(options.previous) : null;
  const fonts = realFonts(repoRoot, { fileRefusal, jsonErrorLine });

  const { chromium } = await import("@playwright/test");
  const siteServer = serveTree({ root: distDir, base: SITE_BASE });
  const activeContexts = new Set();
  let aborted = false;
  const isAborted = () => aborted;
  let harnessServer = null;
  let cacheDir = null;
  let browser = null;

  const pageCaptures = [];
  const artifacts = new Map();
  let detectedChromeMode = "unknown";
  let leakCheckResult = null;
  let environment = null;
  const cleanupErrors = [];

  try {
    await withDeadline(listen(siteServer, options.port, "127.0.0.1", "page-check site server"), remaining(), "site-server-listen");
    const siteOrigin = `http://127.0.0.1:${options.port}`;

    let harnessOrigin = null;
    if (runLeakCheck) {
      const { createServer } = await import("vite");
      cacheDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-pagecheck-vite-"));
      let serverExpired = false;
      const serverPromise = createServer({
        configFile: path.join(repoRoot, "packages/ui/vite.browser.config.ts"),
        cacheDir,
        server: { host: "127.0.0.1", port: 0, strictPort: false, hmr: false },
        logLevel: "warn",
        clearScreen: false,
      });
      serverPromise.then(
        (lateServer) => {
          if (serverExpired || aborted) lateServer.close().catch(() => {});
        },
        () => {},
      );
      try {
        harnessServer = await withDeadline(serverPromise, remaining(), "vite-create-server");
      } catch (error) {
        serverExpired = true;
        throw error;
      }
      await withDeadline(harnessServer.listen(), remaining(), "vite-listen");
      const addr = harnessServer.httpServer.address();
      harnessOrigin = `http://127.0.0.1:${addr.port}`;
    }

    let browserExpired = false;
    const browserPromise = chromium.launch({ headless: true, args: PAGE_BROWSER_ARGS });
    browserPromise.then(
      (lateBrowser) => {
        if (browserExpired || aborted) lateBrowser.close().catch(() => {});
      },
      () => {},
    );
    try {
      browser = await withDeadline(browserPromise, remaining(), "chromium-launch");
    } catch (error) {
      browserExpired = true;
      throw error;
    }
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
    const leakSelectors = runLeakCheck
      ? buildLeakSpecimenSelectors(componentSpec, leakStateName, leakState, options.selector)
      : null;
    const leakProfiles = [];
    const componentExtractSpec = needsV138ForCopy
      ? {
          v138Selector: leakState.v138,
          parts: componentSpec.parts,
          copySpec: componentSpec.kit.copy,
          widthMode: componentSpec.kit.width,
        }
      : null;
    const componentV138Hash = componentSpec?.v138?.hash ?? null;
    const canReusePageV138ForCopy = Boolean(
      needsV138Page && needsV138ForCopy && routeEntry.v138Hash === componentV138Hash,
    );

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
          leakSelectors,
          leakParts: componentSpec?.parts,
          leakDrive,
          leakTargetPart,
          visualClock,
          visualOptions,
          assertVisualEnvironment,
          remaining,
          withDeadline,
          stitchVerticalPngs,
          PNG,
          needFullPng: needsV138Page,
          activeContexts,
          isAborted,
          cleanupTimeoutMs,
          cleanupErrors,
        });
        detectedChromeMode = siteCap.chromeMode;
      } catch (error) {
        if (error?.chromeMode) detectedChromeMode = error.chromeMode;
        siteError = String(error.message ?? error).split("\n")[0];
      }

      let v138Cap = null;
      let v138Error = null;
      if (needsV138Page && !siteError) {
        try {
          v138Cap = await captureV138Page(browser, {
            origin: siteOrigin,
            reference,
            fonts,
            v138Hash: routeEntry.v138Hash,
            releaseTexts: siteCap.releaseTexts,
            profile,
            visualClock,
            visualOptions,
            assertVisualEnvironment,
            remaining,
            withDeadline,
            stitchVerticalPngs,
            PNG,
            extractSpec: canReusePageV138ForCopy ? componentExtractSpec : null,
            activeContexts,
            isAborted,
            cleanupTimeoutMs,
            cleanupErrors,
          });
        } catch (error) {
          v138Error = String(error.message ?? error).split("\n")[0];
        }
      }

      if (needsV138Page) {
        const capture = {
          state: "page",
          profile,
          differences: [],
          pixels: { changed: 0 },
        };
        pageCaptures.push(capture);
        if (siteError) {
          capture.error = siteError;
          capture.errorFile = siteHtmlFile;
        } else if (v138Error) {
          capture.error = v138Error;
          capture.errorFile = referenceDisplay;
        } else if (!v138Cap.belowFoldCovered || !siteCap.belowFoldCovered) {
          capture.error = v138Cap.coverageError ?? siteCap.coverageError ?? "Incomplete below-fold coverage";
          capture.errorFile = !v138Cap.belowFoldCovered ? referenceDisplay : siteHtmlFile;
          capture.coverage = {
            v138FullHeight: v138Cap.fullHeight,
            v138Tiles: v138Cap.tilesCaptured,
            v138Sections: v138Cap.sectionCount,
            siteFullHeight: siteCap.fullHeight,
            siteTiles: siteCap.tilesCaptured,
            siteSections: siteCap.sectionCount,
            belowFoldCovered: false,
            truncated: Boolean(v138Cap.truncated || siteCap.truncated),
          };
        } else {
          // A55.1 localization: only enable scrollLayer when explicitly requested AND
          // both sides have a qualifying scroll layer AND zero changed pixels lie outside it (a2.2).
          const scrollLayerRegion = intersectRects(v138Cap.scrollLayerRect, siteCap.scrollLayerRect);
          const rest = takeOffFrame(v138Cap.png, siteCap.png, frameEntries, profile, {
            page: routeEntry.id,
            boxes: { v138: v138Cap.breadcrumb, site: siteCap.breadcrumb },
          });
          capture.releaseTexts = v138Cap.written;
          if (rest.checks.length) capture.frame = rest.checks;
          const diff = diffImages(rest.v138, rest.site, {
            PNG,
            scrollLayerRegion,
          });
          const qualifiedScrollLayer = Boolean(
            options.scrollLayer &&
              scrollLayerRegion &&
              diff.changed > 0 &&
              diff.changedOutsideScrollLayer === 0,
          );
          if (qualifiedScrollLayer) capture.scrollLayer = true;

          artifacts.set(capture, { v138: v138Cap.png, site: siteCap.png, diff: diff.png });
          capture.differences = compareValues(v138Cap.values, siteCap.values);
          capture.pixels = {
            changed: diff.changed,
            maxChannelDelta: diff.maxChannelDelta,
            v138Size: diff.v138Size,
            kitSize: diff.kitSize,
            v138Sha256: rest.v138Sha256,
            kitSha256: rest.kitSha256,
            changedInsideScrollLayer: diff.changedInsideScrollLayer,
            changedOutsideScrollLayer: diff.changedOutsideScrollLayer,
          };
          capture.facts = captureFacts(capture.differences, v138Cap.rects, siteCap.rects, capture.pixels);
          capture.rectDeltas = rectDeltas(v138Cap.rects, siteCap.rects);
          capture.coverage = {
            v138FullHeight: v138Cap.fullHeight,
            v138Tiles: v138Cap.tilesCaptured,
            v138Sections: v138Cap.sectionCount,
            siteFullHeight: siteCap.fullHeight,
            siteTiles: siteCap.tilesCaptured,
            siteSections: siteCap.sectionCount,
            belowFoldCovered: true,
            truncated: false,
            scrollLayerRegion,
            scrollLayerQualified: qualifiedScrollLayer,
          };
          capture.record = {
            environment,
            chromeMode: siteCap.chromeMode,
            v138: { values: v138Cap.values, rects: v138Cap.rects, fonts: v138Cap.fonts },
            site: { values: siteCap.values, rects: siteCap.rects, fonts: siteCap.fonts },
          };
        }
      }

      if (runLeakCheck) {
        if (siteError || siteCap?.leak?.error) {
          const leakErrMsg = siteError ?? siteCap.leak.error;
          leakProfiles.push({
            profile: pName,
            ok: false,
            chromeMode: siteCap?.leak?.context?.chromeMode ?? detectedChromeMode,
            gateEligible: false,
            differences: [],
            diagnostics: [
              {
                file: siteHtmlFile,
                line: 1,
                rule: "a61-site-error",
                component: componentId,
                route: routeEntry.path,
                state: leakStateName,
                message: `Site capture failed at ${pName}: ${leakErrMsg}`,
              },
            ],
          });
        } else if (!siteCap.leak || !siteCap.leak.found) {
          const isAmbiguous = Boolean(siteCap.leak?.ambiguous);
          const selText = siteCap.leak?.selector ?? leakSelectors[0];
          leakProfiles.push({
            profile: pName,
            ok: false,
            chromeMode: siteCap.chromeMode,
            gateEligible: false,
            differences: [],
            diagnostics: [
              {
                file: siteHtmlFile,
                line: 1,
                rule: isAmbiguous ? "a61-ambiguous-specimen" : "a61-component-not-mounted",
                component: componentId,
                route: routeEntry.path,
                state: leakStateName,
                message: isAmbiguous
                  ? `Selector ${JSON.stringify(selText)} matched ${siteCap.leak.matchedCount} visible elements inside <main> of ${routeEntry.path} at ${pName}; pass --selector or mark the state specimen with data-j3-state=${JSON.stringify(leakStateName)}`
                  : `Component selector ${JSON.stringify(selText)} not found inside <main> of ${routeEntry.path} at ${pName} (chromeMode=${siteCap.chromeMode})`,
              },
            ],
          });
        } else {
          // A61 independent v1.38 fixture input extraction from componentSpec.v138.hash (a2.6).
          let extractedInputs = { ok: true, error: null, copy: {}, containerWidth: null };
          if (needsV138ForCopy) {
            if (canReusePageV138ForCopy && v138Cap?.extractedInputs) {
              extractedInputs = v138Cap.extractedInputs;
            } else {
              try {
                extractedInputs = await extractV138ComponentInputs(browser, {
                  origin: siteOrigin,
                  reference,
                  fonts,
                  v138Hash: componentV138Hash,
                  extractSpec: componentExtractSpec,
                  profile,
                  visualClock,
                  visualOptions,
                  assertVisualEnvironment,
                  remaining,
                  withDeadline,
                  activeContexts,
                  isAborted,
                  cleanupTimeoutMs,
                  cleanupErrors,
                });
              } catch (error) {
                extractedInputs = {
                  ok: false,
                  error: String(error?.message ?? error).split("\n")[0],
                  copy: {},
                  containerWidth: null,
                };
              }
            }
          }

          if (!extractedInputs.ok) {
            leakProfiles.push({
              profile: pName,
              ok: false,
              chromeMode: siteCap.leak.context?.chromeMode ?? siteCap.chromeMode,
              gateEligible: false,
              differences: [],
              diagnostics: [
                {
                  file: componentSpecFile,
                  line: 1,
                  rule: "a61-missing-fixture-inputs",
                  component: componentId,
                  route: routeEntry.path,
                  state: leakStateName,
                  message: `Could not extract required v1.38 fixture inputs for ${componentId} from #${componentV138Hash} at ${pName}: ${extractedInputs.error}`,
                },
              ],
            });
            continue;
          }

          // Per-profile try/catch around standalone mount/capture so fixture errors stay attributed
          // to componentSpecFile inside the per-profile report rather than escaping to CLI fallback (a2.8).
          let standalone;
          try {
            standalone = await captureStandaloneComponent(browser, {
              harnessOrigin,
              fonts,
              component: componentSpec,
              state: leakState,
              profile,
              declared: componentDeclared,
              copy: extractedInputs.copy ?? {},
              containerWidth: extractedInputs.containerWidth ?? null,
              how: leakDrive,
              targetPart: leakTargetPart,
              mountFixtureInPage,
              visualClock,
              visualOptions,
              assertVisualEnvironment,
              remaining,
              withDeadline,
              activeContexts,
              isAborted,
              cleanupTimeoutMs,
              cleanupErrors,
            });
          } catch (error) {
            leakProfiles.push({
              profile: pName,
              ok: false,
              chromeMode: siteCap.leak.context?.chromeMode ?? siteCap.chromeMode,
              gateEligible: false,
              differences: [],
              diagnostics: [
                {
                  file: typeof error?.file === "string" && error.file ? error.file : componentSpecFile,
                  line: Number.isInteger(error?.line) && error.line >= 1 ? error.line : 1,
                  rule: "a61-standalone-error",
                  component: componentId,
                  route: routeEntry.path,
                  state: leakStateName,
                  message: `Standalone fixture capture failed for ${componentId} at ${pName}: ${String(error?.message ?? error).split("\n")[0]}`,
                },
              ],
            });
            continue;
          }

          const ctxInfo = siteCap.leak.context ?? {
            chromeMode: siteCap.chromeMode,
            inDocsLayout: false,
            inMain: false,
            inProse: false,
          };
          const res = evaluateLeakCheck({
            componentId,
            route: routeEntry.path,
            state: leakStateName,
            standaloneValues: standalone.values,
            sitePageValues: siteCap.leak.values,
            chromeMode: ctxInfo.chromeMode,
            inDocsLayout: ctxInfo.inDocsLayout,
            inMain: ctxInfo.inMain,
            inProse: ctxInfo.inProse,
            file: siteHtmlFile,
          });
          leakProfiles.push({
            profile: pName,
            ok: res.ok,
            chromeMode: res.chromeMode,
            inDocsLayout: res.inDocsLayout,
            inMain: res.inMain,
            inProse: res.inProse,
            gateEligible: res.gateEligible,
            differences: res.differences.map((d) => ({ ...d, profile: pName })),
            diagnostics: res.diagnostics.map((d) => ({ ...d, profile: pName })),
          });
        }
      }
    }

    if (runLeakCheck) {
      leakCheckResult = aggregateLeakProfiles({
        componentId,
        route: routeEntry.path,
        state: leakStateName,
        profiles: leakProfiles,
      });
    }
  } finally {
    aborted = true;
    const steps = [];
    for (const ctx of [...activeContexts]) {
      activeContexts.delete(ctx);
      steps.push({ label: "active-context", fn: () => ctx.close() });
    }
    if (browser) steps.push({ label: "browser", fn: () => browser.close() });
    if (harnessServer) steps.push({ label: "vite-harness", fn: () => harnessServer.close() });
    if (siteServer.listening) {
      steps.push({ label: "site-server", fn: () => new Promise((resolve) => siteServer.close(() => resolve())) });
    }
    if (cacheDir) steps.push({ label: "vite-cache", fn: () => rmSync(cacheDir, { recursive: true, force: true }) });
    const outerCleanupErrors = await runCleanupAll(steps, cleanupTimeoutMs);
    cleanupErrors.push(...outerCleanupErrors);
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
        file: siteHtmlFile,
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

  const cleanupDiagnostics = cleanupErrors.map((ce) => ({
    file: "scripts/tooling/page-check.mjs",
    line: 1,
    rule: "cleanup-warning",
    message: `Cleanup (${ce.label}) failed: ${ce.error}`,
  }));

  const diagnostics = [
    ...(pageCompare?.diagnostics ?? []),
    ...(leakCheckResult?.diagnostics ?? []),
    ...cleanupDiagnostics,
  ];
  const ok =
    (pageCompare ? pageCompare.pass : true) &&
    (leakCheckResult ? leakCheckResult.ok : true) &&
    cleanupDiagnostics.length === 0;

  const strippedCaptures = pageCompare
    ? pageCompare.captures.map(({ record, ...rest }) => {
        void record;
        return rest;
      })
    : [];

  const report = {
    ok,
    mode: options.mode,
    component: routeEntry.id,
    route: routeEntry.path,
    routeId: routeEntry.id,
    v138Hash: routeEntry.v138Hash,
    chromeMode: detectedChromeMode,
    environment,
    matrix,
    captures: strippedCaptures,
    pageCompare: pageCompare ? { ...pageCompare, captures: strippedCaptures } : null,
    leakCheck: leakCheckResult,
    ...(leakNotRun ? { leakNotRun } : {}),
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
  const flushAndExit = (code) => {
    process.stdout.write("", () => {
      process.stderr.write("", () => {
        process.exit(code);
      });
    });
  };
  run(argv).then(
    (code) => {
      flushAndExit(code);
    },
    (error) => {
      const isRefusal = error?.name === "Refusal" || error?.constructor?.name === "Refusal";
      const message = String(error?.message ?? error);
      const file = typeof error?.file === "string" && error.file ? error.file : "scripts/tooling/page-check.mjs";
      const line = Number.isInteger(error?.line) && error.line >= 1 ? error.line : 1;
      if (wantsJson) {
        process.stdout.write(
          `${JSON.stringify(
            {
              ok: false,
              mode: "error",
              diagnostics: [
                {
                  file,
                  line,
                  rule: isRefusal ? "refusal" : "runtime-error",
                  message,
                },
              ],
            },
            null,
            2,
          )}\n`,
        );
      } else {
        process.stderr.write(`page-check: ${message}\n`);
      }
      flushAndExit(isRefusal ? 2 : 1);
    },
  );
}
