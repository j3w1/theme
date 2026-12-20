import fs from "node:fs/promises";
import path from "node:path";
import { SITE_BASE, SITE_URL } from "./routes.mjs";

const DEFAULT_SITE_ORIGIN = new URL(SITE_URL).origin;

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

function compareCodePoints(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function isValidVersion(version) {
  return typeof version === "string" && SEMVER_RE.test(version);
}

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
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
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
    if (aNum && bNum) return Number(a) - Number(b);
    if (aNum) return -1;
    if (bNum) return 1;
    return compareCodePoints(a, b);
  }
  return 0;
}

export function compareVersionsDesc(a, b) {
  const pa = parseSemVer(a);
  const pb = parseSemVer(b);
  if (pa.major !== pb.major) return pb.major - pa.major;
  if (pa.minor !== pb.minor) return pb.minor - pa.minor;
  if (pa.patch !== pb.patch) return pb.patch - pa.patch;
  return comparePrereleaseAsc(pb.prerelease, pa.prerelease);
}

export function normalizeBase(base = SITE_BASE) {
  if (typeof base !== "string" || !base.trim()) {
    throw new Error(`Invalid site base: ${JSON.stringify(base)}`);
  }
  if (/[\0\r\n?#\\\s]/.test(base) || base.includes("..")) {
    throw new Error(`Invalid site base: ${JSON.stringify(base)}`);
  }
  const trimmed = base.replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}/` : "/";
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
  if (/[\0\r\n\\]/.test(raw)) {
    throw new Error(`Invalid route path: ${JSON.stringify(routePath)}`);
  }
  const segments = raw.split("/").filter(Boolean);
  for (const segment of segments) {
    if (segment === "." || segment === "..") {
      throw new Error(`Invalid route path (traversal segment): ${JSON.stringify(routePath)}`);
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

  const toTargetUrl = (routePath) =>
    routePath === "/" ? targetPrefix : `${targetPrefix}${routePath.slice(1)}`;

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

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="dark">',
    `<title>Page not in version ${escapedVersion} | j3w1/theme</title>`,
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
    "    left: -9999px;",
    "    color: var(--color-text-heading);",
    "  }",
    "  .j3-missing-skip:focus {",
    "    position: static;",
    "    display: inline-block;",
    "    padding: var(--space-4) var(--space-8);",
    "    outline: 1px dashed var(--color-interaction-focus-ring);",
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
    "    outline: 1px dashed var(--color-interaction-focus-ring);",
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
    `  <main id="main" class="j3-missing-main" data-version="${escapedVersion}" data-missing-page="true">`,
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
    "      var params = new URLSearchParams(window.location.search);",
    '      var from = params.get("from");',
    '      if (!from || from.indexOf("..") !== -1 || from.indexOf("\\\\") !== -1) return;',
    '      var segments = from.split(/[?#]/)[0].split("/").filter(Boolean);',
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
    "        recommended.setAttribute(\"href\", versionPrefix + resolved.slice(1));",
    '        recommended.textContent = "Continue to " + resolved;',
    "      }",
    "    })();",
    "  </script>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}

async function readOptionalRouteMetadata(releaseDir) {
  const manifestPath = path.join(releaseDir, ROUTES_MANIFEST_FILE);
  const stat = await statOrNull(manifestPath);
  if (!stat) return new Map();
  if (!stat.isFile()) {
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

async function copyDirectoryContents(srcDir, destDir, { excludeTopLevel = new Set() } = {}) {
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
      await copyDirectoryContents(srcPath, destPath);
    } else if (entry.isFile()) {
      await fs.copyFile(srcPath, destPath);
    }
  }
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
    throw new Error(`Invalid ${VERSIONS_DIR}/ path in ${outDir}: expected a directory`);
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
    if (!indexStat || !indexStat.isFile() || !routesStat || !routesStat.isFile()) {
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

async function syncCurrentAliasRoot({ outDir, currentVersion, currentRoutesManifest, normalizedBase }) {
  const versionsRoot = path.join(outDir, VERSIONS_DIR);
  const sourceSnapshotDir = assertWithinDir(versionsRoot, path.join(versionsRoot, currentVersion), versionsRoot);

  const rootEntries = await fs.readdir(outDir, { withFileTypes: true });
  for (const entry of rootEntries) {
    if (entry.name === VERSIONS_DIR || entry.name === VERSIONS_MANIFEST_FILE) continue;
    await fs.rm(path.join(outDir, entry.name), { recursive: true, force: true });
  }

  await copyDirectoryContents(sourceSnapshotDir, outDir, {
    excludeTopLevel: new Set([VERSIONS_DIR, VERSIONS_MANIFEST_FILE, MISSING_PAGE_DIR, ROUTES_MANIFEST_FILE]),
  });

  const currentRoutesPayload = {
    ...currentRoutesManifest,
    base: normalizedBase,
  };
  await fs.writeFile(
    path.join(outDir, ROUTES_MANIFEST_FILE),
    `${JSON.stringify(currentRoutesPayload, null, 2)}\n`,
    "utf8",
  );

  const currentMissingDir = path.join(outDir, MISSING_PAGE_DIR);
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

export async function readVersionsManifest(outDir) {
  const manifestPath = path.join(outDir, VERSIONS_MANIFEST_FILE);
  const raw = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  if (!raw || typeof raw !== "object" || raw.schemaVersion !== 1 || !Array.isArray(raw.versions)) {
    throw new Error(`Invalid ${VERSIONS_MANIFEST_FILE} in ${outDir}`);
  }
  assertValidVersion(raw.current, "versions.json current");
  normalizeBase(raw.base);
  return raw;
}

export async function assembleVersionedSite({
  releases = null,
  releasesDir = null,
  outDir,
  currentVersion,
  base = SITE_BASE,
  siteOrigin = DEFAULT_SITE_ORIGIN,
  overwriteExisting = false,
}) {
  if (typeof outDir !== "string" || !outDir.trim()) {
    throw new Error(`Invalid outDir: ${JSON.stringify(outDir)}`);
  }
  assertValidVersion(currentVersion, "currentVersion");
  const normalizedBase = normalizeBase(base);
  const normalizedOrigin = normalizeOrigin(siteOrigin);
  const resolvedOutDir = path.resolve(outDir);

  if (releasesDir !== null && releasesDir !== undefined) {
    assertDirectoriesDisjoint(releasesDir, resolvedOutDir, "releasesDir", "outDir");
  }

  // Phase 1: Validate all inputs and existing state before touching the filesystem.
  const incomingReleases = await collectIncomingReleases({ releases, releasesDir });
  for (const [version, releaseDir] of incomingReleases.entries()) {
    assertDirectoriesDisjoint(releaseDir, resolvedOutDir, `release ${version}`, "outDir");
  }

  const outStat = await statOrNull(resolvedOutDir);
  if (outStat && (!outStat.isDirectory() || outStat.isSymbolicLink())) {
    throw new Error(`Invalid outDir (not a directory): ${resolvedOutDir}`);
  }

  const existingSnapshots = outStat ? await inspectExistingSnapshots(resolvedOutDir) : new Map();

  if (incomingReleases.size === 0 && existingSnapshots.size === 0) {
    throw new Error("No releases found to assemble");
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

  const allVersions = new Set([...existingSnapshots.keys(), ...incomingManifests.keys()]);
  if (!allVersions.has(currentVersion)) {
    throw new Error(
      `Unknown current version ${JSON.stringify(currentVersion)}; available: ${[...allVersions].sort(compareVersionsDesc).join(", ")}`,
    );
  }

  // Phase 2: Materialize immutable v/<version>/ snapshots.
  const versionsRoot = path.join(resolvedOutDir, VERSIONS_DIR);
  await fs.mkdir(versionsRoot, { recursive: true });

  const finalSnapshots = new Map(existingSnapshots);
  const sortedIncoming = [...incomingManifests.keys()].sort(compareVersionsDesc);

  for (const version of sortedIncoming) {
    const snapDir = assertWithinDir(versionsRoot, path.join(versionsRoot, version), versionsRoot);
    const alreadyExists = existingSnapshots.has(version);
    if (alreadyExists && !overwriteExisting) {
      continue;
    }

    const { dir: sourceDir, routesManifest } = incomingManifests.get(version);
    if (alreadyExists) {
      await fs.rm(snapDir, { recursive: true, force: true });
    }
    await copyDirectoryContents(sourceDir, snapDir, {
      excludeTopLevel: new Set([VERSIONS_DIR, VERSIONS_MANIFEST_FILE, MISSING_PAGE_DIR, ROUTES_MANIFEST_FILE]),
    });
    await fs.writeFile(
      path.join(snapDir, ROUTES_MANIFEST_FILE),
      `${JSON.stringify(routesManifest, null, 2)}\n`,
      "utf8",
    );
    const missingDir = path.join(snapDir, MISSING_PAGE_DIR);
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
    finalSnapshots.set(version, { dir: snapDir, routesManifest });
  }

  // Phase 3: Cleanly replace root current-alias files while leaving v/<version>/ untouched.
  const currentEntry = finalSnapshots.get(currentVersion);
  await syncCurrentAliasRoot({
    outDir: resolvedOutDir,
    currentVersion,
    currentRoutesManifest: currentEntry.routesManifest,
    normalizedBase,
  });

  // Phase 4: Emit deterministic versions.json.
  const manifest = buildVersionsManifest({
    versionsByKey: finalSnapshots,
    currentVersion,
    normalizedBase,
    normalizedOrigin,
  });
  await fs.writeFile(
    path.join(resolvedOutDir, VERSIONS_MANIFEST_FILE),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );
  return manifest;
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
  const resolvedOutDir = path.resolve(outDir);

  const outStat = await statOrNull(resolvedOutDir);
  if (!outStat || !outStat.isDirectory() || outStat.isSymbolicLink()) {
    throw new Error(`Versioned site directory does not exist: ${resolvedOutDir}`);
  }

  let existingManifest = null;
  const manifestStat = await statOrNull(path.join(resolvedOutDir, VERSIONS_MANIFEST_FILE));
  if (manifestStat) {
    existingManifest = await readVersionsManifest(resolvedOutDir);
  }

  const normalizedBase = normalizeBase(base ?? existingManifest?.base ?? SITE_BASE);
  let inferredOrigin = DEFAULT_SITE_ORIGIN;
  if (existingManifest?.versions?.[0]?.url) {
    inferredOrigin = new URL(existingManifest.versions[0].url).origin;
  }
  const normalizedOrigin = normalizeOrigin(siteOrigin ?? inferredOrigin);

  const snapshots = await inspectExistingSnapshots(resolvedOutDir);
  if (!snapshots.has(targetVersion)) {
    throw new Error(
      `Unknown target version ${JSON.stringify(targetVersion)}; available: ${[...snapshots.keys()].sort(compareVersionsDesc).join(", ") || "none"}`,
    );
  }

  const targetEntry = snapshots.get(targetVersion);
  await syncCurrentAliasRoot({
    outDir: resolvedOutDir,
    currentVersion: targetVersion,
    currentRoutesManifest: targetEntry.routesManifest,
    normalizedBase,
  });

  const manifest = buildVersionsManifest({
    versionsByKey: snapshots,
    currentVersion: targetVersion,
    normalizedBase,
    normalizedOrigin,
  });
  await fs.writeFile(
    path.join(resolvedOutDir, VERSIONS_MANIFEST_FILE),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );
  return manifest;
}
