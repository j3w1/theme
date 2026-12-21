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
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REFERENCE_SHA256 } from "../tooling/parity-lib.mjs";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const DEFAULT_MAX_MINUTES = 40;
export const MAX_ALLOWED_MINUTES = 45;
export const DEFAULT_GROUP_SIZE = 30;
export const DEFAULT_WIDTHS = Object.freeze([1440, 1024, 412]);
export const ALLOWED_WIDTHS = Object.freeze([1440, 1280, 1024, 412, 360]);
export const REFERENCE_FILENAME = "docs-site-v1.38.html";
export { REFERENCE_SHA256 };

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// A61.2 every-version core mockup suite adapted to /theme/.../ site routes.
export const CORE_SUITE_CHECKS = Object.freeze([
  { id: "white-mass", source: "white-mass-check.mjs", scope: "all-routes", description: "No more than 3 consecutive light rows; <= 35% light chars per 240x240 px window (h1-h6 and example captions exempt from window share)." },
  { id: "body-colour", source: "body-colour-check.mjs", scope: "all-routes", description: "Body and control text stay on approved theme roles; semantic text and data roles reported separately." },
  { id: "overflow", source: "overflow-check.mjs", scope: "all-routes", description: "No text run overflows its framed or clipped ancestor by > 1 px; no mid-glyph clipping." },
  { id: "overlay-collision", source: "overlay-collision-check.mjs", scope: "all-routes", description: "No fixed, sticky, or absolute floating button or link overlaps painted text by >= 2x2 px." },
  { id: "scroll-all", source: "scroll-all-check.mjs", scope: "all-routes", description: "In-page overflow auto/scroll containers scroll naturally and do not trap wheel events at boundaries." },
  { id: "gutter-hit", source: "gutter-hit-check.mjs", scope: "all-routes", description: "Vertical .j3-scroll gutter columns are unobstructed and interactive controls do not intrude into the gutter." },
  { id: "states", source: "states-check.mjs", scope: "component-routes", description: "Every component page renders its live state specimens with zero pageerror." },
  { id: "prose", source: "prose-check.mjs", scope: "all-routes", description: ".j3-prose reading copy stays on body reading scale/colour while live components keep their own scale." },
  { id: "chip", source: "chip-check.mjs", scope: "all-routes", description: "Chip faces and copy labels rest rose; focus, hover, and current breadcrumb stay light." },
  { id: "colour-share", source: "colour-share.mjs", scope: "all-routes", description: "No saturated blue (hue 190-250 deg) in chart/graph/sparkline/gauge series fills or strokes (exempting #8ac4ff status/working and platform marks)." },
  { id: "graph", source: "graph-check.mjs", scope: "graph-routes", description: "Graph routes have 0 edge segments inside node boxes (R07) and follow trunk/port sharing rules (R08)." },
  { id: "motion", source: "motion-check.mjs", scope: "motion-routes", description: "Listed interactive components use 100/140/240 ms transitions/animations and disable them under prefers-reduced-motion: reduce." },
  { id: "copy", source: "copy-check.mjs", scope: "all-routes", description: "One .j3-copy-live live region per mounted Vue app and at most one speaking after copy." },
  { id: "stamp", source: "stamp-check.mjs", scope: "all-routes", description: "Built site carries the current theme.json version stamp and no stale v4.0.0/v1.38-bad markers." },
  { id: "regression-list", source: "regression-list-check.mjs", scope: "all-routes", description: "Zero pageerror/console errors and zero retired 4.0-only CSS custom property names or literals in live styles." },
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

export function assertSafeDirs({ repoDir = REPO_ROOT, outDir, uploadDir = null, refDir = null }) {
  if (!outDir) throw new Error("--out directory is required.");
  const repo = realish(repoDir);
  const out = realish(outDir);
  const upload = uploadDir ? realish(uploadDir) : null;
  const ref = refDir ? realish(refDir) : null;
  const dirs = [
    ["outDir", out],
    ...(upload ? [["uploadDir", upload]] : []),
    ...(ref ? [["refDir", ref]] : []),
  ];
  for (const [label, dir] of dirs) {
    if (inside(dir, repo)) {
      throw new Error(`${label} (${dir}) must be outside the repository (${repo}).`);
    }
  }
  for (let i = 0; i < dirs.length; i += 1) {
    for (let j = i + 1; j < dirs.length; j += 1) {
      const [labelA, dirA] = dirs[i];
      const [labelB, dirB] = dirs[j];
      if (inside(dirA, dirB) || inside(dirB, dirA)) {
        throw new Error(`${labelA} (${dirA}) and ${labelB} (${dirB}) must be disjoint.`);
      }
    }
  }
  return { repo, out, upload, ref };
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

/** Select the subset of core-suite checks that apply to a given route. */
export function checksForRoute(route) {
  const id = String(route?.id ?? "").toLowerCase();
  const isComponent = route?.kind === "component";
  const isGraph = id === "j3graph" || id === "dashboards" || id === "patterns-dashboards";
  const isMotion = ["j3switch", "j3checkbox", "j3radiogroup", "j3select", "j3menu", "j3tooltip", "j3dialog", "j3disclosure", "motion"].includes(id);
  return CORE_SUITE_CHECKS.filter((check) => {
    if (check.scope === "all-routes") return true;
    if (check.scope === "component-routes") return isComponent;
    if (check.scope === "graph-routes") return isGraph;
    if (check.scope === "motion-routes") return isMotion;
    return false;
  });
}

export function parseRcQualityArgs(argv) {
  const options = {
    distDir: null,
    v138Path: null,
    outDir: null,
    uploadDir: null,
    allowPath: null,
    groups: null,
    routes: null,
    widths: [...DEFAULT_WIDTHS],
    maxMinutes: DEFAULT_MAX_MINUTES,
    groupSize: DEFAULT_GROUP_SIZE,
    listGroups: false,
    dryRun: false,
    json: false,
  };
  const take = (flag, i) => {
    const val = argv[i + 1];
    if (!val || val.startsWith("--")) {
      throw Object.assign(new Error(`${flag} requires a value`), { code: "CLI_USAGE" });
    }
    return val;
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dist") { options.distDir = take(arg, i); i += 1; }
    else if (arg === "--v138") { options.v138Path = take(arg, i); i += 1; }
    else if (arg === "--out") { options.outDir = take(arg, i); i += 1; }
    else if (arg === "--upload-dir") { options.uploadDir = take(arg, i); i += 1; }
    else if (arg === "--allow") { options.allowPath = take(arg, i); i += 1; }
    else if (arg === "--groups") {
      options.groups = take(arg, i).split(",").map((s) => s.trim()).filter(Boolean);
      i += 1;
    } else if (arg === "--routes") {
      options.routes = take(arg, i).split(",").map((s) => s.trim()).filter(Boolean);
      i += 1;
    } else if (arg === "--widths") {
      const raw = take(arg, i).split(",").map((s) => Number(s.trim()));
      if (!raw.length || raw.some((w) => !ALLOWED_WIDTHS.includes(w))) {
        throw Object.assign(new Error(`--widths must be a subset of ${ALLOWED_WIDTHS.join(",")}`), { code: "CLI_USAGE" });
      }
      options.widths = [...new Set(raw)];
      i += 1;
    } else if (arg === "--max-minutes") {
      const n = Number(take(arg, i));
      if (!Number.isFinite(n) || n <= 0 || n > MAX_ALLOWED_MINUTES) {
        throw Object.assign(new Error(`--max-minutes must be between 1 and ${MAX_ALLOWED_MINUTES}`), { code: "CLI_USAGE" });
      }
      options.maxMinutes = n;
      i += 1;
    } else if (arg === "--group-size") {
      const n = Number(take(arg, i));
      if (!Number.isInteger(n) || n < 1 || n > 200) {
        throw Object.assign(new Error("--group-size must be an integer between 1 and 200"), { code: "CLI_USAGE" });
      }
      options.groupSize = n;
      i += 1;
    } else if (arg === "--list-groups") {
      options.listGroups = true;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--json") {
      options.json = true;
    } else {
      throw Object.assign(new Error(`Unknown argument: ${arg}`), { code: "CLI_USAGE" });
    }
  }
  return options;
}

export function summarizeRcQuality({
  groups,
  routeResults,
  droppedChecks = DROPPED_MOCKUP_ONLY,
  elapsedMs,
  maxMinutes,
  timedOut = false,
}) {
  let coreFaults = 0;
  let pageCompareFailures = 0;
  let allowedDifferences = 0;
  let pagesPassed = 0;
  for (const r of routeResults) {
    const routeCoreFaults = Array.isArray(r.coreFaults) ? r.coreFaults.length : 0;
    const routeUnallowedDiffs = Number(r.pageCompare?.unallowedDiffs ?? 0);
    const routeAllowedDiffs = Number(r.pageCompare?.allowedDiffs ?? 0);
    coreFaults += routeCoreFaults;
    pageCompareFailures += routeUnallowedDiffs;
    allowedDifferences += routeAllowedDiffs;
    if (routeCoreFaults === 0 && routeUnallowedDiffs === 0 && r.pageCompare?.status !== "error") {
      pagesPassed += 1;
    }
  }
  const pass = !timedOut && coreFaults === 0 && pageCompareFailures === 0 && routeResults.length > 0 && pagesPassed === routeResults.length;
  return {
    schemaVersion: 1,
    pass,
    timedOut,
    maxMinutes,
    elapsedMs: Math.round(elapsedMs),
    elapsedSeconds: Number((elapsedMs / 1000).toFixed(1)),
    groupCount: groups.length,
    pageCount: routeResults.length,
    pagesPassed,
    coreChecksTotal: CORE_SUITE_CHECKS.length,
    coreFaults,
    pageCompareFailures,
    allowedDifferences,
    droppedMockupOnlyCount: droppedChecks.length,
  };
}

function readRegularNoFollow(filePath) {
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

/** Stage verified JSON reports and paired PNGs from outDir into uploadDir without symlinks or v1.38 HTML. */
export function stageRcQualityArtifacts({ outDir, uploadDir, repoDir = REPO_ROOT, refDir = null }) {
  const { out, upload } = assertSafeDirs({ repoDir, outDir, uploadDir, refDir });
  assertNoSymlinks(out);
  mkdirSync(upload, { recursive: true, mode: 0o700 });
  const staged = [];
  const walk = (srcDir, relPrefix = "") => {
    for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
      const srcPath = path.join(srcDir, entry.name);
      const rel = relPrefix ? path.join(relPrefix, entry.name) : entry.name;
      const st = lstatSync(srcPath);
      if (st.isSymbolicLink()) throw new Error(`Refusing symbolic link: ${srcPath}`);
      if (entry.name === REFERENCE_FILENAME) throw new Error(`Refusing forbidden reference file: ${srcPath}`);
      if (st.isDirectory()) {
        mkdirSync(path.join(upload, rel), { recursive: true, mode: 0o700 });
        walk(srcPath, rel);
        continue;
      }
      if (!entry.name.endsWith(".json") && !entry.name.endsWith(".png")) continue;
      const bytes = readRegularNoFollow(srcPath);
      if (entry.name.endsWith(".png")) {
        if (bytes.length < PNG_MAGIC.length || !bytes.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC)) {
          throw new Error(`Invalid PNG artifact: ${srcPath}`);
        }
      } else {
        JSON.parse(bytes.toString("utf8"));
      }
      const destPath = path.join(upload, rel);
      writeFileSync(destPath, bytes, { mode: 0o600 });
      staged.push(rel.split(path.sep).join("/"));
    }
  };
  walk(out);
  assertNoSymlinks(upload);
  return { uploadDir: upload, files: staged.sort() };
}
