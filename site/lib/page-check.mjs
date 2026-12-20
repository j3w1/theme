/* Pure page-compare and A61 docs-CSS leak-check library for Theme 5.0 (D2-06, #372).
   Reuses scripts/tooling/parity-lib.mjs (P5 rules: A48 raster-only, A55.1 scrollLayer,
   A59a rectDelta, compareValues, judge) with A61.1 structured allow metadata and A52
   file-scoped diagnostics. No browser imports here so unit tests run directly in Node. */

import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import {
  compareValues,
  DEFAULT_WIDTHS,
  DPRS,
  judge,
  loadPreviousSummary,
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
const PIN_KEYS = new Set(["v138Size", "kitSize", "v138Sha256", "kitSha256", "changed", "maxChannelDelta"]);
const REMOVAL_TRIGGER_RE = /^(?:permanent|#([1-9]\d*))$/;
const SHA256_RE = /^[0-9a-f]{64}$/;
const CROP_SIZE_RE = /^([1-9]\d*)x([1-9]\d*)$/;
const PROFILE_NAME_RE = /^w(\d+)(-touch)?-dpr(\d+(?:\.\d+)?)-s(\d+(?:\.\d+)?)$/;

const USAGE = `Usage: node scripts/tooling/page-check.mjs [--list-map] [--mode both|page|leak]
  --route <path-or-id> [--v138 <docs-site-v1.38.html>] [--dist <site-dist-dir>]
  [--out <evidence-dir>] [--allow <allow.json>] [--component <j3id>] [--state <name>]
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

/** Extract a 1-based line number from a JSON SyntaxError message when available. */
export function jsonErrorLine(text, error) {
  const lineMatch = /line\s+(\d+)/i.exec(String(error?.message ?? ""));
  if (lineMatch) return Math.max(1, Number(lineMatch[1]));
  const posMatch = /position\s+(\d+)/i.exec(String(error?.message ?? ""));
  if (posMatch && typeof text === "string") {
    const pos = Math.min(text.length, Number(posMatch[1]));
    return text.slice(0, pos).split("\n").length;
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
      if (!Number.isInteger(timeout) || timeout < 1000 || timeout > 3_600_000) {
        throw fileRefusal("--timeout must be an integer between 1000 and 3600000 ms");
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
 * for A48.4 same-Chromium raster-only delta reporting. Accepts both page-check's own
 * summary schema ({ routeId, pageCompare: { captures } } / { component, captures })
 * and P5's parity summary schema, delegating validation to P5's loadPreviousSummary().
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
  // If already a P5 summary with top-level component & captures, validate directly via P5.
  if (typeof parsed.component === "string" && Array.isArray(parsed.captures)) {
    try {
      return loadPreviousSummary(file);
    } catch (error) {
      throw fileRefusal(error.message, file, 1);
    }
  }
  // Normalize page-check summary shape ({ routeId, pageCompare.captures }) into P5 summary shape
  // and validate through summarizeRasterOnly's strict checks.
  const component = typeof parsed.component === "string" ? parsed.component : parsed.routeId;
  const captures = Array.isArray(parsed.captures)
    ? parsed.captures
    : Array.isArray(parsed.pageCompare?.captures)
      ? parsed.pageCompare.captures
      : null;
  if (typeof component !== "string" || !component || !Array.isArray(captures)) {
    throw fileRefusal(
      `Cannot read --previous ${file}: expected component/routeId and captures/pageCompare.captures`,
      file,
      1,
    );
  }
  const normalized = {
    component,
    environment: parsed.environment,
    matrix: parsed.matrix,
    captures,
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
 * Stitch vertical viewport PNG tiles into a single full-page PNG for below-fold
 * pixel comparison (A61.3). Each tile is `{ png: Buffer, offsetY: number }` where
 * `offsetY` is in device pixels from the top of the full scrolled document.
 */
export function stitchVerticalPngs(tiles, totalDeviceHeight) {
  if (!Array.isArray(tiles) || tiles.length === 0) {
    throw new Error("stitchVerticalPngs requires at least one tile");
  }
  if (tiles.length === 1) {
    return tiles[0].png;
  }
  const decoded = tiles.map((tile) => ({
    offsetY: Math.max(0, Math.round(tile.offsetY)),
    img: PNG.sync.read(tile.png),
  }));
  const width = Math.max(...decoded.map((t) => t.img.width));
  const computedHeight = Math.max(
    Math.round(totalDeviceHeight || 0),
    ...decoded.map((t) => t.offsetY + t.img.height),
  );
  const out = new PNG({ width, height: computedHeight });
  for (const { offsetY, img } of decoded) {
    const copyHeight = Math.min(img.height, computedHeight - offsetY);
    for (let y = 0; y < copyHeight; y += 1) {
      const srcStart = y * img.width * 4;
      const dstStart = ((offsetY + y) * width) * 4;
      img.data.copy(out.data, dstStart, srcStart, srcStart + img.width * 4);
    }
  }
  return PNG.sync.write(out);
}

/** Bound an async operation by a deadline (A52). */
export async function withDeadline(promise, remainingMs, label) {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    throw new Error(`Deadline exceeded before ${label}`);
  }
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Deadline exceeded during ${label} (${remainingMs} ms)`)), remainingMs);
        timer.unref?.();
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
        if (!SHA256_RE.test(String(pin.v138Sha256 ?? "")) || !SHA256_RE.test(String(pin.kitSha256 ?? ""))) {
          fail(`allow "${raw.id}" pixels.${pKey} requires 64-hex v138Sha256 and kitSha256 (A61.1)`);
        }
        if (!Number.isInteger(pin.changed) || pin.changed <= 0) {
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
  const rasterOnly = summarizeRasterOnly(captures, {
    componentId: routeEntry.id,
    browser,
    previous,
    states: statesRun,
    matrix,
  });

  const diagnostics = [];
  for (const problem of verdict.problems) {
    diagnostics.push({
      file: diagFile,
      line: 1,
      rule: "page-compare",
      message: problem,
    });
  }
  for (const capture of captures) {
    const pName = capture.profile ? profileName(capture.profile) : "unknown";
    if (capture.error) {
      diagnostics.push({
        file: diagFile,
        line: 1,
        rule: "page-compare-error",
        message: `${routeEntry.path} [${capture.state} @ ${pName}]: ${capture.error}`,
      });
    } else if (capture.notComparable) {
      diagnostics.push({
        file: diagFile,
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
  const status = !verdict.pass ? "FAIL" : hasRasterOnly ? "raster-only" : "pass";

  return {
    pass: verdict.pass,
    skipped: false,
    status,
    reason: null,
    problems: verdict.problems,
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
 * the layout's main content (and inside J3Prose when proseContext is asserted).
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
 * against its standalone values through P5's compareValues(). Explicitly records
 * affirmative chrome context so placeholder or unrecognized chrome is never gateEligible.
 */
export function evaluateLeakCheck({
  componentId,
  route,
  state = "rest",
  standaloneValues,
  sitePageValues,
  chromeMode = "docs-chrome",
  inDocsLayout = chromeMode === "docs-chrome",
  inMain = chromeMode === "docs-chrome",
  inProse = chromeMode === "docs-chrome",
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
    `- Result: **${report.ok ? "PASS" : "FAIL"}**`,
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
          lines.push(`| ${c.state} | ${pName} | ${vals} | ${px} | ${c.status ?? (c.pass ? "pass" : "FAIL")} |`);
        }
        lines.push("");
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
