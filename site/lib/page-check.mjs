/* Pure page-compare and A61 docs-CSS leak-check library for Theme 5.0 (D2-06, #372).
   Reuses scripts/tooling/parity-lib.mjs (P5 rules: A48 raster-only, A55.1 scrollLayer,
   A59a rectDelta, compareValues, judge) with A61.1 structured allow metadata and A52
   file-scoped diagnostics. No browser imports here so unit tests run directly in Node. */

import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { PNG } from "pngjs";
import {
  compareValues,
  DEFAULT_WIDTHS,
  DPRS,
  judge,
  NOT_COMPARABLE_OVERFLOW,
  profileName,
  Refusal,
  summarizeRasterOnly,
  TEXT_SCALES,
  TOUCH_WIDTH,
  WIDTHS,
} from "../../scripts/tooling/parity-lib.mjs";

export const PAGE_CHECK_MODES = Object.freeze(["both", "page", "leak"]);
export const CHROME_MODES = Object.freeze(["docs-chrome", "placeholder", "unknown"]);
export const DEFAULT_TIMEOUT_MS = 120_000;
export const CLEANUP_TIMEOUT_MS = 5_000;

const RECT_PROPERTIES = new Set(["x", "y", "width", "height"]);
const A61_ALLOW_KEYS = new Set([
  "id",
  "scope",
  "ruling",
  "removalTrigger",
  "state",
  "width",
  "dpr",
  "scale",
  "touch",
  "part",
  "property",
  "v138",
  "kit",
  "pixels",
  "rectDelta",
]);
const P5_ALLOW_KEYS = [
  "ruling",
  "state",
  "width",
  "dpr",
  "scale",
  "touch",
  "part",
  "property",
  "v138",
  "kit",
  "pixels",
  "rectDelta",
];
const PIN_KEYS = new Set(["v138Size", "kitSize", "v138Sha256", "kitSha256", "changed", "maxChannelDelta", "orZero"]);
const REMOVAL_TRIGGER_RE = /^(?:permanent|#([1-9]\d*))$/;
const SHA256_RE = /^[0-9a-f]{64}$/;
const CROP_SIZE_RE = /^([1-9]\d*)x([1-9]\d*)$/;
const PROFILE_NAME_RE = /^w(\d+)(-touch)?-dpr(\d+(?:\.\d+)?)-s(\d+(?:\.\d+)?)$/;

const USAGE = `Usage: node scripts/tooling/page-check.mjs [--list-map] [--mode both|page|leak]
  --route <path-or-id> [--v138 <docs-site-v1.38.html>] [--dist <site-dist-dir>]
  [--out <evidence-dir>] [--allow <allow.json>] [--frame <frame.json>] [--component <j3id>] [--state <name>]
  [--selector <css>] [--scroll-layer] [--widths ${DEFAULT_WIDTHS.join(",")}] [--dpr 1]
  [--scale ${TEXT_SCALES.join(",")}] [--touch] [--port 4187] [--timeout ${DEFAULT_TIMEOUT_MS}]
  [--previous <summary.json|dir>] [--json]`;

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && [Object.prototype, null].includes(Object.getPrototypeOf(value));

const isFractionalMatrixDpr = (dpr) =>
  typeof dpr === "number" && Number.isFinite(dpr) && DPRS.includes(dpr) && !Number.isInteger(dpr);

/** Create a Refusal carrying A52 file and line metadata. */
export function fileRefusal(message, file = "scripts/tooling/page-check.mjs", line = 1) {
  const err = new Refusal(message);
  err.file = file;
  err.line = line;
  return err;
}

/**
 * Extract a 1-based line number from a JSON SyntaxError message (mapping unexpected EOF
 * to the actual last line of the input text, a2.9).
 */
export function jsonErrorLine(text, error) {
  const msg = String(error?.message ?? "");
  const lineMatch = /line\s+(\d+)/i.exec(msg);
  if (lineMatch) return Math.max(1, Number(lineMatch[1]));
  const posMatch = /position\s+(\d+)/i.exec(msg);
  if (posMatch && typeof text === "string") {
    const pos = Math.min(text.length, Number(posMatch[1]));
    return text.slice(0, pos).split("\n").length;
  }
  if (/unexpected end/i.test(msg) && typeof text === "string" && text.length > 0) {
    return text.split("\n").length;
  }
  return 1;
}

function parseNumberList(raw, allowed, name) {
  const items = String(raw)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);
  if (!items.length) throw fileRefusal(`--${name} needs at least one value`);
  for (const item of items) {
    if (!Number.isFinite(item) || (allowed && !allowed.includes(item))) {
      throw fileRefusal(`--${name} ${item} is not one of ${allowed ? allowed.join(", ") : "valid numbers"}`);
    }
  }
  return [...new Set(items)];
}

/**
 * Parse CLI arguments for scripts/tooling/page-check.mjs with strict refusal checks.
 */
export function parsePageCheckArgs(argv) {
  const seen = new Set();
  const options = {
    listMap: false,
    mode: "both",
    route: null,
    reference: null,
    dist: null,
    out: null,
    allow: null,
    frame: null,
    component: null,
    state: null,
    selector: null,
    previous: null,
    scrollLayer: false,
    widths: DEFAULT_WIDTHS,
    dprs: [1],
    scales: [1],
    touch: false,
    port: 4187,
    timeout: DEFAULT_TIMEOUT_MS,
    asJson: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const markOnce = () => {
      if (seen.has(flag)) throw fileRefusal(`Duplicate ${flag} option\n${USAGE}`);
      seen.add(flag);
    };
    const nextValue = () => {
      markOnce();
      if (i + 1 >= argv.length || argv[i + 1].startsWith("--")) {
        throw fileRefusal(`${flag} needs a value\n${USAGE}`);
      }
      const val = argv[++i];
      if (!val.trim()) throw fileRefusal(`${flag} value must not be empty\n${USAGE}`);
      return val;
    };

    if (flag === "--list-map") {
      markOnce();
      options.listMap = true;
    } else if (flag === "--json") {
      markOnce();
      options.asJson = true;
    } else if (flag === "--touch") {
      markOnce();
      options.touch = true;
    } else if (flag === "--scroll-layer") {
      markOnce();
      options.scrollLayer = true;
    } else if (flag === "--mode") {
      const mode = nextValue();
      if (!PAGE_CHECK_MODES.includes(mode)) {
        throw fileRefusal(`--mode ${mode} must be one of ${PAGE_CHECK_MODES.join(", ")}\n${USAGE}`);
      }
      options.mode = mode;
    } else if (flag === "--route") {
      options.route = nextValue();
    } else if (flag === "--v138") {
      options.reference = nextValue();
    } else if (flag === "--dist") {
      options.dist = nextValue();
    } else if (flag === "--out") {
      options.out = nextValue();
    } else if (flag === "--allow") {
      options.allow = nextValue();
    } else if (flag === "--frame") {
      options.frame = nextValue();
    } else if (flag === "--component") {
      const comp = nextValue().toLowerCase();
      if (!/^j3[a-z0-9]+$/.test(comp)) {
        throw fileRefusal(`--component ${comp} must be a j3 component id`);
      }
      options.component = comp;
    } else if (flag === "--state") {
      options.state = nextValue();
    } else if (flag === "--selector") {
      options.selector = nextValue();
    } else if (flag === "--previous") {
      options.previous = nextValue();
    } else if (flag === "--widths") {
      options.widths = parseNumberList(nextValue(), WIDTHS, "widths");
    } else if (flag === "--dpr") {
      options.dprs = parseNumberList(nextValue(), DPRS, "dpr");
    } else if (flag === "--scale") {
      options.scales = parseNumberList(nextValue(), TEXT_SCALES, "scale");
    } else if (flag === "--port") {
      const port = Number(nextValue());
      if (!Number.isInteger(port) || port < 1024 || port > 65535) {
        throw fileRefusal("--port must be an integer between 1024 and 65535");
      }
      options.port = port;
    } else if (flag === "--timeout") {
      const timeout = Number(nextValue());
      if (!Number.isInteger(timeout) || timeout < 50 || timeout > 3_600_000) {
        throw fileRefusal("--timeout must be an integer between 50 and 3600000 ms");
      }
      options.timeout = timeout;
    } else {
      throw fileRefusal(`Unknown argument ${flag}\n${USAGE}`);
    }
  }

  if (!options.listMap && !options.route) {
    throw fileRefusal(`Missing --route\n${USAGE}`);
  }
  return options;
}

/**
 * Load a previous page-check summary.json (or directory containing summary.json)
 * for A48.4 same-Chromium raster-only delta reporting. Strictly requires actual
 * page-compare captures (rejects leak-only summaries, skipped A47.2 summaries,
 * and empty capture arrays so non-page summaries cannot silently compare, a2.1).
 */
export function loadPreviousPageSummary(previousArg) {
  if (!previousArg) return null;
  const resolved = path.resolve(previousArg);
  let file = resolved;
  try {
    if (statSync(resolved).isDirectory()) file = path.join(resolved, "summary.json");
  } catch {
    throw fileRefusal(`Cannot read --previous ${previousArg}`, previousArg, 1);
  }
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch (error) {
    throw fileRefusal(`Cannot read --previous ${file}: ${error.message}`, file, 1);
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw fileRefusal(`Cannot parse --previous ${file}: ${error.message}`, file, jsonErrorLine(text, error));
  }
  if (!isPlainObject(parsed)) {
    throw fileRefusal(`Cannot read --previous ${file}: expected a JSON object`, file, 1);
  }
  if (parsed.mode === "leak") {
    throw fileRefusal(`Cannot use --previous ${file}: leak-only summary contains no page-compare captures`, file, 1);
  }
  if (parsed.pageCompare?.skipped === true) {
    throw fileRefusal(`Cannot use --previous ${file}: skipped no-v1.38-reference summary contains no page-compare captures`, file, 1);
  }

  const component = typeof parsed.component === "string" ? parsed.component : parsed.routeId;
  const hasPageCompareProp =
    Object.hasOwn(parsed, "pageCompare") && parsed.pageCompare !== null && parsed.pageCompare !== undefined;
  const hasTopLevelCapturesProp = Object.hasOwn(parsed, "captures") && parsed.captures !== undefined;

  if (hasPageCompareProp && (!isPlainObject(parsed.pageCompare) || !Array.isArray(parsed.pageCompare.captures))) {
    throw fileRefusal(`Cannot read --previous ${file}: pageCompare.captures must be an array`, file, 1);
  }
  if (hasTopLevelCapturesProp && !Array.isArray(parsed.captures)) {
    throw fileRefusal(`Cannot read --previous ${file}: top-level captures must be an array`, file, 1);
  }

  const pageCompareCaptures = hasPageCompareProp ? parsed.pageCompare.captures : null;
  const topLevelCaptures = hasTopLevelCapturesProp ? parsed.captures : null;
  if (pageCompareCaptures && topLevelCaptures && !isDeepStrictEqual(pageCompareCaptures, topLevelCaptures)) {
    throw fileRefusal(
      `Cannot read --previous ${file}: top-level captures and pageCompare.captures disagree`,
      file,
      1,
    );
  }
  const captures = pageCompareCaptures ?? topLevelCaptures;

  if (typeof component !== "string" || !component || !Array.isArray(captures)) {
    throw fileRefusal(
      `Cannot read --previous ${file}: expected component/routeId and pageCompare.captures/captures`,
      file,
      1,
    );
  }
  if (captures.length === 0) {
    throw fileRefusal(`Cannot use --previous ${file}: summary has zero page-compare captures`, file, 1);
  }
  const measuredCaptures = [];
  const errorCaptures = [];
  for (let i = 0; i < captures.length; i += 1) {
    const item = captures[i];
    if (!isPlainObject(item) || item.state !== "page") {
      const badState = item?.state;
      throw fileRefusal(
        `Cannot use --previous ${file}: captures[${i}] has state ${JSON.stringify(badState)}, expected "page" (component parity summaries are not page baselines)`,
        file,
        1,
      );
    }
    const isExplicitError =
      (typeof item.error === "string" && item.error.length > 0) || item.notComparable === true;
    if (isExplicitError) {
      if (item.profile !== undefined && !isValidSavedProfile(item.profile)) {
        throw fileRefusal(`Cannot use --previous ${file}: captures[${i}] has an invalid profile`, file, 1);
      }
      errorCaptures.push(item);
      continue;
    }
    const problem = completedPageCaptureProblem(item);
    if (problem) {
      throw fileRefusal(`Cannot use --previous ${file}: captures[${i}] ${problem}`, file, 1);
    }
    measuredCaptures.push(item);
  }
  if (measuredCaptures.length === 0) {
    throw fileRefusal(
      `Cannot use --previous ${file}: summary has zero completed comparable page captures with profile, facts, and pixel comparison`,
      file,
      1,
    );
  }

  // Normalize and validate the ONE authoritative array of measured page captures directly through
  // P5's summarizeRasterOnly(), preserving explicit error rows separately without counting them
  // as measured coverage (a4.2, a6.2).
  const normalized = {
    component,
    environment: parsed.environment,
    matrix: parsed.matrix,
    captures: measuredCaptures,
    ...(errorCaptures.length > 0 ? { errorCaptures } : {}),
  };
  const probe = summarizeRasterOnly([], {
    componentId: component,
    browser: parsed.environment?.browser ?? null,
    previous: normalized,
  });
  if (!probe.compared) {
    throw fileRefusal(`Cannot read --previous ${file}: ${probe.comparisonNote}`, file, 1);
  }
  return normalized;
}

/**
 * Stitch vertical viewport/scrollport PNG tiles into a single full-content PNG
 * for below-fold pixel comparison (A61.3). Each tile `{ png, offsetX?, offsetY, cropTop? }`
 * places rows starting at `cropTop` (default 0) into `(offsetX, offsetY)` in device pixels,
 * capped strictly to `totalDeviceHeight` so no fixed chrome or repeated strip overlaps.
 */
export function stitchVerticalPngs(tiles, totalDeviceHeight, { width: explicitWidth = 0, fillRgba = null } = {}) {
  if (!Array.isArray(tiles) || tiles.length === 0) {
    throw new Error("stitchVerticalPngs requires at least one tile");
  }
  const decoded = tiles.map((tile) => ({
    offsetX: Math.max(0, Math.round(tile.offsetX ?? 0)),
    offsetY: Math.max(0, Math.round(tile.offsetY)),
    cropTop: Math.max(0, Math.round(tile.cropTop ?? 0)),
    img: PNG.sync.read(tile.png),
  }));
  const width =
    explicitWidth && explicitWidth > 0
      ? Math.round(explicitWidth)
      : Math.max(...decoded.map((t) => t.offsetX + t.img.width));
  const computedHeight =
    totalDeviceHeight && totalDeviceHeight > 0
      ? Math.round(totalDeviceHeight)
      : Math.max(...decoded.map((t) => t.offsetY + Math.max(0, t.img.height - t.cropTop)));

  if (
    tiles.length === 1 &&
    decoded[0].offsetX === 0 &&
    decoded[0].cropTop === 0 &&
    decoded[0].offsetY === 0 &&
    decoded[0].img.width === width &&
    decoded[0].img.height === computedHeight
  ) {
    return tiles[0].png;
  }

  const out = new PNG({ width, height: computedHeight });
  if (Array.isArray(fillRgba) && fillRgba.length === 4) {
    for (let i = 0; i < out.data.length; i += 4) {
      out.data[i] = fillRgba[0];
      out.data[i + 1] = fillRgba[1];
      out.data[i + 2] = fillRgba[2];
      out.data[i + 3] = fillRgba[3];
    }
  }
  for (const { offsetX, offsetY, cropTop, img } of decoded) {
    const availableSrc = Math.max(0, img.height - cropTop);
    const copyHeight = Math.min(availableSrc, Math.max(0, computedHeight - offsetY));
    const copyWidth = Math.min(img.width, Math.max(0, width - offsetX));
    if (copyHeight <= 0 || copyWidth <= 0) continue;
    const rowBytes = copyWidth * 4;
    for (let y = 0; y < copyHeight; y += 1) {
      const srcStart = (cropTop + y) * img.width * 4;
      const dstStart = ((offsetY + y) * width + offsetX) * 4;
      img.data.copy(out.data, dstStart, srcStart, srcStart + rowBytes);
    }
  }
  return PNG.sync.write(out);
}

/**
 * Determine whether all changed pixels fall strictly inside the declared
 * scroll-container layer rectangle (A55.1: prevents a blanket flag from exempting
 * changes in fixed chrome, app bars, or navigation outside the scroll layer, a2.2).
 */
export function countChangesOutsideRect(changedCoords, layerRect) {
  if (!layerRect || layerRect.width <= 0 || layerRect.height <= 0) return changedCoords.length;
  const x0 = Math.floor(layerRect.x);
  const y0 = Math.floor(layerRect.y);
  const x1 = Math.ceil(layerRect.x + layerRect.width);
  const y1 = Math.ceil(layerRect.y + layerRect.height);
  let outside = 0;
  for (const [x, y] of changedCoords) {
    if (x < x0 || x >= x1 || y < y0 || y >= y1) outside += 1;
  }
  return outside;
}

/**
 * Compute the intersection of two device-pixel rectangles, or null if disjoint/empty.
 */
export function intersectRects(a, b) {
  if (!a || !b) return null;
  const x0 = Math.max(a.x, b.x);
  const y0 = Math.max(a.y, b.y);
  const x1 = Math.min(a.x + a.width, b.x + b.width);
  const y1 = Math.min(a.y + a.height, b.y + b.height);
  if (x1 <= x0 || y1 <= y0) return null;
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/**
 * Determine whether A55.1 scrollLayer exemption applies to a capture:
 * requires explicit --scroll-layer request, a qualifying scroll layer on both sides,
 * non-zero pixel changes, and ZERO changed pixels outside the scroll layer bounds (a2.2).
 */
export function resolveScrollLayerFlag({
  requested = false,
  v138ScrollLayerRect = null,
  siteScrollLayerRect = null,
  changedCoords = [],
}) {
  const region = intersectRects(v138ScrollLayerRect, siteScrollLayerRect);
  const changedOutsideScrollLayer = countChangesOutsideRect(changedCoords, region);
  const changedInsideScrollLayer = Math.max(0, changedCoords.length - changedOutsideScrollLayer);
  const scrollLayer = Boolean(
    requested && region && changedCoords.length > 0 && changedOutsideScrollLayer === 0,
  );
  return {
    scrollLayer,
    region,
    changedInsideScrollLayer,
    changedOutsideScrollLayer,
  };
}

/**
 * Bound an async operation by a deadline (A52). Keeps the timer ref'd while active
 * so a standalone Node CLI cannot exit silently before emitting JSON on timeout, and
 * clears the timer immediately on settlement (a2.10).
 */
export async function withDeadline(promise, remainingMs, label) {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    // Observe an already-started promise so a late rejection cannot become unhandled (a4.4).
    Promise.resolve(promise).catch(() => {});
    throw new Error(`Deadline exceeded before ${label}`);
  }
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`Deadline exceeded during ${label} (${remainingMs} ms)`)),
          remainingMs,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Run every cleanup callback concurrently within a bounded timeout so one failing
 * or stuck close never skips later cleanups (A52).
 */
export async function runCleanupAll(steps, timeoutMs = CLEANUP_TIMEOUT_MS) {
  const results = await Promise.allSettled(
    steps.map(({ label, fn }) =>
      withDeadline(Promise.resolve().then(fn), timeoutMs, `cleanup:${label}`),
    ),
  );
  return results
    .map((res, idx) =>
      res.status === "rejected"
        ? { label: steps[idx].label, error: String(res.reason?.message ?? res.reason) }
        : null,
    )
    .filter(Boolean);
}

function parseProfileKey(name) {
  const match = PROFILE_NAME_RE.exec(name);
  if (!match) return null;
  const parsed = {
    width: Number(match[1]),
    touch: Boolean(match[2]),
    dpr: Number(match[3]),
    scale: Number(match[4]),
  };
  if (
    !WIDTHS.includes(parsed.width) ||
    !DPRS.includes(parsed.dpr) ||
    !TEXT_SCALES.includes(parsed.scale) ||
    (parsed.touch && parsed.width !== TOUCH_WIDTH) ||
    profileName(parsed) !== name
  ) {
    return null;
  }
  return parsed;
}

const POSITIVE_SIZE_RE = /^([1-9]\d*)x([1-9]\d*)$/;

function isValidSavedProfile(profile) {
  if (typeof profile === "string") return Boolean(parseProfileKey(profile));
  if (!isPlainObject(profile)) return false;
  return (
    WIDTHS.includes(profile.width) &&
    typeof profile.touch === "boolean" &&
    (!profile.touch || profile.width === TOUCH_WIDTH) &&
    DPRS.includes(profile.dpr) &&
    TEXT_SCALES.includes(profile.scale)
  );
}

/**
 * Validate every field of a baseline capture row that claims a completed comparison:
 * valid profile, boolean facts, differences array, valid positive WxH bounds, and
 * changed count within [nonOverlap, totalArea] (a5.2, a6.2).
 */
function completedPageCaptureProblem(item) {
  if (!isValidSavedProfile(item.profile)) return "is missing a valid profile";
  if (
    !isPlainObject(item.facts) ||
    typeof item.facts.valuesEqual !== "boolean" ||
    typeof item.facts.rectsEqual !== "boolean"
  ) {
    return "is missing boolean facts.valuesEqual and facts.rectsEqual";
  }
  if (!Array.isArray(item.differences)) return "is missing a differences array";
  if (!isPlainObject(item.pixels) || !Number.isSafeInteger(item.pixels.changed) || item.pixels.changed < 0) {
    return "is missing a non-negative integer pixels.changed";
  }
  const mA = typeof item.pixels.v138Size === "string" ? POSITIVE_SIZE_RE.exec(item.pixels.v138Size) : null;
  const mB = typeof item.pixels.kitSize === "string" ? POSITIVE_SIZE_RE.exec(item.pixels.kitSize) : null;
  if (!mA || !mB) return "is missing valid positive pixels.v138Size and pixels.kitSize";
  const wA = Number(mA[1]);
  const hA = Number(mA[2]);
  const wB = Number(mB[1]);
  const hB = Number(mB[2]);
  const total = Math.max(wA, wB) * Math.max(hA, hB);
  const overlap = Math.min(wA, wB) * Math.min(hA, hB);
  const nonOverlap = total - overlap;
  if (!Number.isSafeInteger(total) || total <= 0) return "has invalid image dimensions";
  if (item.pixels.changed > total) {
    return `claims pixels.changed=${item.pixels.changed} exceeding image area ${total}`;
  }
  if (item.pixels.changed < nonOverlap) {
    return `claims pixels.changed=${item.pixels.changed} below non-overlap area ${nonOverlap}`;
  }
  return null;
}

/**
 * A494 (e), A54.2: a page may be drawn in two pictures that take turns. Why a pin does not name exactly those two, or null.
 * One side holds a list of two checksums, with one count for both or a list of two counts in the same order. `orZero`
 * says that the other picture shows no difference at all.
 */
function twoFormsProblem(pin, removalTrigger) {
  const lists = ["v138Sha256", "kitSha256"].filter((key) => Array.isArray(pin[key]));
  const orZero = "orZero" in pin;
  if (!lists.length && !orZero) return Array.isArray(pin.changed) ? "a changed list needs a list of two checksums" : null;
  if (removalTrigger !== "permanent") return "names two pictures, which needs removalTrigger \"permanent\"";
  if (orZero && pin.orZero !== true) return "orZero must be true";
  if (lists.length + Number(orZero) !== 1) return "names more than two pictures";
  if (orZero) return pin.maxChannelDelta === undefined ? "orZero needs maxChannelDelta" : Array.isArray(pin.changed) ? "orZero takes one count" : null;
  for (const key of [lists[0], ...(Array.isArray(pin.changed) ? ["changed"] : [])]) {
    if (pin[key].length !== 2 || pin[key][0] === pin[key][1]) return `${key} list must hold exactly two different values`;
  }
  // The shared judge takes a list of our pictures only with a count for each.
  return lists[0] === "kitSha256" && !Array.isArray(pin.changed) ? "a kitSha256 list needs a changed list" : null;
}

/**
 * Validate A61.1 structured page allow entries and project them to P5's allow format.
 * Every entry requires: id (unique), scope, ruling, removalTrigger ("permanent" or "#<issue>").
 * Pixel pins enforce A61.1 count + both SHA-256 digests (v138Sha256 and kitSha256).
 */
export function validatePageAllowList(allow, { states = ["page"], file = "<allow>" } = {}) {
  const fail = (message) => {
    throw fileRefusal(`Page allow list (${file}): ${message}`, file, 1);
  };
  if (!Array.isArray(allow)) fail("must be an array");

  const stateSet = new Set(states);
  const seenIds = new Set();
  const entries = [];
  const p5Allow = [];

  for (let index = 0; index < allow.length; index += 1) {
    const raw = allow[index];
    if (!isPlainObject(raw)) fail(`entry[${index}] must be a plain object`);
    const unknown = Object.keys(raw).filter((k) => !A61_ALLOW_KEYS.has(k));
    if (unknown.length) fail(`entry[${index}] has unknown keys: ${unknown.join(", ")}`);

    if (typeof raw.id !== "string" || !raw.id.trim()) fail(`entry[${index}] requires a non-empty string id`);
    if (seenIds.has(raw.id)) fail(`duplicate allow id "${raw.id}"`);
    seenIds.add(raw.id);

    if (typeof raw.scope !== "string" || !raw.scope.trim()) {
      fail(`allow "${raw.id}" requires a non-empty string scope`);
    }
    if (typeof raw.ruling !== "string" || !raw.ruling.trim()) {
      fail(`allow "${raw.id}" requires a non-empty string ruling`);
    }

    let removalTrigger;
    if (typeof raw.removalTrigger === "number" && Number.isInteger(raw.removalTrigger) && raw.removalTrigger > 0) {
      removalTrigger = `#${raw.removalTrigger}`;
    } else if (typeof raw.removalTrigger === "string" && REMOVAL_TRIGGER_RE.test(raw.removalTrigger)) {
      removalTrigger = raw.removalTrigger;
    } else {
      fail(`allow "${raw.id}" removalTrigger must be "permanent" or "#<issue>" (got ${JSON.stringify(raw.removalTrigger)})`);
    }

    if (raw.state !== undefined && (typeof raw.state !== "string" || (raw.state !== "*" && !stateSet.has(raw.state)))) {
      fail(`allow "${raw.id}" names unknown state ${JSON.stringify(raw.state)}`);
    }
    if (raw.width !== undefined && !WIDTHS.includes(raw.width)) {
      fail(`allow "${raw.id}" width must be one of ${WIDTHS.join(", ")}`);
    }
    if (raw.dpr !== undefined && !DPRS.includes(raw.dpr)) {
      fail(`allow "${raw.id}" dpr must be one of ${DPRS.join(", ")}`);
    }
    if (raw.scale !== undefined && !TEXT_SCALES.includes(raw.scale)) {
      fail(`allow "${raw.id}" scale must be one of ${TEXT_SCALES.join(", ")}`);
    }
    if (raw.touch !== undefined && typeof raw.touch !== "boolean") {
      fail(`allow "${raw.id}" touch must be a boolean`);
    }
    if (raw.touch === true && raw.width !== undefined && raw.width !== TOUCH_WIDTH) {
      fail(`allow "${raw.id}" touch contradicts width ${raw.width}`);
    }

    if ("pixels" in raw) {
      if ("part" in raw || "property" in raw || "v138" in raw || "kit" in raw || "rectDelta" in raw) {
        fail(`allow "${raw.id}" mixes pixels with value or rectDelta`);
      }
      if (!isPlainObject(raw.pixels) || !Object.keys(raw.pixels).length) {
        fail(`allow "${raw.id}" pixels must map profile names to exact pins`);
      }
      for (const [pKey, pin] of Object.entries(raw.pixels)) {
        const parsedProfile = parseProfileKey(pKey);
        if (!parsedProfile) fail(`allow "${raw.id}" pixels key "${pKey}" is not a valid matrix profile`);
        if (!isPlainObject(pin)) fail(`allow "${raw.id}" pixels.${pKey} must be an object`);
        const badPinKeys = Object.keys(pin).filter((k) => !PIN_KEYS.has(k));
        if (badPinKeys.length) fail(`allow "${raw.id}" pixels.${pKey} has unknown keys: ${badPinKeys.join(", ")}`);
        if (!CROP_SIZE_RE.test(String(pin.v138Size ?? "")) || !CROP_SIZE_RE.test(String(pin.kitSize ?? ""))) {
          fail(`allow "${raw.id}" pixels.${pKey} requires v138Size and kitSize (WxH)`);
        }
        const twoForms = twoFormsProblem(pin, removalTrigger);
        if (twoForms) fail(`allow "${raw.id}" pixels.${pKey} ${twoForms}`);
        if (![pin.v138Sha256, pin.kitSha256].flat().every((sha) => SHA256_RE.test(String(sha ?? "")))) {
          fail(`allow "${raw.id}" pixels.${pKey} requires 64-hex v138Sha256 and kitSha256 (A61.1)`);
        }
        if (![pin.changed].flat().every((count) => Number.isInteger(count) && count > 0)) {
          fail(`allow "${raw.id}" pixels.${pKey} requires positive integer changed count (A61.1)`);
        }
        if (
          pin.maxChannelDelta !== undefined &&
          (!Number.isInteger(pin.maxChannelDelta) || pin.maxChannelDelta < 1 || pin.maxChannelDelta > 255)
        ) {
          fail(`allow "${raw.id}" pixels.${pKey} maxChannelDelta must be 1..255`);
        }
        for (const k of ["width", "dpr", "scale", "touch"]) {
          if (raw[k] !== undefined && raw[k] !== parsedProfile[k]) {
            fail(`allow "${raw.id}" pixels.${pKey} contradicts ${k} ${raw[k]}`);
          }
        }
      }
    } else if ("rectDelta" in raw) {
      if ("v138" in raw || "kit" in raw) fail(`allow "${raw.id}" mixes rectDelta with exact values`);
      if (typeof raw.part !== "string" || !raw.part.trim()) fail(`allow "${raw.id}" rectDelta requires part`);
      if (!RECT_PROPERTIES.has(raw.property)) {
        fail(`allow "${raw.id}" rectDelta property must be one of ${[...RECT_PROPERTIES].join(", ")}`);
      }
      if (typeof raw.rectDelta !== "number" || !Number.isFinite(raw.rectDelta) || raw.rectDelta === 0) {
        fail(`allow "${raw.id}" rectDelta must be a non-zero finite number`);
      }
      if (raw.dpr !== undefined && !isFractionalMatrixDpr(raw.dpr)) {
        fail(`allow "${raw.id}" rectDelta applies only to fractional matrix DPRs`);
      }
    } else {
      if (typeof raw.part !== "string" || !raw.part.trim() || typeof raw.property !== "string" || !raw.property.trim()) {
        fail(`allow "${raw.id}" requires part and property (or pixels)`);
      }
      if (!["string", "number"].includes(typeof raw.v138) || !["string", "number"].includes(typeof raw.kit)) {
        fail(`allow "${raw.id}" must pin exact string or number v138 and kit values`);
      }
      if (raw.v138 === raw.kit) {
        fail(`allow "${raw.id}" pins identical v138 and kit values (${JSON.stringify(raw.v138)})`);
      }
    }

    const normalized = { ...raw, removalTrigger };
    entries.push(normalized);
    const projected = {};
    for (const key of P5_ALLOW_KEYS) {
      if (key in normalized && normalized[key] !== undefined) {
        projected[key] = normalized[key];
      }
    }
    p5Allow.push(projected);
  }

  return { entries, p5Allow };
}

// The docs top bar, in CSS px. A frame entry names a place inside it; only the one of kind "box" lies below it.
const TOP_BAR_HEIGHT = 40;
const FRAME_KEYS = ["id", "cause", "ruling", "removalTrigger", "profiles"];
const FRAME_PIN_KEYS = ["rect", "changed", "v138Sha256", "kitSha256"];
// A491: the one entry that takes a whole box off every page, and the one page that keeps its pins. A second needs a ruling.
const BOX_ID = "breadcrumb";
const BOX_PAGE = "j3badge";
// A532: the only pages whose breadcrumb names may differ from v1.38's, each with the full trail of both sides.
const BOX_NAME_PAGES = ["chat", "forms"];
const BOX_NAME_KEYS = ["cause", "ruling", "v138", "kit"];
// The pictures the site quality run takes of every page: only they can show that an entry went stale. One is on touch (A494).
const FRAME_PROFILES = [...DEFAULT_WIDTHS.map((width) => `w${width}-dpr1-s1`), "w412-touch-dpr1-s1"];
const sameKeys = (value, keys) => isPlainObject(value) && isDeepStrictEqual(Object.keys(value).sort(), [...keys].sort());

/**
 * Validate the frame file (A396): the accepted differences in the top bar that every docs page shows. Each entry has a
 * cause, a ruling, a removalTrigger ("permanent" or an issue number) and, per profile, a rectangle [x, y, width, height]
 * in device px with its changed count and the checksums of its pixels on both sides. Rectangles never overlap.
 * One entry may have the kind "box" (A491): the breadcrumb, below the bar. Its pins hold for the page it names, at every
 * width and on touch; on the other pages the measured boxes decide (see takeOffFrame). Its `names` hold, for exactly two
 * pages, the level names each side shows at 1440 (A532).
 */
export function validateFrameList(frame, { file = "<frame>" } = {}) {
  const fail = (message) => {
    throw fileRefusal(`Frame list (${file}): ${message}`, file, 1);
  };
  if (!Array.isArray(frame) || !frame.length) fail("must be a non-empty array");
  const ids = new Set();
  const taken = new Map();
  for (const [index, entry] of frame.entries()) {
    const box = entry?.kind === "box";
    const keys = box ? [...FRAME_KEYS, "kind", "page", ...(Object.hasOwn(entry, "names") ? ["names"] : [])] : FRAME_KEYS;
    if (!sameKeys(entry, keys)) fail(`entry[${index}] must hold exactly ${keys.join(", ")}`);
    if (box && (entry.id !== BOX_ID || entry.page !== BOX_PAGE)) {
      fail(`entry[${index}] kind "box" is for "${BOX_ID}" with the pins of "${BOX_PAGE}" only (A491)`);
    }
    if (box && Object.hasOwn(entry, "names")) {
      if (!sameKeys(entry.names, BOX_NAME_PAGES)) fail(`"${BOX_ID}" names must hold exactly ${BOX_NAME_PAGES.join(", ")} (A532)`);
      for (const [page, names] of Object.entries(entry.names)) {
        if (!sameKeys(names, BOX_NAME_KEYS)) fail(`"${BOX_ID}" names "${page}" must hold exactly ${BOX_NAME_KEYS.join(", ")}`);
        if (typeof names.cause !== "string" || !names.cause.trim()) fail(`"${BOX_ID}" names "${page}" requires a cause`);
        if (typeof names.ruling !== "string" || !/^A[1-9]\d*(?:, A[1-9]\d*)*$/.test(names.ruling)) fail(`"${BOX_ID}" names "${page}" ruling must be A-numbers`);
        for (const side of ["v138", "kit"]) {
          const trail = names[side];
          if (!Array.isArray(trail) || !trail.length || !trail.every((level) => typeof level === "string" && level.trim())) {
            fail(`"${BOX_ID}" names "${page}" ${side} must list the level names`);
          }
        }
        if (isDeepStrictEqual(names.v138, names.kit)) fail(`"${BOX_ID}" names "${page}" are equal on both sides, so it needs no names`);
      }
    }
    const { id, cause, ruling, removalTrigger, profiles } = entry;
    if (typeof id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) fail(`entry[${index}] id must be kebab-case`);
    if (ids.has(id)) fail(`duplicate id "${id}"`);
    ids.add(id);
    if (typeof cause !== "string" || !cause.trim()) fail(`"${id}" requires a cause`);
    if (typeof ruling !== "string" || !/^A[1-9]\d*$/.test(ruling)) fail(`"${id}" ruling must be an A-number`);
    if (removalTrigger !== "permanent" && !(Number.isInteger(removalTrigger) && removalTrigger > 0)) {
      fail(`"${id}" removalTrigger must be "permanent" or an issue number`);
    }
    if (!isPlainObject(profiles) || !Object.keys(profiles).length) fail(`"${id}" must name its profiles`);
    if (box && !FRAME_PROFILES.every((name) => profiles[name])) fail(`"${id}" must have a pin at every width and on touch`);
    for (const [name, pin] of Object.entries(profiles)) {
      const profile = parseProfileKey(name);
      if (!profile || !FRAME_PROFILES.includes(name)) {
        fail(`"${id}" profile "${name}" is not one the page compare takes`);
      }
      if (!sameKeys(pin, FRAME_PIN_KEYS)) fail(`"${id}" ${name} must hold exactly ${FRAME_PIN_KEYS.join(", ")}`);
      const { rect, changed, v138Sha256, kitSha256 } = pin;
      if (!Array.isArray(rect) || rect.length !== 4 || !rect.every((n) => Number.isInteger(n) && n >= 0) || !rect[2] || !rect[3]) {
        fail(`"${id}" ${name} rect must be [x, y, width, height] in whole px`);
      }
      const [x, y, width, height] = rect;
      if (x + width > profile.width || (box ? y < TOP_BAR_HEIGHT : y + height > TOP_BAR_HEIGHT)) {
        fail(`"${id}" ${name} rect must lie ${box ? "below" : "inside"} the top bar`);
      }
      if (!Number.isInteger(changed) || changed < 1 || changed > width * height) fail(`"${id}" ${name} changed does not fit its rect`);
      // A424: the browser may draw ours in exactly two forms, both with the one count.
      if (Array.isArray(kitSha256)) {
        if (box) fail(`"${id}" ${name} kitSha256 must be one checksum: the box rule compares it exactly`);
        if (kitSha256.length !== 2 || kitSha256[0] === kitSha256[1]) fail(`"${id}" ${name} kitSha256 list must hold exactly two different checksums`);
        if (removalTrigger !== "permanent") fail(`"${id}" ${name} kitSha256 list needs removalTrigger "permanent"`);
      }
      if (![v138Sha256, ...[kitSha256].flat()].every((form) => typeof form === "string" && SHA256_RE.test(form))) {
        fail(`"${id}" ${name} requires 64-hex v138Sha256 and kitSha256`);
      }
      const others = taken.get(name) ?? [];
      const hit = others.find(({ rect: [ox, oy, ow, oh] }) => x < ox + ow && ox < x + width && y < oy + oh && oy < y + height);
      if (hit) fail(`"${id}" and "${hit.id}" overlap at ${name}`);
      taken.set(name, [...others, { id, rect }]);
    }
  }
  return frame;
}

const pixelSha = (png) => createHash("sha256").update(`${png.width}x${png.height}\n`).update(png.data).digest("hex");

function cropPng(png, [x, y, width, height]) {
  if (x + width > png.width || y + height > png.height) return null;
  const crop = new PNG({ width, height });
  PNG.bitblt(png, crop, x, y, width, height, 0, 0);
  return crop;
}

/** The changed count and both checksums of one rectangle, or null when it reaches outside a picture. */
function comparePlace(v138, site, rect) {
  const [a, b] = [cropPng(v138, rect), cropPng(site, rect)];
  if (!a || !b) return null;
  let changed = 0;
  for (let at = 0; at < a.data.length; at += 4) if (a.data.readUInt32BE(at) !== b.data.readUInt32BE(at)) changed += 1;
  return { changed, v138Sha256: pixelSha(a), kitSha256: pixelSha(b) };
}

/**
 * The box rule (A491): the breadcrumb may look different inside its box when the box has the same place and size on both
 * sides and, at 1440, the same level names in the same order. A page listed in the entry's `names` must show exactly the
 * two trails listed there instead (A532). The page the entry names also keeps its pins.
 */
function checkBox(v138, site, entry, profile, { page, boxes }) {
  const [a, b] = [boxes?.v138, boxes?.site];
  const no = (why, rect = null, found = null) => ({ id: entry.id, kind: "box", rect, removed: false, found, why });
  if (!a || !b) return no(`not found exactly once ${a ? "on our page" : b ? "in v1.38" : "on either side"}`);
  if (!isDeepStrictEqual(a.box, b.box)) return no(`its box is [${a.box.join(", ")}] in v1.38 and [${b.box.join(", ")}] on the page`);
  if (profile.width === 1440) {
    const names = entry.names && Object.hasOwn(entry.names, page) ? entry.names[page] : null;
    if (names && !isDeepStrictEqual([a.levels, b.levels], [names.v138, names.kit])) return no("its level names are not the two trails listed for this page");
    if (!names && !isDeepStrictEqual(a.levels, b.levels)) return no("its level names differ");
  }
  const [x, y, width, height] = a.box;
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const rect = [left, top, Math.ceil(x + width) - left, Math.ceil(y + height) - top];
  const found = comparePlace(v138, site, rect);
  if (!found) return no("outside the picture", rect);
  if (page === entry.page && !isDeepStrictEqual({ rect, ...found }, entry.profiles[profileName(profile)])) {
    return no("its pins differ", rect, found);
  }
  return { id: entry.id, kind: "box", rect, removed: true, found };
}

/**
 * Take the accepted top-bar differences off a pair of page captures (A396). A rectangle comes off only when its count and
 * both checksums match; it is then blank on both sides. The entry of kind "box" needs that on its one pinned page only: on
 * the others its box comes off when both sides measure the same box and level names. `checks` says for every rectangle of the profile what was found.
 * The page's own checksums are taken after that, from the pixels, so a new PNG encoder cannot change them.
 * `page` is the page's id and `boxes` the breadcrumb measured on each side, for the entry of kind "box".
 */
export function takeOffFrame(v138Png, sitePng, frame, profile, { page = null, boxes = null } = {}) {
  const v138 = PNG.sync.read(v138Png);
  const site = PNG.sync.read(sitePng);
  const name = profileName(profile);
  const checks = frame.filter(({ profiles }) => profiles[name]).map((entry) => {
    if (entry.kind === "box") return checkBox(v138, site, entry, profile, { page, boxes });
    const { id, profiles } = entry;
    const { rect, ...pin } = profiles[name];
    const found = comparePlace(v138, site, rect);
    if (!found) return { id, rect, removed: false, found: null };
    const kitSha256 = [pin.kitSha256].flat().includes(found.kitSha256) ? found.kitSha256 : pin.kitSha256;
    return { id, rect, removed: isDeepStrictEqual(found, { ...pin, kitSha256 }), found };
  });
  const removed = checks.filter((check) => check.removed);
  for (const { rect: [x, y, width, height] } of removed) {
    const blank = new PNG({ width, height });
    for (const png of [v138, site]) PNG.bitblt(blank, png, 0, 0, width, height, x, y);
  }
  return {
    v138: removed.length ? PNG.sync.write(v138) : v138Png,
    site: removed.length ? PNG.sync.write(site) : sitePng,
    v138Sha256: pixelSha(v138),
    kitSha256: pixelSha(site),
    checks,
  };
}

/**
 * A61.1 Job F helper: list structured allow entries whose removalTrigger is not "permanent"
 * and (when openIssues is provided) still references an open issue number.
 */
export function checkOpenAllowances(allowEntries, openIssues = null) {
  const openSet = openIssues ? new Set([...openIssues].map((n) => Number(n))) : null;
  return allowEntries.filter((entry) => {
    if (entry.removalTrigger === "permanent") return false;
    const match = /^#([1-9]\d*)$/.exec(String(entry.removalTrigger ?? ""));
    if (!match) return true;
    if (!openSet) return true;
    return openSet.has(Number(match[1]));
  });
}

/**
 * Evaluate page-compare captures through P5's exact judge() and summarizeRasterOnly()
 * rules (A48, A55.1, A59a, A61.1), handling A47.2 "no-v138-reference" routes cleanly.
 */
export function judgePageCaptures({
  routeEntry,
  captures,
  allow = [],
  statesRun = ["page"],
  browser = null,
  previous = null,
  matrix = null,
  file = null,
}) {
  if (!routeEntry) {
    throw fileRefusal("judgePageCaptures requires a routeEntry from site/lib/page-map.mjs");
  }
  const diagFile = file ?? routeEntry.outputHtml ?? routeEntry.path;

  if (routeEntry.status === "no-v138-reference") {
    return {
      pass: true,
      skipped: true,
      status: "no-v138-reference",
      reason: routeEntry.noV138Reason,
      problems: [],
      stale: [],
      allowEntries: [],
      rasterOnly: null,
      captures: [],
      diagnostics: [],
    };
  }

  const { entries: allowEntries, p5Allow } = validatePageAllowList(allow, { states: statesRun });
  const verdict = judge(captures, p5Allow, statesRun);
  // Symmetric A48.4 coverage: exclude explicit error / notComparable rows from current
  // comparison coverage just as loadPreviousPageSummary excludes them from previous, while
  // keeping every row in captures, verdict, and diagnostics (a7.1).
  const comparableCurrent = captures.filter((c) => !c.error && !c.notComparable);
  const rasterOnly = summarizeRasterOnly(comparableCurrent, {
    componentId: routeEntry.id,
    browser,
    previous,
    states: statesRun,
    matrix,
  });

  // A frame entry that does not match fails the page, also when its difference is simply gone (A396).
  const problems = [...verdict.problems];
  for (const { profile, frame = [] } of comparableCurrent) {
    for (const { id, rect, removed, found, why } of frame) {
      if (removed) continue;
      const seen = found ? `found ${found.changed} changed px, v138 ${found.v138Sha256}, kit ${found.kitSha256}` : "outside the picture";
      const place = rect ? ` [${rect.join(", ")}]` : "";
      problems.push(`Frame entry "${id}" does not match at ${profileName(profile)}${place}: ${[why, (found || !why) && seen].filter(Boolean).join("; ")}`);
    }
  }
  const pass = verdict.pass && problems.length === verdict.problems.length;

  const diagnostics = [];
  for (const problem of problems) {
    diagnostics.push({
      file: diagFile,
      line: 1,
      rule: "page-compare",
      message: problem,
    });
  }
  for (const capture of captures) {
    const pName = capture.profile ? profileName(capture.profile) : "unknown";
    const capFile = capture.errorFile ?? diagFile;
    if (capture.error) {
      diagnostics.push({
        file: capFile,
        line: 1,
        rule: "page-compare-error",
        message: `${routeEntry.path} [${capture.state} @ ${pName}]: ${capture.error}`,
      });
    } else if (capture.notComparable) {
      diagnostics.push({
        file: capFile,
        line: 1,
        rule: "page-compare-overflow",
        message: `${routeEntry.path} [${capture.state} @ ${pName}]: ${NOT_COMPARABLE_OVERFLOW}`,
      });
    } else {
      for (const diff of capture.unexpected ?? []) {
        const detail =
          diff.property === "pixels"
            ? `pixels: ${diff.changed} changed (${diff.v138} vs ${diff.kit}, maxChannelDelta=${diff.maxChannelDelta ?? "?"})`
            : `${diff.part}.${diff.property}: v1.38=${JSON.stringify(diff.v138)} vs site=${JSON.stringify(diff.kit)}`;
        diagnostics.push({
          file: diagFile,
          line: 1,
          rule: "page-compare-diff",
          message: `${routeEntry.path} [${capture.state} @ ${pName}]: ${detail}`,
        });
      }
    }
  }

  const hasRasterOnly = captures.some((c) => c.status === "raster-only");
  const status = !pass ? "FAIL" : hasRasterOnly ? "raster-only" : "pass";

  return {
    pass,
    skipped: false,
    status,
    reason: null,
    problems,
    stale: verdict.stale,
    allowEntries,
    rasterOnly,
    captures,
    diagnostics,
  };
}

/**
 * Compute affirmative A61/A62 gate eligibility for a measured specimen:
 * requires affirmative final J3DocsLayout chrome AND specimen mounted inside
 * J3DocsLayout, inside <main>, and inside J3Prose.
 */
export function isLeakGateEligible({ chromeMode, inDocsLayout = false, inMain = false, inProse = false } = {}) {
  return chromeMode === "docs-chrome" && Boolean(inDocsLayout) && Boolean(inMain) && Boolean(inProse);
}

/**
 * Aggregate per-profile A61 leak-check results across every checked profile.
 * Gate eligibility requires EVERY checked profile to be gate-eligible (A61/A62).
 */
export function aggregateLeakProfiles({ componentId, route, state, profiles: leakProfiles }) {
  const allDiffs = leakProfiles.flatMap((p) => p.differences ?? []);
  const allDiags = leakProfiles.flatMap((p) => p.diagnostics ?? []);
  const chromeModes = [...new Set(leakProfiles.map((p) => p.chromeMode).filter(Boolean))];
  const chromeMode = chromeModes.length === 1 ? chromeModes[0] : chromeModes.includes("placeholder") ? "placeholder" : "unknown";
  const gateEligible = leakProfiles.length > 0 && leakProfiles.every((p) => p.gateEligible === true);
  return {
    ok: leakProfiles.length > 0 && leakProfiles.every((p) => p.ok === true),
    component: componentId,
    route,
    state,
    chromeMode,
    gateEligible,
    profiles: leakProfiles,
    differences: allDiffs,
    diagnostics: allDiags,
  };
}

/**
 * A61 docs-CSS leak check: compares a component's computed values inside its site page
 * against its standalone values through P5's compareValues(). Missing chrome context
 * defaults strictly to ineligible ("unknown" / false for all ancestor facts, a2.7).
 */
export function evaluateLeakCheck({
  componentId,
  route,
  state = "rest",
  standaloneValues,
  sitePageValues,
  chromeMode = "unknown",
  inDocsLayout = false,
  inMain = false,
  inProse = false,
  skip = [],
  file = null,
}) {
  if (!CHROME_MODES.includes(chromeMode)) {
    throw fileRefusal(`Invalid chromeMode ${JSON.stringify(chromeMode)}; expected ${CHROME_MODES.join(", ")}`);
  }
  const diagFile = file ?? route ?? componentId;
  const rawDiffs = compareValues(standaloneValues, sitePageValues, { skip });
  const differences = rawDiffs.map((d) => ({
    part: d.part,
    property: d.property,
    standalone: d.v138,
    inPage: d.kit,
  }));
  const diagnostics = differences.map((d) => ({
    file: diagFile,
    line: 1,
    rule: "a61-docs-css-leak",
    component: componentId,
    route,
    state,
    part: d.part,
    property: d.property,
    message: `A61 docs-CSS leak on ${componentId} (${route}, state ${state}) ${d.part}.${d.property}: standalone=${JSON.stringify(d.standalone)} vs in-page=${JSON.stringify(d.inPage)}`,
  }));

  const gateEligible = isLeakGateEligible({ chromeMode, inDocsLayout, inMain, inProse });

  return {
    ok: differences.length === 0,
    component: componentId,
    route,
    state,
    chromeMode,
    inDocsLayout: Boolean(inDocsLayout),
    inMain: Boolean(inMain),
    inProse: Boolean(inProse),
    gateEligible,
    differences,
    diagnostics,
  };
}

export function formatPageCheckJson(report) {
  return `${JSON.stringify(report, null, 2)}\n`;
}

export function formatPageCheckMarkdown(report) {
  const lines = [
    `# Page check: ${report.route ?? "(map)"}`,
    "",
    `- Mode: \`${report.mode}\``,
    `- Result: **${report.ok ? "PASS" : "FAIL"}**${report.leakNotRun ? " (page compare only; leak check not run)" : ""}`,
    ...(report.v138Hash !== undefined
      ? [`- v1.38 reference: ${report.v138Hash ? `\`docs-site-v1.38.html#${report.v138Hash}\`` : "none (A47.2)"}`]
      : []),
    ...(report.chromeMode
      ? [
          `- Chrome mode: \`${report.chromeMode}\`${report.chromeMode === "docs-chrome" ? "" : " (plumbing only, not gate-eligible)"}`,
        ]
      : []),
    "",
  ];

  if (report.pageCompare) {
    lines.push("## Page compare", "");
    if (report.pageCompare.skipped) {
      lines.push(`Skipped (A47.2 no v1.38 reference): ${report.pageCompare.reason}`, "");
    } else {
      lines.push(`Status: **${report.pageCompare.status}** (${report.pageCompare.captures.length} capture(s))`, "");
      if (report.pageCompare.captures.length) {
        lines.push("| State | Profile | Values | Pixels | Status |", "|---|---|---|---|---|");
        for (const c of report.pageCompare.captures) {
          const pName = c.profile ? profileName(c.profile) : "–";
          const vals = c.error ? "–" : c.differences?.length ? `${c.differences.length} differ` : "equal";
          const px = c.error ? "–" : `${c.pixels?.changed ?? 0} changed`;
          const failed = c.frame?.filter(({ removed }) => !removed) ?? [];
          const status = failed.length ? `FAIL (${failed.every(({ kind }) => kind === "box") ? BOX_ID : "top bar"})` : c.status ?? (c.pass ? "pass" : "FAIL");
          lines.push(`| ${c.state} | ${pName} | ${vals} | ${px} | ${status} |`);
        }
        lines.push("");
        const notes = report.pageCompare.captures.flatMap((c) => {
          const taken = (kind) => (c.frame ?? []).filter((check) => check.removed && check.kind === kind).map(({ id, found }) => `${id} ${found.changed} px`).join(", ");
          return [
            ["Taken off the top bar", taken(undefined)],
            ["Taken off by the box rule", taken("box")],
            ["Written into v1.38's page", (c.releaseTexts ?? []).map(({ place, text }) => `${place} ${text === null ? "removed" : JSON.stringify(text)}`).join(", ")],
          ].filter(([, list]) => list).map(([title, list]) => `- ${title} at ${profileName(c.profile)}: ${list}`);
        });
        lines.push(...notes);
        if (notes.length) lines.push("");
      }
      if (report.pageCompare.rasterOnly?.compared) {
        const ro = report.pageCompare.rasterOnly;
        lines.push(
          `Raster-only delta (${ro.comparisonNote}): ${ro.deltaCount >= 0 ? `+${ro.deltaCount}` : ro.deltaCount} captures, ${ro.deltaChanged >= 0 ? `+${ro.deltaChanged}` : ro.deltaChanged} changed px`,
          "",
        );
      }
    }
  }

  if (report.leakNotRun) lines.push("## A61 docs-CSS leak check", "", `Status: **NOT RUN** (${report.leakNotRun})`, "");
  if (report.leakCheck) {
    lines.push("## A61 docs-CSS leak check", "");
    lines.push(
      `Component: \`${report.leakCheck.component}\` · State: \`${report.leakCheck.state}\` · Status: **${report.leakCheck.ok ? "PASS" : "FAIL"}** · Gate-eligible: ${report.leakCheck.gateEligible ? "yes" : `no (${report.leakCheck.chromeMode} chrome)`}`,
      "",
    );
    if (report.leakCheck.differences?.length) {
      lines.push("| Part | Property | Standalone | In-page |", "|---|---|---|---|");
      for (const d of report.leakCheck.differences) {
        lines.push(`| ${d.part} | ${d.property} | \`${String(d.standalone)}\` | \`${String(d.inPage)}\` |`);
      }
      lines.push("");
    }
  }

  if (report.diagnostics?.length) {
    lines.push("## Diagnostics", "");
    for (const diag of report.diagnostics) {
      lines.push(`- [${diag.rule}] ${diag.file}:${diag.line}: ${diag.message}`);
    }
    lines.push("");
  }

  return `${lines.join("\n").trimEnd()}\n`;
}
