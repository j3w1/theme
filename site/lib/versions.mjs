import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_BASE, SITE_URL } from "./routes.mjs";

const DEFAULT_SITE_ORIGIN = new URL(SITE_URL).origin;
const TOKENS_CSS_FILE = "tokens.css";
const TOKENS_CSS_SOURCE_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../exports/tokens.css",
);

/**
 * Release-tag SemVer subset enforced by this repository's versioned site layout:
 * `MAJOR.MINOR.PATCH` with optional `-prerelease` dot-separated identifiers and
 * intentionally no `+build` metadata (build metadata is disallowed in release
 * tags and immutable snapshot directory names under `v/<version>/`).
 */
export const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?$/;

const PREFERRED_FALLBACK_SECTIONS = Object.freeze([
  "/introduction/",
  "/components/",
  "/tokens/",
  "/icons/",
  "/app-themes/",
  "/playground/",
]);

const MISSING_PAGE_DIR = "missing-page";
const VERSIONS_DIR = "v";
const VERSIONS_MANIFEST_FILE = "versions.json";
const ROUTES_MANIFEST_FILE = "routes.json";
const UNSAFE_SEGMENT_CHAR_RE = /[\x00-\x1f\x7f\\/?#]/;
const MAX_PERCENT_DECODE_PASSES = 5;
const LOCK_RETRY_DELAY_MS = 25;
const LOCK_TIMEOUT_MS = 10_000;

const inProcessOutDirLocks = new Map();

function compareCodePoints(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareBigIntAsc(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Returns true if `version` satisfies this repository's release-tag SemVer
 * subset (`MAJOR.MINOR.PATCH` with optional `-prerelease`, no `+build`).
 */
export function isValidVersion(version) {
  return typeof version === "string" && SEMVER_RE.test(version);
}

/**
 * Asserts that `version` satisfies this repository's release-tag SemVer subset
 * (`MAJOR.MINOR.PATCH` with optional `-prerelease`, no `+build`).
 */
export function assertValidVersion(version, label = "version") {
  if (!isValidVersion(version)) {
    throw new Error(`Invalid version for ${label}: ${JSON.stringify(version)}`);
  }
  return version;
}

function parseSemVer(version) {
  const match = SEMVER_RE.exec(assertValidVersion(version));
  if (!match) {
    throw new Error(`Invalid version: ${JSON.stringify(version)}`);
  }
  return {
    major: BigInt(match[1]),
    minor: BigInt(match[2]),
    patch: BigInt(match[3]),
    prerelease: match[4] ? match[4].split(".") : [],
  };
}

function comparePrereleaseAsc(aIds, bIds) {
  if (aIds.length === 0 && bIds.length === 0) return 0;
  if (aIds.length === 0) return 1;
  if (bIds.length === 0) return -1;
  const len = Math.max(aIds.length, bIds.length);
  for (let i = 0; i < len; i += 1) {
    if (i >= aIds.length) return -1;
    if (i >= bIds.length) return 1;
    const a = aIds[i];
    const b = bIds[i];
    if (a === b) continue;
    const aNum = /^\d+$/.test(a);
    const bNum = /^\d+$/.test(b);
    if (aNum && bNum) return compareBigIntAsc(BigInt(a), BigInt(b));
    if (aNum) return -1;
    if (bNum) return 1;
    return compareCodePoints(a, b);
  }
  return 0;
}

export function compareVersionsDesc(a, b) {
  const pa = parseSemVer(a);
  const pb = parseSemVer(b);
  if (pa.major !== pb.major) return compareBigIntAsc(pb.major, pa.major);
  if (pa.minor !== pb.minor) return compareBigIntAsc(pb.minor, pa.minor);
  if (pa.patch !== pb.patch) return compareBigIntAsc(pb.patch, pa.patch);
  return comparePrereleaseAsc(pb.prerelease, pa.prerelease);
}

function isSafeRouteSegment(segment) {
  if (typeof segment !== "string" || !segment) return false;
  if (segment === "." || segment === ".." || UNSAFE_SEGMENT_CHAR_RE.test(segment)) {
    return false;
  }
  let current = segment;
  for (let pass = 0; pass < MAX_PERCENT_DECODE_PASSES; pass += 1) {
    let decoded;
    try {
      decoded = decodeURIComponent(current);
    } catch {
      return false;
    }
    if (decoded === "." || decoded === ".." || UNSAFE_SEGMENT_CHAR_RE.test(decoded)) {
      return false;
    }
    if (decoded === current) {
      return true;
    }
    current = decoded;
  }
  return false;
}

export function normalizeBase(base = SITE_BASE) {
  if (typeof base !== "string" || !base.trim()) {
    throw new Error(`Invalid site base: ${JSON.stringify(base)}`);
  }
  if (/[\x00-\x1f\x7f?#\\\s]/.test(base)) {
    throw new Error(`Invalid site base: ${JSON.stringify(base)}`);
  }
  const trimmed = base.replace(/^\/+|\/+$/g, "");
  if (!trimmed) {
    return "/";
  }
  const segments = trimmed.split("/");
  for (const segment of segments) {
    if (!isSafeRouteSegment(segment)) {
      throw new Error(`Invalid site base: ${JSON.stringify(base)}`);
    }
  }
  return `/${segments.join("/")}/`;
}

function normalizeOrigin(siteOrigin = DEFAULT_SITE_ORIGIN) {
  if (typeof siteOrigin !== "string" || !siteOrigin.trim()) {
    throw new Error(`Invalid site origin: ${JSON.stringify(siteOrigin)}`);
  }
  let parsed;
  try {
    parsed = new URL(siteOrigin);
  } catch {
    throw new Error(`Invalid site origin: ${JSON.stringify(siteOrigin)}`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Invalid site origin protocol: ${JSON.stringify(siteOrigin)}`);
  }
  return parsed.origin;
}

export function normalizeRoutePath(routePath) {
  if (typeof routePath !== "string") {
    throw new Error(`Invalid route path: ${JSON.stringify(routePath)}`);
  }
  const raw = routePath.split(/[?#]/, 1)[0];
  if (/[\x00-\x1f\x7f\\]/.test(raw)) {
    throw new Error(`Invalid route path: ${JSON.stringify(routePath)}`);
  }
  const segments = raw.split("/").filter(Boolean);
  for (const segment of segments) {
    if (!isSafeRouteSegment(segment)) {
      throw new Error(`Invalid route path (unsafe segment ${JSON.stringify(segment)}): ${JSON.stringify(routePath)}`);
    }
  }
  return segments.length ? `/${segments.join("/")}/` : "/";
}

function stripBaseAndVersionPrefix(routePath, normalizedBase) {
  const normalized = normalizeRoutePath(routePath);
  let rest = normalized;
  if (normalizedBase !== "/" && rest.startsWith(normalizedBase)) {
    rest = `/${rest.slice(normalizedBase.length)}`;
  }
  const versionMatch = /^\/v\/([^/]+)(\/.*)$/.exec(rest);
  if (versionMatch && isValidVersion(versionMatch[1])) {
    rest = versionMatch[2];
  }
  return normalizeRoutePath(rest);
}

function assertWithinDir(parentDir, childPath, label) {
  const resolvedParent = path.resolve(parentDir);
  const resolvedChild = path.resolve(childPath);
  const rel = path.relative(resolvedParent, resolvedChild);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error(`Path escapes ${label}: ${childPath}`);
  }
  return resolvedChild;
}

function assertDirectoriesDisjoint(dirA, dirB, labelA, labelB) {
  const resA = path.resolve(dirA);
  const resB = path.resolve(dirB);
  const relAB = path.relative(resA, resB);
  const relBA = path.relative(resB, resA);
  if (
    resA === resB ||
    (!relAB.startsWith("..") && !path.isAbsolute(relAB)) ||
    (!relBA.startsWith("..") && !path.isAbsolute(relBA))
  ) {
    throw new Error(`${labelA} (${resA}) and ${labelB} (${resB}) must not overlap`);
  }
}

async function statOrNull(targetPath) {
  try {
    return await fs.lstat(targetPath);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function toJsonScript(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

function extractRoutePaths(targetRoutes) {
  const rawList =
    targetRoutes && typeof targetRoutes === "object" && !Array.isArray(targetRoutes) && !(targetRoutes instanceof Set)
      ? targetRoutes.routes
      : targetRoutes;
  if (!rawList || typeof rawList[Symbol.iterator] !== "function") {
    throw new Error("Invalid targetRoutes: expected iterable of routes or routes manifest");
  }
  const normalized = new Set();
  for (const item of rawList) {
    if (typeof item === "string") {
      normalized.add(normalizeRoutePath(item));
    } else if (item && typeof item === "object" && typeof item.path === "string") {
      normalized.add(normalizeRoutePath(item.path));
    } else {
      throw new Error(`Invalid route entry in targetRoutes: ${JSON.stringify(item)}`);
    }
  }
  return normalized;
}

export function resolveVersionSwitchTarget({
  fromRoute,
  targetVersion,
  targetRoutes,
  currentVersion = null,
  base = SITE_BASE,
  useCurrentAlias = true,
}) {
  assertValidVersion(targetVersion, "targetVersion");
  if (currentVersion !== null && currentVersion !== undefined) {
    assertValidVersion(currentVersion, "currentVersion");
  }
  const normalizedBase = normalizeBase(base);
  const normalizedFrom = stripBaseAndVersionPrefix(fromRoute, normalizedBase);
  const targetRouteSet = extractRoutePaths(targetRoutes);
  const isCurrentTarget = Boolean(useCurrentAlias && currentVersion && targetVersion === currentVersion);
  const targetPrefix = isCurrentTarget ? normalizedBase : `${normalizedBase}${VERSIONS_DIR}/${targetVersion}/`;

  const toTargetUrl = (routePath) => {
    const url = routePath === "/" ? targetPrefix : `${targetPrefix}${routePath.slice(1)}`;
    const normalizedPathname = new URL(url, "https://example.invalid").pathname;
    if (!normalizedPathname.startsWith(targetPrefix)) {
      throw new Error(`Resolved target URL escapes mount ${targetPrefix}: ${url}`);
    }
    return url;
  };

  if (targetRouteSet.has(normalizedFrom)) {
    const targetUrl = toTargetUrl(normalizedFrom);
    return {
      found: true,
      fallbackKind: "exact",
      fromRoute: normalizedFrom,
      targetVersion,
      isCurrentTarget,
      resolvedRoute: normalizedFrom,
      targetUrl,
      fallbackUrl: targetUrl,
      noticeUrl: null,
    };
  }

  const segments = normalizedFrom.split("/").filter(Boolean);
  let resolvedRoute = "/";
  let fallbackKind = "version-root";
  for (let depth = segments.length - 1; depth >= 1; depth -= 1) {
    const candidate = `/${segments.slice(0, depth).join("/")}/`;
    if (targetRouteSet.has(candidate)) {
      resolvedRoute = candidate;
      fallbackKind = "parent-section";
      break;
    }
  }

  const fallbackUrl = toTargetUrl(resolvedRoute);
  const noticeUrl = `${targetPrefix}${MISSING_PAGE_DIR}/?from=${encodeURIComponent(normalizedFrom)}&target=${encodeURIComponent(targetVersion)}`;

  return {
    found: false,
    fallbackKind,
    fromRoute: normalizedFrom,
    targetVersion,
    isCurrentTarget,
    resolvedRoute,
    targetUrl: fallbackUrl,
    fallbackUrl,
    noticeUrl,
  };
}

function collectFallbackSections(routePaths) {
  const routeSet = new Set(routePaths);
  const parentSections = new Set();
  for (const routePath of routePaths) {
    const segments = routePath.split("/").filter(Boolean);
    for (let depth = 1; depth < segments.length; depth += 1) {
      const parent = `/${segments.slice(0, depth).join("/")}/`;
      if (routeSet.has(parent)) {
        parentSections.add(parent);
      }
    }
  }

  const ordered = [];
  for (const preferred of PREFERRED_FALLBACK_SECTIONS) {
    if (routeSet.has(preferred)) ordered.push(preferred);
  }
  const extraParents = [...parentSections]
    .filter((section) => !ordered.includes(section))
    .sort(compareCodePoints);
  ordered.push(...extraParents);
  return ordered;
}

export function renderMissingPageHtml({
  version,
  routes,
  base = SITE_BASE,
  isCurrent = false,
}) {
  assertValidVersion(version, "version");
  const normalizedBase = normalizeBase(base);
  const routePaths = [...extractRoutePaths(routes)].sort((a, b) => {
    if (a === "/") return -1;
    if (b === "/") return 1;
    return compareCodePoints(a, b);
  });
  const versionPrefix = isCurrent ? normalizedBase : `${normalizedBase}${VERSIONS_DIR}/${version}/`;
  const sections = collectFallbackSections(routePaths);
  const sectionLabels = new Map(
    (Array.isArray(routes) ? routes : routes && Array.isArray(routes.routes) ? routes.routes : [])
      .filter((entry) => entry && typeof entry === "object" && typeof entry.path === "string" && typeof entry.title === "string")
      .map((entry) => [normalizeRoutePath(entry.path), entry.title]),
  );

  const toHref = (routePath) =>
    routePath === "/" ? versionPrefix : `${versionPrefix}${routePath.slice(1)}`;

  const sectionItems = sections
    .map((routePath) => {
      const label = sectionLabels.get(routePath) || routePath.slice(1, -1);
      return `          <li><a href="${escapeHtml(toHref(routePath))}">${escapeHtml(label)}</a></li>`;
    })
    .join("\n");

  const routeAllowlist = routePaths.filter((p) => p !== "/");
  const escapedVersion = escapeHtml(version);
  const escapedVersionHome = escapeHtml(versionPrefix);
  const escapedCurrentHome = escapeHtml(normalizedBase);
  const escapedTokensHref = escapeHtml(`${versionPrefix}${TOKENS_CSS_FILE}`);

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="dark">',
    `<title>Page not in version ${escapedVersion} | j3w1/theme</title>`,
    `<link rel="stylesheet" href="${escapedTokensHref}">`,
    "<style>",
    "  html, body {",
    "    margin: 0;",
    "    padding: 0;",
    "    background: var(--color-surface-canvas);",
    "    color: var(--color-text-default);",
    "    font-family: var(--font-family-mono);",
    "  }",
    "  .j3-missing-skip {",
    "    position: absolute;",
    "    top: -9999px;",
    "    left: 0;",
    "    color: var(--color-text-heading);",
    "  }",
    "  .j3-missing-skip:focus,",
    "  .j3-missing-skip:focus-visible {",
    "    position: static;",
    "    display: inline-block;",
    "    padding: var(--space-4) var(--space-8);",
    "    outline: 1px solid var(--color-interaction-focus-ring);",
    "  }",
    "  .j3-missing-main {",
    "    max-width: 72ch;",
    "    margin: 0 auto;",
    "    padding: var(--space-16);",
    "  }",
    "  .j3-missing-panel {",
    "    background: var(--color-surface-default);",
    "    border: 1px solid var(--color-border-default);",
    "    padding: var(--space-16);",
    "  }",
    "  .j3-missing-main h1,",
    "  .j3-missing-main h2 {",
    "    color: var(--color-text-heading);",
    "    font-weight: var(--font-weight-bold);",
    "  }",
    "  .j3-missing-meta {",
    "    color: var(--color-text-muted);",
    "  }",
    "  .j3-missing-main a {",
    "    color: var(--color-text-link);",
    "  }",
    "  .j3-missing-main a:hover {",
    "    color: var(--color-text-link-hover);",
    "  }",
    "  .j3-missing-main a:focus-visible {",
    "    outline: 1px solid var(--color-interaction-focus-ring);",
    "    outline-offset: var(--space-2);",
    "  }",
    "  .j3-missing-actions {",
    "    display: flex;",
    "    flex-wrap: wrap;",
    "    gap: var(--space-12);",
    "    margin-top: var(--space-12);",
    "  }",
    "</style>",
    "</head>",
    "<body>",
    '  <a class="j3-missing-skip" href="#main">Skip to content</a>',
    `  <main id="main" tabindex="-1" class="j3-missing-main" data-version="${escapedVersion}" data-missing-page="true">`,
    '    <section class="j3-missing-panel" aria-labelledby="missing-heading">',
    `      <h1 id="missing-heading">Page not available in version ${escapedVersion}</h1>`,
    '      <p id="missing-summary">The requested page does not exist in this documentation version. Choose a section below or return to the version home.</p>',
    '      <p id="missing-detail" class="j3-missing-meta" hidden></p>',
    '      <div class="j3-missing-actions">',
    `        <a id="missing-recommended" href="${escapedVersionHome}">Open version ${escapedVersion} home</a>`,
    `        <a href="${escapedCurrentHome}">Open current documentation</a>`,
    "      </div>",
    "    </section>",
    ...(sectionItems
      ? [
          '    <nav id="missing-sections" aria-label="Available sections">',
          `      <h2>Sections in ${escapedVersion}</h2>`,
          "      <ul>",
          sectionItems,
          "      </ul>",
          "    </nav>",
        ]
      : []),
    "  </main>",
    "  <script>",
    "    (function () {",
    `      var versionPrefix = ${toJsonScript(versionPrefix)};`,
    `      var knownRoutes = new Set(${toJsonScript(routeAllowlist)});`,
    "      var unsafeSegmentRe = /[\\x00-\\x1f\\x7f\\\\/?#]/;",
    "      function isSafeSegment(segment) {",
    '        if (!segment || segment === "." || segment === ".." || unsafeSegmentRe.test(segment)) return false;',
    "        var current = segment;",
    `        for (var i = 0; i < ${MAX_PERCENT_DECODE_PASSES}; i += 1) {`,
    "          var decoded;",
    "          try {",
    "            decoded = decodeURIComponent(current);",
    "          } catch (err) {",
    "            return false;",
    "          }",
    '          if (decoded === "." || decoded === ".." || unsafeSegmentRe.test(decoded)) return false;',
    "          if (decoded === current) return true;",
    "          current = decoded;",
    "        }",
    "        return false;",
    "      }",
    "      var params = new URLSearchParams(window.location.search);",
    '      var from = params.get("from");',
    "      if (!from) return;",
    '      var raw = from.split(/[?#]/)[0];',
    "      if (/[\\x00-\\x1f\\x7f\\\\]/.test(raw)) return;",
    '      var segments = raw.split("/").filter(Boolean);',
    "      if (segments.some(function (s) { return !isSafeSegment(s); })) return;",
    '      var normalized = segments.length ? "/" + segments.join("/") + "/" : "/";',
    '      var detail = document.getElementById("missing-detail");',
    "      if (detail) {",
    '        detail.textContent = "Requested route: " + normalized;',
    "        detail.hidden = false;",
    "      }",
    '      var resolved = "/";',
    "      for (var d = segments.length - 1; d >= 1; d -= 1) {",
    '        var candidate = "/" + segments.slice(0, d).join("/") + "/";',
    "        if (knownRoutes.has(candidate)) {",
    "          resolved = candidate;",
    "          break;",
    "        }",
    "      }",
    '      var recommended = document.getElementById("missing-recommended");',
    '      if (recommended && resolved !== "/") {',
    '        recommended.setAttribute("href", versionPrefix + resolved.slice(1));',
    '        recommended.textContent = "Continue to " + resolved;',
    "      }",
    "    })();",
    "  </script>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}

function rewriteMountUrlValue(url, { fromPrefix, toPrefix, isExpandingFromRoot }) {
  if (!url.startsWith(fromPrefix)) return url;
  const suffix = url.slice(fromPrefix.length);
  if (fromPrefix === "/" && suffix.startsWith("/")) return url;
  if (isExpandingFromRoot) {
    if (
      suffix === VERSIONS_DIR ||
      suffix.startsWith(`${VERSIONS_DIR}/`) ||
      suffix.startsWith(`${VERSIONS_DIR}?`) ||
      suffix.startsWith(`${VERSIONS_DIR}#`) ||
      suffix === VERSIONS_MANIFEST_FILE ||
      suffix.startsWith(`${VERSIONS_MANIFEST_FILE}?`) ||
      suffix.startsWith(`${VERSIONS_MANIFEST_FILE}#`)
    ) {
      return url;
    }
  }
  return `${toPrefix}${suffix}`;
}

function rewriteCssUrls(text, opts) {
  return text.replace(/(\burl\(\s*)(["']?)([^)"']*)\2(\s*\))/gi, (full, open, quote, url, close) => {
    const next = rewriteMountUrlValue(url, opts);
    return next === url ? full : `${open}${quote}${next}${quote}${close}`;
  });
}

function rewriteMountTextContent(text, ext, { fromPrefix, toPrefix, rootBase }) {
  if (fromPrefix === toPrefix) return text;
  const opts = {
    fromPrefix,
    toPrefix,
    isExpandingFromRoot: fromPrefix === rootBase,
  };

  if (ext === ".html" || ext === ".htm") {
    let out = text.replace(
      /(\b(?:href|src|action|poster|xlink:href)\s*=\s*)(["'])([^"']*)\2/gi,
      (full, prefix, quote, url) => {
        const next = rewriteMountUrlValue(url, opts);
        return next === url ? full : `${prefix}${quote}${next}${quote}`;
      },
    );
    out = out.replace(/(\bsrcset\s*=\s*)(["'])([^"']*)\2/gi, (full, prefix, quote, value) => {
      let changed = false;
      const rewritten = value
        .split(",")
        .map((part) =>
          part.replace(/^(\s*)(\S+)/, (m, ws, url) => {
            const next = rewriteMountUrlValue(url, opts);
            if (next !== url) changed = true;
            return `${ws}${next}`;
          }),
        )
        .join(",");
      return changed ? `${prefix}${quote}${rewritten}${quote}` : full;
    });
    return rewriteCssUrls(out, opts);
  }

  if (ext === ".css") {
    return rewriteCssUrls(text, opts);
  }

  if (ext === ".js" || ext === ".mjs") {
    const escapedFrom = escapeRegExp(fromPrefix);
    let out = text.replace(
      new RegExp(`(\\\\"base\\\\"\\s*:\\s*\\\\")${escapedFrom}(\\\\")`, "g"),
      (_, open, close) => `${open}${toPrefix}${close}`,
    );
    out = out.replace(
      new RegExp(`((?:["']base["']|\\bbase)\\s*:\\s*)(["'\`])${escapedFrom}\\2`, "g"),
      (_, prefix, quote) => `${prefix}${quote}${toPrefix}${quote}`,
    );
    out = out.replace(
      /(\b(?:href|src|action|poster|xlink:href)\s*=\s*)(["'])([^"'`\\]*)\2/gi,
      (full, prefix, quote, url) => {
        const next = rewriteMountUrlValue(url, opts);
        return next === url ? full : `${prefix}${quote}${next}${quote}`;
      },
    );
    out = out.replace(
      /(\b(?:href|src|action|poster|xlink:href)\s*=\s*)(\\")([^"\\]*)(\\")/gi,
      (full, prefix, openQuote, url, closeQuote) => {
        const next = rewriteMountUrlValue(url, opts);
        return next === url ? full : `${prefix}${openQuote}${next}${closeQuote}`;
      },
    );
    return rewriteCssUrls(out, opts);
  }

  return text;
}

async function copyDirectoryContents(srcDir, destDir, { excludeTopLevel = new Set(), rewriteMount = null } = {}) {
  await fs.mkdir(destDir, { recursive: true });
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  entries.sort((a, b) => compareCodePoints(a.name, b.name));
  for (const entry of entries) {
    if (excludeTopLevel.has(entry.name)) continue;
    if (entry.isSymbolicLink()) {
      throw new Error(`Refusing to copy symlink: ${path.join(srcDir, entry.name)}`);
    }
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      await copyDirectoryContents(srcPath, destPath, { rewriteMount });
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (rewriteMount && (ext === ".html" || ext === ".htm" || ext === ".css" || ext === ".js" || ext === ".mjs")) {
        const raw = await fs.readFile(srcPath, "utf8");
        const rewritten = rewriteMountTextContent(raw, ext, rewriteMount);
        await fs.writeFile(destPath, rewritten, "utf8");
      } else {
        await fs.copyFile(srcPath, destPath);
      }
    }
  }
}

async function listTreeEntries(rootDir, relPrefix = "") {
  const entries = await fs.readdir(rootDir, { withFileTypes: true });
  entries.sort((a, b) => compareCodePoints(a.name, b.name));
  const result = [];
  for (const entry of entries) {
    const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) {
      throw new Error(`Unexpected symlink while comparing snapshot: ${path.join(rootDir, entry.name)}`);
    }
    if (entry.isDirectory()) {
      result.push({ relPath, kind: "dir" });
      result.push(...(await listTreeEntries(path.join(rootDir, entry.name), relPath)));
    } else if (entry.isFile()) {
      result.push({ relPath, kind: "file" });
    } else {
      throw new Error(`Unsupported file type while comparing snapshot: ${path.join(rootDir, entry.name)}`);
    }
  }
  return result;
}

async function directoriesMatchByteForByte(dirA, dirB) {
  const [entriesA, entriesB] = await Promise.all([listTreeEntries(dirA), listTreeEntries(dirB)]);
  if (entriesA.length !== entriesB.length) return false;
  for (let i = 0; i < entriesA.length; i += 1) {
    const a = entriesA[i];
    const b = entriesB[i];
    if (a.relPath !== b.relPath || a.kind !== b.kind) return false;
    if (a.kind === "file") {
      const [bufA, bufB] = await Promise.all([
        fs.readFile(path.join(dirA, a.relPath)),
        fs.readFile(path.join(dirB, b.relPath)),
      ]);
      if (!bufA.equals(bufB)) return false;
    }
  }
  return true;
}

async function readOptionalRouteMetadata(releaseDir) {
  const manifestPath = path.join(releaseDir, ROUTES_MANIFEST_FILE);
  const stat = await statOrNull(manifestPath);
  if (!stat) return new Map();
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`Invalid ${ROUTES_MANIFEST_FILE} in ${releaseDir}: expected a regular file`);
  }
  const raw = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.routes)) {
    throw new Error(`Invalid ${ROUTES_MANIFEST_FILE} in ${releaseDir}: expected routes array`);
  }
  const byPath = new Map();
  for (const entry of raw.routes) {
    if (!entry || typeof entry !== "object" || typeof entry.path !== "string") {
      throw new Error(`Invalid route entry in ${manifestPath}`);
    }
    const routePath = normalizeRoutePath(entry.path);
    const meta = {};
    if (typeof entry.id === "string" && entry.id) meta.id = entry.id;
    if (typeof entry.kind === "string" && entry.kind) meta.kind = entry.kind;
    if (typeof entry.title === "string" && entry.title) meta.title = entry.title;
    byPath.set(routePath, meta);
  }
  return byPath;
}

export async function discoverReleaseRoutes(
  releaseDir,
  { version, base = SITE_BASE, siteOrigin = DEFAULT_SITE_ORIGIN } = {},
) {
  assertValidVersion(version, "version");
  const normalizedBase = normalizeBase(base);
  normalizeOrigin(siteOrigin);

  const rootStat = await statOrNull(releaseDir);
  if (!rootStat || !rootStat.isDirectory() || rootStat.isSymbolicLink()) {
    throw new Error(`Release directory for ${version} does not exist or is not a directory: ${releaseDir}`);
  }

  const metadataByPath = await readOptionalRouteMetadata(releaseDir);
  const discovered = [];

  async function walk(currentDir, relSegments) {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });
    entries.sort((a, b) => compareCodePoints(a.name, b.name));
    for (const entry of entries) {
      if (entry.isSymbolicLink()) {
        throw new Error(`Symlink not allowed in release ${version}: ${path.join(currentDir, entry.name)}`);
      }
      if (relSegments.length === 0 && (entry.name === VERSIONS_DIR || entry.name === VERSIONS_MANIFEST_FILE)) {
        throw new Error(
          `Release ${version} contains reserved top-level entry ${JSON.stringify(entry.name)} in ${releaseDir}`,
        );
      }
      if (relSegments.length === 0 && entry.name === MISSING_PAGE_DIR) {
        continue;
      }
      const nextPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (!isSafeRouteSegment(entry.name)) {
          throw new Error(
            `Invalid route path segment ${JSON.stringify(entry.name)} in release ${version}: ${nextPath}`,
          );
        }
        await walk(nextPath, [...relSegments, entry.name]);
      } else if (entry.isFile() && entry.name === "index.html") {
        const routePath = relSegments.length ? normalizeRoutePath(`/${relSegments.join("/")}/`) : "/";
        const outputHtml = relSegments.length ? `${relSegments.join("/")}/index.html` : "index.html";
        const meta = metadataByPath.get(routePath) || {};
        discovered.push({
          path: routePath,
          outputHtml,
          ...meta,
        });
      }
    }
  }

  await walk(releaseDir, []);

  discovered.sort((a, b) => {
    if (a.path === "/") return -1;
    if (b.path === "/") return 1;
    return compareCodePoints(a.path, b.path);
  });

  if (!discovered.some((entry) => entry.path === "/")) {
    throw new Error(`Release ${version} is missing root index.html in ${releaseDir}`);
  }

  return {
    schemaVersion: 1,
    version,
    base: normalizedBase,
    versionBase: `${normalizedBase}${VERSIONS_DIR}/${version}/`,
    missingPagePath: `/${MISSING_PAGE_DIR}/`,
    routesCount: discovered.length,
    routes: discovered,
  };
}

async function collectIncomingReleases({ releases, releasesDir }) {
  const result = new Map();

  if (releasesDir !== undefined && releasesDir !== null) {
    const dirStat = await statOrNull(releasesDir);
    if (!dirStat || !dirStat.isDirectory() || dirStat.isSymbolicLink()) {
      throw new Error(`Releases directory does not exist or is not a directory: ${releasesDir}`);
    }
    const entries = await fs.readdir(releasesDir, { withFileTypes: true });
    entries.sort((a, b) => compareCodePoints(a.name, b.name));
    for (const entry of entries) {
      if (entry.isSymbolicLink() || !entry.isDirectory()) {
        throw new Error(`Invalid entry in releasesDir (expected version directory): ${entry.name}`);
      }
      assertValidVersion(entry.name, "releasesDir entry");
      const resolved = assertWithinDir(releasesDir, path.join(releasesDir, entry.name), "releasesDir");
      result.set(entry.name, resolved);
    }
  }

  if (releases !== undefined && releases !== null) {
    const pairs = Array.isArray(releases)
      ? releases.map((item) => {
          if (!item || typeof item !== "object") {
            throw new Error("Invalid release specification entry");
          }
          return [item.version, item.dir];
        })
      : releases instanceof Map
        ? [...releases.entries()]
        : typeof releases === "object"
          ? Object.entries(releases)
          : null;
    if (!pairs) {
      throw new Error("Invalid releases option: expected object, Map, or array");
    }
    for (const [version, dir] of pairs) {
      assertValidVersion(version, "releases key");
      if (typeof dir !== "string" || !dir.trim()) {
        throw new Error(`Invalid release directory for ${version}: ${JSON.stringify(dir)}`);
      }
      if (result.has(version)) {
        throw new Error(`Duplicate release version: ${version}`);
      }
      result.set(version, path.resolve(dir));
    }
  }

  return result;
}

async function inspectExistingSnapshots(outDir) {
  const existing = new Map();
  const versionsRoot = path.join(outDir, VERSIONS_DIR);
  const stat = await statOrNull(versionsRoot);
  if (!stat) return existing;
  if (!stat.isDirectory() || stat.isSymbolicLink()) {
    throw new Error(`Invalid ${VERSIONS_DIR}/ path in ${outDir}: expected a non-symlink directory`);
  }
  const entries = await fs.readdir(versionsRoot, { withFileTypes: true });
  entries.sort((a, b) => compareCodePoints(a.name, b.name));
  for (const entry of entries) {
    if (entry.isSymbolicLink() || !entry.isDirectory()) {
      throw new Error(`Invalid entry in ${versionsRoot}: ${entry.name}`);
    }
    assertValidVersion(entry.name, "existing snapshot");
    const snapDir = assertWithinDir(versionsRoot, path.join(versionsRoot, entry.name), versionsRoot);
    const indexStat = await statOrNull(path.join(snapDir, "index.html"));
    const routesStat = await statOrNull(path.join(snapDir, ROUTES_MANIFEST_FILE));
    if (
      !indexStat ||
      indexStat.isSymbolicLink() ||
      !indexStat.isFile() ||
      !routesStat ||
      routesStat.isSymbolicLink() ||
      !routesStat.isFile()
    ) {
      throw new Error(`Incomplete existing snapshot for ${entry.name} in ${snapDir}`);
    }
    const routesManifest = JSON.parse(await fs.readFile(path.join(snapDir, ROUTES_MANIFEST_FILE), "utf8"));
    if (
      !routesManifest ||
      typeof routesManifest !== "object" ||
      routesManifest.version !== entry.name ||
      !Array.isArray(routesManifest.routes)
    ) {
      throw new Error(`Corrupted ${ROUTES_MANIFEST_FILE} in snapshot ${entry.name}`);
    }
    if (routesManifest.base !== undefined) {
      normalizeBase(routesManifest.base);
    }
    for (const routeEntry of routesManifest.routes) {
      if (!routeEntry || typeof routeEntry !== "object" || typeof routeEntry.path !== "string") {
        throw new Error(`Corrupted route entry in ${ROUTES_MANIFEST_FILE} for snapshot ${entry.name}`);
      }
      normalizeRoutePath(routeEntry.path);
    }
    if (
      routesManifest.routesCount !== undefined &&
      routesManifest.routesCount !== routesManifest.routes.length
    ) {
      throw new Error(`Mismatched routesCount in ${ROUTES_MANIFEST_FILE} for snapshot ${entry.name}`);
    }
    const normalizedManifest = {
      ...routesManifest,
      routesCount: routesManifest.routes.length,
    };
    existing.set(entry.name, { dir: snapDir, routesManifest: normalizedManifest });
  }
  return existing;
}

export async function readVersionsManifest(outDir) {
  const manifestPath = path.join(outDir, VERSIONS_MANIFEST_FILE);
  const stat = await statOrNull(manifestPath);
  if (!stat) {
    throw new Error(`Missing ${VERSIONS_MANIFEST_FILE} in ${outDir}`);
  }
  if (stat.isSymbolicLink()) {
    throw new Error(`Refusing to read symlink ${VERSIONS_MANIFEST_FILE} in ${outDir}`);
  }
  if (!stat.isFile()) {
    throw new Error(`Invalid ${VERSIONS_MANIFEST_FILE} in ${outDir}: expected a regular file`);
  }
  const raw = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  if (!raw || typeof raw !== "object" || raw.schemaVersion !== 1 || !Array.isArray(raw.versions)) {
    throw new Error(`Invalid ${VERSIONS_MANIFEST_FILE} in ${outDir}`);
  }
  assertValidVersion(raw.current, "versions.json current");
  normalizeBase(raw.base);
  return raw;
}

async function inspectExistingDestination(resolvedOutDir, { requireManaged = false } = {}) {
  const outStat = await statOrNull(resolvedOutDir);
  if (!outStat) {
    if (requireManaged) {
      throw new Error(`Versioned site directory does not exist: ${resolvedOutDir}`);
    }
    return { exists: false, isManaged: false, manifest: null, snapshots: new Map() };
  }
  if (outStat.isSymbolicLink() || !outStat.isDirectory()) {
    throw new Error(`Invalid outDir (must be a non-symlink directory): ${resolvedOutDir}`);
  }

  const rootEntries = await fs.readdir(resolvedOutDir, { withFileTypes: true });
  if (rootEntries.length === 0) {
    if (requireManaged) {
      throw new Error(`Versioned site directory is empty and missing ${VERSIONS_MANIFEST_FILE}: ${resolvedOutDir}`);
    }
    return { exists: true, isManaged: false, manifest: null, snapshots: new Map() };
  }

  const manifestPath = path.join(resolvedOutDir, VERSIONS_MANIFEST_FILE);
  const manifestStat = await statOrNull(manifestPath);
  if (!manifestStat) {
    throw new Error(
      `Refusing to modify non-empty unmanaged directory ${resolvedOutDir}: missing ${VERSIONS_MANIFEST_FILE}`,
    );
  }
  if (manifestStat.isSymbolicLink()) {
    throw new Error(`Refusing to write through symlink ${VERSIONS_MANIFEST_FILE} in ${resolvedOutDir}`);
  }
  if (!manifestStat.isFile()) {
    throw new Error(`Invalid ${VERSIONS_MANIFEST_FILE} in ${resolvedOutDir}: expected a regular file`);
  }

  const versionsRoot = path.join(resolvedOutDir, VERSIONS_DIR);
  const versionsStat = await statOrNull(versionsRoot);
  if (!versionsStat) {
    throw new Error(
      `Refusing to modify non-empty unmanaged directory ${resolvedOutDir}: missing ${VERSIONS_DIR}/ snapshots directory`,
    );
  }
  if (versionsStat.isSymbolicLink() || !versionsStat.isDirectory()) {
    throw new Error(`Invalid ${VERSIONS_DIR}/ in ${resolvedOutDir}: expected a non-symlink directory`);
  }

  const manifest = await readVersionsManifest(resolvedOutDir);
  const manifestBase = normalizeBase(manifest.base);
  const snapshots = await inspectExistingSnapshots(resolvedOutDir);
  if (snapshots.size === 0 || !snapshots.has(manifest.current)) {
    throw new Error(
      `Invalid managed deployment in ${resolvedOutDir}: missing snapshot for current version ${JSON.stringify(manifest.current)}`,
    );
  }
  for (const entry of manifest.versions) {
    if (!entry || typeof entry !== "object" || !isValidVersion(entry.version) || !snapshots.has(entry.version)) {
      throw new Error(`Corrupted ${VERSIONS_MANIFEST_FILE} in ${resolvedOutDir}: invalid version entry`);
    }
  }
  for (const [ver, info] of snapshots.entries()) {
    if (info.routesManifest.base !== undefined && normalizeBase(info.routesManifest.base) !== manifestBase) {
      throw new Error(
        `Inconsistent base in snapshot ${ver} (${info.routesManifest.base}) vs ${VERSIONS_MANIFEST_FILE} (${manifestBase})`,
      );
    }
  }

  const currentSnapEntries = await fs.readdir(snapshots.get(manifest.current).dir, { withFileTypes: true });
  const allowedTopLevel = new Set([
    VERSIONS_DIR,
    VERSIONS_MANIFEST_FILE,
    ROUTES_MANIFEST_FILE,
    MISSING_PAGE_DIR,
    TOKENS_CSS_FILE,
    ...currentSnapEntries.map((entry) => entry.name),
  ]);
  for (const entry of rootEntries) {
    if (entry.isSymbolicLink()) {
      throw new Error(`Refusing to modify directory with symlink entry ${JSON.stringify(entry.name)} in ${resolvedOutDir}`);
    }
    if (!allowedTopLevel.has(entry.name)) {
      throw new Error(`Refusing to delete unmanaged entry ${JSON.stringify(entry.name)} in ${resolvedOutDir}`);
    }
  }

  return { exists: true, isManaged: true, manifest, snapshots };
}

async function withFilesystemLock(resolvedOutDir, fn) {
  const parentDir = path.dirname(resolvedOutDir);
  const lockPath = path.join(parentDir, `.${path.basename(resolvedOutDir)}.site-versions.lock`);
  const deadline = Date.now() + LOCK_TIMEOUT_MS;
  let handle = null;

  while (!handle) {
    try {
      handle = await fs.open(lockPath, "wx");
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "EEXIST") {
        const lockStat = await statOrNull(lockPath);
        if (lockStat && lockStat.isSymbolicLink()) {
          throw new Error(`Refusing to use symlink lockfile: ${lockPath}`);
        }
        if (Date.now() >= deadline) {
          throw new Error(`Timed out waiting for publication lock on ${resolvedOutDir}`);
        }
        await sleep(LOCK_RETRY_DELAY_MS);
        continue;
      }
      throw error;
    }
  }

  try {
    await handle.writeFile(`${process.pid}\n`, "utf8");
    await handle.close();
    handle = null;
    return await fn();
  } finally {
    if (handle) {
      await handle.close().catch(() => {});
    }
    await fs.unlink(lockPath).catch(() => {});
  }
}

async function withOutDirLock(resolvedOutDir, fn) {
  const prev = inProcessOutDirLocks.get(resolvedOutDir) ?? Promise.resolve();
  let releaseQueue;
  const current = new Promise((resolve) => {
    releaseQueue = resolve;
  });
  const tail = prev.then(() => current);
  inProcessOutDirLocks.set(resolvedOutDir, tail);
  await prev;
  try {
    return await withFilesystemLock(resolvedOutDir, fn);
  } finally {
    releaseQueue();
    if (inProcessOutDirLocks.get(resolvedOutDir) === tail) {
      inProcessOutDirLocks.delete(resolvedOutDir);
    }
  }
}

async function materializeVersionSnapshot({
  sourceDir,
  destSnapDir,
  version,
  routesManifest,
  normalizedBase,
  tokensCssBytes,
}) {
  const versionBase = `${normalizedBase}${VERSIONS_DIR}/${version}/`;
  await copyDirectoryContents(sourceDir, destSnapDir, {
    excludeTopLevel: new Set([
      VERSIONS_DIR,
      VERSIONS_MANIFEST_FILE,
      MISSING_PAGE_DIR,
      ROUTES_MANIFEST_FILE,
      TOKENS_CSS_FILE,
    ]),
    rewriteMount: {
      fromPrefix: normalizedBase,
      toPrefix: versionBase,
      rootBase: normalizedBase,
    },
  });
  await fs.writeFile(path.join(destSnapDir, TOKENS_CSS_FILE), tokensCssBytes);
  await fs.writeFile(
    path.join(destSnapDir, ROUTES_MANIFEST_FILE),
    `${JSON.stringify(routesManifest, null, 2)}\n`,
    "utf8",
  );
  const missingDir = path.join(destSnapDir, MISSING_PAGE_DIR);
  await fs.mkdir(missingDir, { recursive: true });
  await fs.writeFile(
    path.join(missingDir, "index.html"),
    renderMissingPageHtml({
      version,
      routes: routesManifest.routes,
      base: normalizedBase,
      isCurrent: false,
    }),
    "utf8",
  );
}

async function populateCurrentAliasInStage({
  stageDir,
  currentVersion,
  currentRoutesManifest,
  normalizedBase,
  tokensCssBytes,
}) {
  const versionsRoot = path.join(stageDir, VERSIONS_DIR);
  const sourceSnapshotDir = assertWithinDir(versionsRoot, path.join(versionsRoot, currentVersion), versionsRoot);
  const versionBase = `${normalizedBase}${VERSIONS_DIR}/${currentVersion}/`;

  await copyDirectoryContents(sourceSnapshotDir, stageDir, {
    excludeTopLevel: new Set([
      VERSIONS_DIR,
      VERSIONS_MANIFEST_FILE,
      MISSING_PAGE_DIR,
      ROUTES_MANIFEST_FILE,
      TOKENS_CSS_FILE,
    ]),
    rewriteMount: {
      fromPrefix: versionBase,
      toPrefix: normalizedBase,
      rootBase: normalizedBase,
    },
  });

  await fs.writeFile(path.join(stageDir, TOKENS_CSS_FILE), tokensCssBytes);

  const currentRoutesPayload = {
    ...currentRoutesManifest,
    base: normalizedBase,
  };
  await fs.writeFile(
    path.join(stageDir, ROUTES_MANIFEST_FILE),
    `${JSON.stringify(currentRoutesPayload, null, 2)}\n`,
    "utf8",
  );

  const currentMissingDir = path.join(stageDir, MISSING_PAGE_DIR);
  await fs.mkdir(currentMissingDir, { recursive: true });
  await fs.writeFile(
    path.join(currentMissingDir, "index.html"),
    renderMissingPageHtml({
      version: currentVersion,
      routes: currentRoutesManifest.routes,
      base: normalizedBase,
      isCurrent: true,
    }),
    "utf8",
  );
}

function buildVersionsManifest({ versionsByKey, currentVersion, normalizedBase, normalizedOrigin }) {
  const orderedVersions = [...versionsByKey.keys()].sort(compareVersionsDesc);
  return {
    schemaVersion: 1,
    current: currentVersion,
    base: normalizedBase,
    versions: orderedVersions.map((version) => {
      const info = versionsByKey.get(version);
      const versionPath = `${normalizedBase}${VERSIONS_DIR}/${version}/`;
      return {
        version,
        path: versionPath,
        url: `${normalizedOrigin}${versionPath}`,
        routesCount: info.routesManifest.routesCount,
        isCurrent: version === currentVersion,
      };
    }),
  };
}

async function assertRegularFile(targetPath, label) {
  const stat = await statOrNull(targetPath);
  if (!stat || stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`Staged publication validation failed for ${label}: ${targetPath}`);
  }
}

async function validateStagedSite(stageDir, { currentVersion, normalizedBase, expectedVersions }) {
  await assertRegularFile(path.join(stageDir, "index.html"), "root index.html");
  await assertRegularFile(path.join(stageDir, ROUTES_MANIFEST_FILE), `root ${ROUTES_MANIFEST_FILE}`);
  await assertRegularFile(path.join(stageDir, TOKENS_CSS_FILE), `root ${TOKENS_CSS_FILE}`);
  await assertRegularFile(path.join(stageDir, MISSING_PAGE_DIR, "index.html"), "root missing-page/index.html");
  const stagedManifest = await readVersionsManifest(stageDir);
  if (stagedManifest.current !== currentVersion || stagedManifest.base !== normalizedBase) {
    throw new Error(`Staged ${VERSIONS_MANIFEST_FILE} does not match requested publication state`);
  }
  const manifestVersions = new Set(stagedManifest.versions.map((entry) => entry.version));
  for (const version of expectedVersions) {
    if (!manifestVersions.has(version)) {
      throw new Error(`Staged ${VERSIONS_MANIFEST_FILE} is missing version ${version}`);
    }
    const snapDir = assertWithinDir(
      path.join(stageDir, VERSIONS_DIR),
      path.join(stageDir, VERSIONS_DIR, version),
      path.join(stageDir, VERSIONS_DIR),
    );
    await assertRegularFile(path.join(snapDir, "index.html"), `v/${version}/index.html`);
    await assertRegularFile(path.join(snapDir, ROUTES_MANIFEST_FILE), `v/${version}/${ROUTES_MANIFEST_FILE}`);
    await assertRegularFile(path.join(snapDir, TOKENS_CSS_FILE), `v/${version}/${TOKENS_CSS_FILE}`);
    await assertRegularFile(path.join(snapDir, MISSING_PAGE_DIR, "index.html"), `v/${version}/missing-page/index.html`);
  }
}

async function commitStagedDirectory({ stageDir, resolvedOutDir, outExists }) {
  if (!outExists) {
    await fs.rename(stageDir, resolvedOutDir);
    return;
  }
  const parentDir = path.dirname(resolvedOutDir);
  const backupDir = path.join(
    parentDir,
    `.${path.basename(resolvedOutDir)}.backup-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );
  await fs.rename(resolvedOutDir, backupDir);
  try {
    await fs.rename(stageDir, resolvedOutDir);
  } catch (commitError) {
    try {
      await fs.rename(backupDir, resolvedOutDir);
    } catch (rollbackError) {
      throw new Error(
        `Failed to commit staged site (${commitError instanceof Error ? commitError.message : String(commitError)}) and failed to restore backup (${rollbackError instanceof Error ? rollbackError.message : String(rollbackError)})`,
      );
    }
    throw commitError;
  }
  await fs.rm(backupDir, { recursive: true, force: true });
}

export async function assembleVersionedSite(options) {
  const {
    releases = null,
    releasesDir = null,
    outDir,
    currentVersion,
    base = SITE_BASE,
    siteOrigin = DEFAULT_SITE_ORIGIN,
  } = options ?? {};

  if (
    options &&
    Object.prototype.hasOwnProperty.call(options, "overwriteExisting") &&
    options.overwriteExisting !== undefined
  ) {
    throw new Error("overwriteExisting is not supported: published versions under v/ are immutable");
  }
  if (typeof outDir !== "string" || !outDir.trim()) {
    throw new Error(`Invalid outDir: ${JSON.stringify(outDir)}`);
  }
  assertValidVersion(currentVersion, "currentVersion");
  const normalizedBase = normalizeBase(base);
  const normalizedOrigin = normalizeOrigin(siteOrigin);
  const resolvedOutDir = path.resolve(outDir);
  if (resolvedOutDir === path.dirname(resolvedOutDir)) {
    throw new Error(`Invalid outDir (refusing filesystem root): ${resolvedOutDir}`);
  }

  if (releasesDir !== null && releasesDir !== undefined) {
    assertDirectoriesDisjoint(releasesDir, resolvedOutDir, "releasesDir", "outDir");
  }

  // Phase 1: Validate all incoming releases before touching the destination or creating parent dirs.
  const incomingReleases = await collectIncomingReleases({ releases, releasesDir });
  for (const [version, releaseDir] of incomingReleases.entries()) {
    assertDirectoriesDisjoint(releaseDir, resolvedOutDir, `release ${version}`, "outDir");
  }

  const incomingManifests = new Map();
  for (const [version, releaseDir] of incomingReleases.entries()) {
    const routesManifest = await discoverReleaseRoutes(releaseDir, {
      version,
      base: normalizedBase,
      siteOrigin: normalizedOrigin,
    });
    incomingManifests.set(version, { dir: releaseDir, routesManifest });
  }

  const tokensCssBytes = await fs.readFile(TOKENS_CSS_SOURCE_PATH);
  const parentDir = path.dirname(resolvedOutDir);
  const parentStat = await statOrNull(parentDir);
  if (!parentStat) {
    if (incomingManifests.size === 0) {
      throw new Error("No releases found to assemble");
    }
    if (!incomingManifests.has(currentVersion)) {
      throw new Error(
        `Unknown current version ${JSON.stringify(currentVersion)}; available: ${[...incomingManifests.keys()].sort(compareVersionsDesc).join(", ")}`,
      );
    }
    await fs.mkdir(parentDir, { recursive: true });
  }

  return await withOutDirLock(resolvedOutDir, async () => {
    const existing = await inspectExistingDestination(resolvedOutDir, { requireManaged: false });
    if (existing.isManaged) {
      const existingBase = normalizeBase(existing.manifest.base);
      if (normalizedBase !== existingBase) {
        throw new Error(
          `Base mismatch for existing deployment in ${resolvedOutDir}: existing base is ${JSON.stringify(existingBase)}, requested ${JSON.stringify(normalizedBase)}`,
        );
      }
    }

    if (incomingReleases.size === 0 && existing.snapshots.size === 0) {
      throw new Error("No releases found to assemble");
    }

    const allVersions = new Set([...existing.snapshots.keys(), ...incomingManifests.keys()]);
    if (!allVersions.has(currentVersion)) {
      throw new Error(
        `Unknown current version ${JSON.stringify(currentVersion)}; available: ${[...allVersions].sort(compareVersionsDesc).join(", ")}`,
      );
    }

    // Phase 2: Build complete publication tree in a sibling staging directory.
    const stageDir = await fs.mkdtemp(path.join(parentDir, `.${path.basename(resolvedOutDir)}.stage-`));
    let committed = false;
    try {
      const stagedVersionsRoot = path.join(stageDir, VERSIONS_DIR);
      await fs.mkdir(stagedVersionsRoot, { recursive: true });

      const finalSnapshots = new Map();

      // Copy existing immutable snapshots verbatim into staging.
      for (const [version, info] of existing.snapshots.entries()) {
        const destSnapDir = assertWithinDir(stagedVersionsRoot, path.join(stagedVersionsRoot, version), stagedVersionsRoot);
        await copyDirectoryContents(info.dir, destSnapDir);
        finalSnapshots.set(version, { dir: destSnapDir, routesManifest: info.routesManifest });
      }

      // Materialize new incoming versions; reject any attempt to mutate an existing published version.
      const sortedIncoming = [...incomingManifests.keys()].sort(compareVersionsDesc);
      for (const version of sortedIncoming) {
        const { dir: sourceDir, routesManifest } = incomingManifests.get(version);
        if (existing.snapshots.has(version)) {
          const checkDir = await fs.mkdtemp(path.join(parentDir, `.${path.basename(resolvedOutDir)}.verify-`));
          try {
            await materializeVersionSnapshot({
              sourceDir,
              destSnapDir: checkDir,
              version,
              routesManifest,
              normalizedBase,
              tokensCssBytes,
            });
            const identical = await directoriesMatchByteForByte(checkDir, existing.snapshots.get(version).dir);
            if (!identical) {
              throw new Error(
                `Cannot overwrite already-published version ${JSON.stringify(version)}: snapshots under ${VERSIONS_DIR}/ are immutable`,
              );
            }
          } finally {
            await fs.rm(checkDir, { recursive: true, force: true });
          }
          continue;
        }

        const destSnapDir = assertWithinDir(stagedVersionsRoot, path.join(stagedVersionsRoot, version), stagedVersionsRoot);
        await materializeVersionSnapshot({
          sourceDir,
          destSnapDir,
          version,
          routesManifest,
          normalizedBase,
          tokensCssBytes,
        });
        finalSnapshots.set(version, { dir: destSnapDir, routesManifest });
      }

      // Phase 3: Populate current alias root in stageDir with mount-correct root URLs.
      const currentEntry = finalSnapshots.get(currentVersion);
      await populateCurrentAliasInStage({
        stageDir,
        currentVersion,
        currentRoutesManifest: currentEntry.routesManifest,
        normalizedBase,
        tokensCssBytes,
      });

      // Phase 4: Emit deterministic versions.json as a fresh regular file and validate stage.
      const manifest = buildVersionsManifest({
        versionsByKey: finalSnapshots,
        currentVersion,
        normalizedBase,
        normalizedOrigin,
      });
      await fs.writeFile(
        path.join(stageDir, VERSIONS_MANIFEST_FILE),
        `${JSON.stringify(manifest, null, 2)}\n`,
        "utf8",
      );

      await validateStagedSite(stageDir, {
        currentVersion,
        normalizedBase,
        expectedVersions: [...finalSnapshots.keys()],
      });

      // Phase 5: Atomic swap into resolvedOutDir with rollback recovery on commit failure.
      await commitStagedDirectory({ stageDir, resolvedOutDir, outExists: existing.exists });
      committed = true;
      return manifest;
    } finally {
      if (!committed) {
        await fs.rm(stageDir, { recursive: true, force: true });
      }
    }
  });
}

export async function switchCurrentVersion({
  outDir,
  targetVersion,
  base = null,
  siteOrigin = null,
}) {
  if (typeof outDir !== "string" || !outDir.trim()) {
    throw new Error(`Invalid outDir: ${JSON.stringify(outDir)}`);
  }
  assertValidVersion(targetVersion, "targetVersion");
  const requestedBase = base !== null && base !== undefined ? normalizeBase(base) : null;
  const requestedOrigin = siteOrigin !== null && siteOrigin !== undefined ? normalizeOrigin(siteOrigin) : null;
  const resolvedOutDir = path.resolve(outDir);
  if (resolvedOutDir === path.dirname(resolvedOutDir)) {
    throw new Error(`Invalid outDir (refusing filesystem root): ${resolvedOutDir}`);
  }

  const preStat = await statOrNull(resolvedOutDir);
  if (!preStat || !preStat.isDirectory() || preStat.isSymbolicLink()) {
    throw new Error(`Versioned site directory does not exist: ${resolvedOutDir}`);
  }

  const tokensCssBytes = await fs.readFile(TOKENS_CSS_SOURCE_PATH);
  const parentDir = path.dirname(resolvedOutDir);

  return await withOutDirLock(resolvedOutDir, async () => {
    const existing = await inspectExistingDestination(resolvedOutDir, { requireManaged: true });
    const existingBase = normalizeBase(existing.manifest.base);
    if (requestedBase !== null && requestedBase !== existingBase) {
      throw new Error(
        `Base mismatch for existing deployment in ${resolvedOutDir}: existing base is ${JSON.stringify(existingBase)}, requested ${JSON.stringify(requestedBase)}`,
      );
    }

    const normalizedBase = existingBase;
    let inferredOrigin = DEFAULT_SITE_ORIGIN;
    if (existing.manifest.versions?.[0]?.url) {
      inferredOrigin = new URL(existing.manifest.versions[0].url).origin;
    }
    const normalizedOrigin = requestedOrigin ?? normalizeOrigin(inferredOrigin);

    if (!existing.snapshots.has(targetVersion)) {
      throw new Error(
        `Unknown target version ${JSON.stringify(targetVersion)}; available: ${[...existing.snapshots.keys()].sort(compareVersionsDesc).join(", ") || "none"}`,
      );
    }

    const stageDir = await fs.mkdtemp(path.join(parentDir, `.${path.basename(resolvedOutDir)}.stage-`));
    let committed = false;
    try {
      const stagedVersionsRoot = path.join(stageDir, VERSIONS_DIR);
      await fs.mkdir(stagedVersionsRoot, { recursive: true });

      const finalSnapshots = new Map();
      for (const [version, info] of existing.snapshots.entries()) {
        const destSnapDir = assertWithinDir(stagedVersionsRoot, path.join(stagedVersionsRoot, version), stagedVersionsRoot);
        await copyDirectoryContents(info.dir, destSnapDir);
        finalSnapshots.set(version, { dir: destSnapDir, routesManifest: info.routesManifest });
      }

      const targetEntry = finalSnapshots.get(targetVersion);
      await populateCurrentAliasInStage({
        stageDir,
        currentVersion: targetVersion,
        currentRoutesManifest: targetEntry.routesManifest,
        normalizedBase,
        tokensCssBytes,
      });

      const manifest = buildVersionsManifest({
        versionsByKey: finalSnapshots,
        currentVersion: targetVersion,
        normalizedBase,
        normalizedOrigin,
      });
      await fs.writeFile(
        path.join(stageDir, VERSIONS_MANIFEST_FILE),
        `${JSON.stringify(manifest, null, 2)}\n`,
        "utf8",
      );

      await validateStagedSite(stageDir, {
        currentVersion: targetVersion,
        normalizedBase,
        expectedVersions: [...finalSnapshots.keys()],
      });

      await commitStagedDirectory({ stageDir, resolvedOutDir, outExists: true });
      committed = true;
      return manifest;
    } finally {
      if (!committed) {
        await fs.rm(stageDir, { recursive: true, force: true });
      }
    }
  });
}
