#!/usr/bin/env node
// Theme 5.0 page-check harness (D2-06, #372):
// 1. Route-to-v1.38 page map inspection (--list-map).
// 2. Full-page compare (above + below fold): runs a built site page against its pinned
//    docs-site-v1.38.html #<id> under P5's rules (A48 raster-only, A55.1 scrollLayer,
//    A59a rectDelta, A61.1 allow data).
// 3. A61 docs-CSS leak check: compares a component's computed values inside its site page
//    against its standalone @j3w1/ui harness values through P5's compareValues(),
//    preserving fixture inputs and interaction state drives, and requiring affirmative
//    J3DocsLayout + J3Prose context for gate eligibility.
//
// A52 boundary: only Node built-ins are imported statically so malformed repo inputs
// (such as theme.json or exports/ui/components.json) are caught inside the --json handler.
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
const MAX_FULL_PAGE_CSS_HEIGHT = 16_000;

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

function displayPath(filePath) {
  const resolved = path.resolve(filePath);
  const rel = path.relative(REPO_ROOT, resolved);
  if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) {
    return rel.split(path.sep).join("/");
  }
  return resolved.split(path.sep).join("/");
}

function realFonts(repoRoot) {
  const manifestPath = path.join(repoRoot, "fonts/manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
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

async function prepare(page, scale, remaining, withDeadline) {
  const faces = await withDeadline(
    page.evaluate(async (textScale) => {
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

/**
 * Measure full-page landmarks (main, h1, and every visible section heading across the
 * full document including below-fold sections) for A61.3 page comparison.
 */
async function measurePageLandmarks(page, rootSelector, families, remaining, withDeadline) {
  await loadPartFonts(page, rootSelector, { main: ":scope", h1: "h1" }, remaining, withDeadline);
  return withDeadline(
    page.evaluate(({ rootSelector: sel, properties, families: fontFamilies }) => {
      const root = document.querySelector(sel);
      if (!root) return { found: false, values: {}, rects: {}, sectionCount: 0 };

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

      const values = {};
      const rects = {};
      recordNode("main", root, values, rects);
      const h1 = root.querySelector("h1");
      if (h1) recordNode("h1", h1, values, rects);

      // Measure below-fold and in-page section headings keyed deterministically by id.
      const seen = new Set();
      let sectionCount = 0;
      for (const heading of root.querySelectorAll("h2[id], section[id] > h2, .ds[id] > h2")) {
        const id = heading.id || heading.parentElement?.id || "";
        if (!id || seen.has(id)) continue;
        seen.add(id);
        recordNode(`section:${id}`, heading, values, rects);
        sectionCount += 1;
      }

      return {
        found: true,
        values,
        rects,
        sectionCount,
        viewport: { width: innerWidth, height: innerHeight },
      };
    }, { rootSelector, properties: PROPERTIES, families }),
    remaining(),
    "measure-page-landmarks",
  );
}

/**
 * Capture full scrollable page content (including below-fold sections inside J3ScrollArea
 * on v1.38 or document scrolling on VitePress) by stitching viewport tiles with stitchVerticalPngs.
 */
async function captureFullScrollablePng(page, { rootSelector, dpr, remaining, withDeadline, stitchVerticalPngs }) {
  const scrollInfo = await withDeadline(
    page.evaluate(({ rootSelector: sel, maxCssHeight }) => {
      const root = document.querySelector(sel);
      // Locate the vertical scroll host: nearest scrollable ancestor of root (e.g. J3ScrollArea
      // viewport on v1.38 or docs layout) or document.scrollingElement.
      let scroller = null;
      for (let node = root?.parentElement; node && node !== document.body; node = node.parentElement) {
        const st = getComputedStyle(node);
        if (/(auto|scroll|overlay)/.test(st.overflowY) && node.scrollHeight > node.clientHeight + 1) {
          scroller = node;
          break;
        }
      }
      if (!scroller) scroller = document.scrollingElement || document.documentElement;
      const isDocument = scroller === document.scrollingElement || scroller === document.documentElement || scroller === document.body;
      const clientHeight = isDocument ? innerHeight : scroller.clientHeight;
      const rawScrollHeight = Math.max(clientHeight, scroller.scrollHeight);
      const clampedHeight = Math.min(rawScrollHeight, maxCssHeight);
      return {
        isDocument,
        clientHeight: Math.max(1, clientHeight),
        scrollHeight: rawScrollHeight,
        clampedHeight,
        truncated: rawScrollHeight > maxCssHeight,
      };
    }, { rootSelector, maxCssHeight: MAX_FULL_PAGE_CSS_HEIGHT }),
    remaining(),
    "measure-scroll-height",
  );

  // If everything fits in one viewport, take one clean screenshot.
  if (scrollInfo.clampedHeight <= scrollInfo.clientHeight + 1) {
    const png = await withDeadline(
      page.screenshot({ animations: "disabled", caret: "hide", scale: "device" }),
      remaining(),
      "screenshot-single",
    );
    return {
      png,
      fullHeight: scrollInfo.clampedHeight,
      tilesCaptured: 1,
      belowFoldCovered: true,
      truncated: scrollInfo.truncated,
    };
  }

  // If document itself scrolls, Playwright's fullPage screenshot captures exact full content;
  // if an inner scroll container scrolls (like v1.38's J3ScrollArea .main), scroll & stitch tiles!
  if (scrollInfo.isDocument && !scrollInfo.truncated) {
    const png = await withDeadline(
      page.screenshot({ fullPage: true, animations: "disabled", caret: "hide", scale: "device" }),
      remaining(),
      "screenshot-fullpage",
    );
    return {
      png,
      fullHeight: scrollInfo.clampedHeight,
      tilesCaptured: 1,
      belowFoldCovered: true,
      truncated: false,
    };
  }

  const tiles = [];
  const step = scrollInfo.clientHeight;
  for (let offsetCss = 0; offsetCss < scrollInfo.clampedHeight; offsetCss += step) {
    const targetScroll = Math.min(offsetCss, Math.max(0, scrollInfo.clampedHeight - step));
    const actualScroll = await withDeadline(
      page.evaluate(({ rootSelector: sel, y }) => {
        const root = document.querySelector(sel);
        let scroller = null;
        for (let node = root?.parentElement; node && node !== document.body; node = node.parentElement) {
          const st = getComputedStyle(node);
          if (/(auto|scroll|overlay)/.test(st.overflowY) && node.scrollHeight > node.clientHeight + 1) {
            scroller = node;
            break;
          }
        }
        if (!scroller) scroller = document.scrollingElement || document.documentElement;
        scroller.scrollTop = y;
        return scroller.scrollTop;
      }, { rootSelector, y: targetScroll }),
      remaining(),
      `scroll-tile-${offsetCss}`,
    );
    await settle(page, remaining, withDeadline);
    const png = await withDeadline(
      page.screenshot({ animations: "disabled", caret: "hide", scale: "device" }),
      remaining(),
      `screenshot-tile-${offsetCss}`,
    );
    tiles.push({ png, offsetY: Math.round(actualScroll * dpr) });
    if (targetScroll >= scrollInfo.clampedHeight - step) break;
  }

  // Restore scrollTop to 0 after capture.
  await withDeadline(
    page.evaluate((sel) => {
      const root = document.querySelector(sel);
      for (let node = root?.parentElement; node && node !== document.body; node = node.parentElement) {
        const st = getComputedStyle(node);
        if (/(auto|scroll|overlay)/.test(st.overflowY) && node.scrollHeight > node.clientHeight + 1) {
          node.scrollTop = 0;
          return;
        }
      }
      if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    }, rootSelector),
    remaining(),
    "restore-scroll",
  );

  const stitched = stitchVerticalPngs(tiles, Math.round(scrollInfo.clampedHeight * dpr));
  return {
    png: stitched,
    fullHeight: scrollInfo.clampedHeight,
    tilesCaptured: tiles.length,
    belowFoldCovered: true,
    truncated: scrollInfo.truncated,
  };
}

async function driveSpecimen(page, selector, how, partSelector, remaining, withDeadline, { scopeSelector = null } = {}) {
  if (how === "rest") return;
  const scopedSel = scopeSelector ? `:is(${scopeSelector}) ${selector}` : selector;
  const part = await withDeadline(
    page.locator(scopedSel).first().evaluateHandle((root, partSel) => {
      const found = partSel === ":scope" ? [root] : [...root.querySelectorAll(partSel)];
      if (found.length !== 1) throw new Error(`Drive target ${partSel} matched ${found.length}, expected 1`);
      return found[0];
    }, partSelector),
    remaining(),
    `locate-drive-${how}`,
  );
  const center = async () => {
    const box = await withDeadline(part.boundingBox(), remaining(), `bbox-${how}`);
    if (!box) throw new Error(`Drive target ${partSelector} has no bounding box`);
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  if (how === "hover") {
    const [cx, cy] = await center();
    await withDeadline(page.mouse.move(cx, cy), remaining(), "mouse-hover");
  } else if (how === "pressed") {
    const [cx, cy] = await center();
    await withDeadline(page.mouse.move(cx, cy), remaining(), "mouse-move-press");
    await withDeadline(page.mouse.down(), remaining(), "mouse-down");
  } else if (how === "focus") {
    // Enter keyboard focus modality via real Tab input, then focus the target so :focus-visible
    // engages deterministically regardless of surrounding page tab order.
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
}

async function measureSpecimen(page, selector, parts, families, target, remaining, withDeadline, { scopeSelector = null } = {}) {
  await loadPartFonts(page, selector, parts, remaining, withDeadline, { scopeSelector });
  return withDeadline(
    page.evaluate(
      ({ selector: sel, parts: partMap, properties, families: fontFamilies, target: targetPart, scopeSelector: scopeSel }) => {
        const scope = scopeSel ? document.querySelector(scopeSel) : document;
        const root = scope ? scope.querySelector(sel) : null;
        if (!root) return { found: false, values: {}, rects: {}, context: null };

        const values = {};
        const rects = {};
        const nodes = {};
        for (const [name, partSel] of Object.entries(partMap)) {
          const found = partSel === ":scope" ? [root] : [...root.querySelectorAll(partSel)];
          if (found.length !== 1) {
            throw new Error(`Part ${name} (${partSel}) matched ${found.length}, expected 1 under ${sel}`);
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
        const node = nodes[targetPart];
        const driven =
          targetPart === "root" || !node
            ? null
            : {
                part: targetPart,
                hover: String(node.matches(":hover")),
                focus: String(node === active || node.contains(active)),
                "focus-visible": String((node === active || node.contains(active)) && Boolean(active?.matches?.(":focus-visible"))),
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
      { selector, parts, properties: PROPERTIES, families, target, scopeSelector },
    ),
    remaining(),
    "measure-specimen",
  );
}

const reachedOn = (result, how) => (result.driven ?? result.values.input)?.[REACHED[how]] === "true";

function diffImages(v138Png, sitePng, { PNG, pixelDifference }) {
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

async function openContext(browser, profile, origin, visualOptions) {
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

async function captureV138Page(
  browser,
  { origin, reference, fonts, v138Hash, profile, visualClock, visualOptions, assertVisualEnvironment, remaining, withDeadline, stitchVerticalPngs, extractSpec },
) {
  const ctx = await openContext(browser, profile, origin, visualOptions);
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
    await withDeadline(page.goto(`${V138_PAGE}#${v138Hash}`), remaining(), "v138-goto");
    await withDeadline(
      page.locator(`main[data-page="${v138Hash}"]`).waitFor({ state: "visible", timeout: Math.min(15_000, remaining()) }),
      remaining(),
      "v138-wait-main",
    );
    await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr });
    await prepare(page, profile.scale, remaining, withDeadline);

    // Optional extraction of kit.copy and container width for A61 leak-check equivalence.
    let extractedInputs = null;
    if (extractSpec) {
      extractedInputs = await withDeadline(
        page.evaluate(({ selector, parts, copySpec, wantWidth }) => {
          const root = document.querySelector(selector);
          if (!root) return null;
          const copy = Object.fromEntries(
            Object.entries(copySpec ?? {}).map(([name, { part, attribute, text }]) => {
              const node = parts[part] === ":scope" ? root : root.querySelector(parts[part]);
              return [name, (text ? node?.textContent : node?.getAttribute(attribute)) ?? null];
            }),
          );
          let containerWidth = null;
          if (wantWidth && root.parentElement) {
            const parent = root.parentElement;
            const box = getComputedStyle(parent);
            const edges = ["border-left-width", "border-right-width", "padding-left", "padding-right"].reduce(
              (sum, key) => sum + parseFloat(box.getPropertyValue(key)),
              0,
            );
            const scrollbar =
              parent.offsetWidth - parent.clientWidth - parseFloat(box.borderLeftWidth) - parseFloat(box.borderRightWidth);
            containerWidth = parent.getBoundingClientRect().width - edges - Math.max(0, scrollbar);
          }
          return { copy, containerWidth };
        }, {
          selector: extractSpec.v138Selector,
          parts: extractSpec.parts,
          copySpec: extractSpec.copySpec,
          wantWidth: Boolean(extractSpec.widthMode),
        }),
        remaining(),
        "v138-extract-inputs",
      );
    }

    const measured = await measurePageLandmarks(page, `main[data-page="${v138Hash}"]`, fonts.families, remaining, withDeadline);
    const full = await captureFullScrollablePng(page, {
      rootSelector: `main[data-page="${v138Hash}"]`,
      dpr: profile.dpr,
      remaining,
      withDeadline,
      stitchVerticalPngs,
    });
    requestsClean("v1.38");
    return { ...measured, ...full, extractedInputs, blocked, fonts: [...served].sort() };
  } finally {
    await ctx.close();
  }
}

async function captureSitePage(
  browser,
  {
    origin,
    fonts,
    fullPath,
    profile,
    leakSelector,
    leakParts,
    leakDrive,
    leakTargetPart,
    visualClock,
    visualOptions,
    assertVisualEnvironment,
    remaining,
    withDeadline,
    stitchVerticalPngs,
    needFullPng,
  },
) {
  const ctx = await openContext(browser, profile, origin, visualOptions);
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
    const response = await withDeadline(page.goto(fullPath, { waitUntil: "networkidle" }), remaining(), "site-goto");
    if (!response || response.status() >= 400) {
      throw new Error(`Site route ${fullPath} returned HTTP ${response ? response.status() : "no response"}`);
    }
    await withDeadline(page.addStyleTag({ url: `${KIT_FONTS}fonts.css` }), remaining(), "site-fonts-css");
    await withDeadline(page.addStyleTag({ content: KIT_MOTION_CSS_INLINE }), remaining(), "site-motion-css");
    await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr });
    await prepare(page, profile.scale, remaining, withDeadline);

    // Affirmative chrome mode check (placeholder vs affirmative J3DocsLayout vs unknown).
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

    const measured = await measurePageLandmarks(page, "main, #main", fonts.families, remaining, withDeadline);
    const full = needFullPng
      ? await captureFullScrollablePng(page, {
          rootSelector: "main, #main",
          dpr: profile.dpr,
          remaining,
          withDeadline,
          stitchVerticalPngs,
        })
      : { png: null, fullHeight: null, tilesCaptured: 0, belowFoldCovered: false, truncated: false };

    // A61 leak specimen: strictly scoped inside <main> / #main (never nav or document-wide chrome).
    let leak = null;
    if (leakSelector) {
      const hasInMain = await withDeadline(
        page.evaluate((sel) => {
          const main = document.querySelector("main, #main");
          return Boolean(main && main.querySelector(sel));
        }, leakSelector),
        remaining(),
        "check-specimen-in-main",
      );
      if (!hasInMain) {
        leak = { found: false, values: {}, rects: {}, context: { chromeMode: pageChromeMode, inDocsLayout: false, inMain: false, inProse: false } };
      } else {
        if (leakDrive && leakDrive !== "rest") {
          await driveSpecimen(page, leakSelector, leakDrive, leakParts[leakTargetPart] ?? ":scope", remaining, withDeadline, {
            scopeSelector: "main, #main",
          });
        }
        leak = await measureSpecimen(
          page,
          leakSelector,
          leakParts ?? { root: ":scope" },
          fonts.families,
          leakTargetPart ?? "root",
          remaining,
          withDeadline,
          { scopeSelector: "main, #main" },
        );
        if (REACHED[leakDrive] && !reachedOn(leak, leakDrive)) {
          const err = new Error(`Site specimen ${leakSelector} did not reach ${leakDrive} by real input`);
          err.chromeMode = pageChromeMode;
          throw err;
        }
      }
    }

    requestsClean("Site");
    return { ...measured, ...full, leak, chromeMode: pageChromeMode, blocked, fonts: [...served].sort() };
  } finally {
    await ctx.close();
  }
}

const KIT_MOTION_CSS_INLINE =
  "@media (prefers-reduced-motion: reduce) { #parity *, #parity *::before, #parity *::after, main *, main *::before, main *::after { " +
  "transition-duration: 0.01ms !important; transition-delay: 0s !important; } }";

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
  },
) {
  const ctx = await openContext(browser, profile, harnessOrigin, visualOptions);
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
    await assertVisualEnvironment(page, { ...visualOptions, deviceScaleFactor: profile.dpr });
    await prepare(page, profile.scale, remaining, withDeadline);
    if (how && how !== "rest") {
      await driveSpecimen(page, state.kit, how, component.parts[targetPart] ?? ":scope", remaining, withDeadline);
    }
    const measured = await measureSpecimen(page, state.kit, component.parts, fonts.families, targetPart ?? "root", remaining, withDeadline);
    if (!measured.found) {
      throw new Error(`Standalone fixture selector ${state.kit} not found for ${component.id}`);
    }
    if (REACHED[how] && !reachedOn(measured, how)) {
      throw new Error(`Standalone specimen ${component.id} (${state.kit}) did not reach ${how} by real input`);
    }
    requestsClean("Standalone");
    return measured;
  } finally {
    await ctx.close();
  }
}

export async function run(argv) {
  // Dynamic imports inside run() so even malformed theme.json or exports/ui/components.json
  // are caught cleanly by the A52 --json error handler (a1.7).
  const [pageCheckMod, parityLib, pageMapMod, routesMod, visualMod, parityMod, staticServerMod, pngjsMod] =
    await Promise.all([
      import("../../site/lib/page-check.mjs"),
      import("./parity-lib.mjs"),
      import("../../site/lib/page-map.mjs"),
      import("../../site/lib/routes.mjs"),
      import("../ci/visual.mjs"),
      import("./parity.mjs"),
      import("./static-server.mjs"),
      import("pngjs"),
    ]);

  const {
    aggregateLeakProfiles,
    evaluateLeakCheck,
    fileRefusal,
    formatPageCheckJson,
    formatPageCheckMarkdown,
    jsonErrorLine,
    judgePageCaptures,
    loadPreviousPageSummary,
    parsePageCheckArgs,
    runCleanupAll,
    stitchVerticalPngs,
    validatePageAllowList,
    withDeadline,
  } = pageCheckMod;
  const {
    captureFacts,
    checkOutput,
    compareValues,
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
  const { assertVisualBrowser, assertVisualEnvironment, pixelDifference, visualClock, visualOptions, visualSystem } = visualMod;
  const { mountFixtureInPage } = parityMod;
  const { listen, serveTree } = staticServerMod;
  const { PNG } = pngjsMod;

  const options = parsePageCheckArgs(argv);
  const deadline = Date.now() + options.timeout;
  const remaining = () => Math.max(0, deadline - Date.now());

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
        `Route-to-v1.38 map: ${pageMap.counts.mapped}/${pageMap.counts.total} current site routes mapped (${pageMap.counts.noV138Reference} no-v1.38-reference, A47.2)\n`,
      );
      for (const entry of pageMap.routes) {
        const target = entry.status === "mapped" ? `#${entry.v138Hash}` : `no-v138-reference (${entry.noV138Reason})`;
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
  const runLeakCheck = options.mode === "leak" || (options.mode === "both" && Boolean(componentId));

  if (options.mode === "leak" && !componentId) {
    throw fileRefusal(`--mode leak on non-component route ${routeEntry.path} requires --component <j3id>`);
  }

  let componentSpec = null;
  let componentDeclared = null;
  let leakStateName = null;
  let leakState = null;
  let leakDrive = "rest";
  let leakTargetPart = "root";
  let needsV138ForCopy = false;

  if (runLeakCheck) {
    const specRel = `packages/ui/tests/parity/${componentId}.mjs`;
    try {
      componentSpec = await loadComponent(componentId);
    } catch (error) {
      throw fileRefusal(error.message, specRel, 1);
    }
    componentDeclared = declaredProps(componentSpec.kit.component);
    const stateKeys = Object.keys(componentSpec.states);
    if (options.state) {
      if (!componentSpec.states[options.state]) {
        throw fileRefusal(`${componentId} has no parity state ${JSON.stringify(options.state)}`, specRel, 1);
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
        specRel,
        1,
      );
    }
  }

  const needsV138 = (runPageCompare && routeEntry.status === "mapped") || needsV138ForCopy;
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
  const siteHtmlFile = displayPath(path.join(distDir, routeEntry.outputHtml ?? (routeEntry.path === "/" ? "index.html" : `${routeEntry.path.slice(1)}index.html`)));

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
      throw fileRefusal(error.message, displayPath(options.reference), 1);
    }
  }

  let allowEntries = [];
  if (options.allow) {
    const resolvedAllow = path.resolve(options.allow);
    const allowDisplay = displayPath(resolvedAllow);
    let allowText;
    try {
      allowText = readFileSync(resolvedAllow, "utf8");
    } catch (error) {
      throw fileRefusal(`Cannot read --allow ${allowDisplay}: ${error.message}`, allowDisplay, 1);
    }
    let allowRaw;
    try {
      allowRaw = JSON.parse(allowText);
    } catch (error) {
      throw fileRefusal(`Cannot parse --allow ${allowDisplay}: ${error.message}`, allowDisplay, jsonErrorLine(allowText, error));
    }
    allowEntries = validatePageAllowList(allowRaw, { file: allowDisplay }).entries;
  }

  const previous = options.previous ? loadPreviousPageSummary(options.previous) : null;
  const fonts = realFonts(repoRoot);

  const { chromium } = await import("@playwright/test");
  const siteServer = serveTree({ root: distDir, base: SITE_BASE });
  let harnessServer = null;
  let cacheDir = null;
  let browser = null;

  const pageCaptures = [];
  const artifacts = new Map();
  let detectedChromeMode = "unknown";
  let leakCheckResult = null;
  let environment = null;
  let cleanupErrors = [];

  try {
    await withDeadline(listen(siteServer, options.port, "127.0.0.1", "page-check site server"), remaining(), "site-server-listen");
    const siteOrigin = `http://127.0.0.1:${options.port}`;

    let harnessOrigin = null;
    if (runLeakCheck) {
      const { createServer } = await import("vite");
      cacheDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-pagecheck-vite-"));
      harnessServer = await withDeadline(
        createServer({
          configFile: path.join(repoRoot, "packages/ui/vite.browser.config.ts"),
          cacheDir,
          server: { host: "127.0.0.1", port: 0, strictPort: false, hmr: false },
          logLevel: "warn",
          clearScreen: false,
        }),
        remaining(),
        "vite-create-server",
      );
      await withDeadline(harnessServer.listen(), remaining(), "vite-listen");
      const addr = harnessServer.httpServer.address();
      harnessOrigin = `http://127.0.0.1:${addr.port}`;
    }

    browser = await withDeadline(chromium.launch({ headless: true }), remaining(), "chromium-launch");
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
          leakDrive,
          leakTargetPart,
          visualClock,
          visualOptions,
          assertVisualEnvironment,
          remaining,
          withDeadline,
          stitchVerticalPngs,
          needFullPng: runPageCompare && routeEntry.status === "mapped",
        });
        detectedChromeMode = siteCap.chromeMode;
      } catch (error) {
        if (error?.chromeMode) detectedChromeMode = error.chromeMode;
        siteError = String(error.message ?? error).split("\n")[0];
      }

      let v138Cap = null;
      let v138Error = null;
      if (needsV138 && !siteError) {
        try {
          v138Cap = await captureV138Page(browser, {
            origin: siteOrigin,
            reference,
            fonts,
            v138Hash: routeEntry.v138Hash ?? componentSpec?.v138?.hash,
            profile,
            visualClock,
            visualOptions,
            assertVisualEnvironment,
            remaining,
            withDeadline,
            stitchVerticalPngs,
            extractSpec: needsV138ForCopy
              ? {
                  v138Selector: leakState.v138,
                  parts: componentSpec.parts,
                  copySpec: componentSpec.kit.copy,
                  widthMode: componentSpec.kit.width,
                }
              : null,
          });
        } catch (error) {
          v138Error = String(error.message ?? error).split("\n")[0];
        }
      }

      if (runPageCompare && routeEntry.status === "mapped") {
        const capture = {
          state: "page",
          profile,
          differences: [],
          pixels: { changed: 0 },
          ...(options.scrollLayer ? { scrollLayer: true } : {}),
        };
        pageCaptures.push(capture);
        if (siteError || v138Error) {
          capture.error = siteError ?? v138Error;
        } else {
          const diff = diffImages(v138Cap.png, siteCap.png, { PNG, pixelDifference });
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
          capture.coverage = {
            v138FullHeight: v138Cap.fullHeight,
            v138Tiles: v138Cap.tilesCaptured,
            v138Sections: v138Cap.sectionCount,
            siteFullHeight: siteCap.fullHeight,
            siteTiles: siteCap.tilesCaptured,
            siteSections: siteCap.sectionCount,
            belowFoldCovered: Boolean(v138Cap.belowFoldCovered && siteCap.belowFoldCovered),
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
        if (siteError) {
          leakProfiles.push({
            profile: pName,
            ok: false,
            chromeMode: detectedChromeMode,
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
                message: `Site capture failed at ${pName}: ${siteError}`,
              },
            ],
          });
        } else if (!siteCap.leak || !siteCap.leak.found) {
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
                rule: "a61-component-not-mounted",
                component: componentId,
                route: routeEntry.path,
                state: leakStateName,
                message: `Component selector ${JSON.stringify(leakSelector)} not found inside <main> of ${routeEntry.path} at ${pName} (chromeMode=${siteCap.chromeMode})`,
              },
            ],
          });
        } else {
          if (needsV138ForCopy && (!v138Cap || !v138Cap.extractedInputs)) {
            leakProfiles.push({
              profile: pName,
              ok: false,
              chromeMode: siteCap.leak.context?.chromeMode ?? siteCap.chromeMode,
              gateEligible: false,
              differences: [],
              diagnostics: [
                {
                  file: `packages/ui/tests/parity/${componentId}.mjs`,
                  line: 1,
                  rule: "a61-missing-fixture-inputs",
                  component: componentId,
                  route: routeEntry.path,
                  state: leakStateName,
                  message: `Could not extract required v1.38 fixture inputs for ${componentId} at ${pName}: ${v138Error ?? "specimen not found"}`,
                },
              ],
            });
            continue;
          }
          const standalone = await captureStandaloneComponent(browser, {
            harnessOrigin,
            fonts,
            component: componentSpec,
            state: leakState,
            profile,
            declared: componentDeclared,
            copy: v138Cap?.extractedInputs?.copy ?? {},
            containerWidth: v138Cap?.extractedInputs?.containerWidth ?? null,
            how: leakDrive,
            targetPart: leakTargetPart,
            mountFixtureInPage,
            visualClock,
            visualOptions,
            assertVisualEnvironment,
            remaining,
            withDeadline,
          });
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
    const steps = [];
    if (browser) steps.push({ label: "browser", fn: () => browser.close() });
    if (harnessServer) steps.push({ label: "vite-harness", fn: () => harnessServer.close() });
    if (siteServer.listening) {
      steps.push({ label: "site-server", fn: () => new Promise((resolve) => siteServer.close(() => resolve())) });
    }
    if (cacheDir) steps.push({ label: "vite-cache", fn: () => rmSync(cacheDir, { recursive: true, force: true }) });
    cleanupErrors = await runCleanupAll(steps);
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
    // Top-level component + captures mirror P5 summary.json so --previous round-trips cleanly (A48.4).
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
      process.exitCode = isRefusal ? 2 : 1;
    },
  );
}
