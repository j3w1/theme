// Pure library for Theme 5.0 RC site quality job (#368, ADDENDA A61.2-3).
// No browser imports here so root unit tests run directly in Node.
import {
  closeSync,
  constants as fsConstants,
  existsSync,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import {
  captureFacts,
  compareValues,
  DEFAULT_WIDTHS as P5_DEFAULT_WIDTHS,
  profileName,
  rectDeltas,
  REFERENCE_SHA256,
  WIDTHS as P5_WIDTHS,
} from "../tooling/parity-lib.mjs";
import { judgePageCaptures } from "../../site/lib/page-check.mjs";
import { MAX_REPEATED_VIEWS } from "./rc-site-quality-repeats.mjs";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const DEFAULT_MAX_MINUTES = 30;
export const MAX_ALLOWED_MINUTES = 35;
export const DEFAULT_GROUP_SIZE = 30;
export const ALLOWED_WIDTHS = Object.freeze([...P5_WIDTHS]);
export const DEFAULT_WIDTHS = Object.freeze([1440, 1024, 412].filter((w) => P5_DEFAULT_WIDTHS.includes(w)));
export const REFERENCE_FILENAME = "docs-site-v1.38.html";
export { REFERENCE_SHA256 };

const EXPECTED_REPORT_FILES = new Set([
  "rc-site-quality-summary.json",
  "core-suite-report.json",
  "page-compare-report.json",
  "dropped-mockup-checks.json",
]);
const ALLOWED_IMAGE_NAMES = new Set(["site.png", "diff.png"]);

// A61.2 every-version core mockup suite adapted to /theme/.../ site routes.
export const CORE_SUITE_CHECKS = Object.freeze([
  { id: "white-mass", source: "white-mass-check.mjs", scope: "all-routes", description: "No more than 3 consecutive light rendered text rows; <= 35% light chars per 240x240 px window across full page height (h1-h6 and figure captions exempt from window share)." },
  { id: "body-colour", source: "body-colour-check.mjs", scope: "all-routes", description: "Visible text over 40 characters uses a body ink (links their own); shorter text, headings, states, syntax and field values use an approved token hex, never pure white or black." },
  { id: "overflow", source: "overflow-check.mjs", scope: "all-routes", description: "No document horizontal overflow > 1 px and no text run past the content box of any framed or clipped ancestor by > 1 px." },
  { id: "overlay-collision", source: "overlay-collision-check.mjs", scope: "all-routes", description: "No control inside a fixed, sticky, or absolute floating ancestor overlaps visible main text by >= 2x2 px." },
  { id: "scroll-all", source: "scroll-all-check.mjs", scope: "all-routes", description: "Up to 12 in-page scrollers per route scroll under a real wheel on each scrollable axis and hand the wheel on at their end (first width only)." },
  { id: "gutter-hit", source: "gutter-hit-check.mjs", scope: "all-routes", description: "Up to 12 vertical .j3-scroll-area-gutter columns per route (J3ScrollArea and v-j3-scroll) show on hover, are uncovered, and hold no control (first width only)." },
  { id: "states", source: "states-check.mjs", scope: "component-routes", description: "Every component page shows a visible specimen of its own component in an example frame, with zero pageerror. The state list needs D2's page template." },
  { id: "prose", source: "prose-check.mjs", scope: "all-routes", description: "J3Prose paragraphs keep the 12-18 px reading scale and a body ink while nested components keep their own." },
  { id: "chip", source: "chip-check.mjs", scope: "all-routes", description: "Visible .j3-chip text keeps an approved token ink and the current breadcrumb uses the heading ink." },
  { id: "colour-share", source: "colour-share.mjs", scope: "all-routes", description: "No saturated blue (hue 190-250 deg, s >= 0.35) in chart, sparkline, treemap, stacked bar, gauge or graph paint (exempting #8ac4ff and status parts)." },
  { id: "graph", source: "graph-check.mjs", scope: "graph-routes", description: "J3Graph renders nodes and no edge, sampled every 2 units along its length, runs through a node box (1 px inset, R07)." },
  { id: "motion", source: "motion-check.mjs", scope: "motion-routes", description: "Listed components, and the select, menu, tooltip and dialog popups they open, run no transition or animation > 50 ms under prefers-reduced-motion: reduce (first width only)." },
  { id: "copy", source: "copy-check.mjs", scope: "all-routes", description: "Enabled copy buttons are focusable, one press is announced by exactly one live region, and there is at most one copy region per mounted Vue app (first width only)." },
  { id: "stamp", source: "stamp-check.mjs", scope: "all-routes", description: "No stale v1.38-bad stamp, and the version switch, sidebar foot and footer show the version of @j3w1/ui." },
  { id: "regression-list", source: "regression-list-check.mjs", scope: "all-routes", description: "Zero pageerror, zero console.error, and zero retired 4.0-only CSS custom properties in active stylesheets." },
]);

// Whole-page checks of the built site that the mockup suite never had. They run once per route, on a freshly opened page.
export const WHOLE_PAGE_CHECKS = Object.freeze([
  { id: "axe", source: "axe-core", scope: "all-routes", description: "An axe-core scan of the whole page finds no WCAG 2.x A or AA violation (a scan, not a conformance claim)." },
  { id: "reflow", source: "spec/rules/motion-mobile.md", scope: "all-routes", description: "Neither the window nor a column that holds the page title scrolls sideways at 360 px, at 320 px, or at 360 px with 200% text." },
  { id: "page-motion", source: "spec/rules/motion-mobile.md", scope: "all-routes", description: "Nothing visible on the page runs a transition or animation > 10 ms under prefers-reduced-motion: reduce." },
]);

// Mockup-only parts of design/build/v138/*-check.mjs intentionally dropped on the real site (listed in PR + report per A61.2).
export const DROPPED_MOCKUP_ONLY = Object.freeze([
  {
    id: "v138-hash-routing",
    source: "all v138/*-check.mjs",
    reason: "v1.38 mockup navigated by location.hash (#<id>) on a single docs-site-v1.38.html file; the real site navigates canonical /theme/.../ routes from site/lib/page-map.mjs.",
  },
  {
    id: "v138-stage-and-negative-controls",
    source: "white-mass-check.mjs, body-colour-check.mjs, overflow-check.mjs, colour-share.mjs, stamp-check.mjs, graph-check.mjs",
    reason: "Mockup-only --page docs-site-v1.38-stage.html, build.mjs --stage-g in-memory bundle checks, and --control runs against dev v4.0-d.html / v1.38-bad do not exist on the built VitePress site.",
  },
  {
    id: "v138-global-runtime-and-mockup-selectors",
    source: "states-check.mjs, motion-check.mjs, prose-check.mjs, stamp-check.mjs",
    reason: "Mockup globals (J3.contracts, J3.Vue, J3.components) and mockup-only selectors (#example .toggle, .j3-choice.menu, .j3-anchor, .j3-fly, .j3-tip-wrap, .ov-grid, .at-grid, .state-work, .chat-phone, .chat-desktop) are replaced by shipped @j3w1/ui DOM classes (.j3-*, [data-j3-cmp], .j3-prose, main).",
  },
  {
    id: "v138-synthetic-dev-lane-fixtures",
    source: "overlay-collision-check.mjs, graph-check.mjs",
    reason: "In-page synthetic dev-lane J3RemoteFrame / Files-rows mounts and mockup-only gallery-graph / compact-map routes are covered by component-level Playwright and P5 parity specs instead of the docs site.",
  },
  {
    id: "v138-local-shots-directory",
    source: "run-checks.mjs, all v138/*-check.mjs",
    reason: "Hardcoded shots-v1.38/ writes are replaced by out-of-repo $RUNNER_TEMP staging and GitHub Actions artifact upload.",
  },
]);

/** v5 inks by role: text, secondary and subtle body copy, headings and the current crumb, links. */
export const ROLE_INKS = Object.freeze({
  bodyInks: Object.freeze(["#e99499", "#d4868b", "#bd787d"]),
  headingInk: "#f4eeee",
  linkInk: "#f73f35",
});

/** Load approved token hex colours from tokens/primitives.tokens.json and tokens/semantic.tokens.json. */
export function loadApprovedTokenHexes(repoDir = REPO_ROOT) {
  const files = [
    path.join(repoDir, "tokens/primitives.tokens.json"),
    path.join(repoDir, "tokens/semantic.tokens.json"),
  ];
  const hexes = new Set();
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    const rawHex = typeof node.$value === "string" ? node.$value : node.$value?.hex;
    if (typeof rawHex === "string" && /^#[0-9a-f]{6}$/i.test(rawHex)) {
      hexes.add(rawHex.toLowerCase());
    }
    for (const val of Object.values(node)) walk(val);
  };
  for (const file of files) {
    if (!existsSync(file)) {
      throw new Error(`Missing required token source: ${file}`);
    }
    walk(JSON.parse(readFileSync(file, "utf8")));
  }
  if (hexes.size === 0) {
    throw new Error("No approved hex colours loaded from tokens/*.tokens.json");
  }
  return [...hexes].sort();
}

/** Build the exact P5 capture object expected by site/lib/page-check.mjs judgePageCaptures() / judge(). */
export function buildMappedPageCapture({
  profile,
  v138Values = {},
  siteValues = {},
  v138Rects = {},
  siteRects = {},
  diff,
  v138Sha256,
  kitSha256,
  v138Coverage = {},
  siteCoverage = {},
}) {
  const differences = compareValues(v138Values, siteValues);
  const pixels = {
    changed: diff.changed,
    maxChannelDelta: diff.maxChannelDelta,
    v138Size: diff.v138Size,
    kitSize: diff.kitSize,
    v138Sha256,
    kitSha256,
    changedInsideScrollLayer: diff.changedInsideScrollLayer ?? 0,
    changedOutsideScrollLayer: diff.changedOutsideScrollLayer ?? diff.changed,
  };
  return {
    state: "page",
    profile,
    differences,
    pixels,
    facts: captureFacts(differences, v138Rects, siteRects, pixels),
    rectDeltas: rectDeltas(v138Rects, siteRects),
    coverage: {
      v138FullHeight: v138Coverage.fullHeight ?? null,
      v138Tiles: v138Coverage.tilesCaptured ?? 1,
      siteFullHeight: siteCoverage.fullHeight ?? null,
      siteTiles: siteCoverage.tilesCaptured ?? 1,
      belowFoldCovered: Boolean((v138Coverage.belowFoldCovered ?? true) && (siteCoverage.belowFoldCovered ?? true)),
      truncated: Boolean(v138Coverage.truncated || siteCoverage.truncated),
    },
  };
}

/** A view is taken at most this often, each time in a fresh browser (A537). */
export const MAX_ATTEMPTS = 3;

/**
 * A537: the browser now and then draws a soft edge a few pixels differently. A view that misses only its pinned picture
 * is taken again, and passes only when one attempt gives both pinned pictures. The pin stays one exact picture per side.
 * No repeat without a pin, for another size, box, value or frame place, or after a capture error: that fails at once.
 */
export async function repeatPicture({ route, first, allow, again, repeatedBefore = 0 }) {
  const pin = allow.map((entry) => entry.pixels?.[profileName(first.capture.profile)]).find(Boolean);
  const attemptOf = ({ pixels }) => ({
    changed: pixels.changed,
    maxChannelDelta: pixels.maxChannelDelta,
    v138Exact: pixels.v138Sha256 === pin.v138Sha256,
    siteExact: pixels.kitSha256 === pin.kitSha256,
  });
  const exact = ({ pixels }) => ["v138Size", "kitSize", "v138Sha256", "kitSha256", "changed"].every((key) => isDeepStrictEqual(pixels[key], pin[key]));
  const restFits = (capture) => {
    if (capture.error || capture.notComparable) return false;
    if (!["v138Size", "kitSize"].every((key) => isDeepStrictEqual(capture.pixels[key], pin[key]))) return false;
    if ((capture.frame ?? []).some(({ removed }) => !removed)) return false;
    const [judged] = judgePageCaptures({ routeEntry: route, captures: [structuredClone(capture)], allow }).captures;
    // A listed difference that is gone counts as another value: its entries name one view each.
    const { width, touch } = capture.profile;
    const listed = allow.filter((entry) => entry.property && entry.width === width && Boolean(entry.touch) === Boolean(touch));
    if (judged.allowed.filter(({ property }) => property !== "pixels").length < listed.length) return false;
    return !judged.error && judged.unexpected.every(({ part, property }) => part === "crop" && property === "pixels");
  };
  // Past the limit the run fails anyway, so a change that touches every page does not also triple its time.
  if (!pin || !restFits(first.capture) || exact(first.capture) || repeatedBefore > MAX_REPEATED_VIEWS) return first;

  const attempts = [attemptOf(first.capture)];
  while (attempts.length < MAX_ATTEMPTS) {
    let next;
    try {
      next = await again();
    } catch (err) {
      if (/timed out|deadline/i.test(String(err?.message ?? err))) throw err;
      next = { capture: { error: String(err?.message ?? err) } };
    }
    // The first attempt's picture and count stay in the report.
    if (next.capture.error) return { ...first, capture: { ...first.capture, attempts, error: `A repeat failed: ${next.capture.error}` } };
    attempts.push(attemptOf(next.capture));
    const sameValues = ["differences", "rectDeltas"].every((key) => isDeepStrictEqual(next.capture[key], first.capture[key]));
    if (!sameValues || !restFits(next.capture)) return { ...next, capture: { ...next.capture, attempts, error: "A repeat gave another size, box or value than the first attempt" } };
    if (exact(next.capture)) return { ...next, capture: { ...next.capture, attempts } };
  }
  return { ...first, capture: { ...first.capture, attempts } };
}

function assertNoSymlinkAncestors(target, label) {
  const resolved = path.resolve(target);
  let current = resolved;
  while (true) {
    if (existsSync(current)) {
      const st = lstatSync(current);
      if (st.isSymbolicLink()) {
        throw new Error(`${label} (${resolved}) traverses or points to a symbolic link at ${current}.`);
      }
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return resolved;
}

function realish(target) {
  let current = path.resolve(target);
  const rest = [];
  while (!existsSync(current)) {
    rest.unshift(path.basename(current));
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return path.join(realpathSync(current), ...rest);
}

function inside(child, parent) {
  const rel = path.relative(parent, child);
  return !(rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel));
}

function overlaps(dirA, dirB) {
  return inside(dirA, dirB) || inside(dirB, dirA);
}

export function assertSafeDirs({ repoDir = REPO_ROOT, outDir, uploadDir = null, refPath = null }) {
  if (!outDir) throw new Error("--out directory is required.");
  assertNoSymlinkAncestors(outDir, "outDir");
  if (uploadDir) assertNoSymlinkAncestors(uploadDir, "uploadDir");
  if (refPath) assertNoSymlinkAncestors(refPath, "v138Path");

  const repo = realish(repoDir);
  const out = realish(outDir);
  const upload = uploadDir ? realish(uploadDir) : null;
  const refFile = refPath ? realish(refPath) : null;
  const refDir = refFile ? path.dirname(refFile) : null;

  for (const [label, dir] of [
    ["outDir", out],
    ...(upload ? [["uploadDir", upload]] : []),
    ...(refDir ? [["v138Dir", refDir]] : []),
  ]) {
    if (existsSync(dir) && !statSync(dir).isDirectory()) {
      throw new Error(`${label} (${dir}) exists and is not a directory.`);
    }
    if (overlaps(dir, repo)) {
      throw new Error(`${label} (${dir}) must be disjoint from and outside the repository (${repo}).`);
    }
  }
  if (refFile && overlaps(refFile, repo)) {
    throw new Error(`v138Path (${refFile}) must be outside the repository (${repo}).`);
  }

  const dirs = [
    ["outDir", out],
    ...(upload ? [["uploadDir", upload]] : []),
    ...(refDir ? [["v138Dir", refDir]] : []),
  ];
  for (let i = 0; i < dirs.length; i += 1) {
    for (let j = i + 1; j < dirs.length; j += 1) {
      const [labelA, dirA] = dirs[i];
      const [labelB, dirB] = dirs[j];
      if (overlaps(dirA, dirB)) {
        throw new Error(`${labelA} (${dirA}) and ${labelB} (${dirB}) must be disjoint.`);
      }
    }
  }
  return { repo, out, upload, refFile, refDir };
}

/** Partition canonical routes from buildPageMap() into deterministic serial route groups. */
export function partitionRouteGroups(routes, { groupSize = DEFAULT_GROUP_SIZE } = {}) {
  if (!Array.isArray(routes)) throw new Error("routes must be an array");
  if (!Number.isInteger(groupSize) || groupSize < 1) {
    throw new Error(`groupSize must be a positive integer, got ${groupSize}`);
  }
  const docs = [];
  const appThemes = [];
  const components = [];
  for (const route of routes) {
    if (route.kind === "component") components.push(route);
    else if (route.kind === "app-theme" || String(route.id || "").startsWith("app-")) appThemes.push(route);
    else docs.push(route);
  }
  const groups = [];
  if (docs.length) groups.push({ id: "docs", kind: "docs", routes: docs });
  if (appThemes.length) groups.push({ id: "app-themes", kind: "app-themes", routes: appThemes });
  for (let i = 0; i < components.length; i += groupSize) {
    const idx = Math.floor(i / groupSize) + 1;
    groups.push({
      id: `components-${idx}`,
      kind: "components",
      routes: components.slice(i, i + groupSize),
    });
  }
  return groups;
}

/** Select the core-suite and whole-page checks that apply to a given route. */
// Pages on which a check must find something to test. An idle check there is a fault, so none can go silent unseen.
const MUST_RUN = Object.freeze({
  "overlay-collision": ["j3graph", "j3imageviewer"],
  "scroll-all": ["j3scrollarea", "j3textviewer", "j3virtuallist"],
  prose: ["j3prose", "use-in-vue", "motion"],
  "colour-share": ["j3allocationsplit", "j3chart", "j3gauge", "j3graph", "j3heatmap", "j3pricechart", "j3sparkline", "j3stackbar"],
  graph: ["j3graph"],
});

/** The faults of a finished page's idle checks. A check without a list above has something to test on every page it applies to. */
export function idleFaults(route, exercised) {
  return checksForRoute(route)
    .filter(({ id }) => !exercised.has(id) && (MUST_RUN[id] ?? [route.id]).includes(route.id))
    .map(({ id }) => ({ check: id, route: route.id, detail: "This check must find something to test on this page, and found nothing" }));
}

export function checksForRoute(route) {
  const id = String(route?.id ?? "").toLowerCase();
  const isComponent = route?.kind === "component";
  const isGraph = id === "j3graph" || id === "dashboards" || id === "patterns-dashboards";
  const isMotion = ["j3switch", "j3checkbox", "j3radiogroup", "j3select", "j3menu", "j3tooltip", "j3dialog", "j3disclosure", "motion"].includes(id);
  return [...CORE_SUITE_CHECKS, ...WHOLE_PAGE_CHECKS].filter((check) => {
    if (check.scope === "all-routes") return true;
    if (check.scope === "component-routes") return isComponent;
    if (check.scope === "graph-routes") return isGraph;
    if (check.scope === "motion-routes") return isMotion;
    return false;
  });
}

function parseStrictCsv(raw, flag) {
  if (typeof raw !== "string" || !raw.trim()) {
    throw Object.assign(new Error(`${flag} must be a non-empty comma-separated list`), { code: "CLI_USAGE" });
  }
  const parts = raw.split(",");
  const values = [];
  const seen = new Set();
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) {
      throw Object.assign(new Error(`${flag} contains an empty list item: ${JSON.stringify(raw)}`), { code: "CLI_USAGE" });
    }
    if (seen.has(trimmed)) {
      throw Object.assign(new Error(`${flag} contains duplicate item: ${JSON.stringify(trimmed)}`), { code: "CLI_USAGE" });
    }
    seen.add(trimmed);
    values.push(trimmed);
  }
  return values;
}

export function parseRcQualityArgs(argv) {
  const options = {
    distDir: null,
    v138Path: null,
    outDir: null,
    uploadDir: null,
    privateImages: false,
    allowPath: null,
    groups: null,
    routes: null,
    shard: null,
    widths: [...DEFAULT_WIDTHS],
    maxMinutes: DEFAULT_MAX_MINUTES,
    groupSize: DEFAULT_GROUP_SIZE,
    listGroups: false,
    dryRun: false,
    json: false,
  };
  const seen = new Set();
  const markOnce = (flag) => {
    if (seen.has(flag)) {
      throw Object.assign(new Error(`Duplicate argument: ${flag}`), { code: "CLI_USAGE" });
    }
    seen.add(flag);
  };
  const take = (flag, i) => {
    markOnce(flag);
    const val = argv[i + 1];
    if (val === undefined || val === "" || val.startsWith("--")) {
      throw Object.assign(new Error(`${flag} requires a value`), { code: "CLI_USAGE" });
    }
    return val;
  };
  const allowedWidthTokens = new Set(ALLOWED_WIDTHS.map(String));
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dist") { options.distDir = take(arg, i); i += 1; }
    else if (arg === "--v138") { options.v138Path = take(arg, i); i += 1; }
    else if (arg === "--out") { options.outDir = take(arg, i); i += 1; }
    else if (arg === "--upload-dir") { options.uploadDir = take(arg, i); i += 1; }
    else if (arg === "--allow") { options.allowPath = take(arg, i); i += 1; }
    else if (arg === "--private-images") {
      markOnce(arg);
      options.privateImages = true;
    }
    else if (arg === "--groups") {
      options.groups = parseStrictCsv(take(arg, i), arg);
      i += 1;
    } else if (arg === "--routes") {
      options.routes = parseStrictCsv(take(arg, i), arg);
      i += 1;
    } else if (arg === "--shard") {
      const raw = take(arg, i);
      const [, index, total] = /^([1-9]\d?)\/([1-9]\d?)$/.exec(raw)?.map(Number) ?? [];
      if (!index || index > total) {
        throw Object.assign(new Error(`--shard must be I/N with 1 <= I <= N, got ${JSON.stringify(raw)}`), { code: "CLI_USAGE" });
      }
      options.shard = { index, total };
      i += 1;
    } else if (arg === "--widths") {
      const tokens = parseStrictCsv(take(arg, i), arg);
      const parsed = [];
      for (const tok of tokens) {
        if (!allowedWidthTokens.has(tok)) {
          throw Object.assign(new Error(`--widths token ${JSON.stringify(tok)} is not in ${ALLOWED_WIDTHS.join(",")}`), { code: "CLI_USAGE" });
        }
        parsed.push(Number(tok));
      }
      options.widths = parsed;
      i += 1;
    } else if (arg === "--max-minutes") {
      const raw = take(arg, i);
      const n = Number(raw);
      if (!/^\d+$/.test(raw) || !Number.isInteger(n) || n < 1 || n > MAX_ALLOWED_MINUTES) {
        throw Object.assign(new Error(`--max-minutes must be an integer between 1 and ${MAX_ALLOWED_MINUTES}`), { code: "CLI_USAGE" });
      }
      options.maxMinutes = n;
      i += 1;
    } else if (arg === "--group-size") {
      const raw = take(arg, i);
      const n = Number(raw);
      if (!/^\d+$/.test(raw) || !Number.isInteger(n) || n < 1 || n > 200) {
        throw Object.assign(new Error("--group-size must be an integer between 1 and 200"), { code: "CLI_USAGE" });
      }
      options.groupSize = n;
      i += 1;
    } else if (arg === "--list-groups") {
      markOnce(arg);
      options.listGroups = true;
    } else if (arg === "--dry-run") {
      markOnce(arg);
      options.dryRun = true;
    } else if (arg === "--json") {
      markOnce(arg);
      options.json = true;
    } else {
      throw Object.assign(new Error(`Unknown argument: ${arg}`), { code: "CLI_USAGE" });
    }
  }
  if (options.listGroups && options.dryRun) {
    throw Object.assign(new Error("--list-groups and --dry-run are mutually exclusive"), { code: "CLI_USAGE" });
  }
  if (options.privateImages && options.uploadDir) {
    throw Object.assign(new Error("--private-images cannot be combined with --upload-dir"), { code: "CLI_USAGE" });
  }
  return options;
}

/**
 * Load and validate a repo-confined route allowance index against the canonical route map.
 * Rejects repo-external paths, symlinks, and unknown route keys/tags (failing closed on typos).
 */
export function loadRouteAllowanceIndex(allowPath, canonicalRoutes, { repoDir = REPO_ROOT } = {}) {
  const index = new Map();
  if (!allowPath) return index;
  const repo = realish(repoDir);
  const candidate = path.isAbsolute(allowPath) ? path.resolve(allowPath) : path.resolve(repo, allowPath);
  assertNoSymlinkAncestors(candidate, "allowPath");
  if (!inside(candidate, repo)) {
    throw Object.assign(new Error(`Allowance path (${allowPath}) must be inside the repository (${repo}).`), { code: "CLI_USAGE" });
  }
  if (!existsSync(candidate)) {
    throw Object.assign(new Error(`Allowance path does not exist: ${allowPath}`), { code: "CLI_USAGE" });
  }

  const routeByKey = new Map();
  for (const r of canonicalRoutes) {
    routeByKey.set(r.id, r.id);
    if (r.fullPath) routeByKey.set(r.fullPath, r.id);
    if (r.path) routeByKey.set(r.path, r.id);
  }
  const pushEntry = (routeKey, entries, sourceLabel) => {
    const canonicalId = routeByKey.get(routeKey);
    if (!canonicalId) {
      throw new Error(`Unknown route key ${JSON.stringify(routeKey)} in ${sourceLabel}`);
    }
    if (!index.has(canonicalId)) index.set(canonicalId, []);
    index.get(canonicalId).push(...entries);
  };

  const st = statSync(candidate);
  if (st.isDirectory()) {
    assertNoSymlinks(candidate);
    for (const entry of readdirSync(candidate, { withFileTypes: true })) {
      if (!entry.name.endsWith(".json")) {
        throw new Error(`Unexpected non-JSON file in allowance directory: ${entry.name}`);
      }
      // The top bar's accepted differences belong to every page and are read on their own (A396).
      if (entry.name === "_frame.json") continue;
      const routeKey = entry.name.slice(0, -5);
      const parsed = JSON.parse(readRegularNoFollow(path.join(candidate, entry.name)).toString("utf8"));
      if (!Array.isArray(parsed)) {
        throw new Error(`Route allowance file ${entry.name} must contain a JSON array`);
      }
      pushEntry(routeKey, parsed, entry.name);
    }
    return index;
  }

  const parsed = JSON.parse(readRegularNoFollow(candidate).toString("utf8"));
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (!item || typeof item !== "object" || typeof item.route !== "string") {
        throw new Error(`Array allowance entry in ${allowPath} must include a string route field`);
      }
      const { route: routeKey, ...rest } = item;
      pushEntry(routeKey, [rest], allowPath);
    }
    return index;
  }
  if (parsed && typeof parsed === "object") {
    for (const [routeKey, entries] of Object.entries(parsed)) {
      if (!Array.isArray(entries)) {
        throw new Error(`Allowance entry for ${routeKey} in ${allowPath} must be an array`);
      }
      pushEntry(routeKey, entries, allowPath);
    }
    return index;
  }
  throw new Error(`Allowance file ${allowPath} must be a JSON object keyed by route or a route-tagged array`);
}

/** Select route groups and validate every requested group/route filter (failing closed on unknown values). */
export function selectPlannedGroups(allGroups, { groups = null, routes = null } = {}) {
  let selected = allGroups;
  if (groups?.length) {
    const known = new Set(allGroups.map((g) => g.id));
    for (const g of groups) {
      if (!known.has(g)) {
        throw Object.assign(new Error(`Unknown route group: ${g} (known: ${[...known].join(", ")})`), { code: "CLI_USAGE" });
      }
    }
    const wanted = new Set(groups);
    selected = allGroups.filter((g) => wanted.has(g.id));
  }
  if (routes?.length) {
    const allKnown = new Set();
    for (const g of selected) {
      for (const r of g.routes) {
        allKnown.add(r.id);
        allKnown.add(r.fullPath);
        allKnown.add(r.path);
      }
    }
    for (const req of routes) {
      if (!allKnown.has(req)) {
        throw Object.assign(new Error(`Unknown route filter: ${req}`), { code: "CLI_USAGE" });
      }
    }
    const wantedRoutes = new Set(routes);
    selected = selected
      .map((g) => ({
        ...g,
        routes: g.routes.filter((r) => wantedRoutes.has(r.id) || wantedRoutes.has(r.fullPath) || wantedRoutes.has(r.path)),
      }))
      .filter((g) => g.routes.length > 0);
  }
  return selected;
}

/** Every Nth route, so that parallel jobs share the heavy pages. Together the shards hold each planned route once. */
// A page view's name, in the metrics and in its picture directory.
export const viewNameOf = ({ width, touch }) => `w${width}${touch ? "-touch" : ""}`;

// What v1.38 gives for a check, for a public report: numbers and the finding's kind, never v1.38's own words.
export const publicProbe = ({ faults, metrics }) => ({
  faults: faults.map(({ check, detail }) => ({ check, detail: detail.split(/: ?\[/)[0] })),
  metrics: Object.fromEntries(Object.entries(metrics).filter(([, value]) => typeof value === "number")),
});

/**
 * The page compare for the public report: a part that only v1.38 has carries a slug of v1.38's own heading, so its name
 * becomes a number.
 */
export function publicPageCompare(pageCompare) {
  const names = new Set();
  for (const { differences = [], rectDeltas: deltas = [] } of pageCompare?.captures ?? []) {
    for (const { part, property, v138, kit } of [...differences, ...deltas]) {
      if (property === "present" && v138 === "yes" && kit === "no") names.add(part);
    }
  }
  let text = JSON.stringify(pageCompare);
  [...names].forEach((name, index) => {
    const literal = JSON.stringify(name).slice(1, -1).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    text = text.replace(new RegExp(`(?<![\\w-])${literal}(?![\\w-])`, "g"), () => `v138-only:${index + 1}`);
  });
  return JSON.parse(text);
}

const DIFF_BLOCK = 16;
/** The diff picture for the public report: a block that holds a changed pixel is filled, so v1.38's letters cannot be read. */
export function coarseDiff(png, { PNG }) {
  const image = PNG.sync.read(png);
  const { width, height, data } = image;
  const changed = (o) => data[o] === 255 && data[o + 1] === 0 && data[o + 2] === 255;
  for (let top = 0; top < height; top += DIFF_BLOCK) {
    for (let left = 0; left < width; left += DIFF_BLOCK) {
      const block = [];
      for (let y = top; y < Math.min(top + DIFF_BLOCK, height); y += 1) {
        for (let x = left; x < Math.min(left + DIFF_BLOCK, width); x += 1) block.push((y * width + x) * 4);
      }
      if (block.some(changed)) for (const o of block) data.set([255, 0, 255, 255], o);
    }
  }
  return PNG.sync.write(image);
}

export function shardGroups(groups, shard) {
  if (!shard) return groups;
  let at = 0;
  return groups
    .map((g) => ({ ...g, routes: g.routes.filter(() => at++ % shard.total === shard.index - 1) }))
    .filter((g) => g.routes.length > 0);
}

const PASSING_P5_STATUSES = new Set(["pass", "raster-only", "no-v138-reference"]);

/**
 * Summarize RC site quality results against planned routes using the real P5 judgePageCaptures shape.
 * Passes iff !timedOut, plannedRoutes is non-empty, every planned route completed uniquely with 0 core faults
 * and positive P5 verdict (pass / raster-only / no-v138-reference) with zero problems, stale, or unexpected diffs.
 */
export function summarizeRcQuality({
  groups,
  plannedRoutes,
  routeResults,
  droppedChecks = DROPPED_MOCKUP_ONLY,
  elapsedMs,
  maxMinutes,
  timedOut = false,
}) {
  if (!Array.isArray(plannedRoutes) || plannedRoutes.length === 0) {
    throw new Error("summarizeRcQuality requires a non-empty plannedRoutes list.");
  }
  const expectedIds = plannedRoutes.map((r) => r.id);
  const expectedSet = new Set(expectedIds);
  const seenIds = new Set();

  let coreFaults = 0;
  let pageCompareFailures = 0;
  let allowedDifferences = 0;
  let staleAllowances = 0;
  let pagesPassed = 0;
  let duplicateRoutes = 0;
  let unexpectedRoutes = 0;

  for (const r of routeResults) {
    if (seenIds.has(r.id)) duplicateRoutes += 1;
    seenIds.add(r.id);
    if (!expectedSet.has(r.id)) unexpectedRoutes += 1;

    const routeCoreFaults = Array.isArray(r.coreFaults) ? r.coreFaults.length : 0;
    const pc = r.pageCompare ?? {};
    const routeProblems = Array.isArray(pc.problems) ? pc.problems.length : 0;
    const routeStale = Array.isArray(pc.stale) ? pc.stale.length : 0;
    const routeAllowed = Array.isArray(pc.captures)
      ? pc.captures.reduce((sum, cap) => sum + (Array.isArray(cap.allowed) ? cap.allowed.length : 0), 0)
      : 0;
    const routeUnexpected = Array.isArray(pc.captures)
      ? pc.captures.reduce((sum, cap) => sum + (Array.isArray(cap.unexpected) ? cap.unexpected.length : 0), 0)
      : 0;
    const pcPassed =
      pc.pass === true &&
      PASSING_P5_STATUSES.has(pc.status) &&
      routeProblems === 0 &&
      routeStale === 0 &&
      routeUnexpected === 0;

    coreFaults += routeCoreFaults;
    allowedDifferences += routeAllowed;
    staleAllowances += routeStale;
    if (!pcPassed) pageCompareFailures += Math.max(1, routeProblems + routeUnexpected + routeStale);
    if (routeCoreFaults === 0 && pcPassed) pagesPassed += 1;
  }

  // Routes where a check found nothing, or only part of its targets, to test. Reported, never counted as a pass.
  const notExercised = {};
  for (const r of routeResults) {
    for (const check of new Set((r.notExercised ?? []).map((item) => item.check))) notExercised[check] = (notExercised[check] ?? 0) + 1;
  }

  // Views that needed more than one attempt (A537). A view that flickers more often than before shows here.
  const repeatedViews = routeResults.flatMap(({ id, pageCompare }) => (pageCompare?.captures ?? [])
    .filter(({ attempts }) => attempts)
    .map(({ profile, attempts }) => ({ page: id, view: viewNameOf(profile), attempts })));

  const missingRoutes = expectedIds.filter((id) => !seenIds.has(id));
  const plannedCount = expectedIds.length;
  const pass =
    !timedOut &&
    missingRoutes.length === 0 &&
    duplicateRoutes === 0 &&
    unexpectedRoutes === 0 &&
    coreFaults === 0 &&
    pageCompareFailures === 0 &&
    staleAllowances === 0 &&
    repeatedViews.length <= MAX_REPEATED_VIEWS &&
    pagesPassed === plannedCount;

  return {
    schemaVersion: 2,
    pass,
    timedOut,
    maxMinutes,
    elapsedMs: Math.round(elapsedMs),
    elapsedSeconds: Number((elapsedMs / 1000).toFixed(1)),
    groupCount: groups.length,
    plannedPageCount: plannedCount,
    completedPageCount: routeResults.length,
    pagesPassed,
    missingRoutes,
    duplicateRoutes,
    unexpectedRoutes,
    coreChecksTotal: CORE_SUITE_CHECKS.length,
    coreFaults,
    notExercised,
    pageCompareFailures,
    allowedDifferences,
    staleAllowances,
    repeatedViews,
    droppedMockupOnlyCount: droppedChecks.length,
  };
}

export function readRegularNoFollow(filePath) {
  const resolved = path.resolve(filePath);
  let fd;
  try {
    fd = openSync(resolved, fsConstants.O_RDONLY | (fsConstants.O_NOFOLLOW ?? 0));
    const st = fstatSync(fd);
    if (!st.isFile()) throw new Error(`Not a regular file: ${resolved}`);
    return readFileSync(fd);
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

export function writeExclusiveNoFollow(destPath, bytes, mode = 0o600) {
  const flags =
    fsConstants.O_WRONLY |
    fsConstants.O_CREAT |
    fsConstants.O_EXCL |
    (fsConstants.O_NOFOLLOW ?? 0);
  let fd;
  try {
    fd = openSync(destPath, flags, mode);
    writeFileSync(fd, bytes);
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

export function assertNoSymlinks(rootDir, { forbidFilename = REFERENCE_FILENAME } = {}) {
  const resolved = path.resolve(rootDir);
  if (!existsSync(resolved)) return;
  if (lstatSync(resolved).isSymbolicLink()) {
    throw new Error(`Refusing symbolic link at root: ${resolved}`);
  }
  const stack = [resolved];
  while (stack.length) {
    const dir = stack.pop();
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const st = lstatSync(full);
      if (st.isSymbolicLink()) throw new Error(`Refusing symbolic link inside artifact tree: ${full}`);
      if (forbidFilename && entry.name === forbidFilename) {
        throw new Error(`Refusing forbidden reference file inside artifact tree: ${full}`);
      }
      if (st.isDirectory()) stack.push(full);
    }
  }
}

function assertNoHtmlInDecodedJson(value, label) {
  if (typeof value === "string") {
    if (/<!doctype\s+html|<html[\s>]/i.test(value)) {
      throw new Error(`Refusing raw HTML markup inside decoded JSON report: ${label}`);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) assertNoHtmlInDecodedJson(item, label);
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertNoHtmlInDecodedJson(k, label);
      assertNoHtmlInDecodedJson(v, label);
    }
  }
}

/**
 * Stage ONLY expected verified JSON reports and complete decoded PNG sets from outDir into a fresh uploadDir.
 * Refuses symlinks, non-empty uploadDir, private v1.38 HTML, HTML markup in decoded JSON, corrupt PNGs,
 * or image folders not referenced by page-compare-report.json.
 */
export function stageRcQualityArtifacts({ outDir, uploadDir, repoDir = REPO_ROOT, refPath = null }) {
  const { out, upload } = assertSafeDirs({ repoDir, outDir, uploadDir, refPath });
  assertNoSymlinks(out);
  if (existsSync(upload) && readdirSync(upload).length > 0) {
    throw new Error(`uploadDir (${upload}) must be empty before staging.`);
  }
  mkdirSync(upload, { recursive: true, mode: 0o700 });
  assertNoSymlinks(upload);

  const staged = [];
  const imageDirs = new Map();
  let pageCompareReport = null;

  const walk = (srcDir, relPrefix = "") => {
    for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
      const srcPath = path.join(srcDir, entry.name);
      const rel = relPrefix ? path.join(relPrefix, entry.name) : entry.name;
      const relPosix = rel.split(path.sep).join("/");
      const st = lstatSync(srcPath);
      if (st.isSymbolicLink()) throw new Error(`Refusing symbolic link: ${srcPath}`);
      if (entry.name === REFERENCE_FILENAME) throw new Error(`Refusing forbidden reference file: ${srcPath}`);
      if (st.isDirectory()) {
        mkdirSync(path.join(upload, rel), { recursive: true, mode: 0o700 });
        walk(srcPath, rel);
        continue;
      }

      if (!relPrefix && EXPECTED_REPORT_FILES.has(entry.name)) {
        const bytes = readRegularNoFollow(srcPath);
        const decoded = JSON.parse(bytes.toString("utf8"));
        assertNoHtmlInDecodedJson(decoded, relPosix);
        if (entry.name === "page-compare-report.json") pageCompareReport = decoded;
        writeExclusiveNoFollow(path.join(upload, rel), bytes, 0o600);
        staged.push(relPosix);
        continue;
      }

      if (relPosix.startsWith("page-compare/") && ALLOWED_IMAGE_NAMES.has(entry.name)) {
        const bytes = readRegularNoFollow(srcPath);
        const decodedPng = PNG.sync.read(bytes);
        if (!(decodedPng.width > 0 && decodedPng.height > 0)) {
          throw new Error(`Invalid PNG dimensions in ${srcPath}`);
        }
        writeExclusiveNoFollow(path.join(upload, rel), bytes, 0o600);
        staged.push(relPosix);
        const parentRel = path.posix.dirname(relPosix);
        if (!imageDirs.has(parentRel)) imageDirs.set(parentRel, new Set());
        imageDirs.get(parentRel).add(entry.name);
        continue;
      }

      throw new Error(`Unexpected file in RC quality output tree: ${relPosix}`);
    }
  };

  walk(out);

  for (const required of EXPECTED_REPORT_FILES) {
    if (!staged.includes(required)) {
      throw new Error(`Missing required report in RC quality output: ${required}`);
    }
  }

  // Cross-check image directories against reported routes/diffs in page-compare-report.json.
  const expectedImageDirs = new Set();
  for (const r of pageCompareReport?.routes ?? []) {
    for (const cap of r.pageCompare?.captures ?? []) {
      const changed = cap?.pixels?.changed ?? 0;
      if (cap?.profile?.width && changed > 0) {
        expectedImageDirs.add(`page-compare/${r.id}-${viewNameOf(cap.profile)}`);
      }
    }
  }
  for (const [dirRel, names] of imageDirs.entries()) {
    if (!names.has("site.png") || !names.has("diff.png")) {
      throw new Error(`Incomplete candidate and diff image set in ${dirRel}: found ${[...names].sort().join(", ")}`);
    }
    if (!expectedImageDirs.has(dirRel)) {
      throw new Error(`Unreferenced image directory in RC quality output: ${dirRel}`);
    }
  }
  for (const expectedDir of expectedImageDirs) {
    if (!imageDirs.has(expectedDir)) {
      throw new Error(`Missing candidate and diff image set for reported diff: ${expectedDir}`);
    }
  }

  assertNoSymlinks(upload);
  return { uploadDir: upload, files: staged.sort() };
}
