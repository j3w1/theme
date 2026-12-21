/**
 * Versioned documentation site assembler, switcher, and static exporter.
 *
 * Public URL layout (the served root of `storeDir/current/` or an exported tree):
 * - Active release is served directly at `/theme/` (canonical docs paths live at
 *   `/theme/<route>/`, alongside `/theme/versions.json`, `/theme/routes.json`,
 *   and `/theme/missing-page/`).
 * - Pinned immutable releases are served under `/theme/v/<ver>/` (so pinned
 *   snapshots never collide with canonical `/theme/<route>/` docs paths or with
 *   the store's internal `current` symlink).
 *
 * Internal store layout (`storeDir` on disk — never served directly at `/theme/`):
 * - `.j3w1-versions-store.json`: store marker tracking immutable `releases`
 *   digests, committed `generations` digests, and monotonic `nextSeq`.
 * - `releases/<ver>/`: immutable raw release snapshots (one per version).
 * - `generations/gen-NNNNNN-<ver>/`: immutable complete assembled site snapshots
 *   ready to serve at `/theme/` (active release at root + pinned copies under `v/<ver>/`).
 * - `current`: internal relative symlink (`generations/gen-NNNNNN-<ver>`) flipped
 *   atomically via `rename(2)`. Web servers serve `storeDir/current/` (or the
 *   standalone output of `exportVersionedSite`) at `/theme/`.
 * - `.staging/`: transient staging directory inside `storeDir`, pruned on recovery.
 */
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";
import { SITE_BASE, SITE_URL } from "./routes.mjs";

const SITE_ORIGIN = new URL(SITE_URL).origin;
const TOKENS_CSS_SOURCE_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../exports/tokens.css");
const STORE_MARKER_FILE = ".j3w1-versions-store.json";
const PENDING_COMMIT_FILE = ".j3w1-versions-pending.json";
const INIT_STAGE_OWNER_FILE = ".j3w1-versions-init-owner.json";
const RELEASES_DIR = "releases";
const GENERATIONS_DIR = "generations";
const CURRENT_LINK = "current";
const STAGING_DIR = ".staging";
const VERSIONS_DIR = "v";
const VERSIONS_MANIFEST_FILE = "versions.json";
const ROUTES_MANIFEST_FILE = "routes.json";
const MISSING_PAGE_DIR = "missing-page";
const NOTICE_TOKENS_CSS_FILE = "notice-tokens.css";
const DIR_MODE = 0o755;
const FILE_MODE = 0o644;
const LOCK_RETRY_DELAY_MS = 25;
const LOCK_TIMEOUT_MS = 10_000;
const LOCK_OWNER_FILE_RE = /^owner-([0-9a-f]+)\.json$/;
const MAX_SYMLINK_HOPS = 40;

/**
 * Release-tag SemVer subset enforced by this repository's versioned site layout:
 * `MAJOR.MINOR.PATCH` with optional `-prerelease` dot-separated identifiers and
 * intentionally no `+build` metadata (build metadata is disallowed in release
 * tags and immutable snapshot directory names under `v/<version>/`).
 */
export const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?$/;

const SAFE_ROUTE_SEGMENT_RE = /^[A-Za-z0-9._-]+$/;
const GENERATION_NAME_RE = /^gen-(\d{6})-(.+)$/;
const SHA256_HEX_RE = /^[0-9a-f]{64}$/;
const PREFERRED_SECTIONS = Object.freeze(["/introduction/", "/components/", "/tokens/", "/icons/", "/app-themes/", "/playground/"]);
const EXCLUDE_GENERATED = new Set([VERSIONS_DIR, VERSIONS_MANIFEST_FILE, MISSING_PAGE_DIR, ROUTES_MANIFEST_FILE]);
const EXCLUDED_FLAT_HTML = new Set(["404.html", "missing-page.html"]);
const inProcessStoreLocks = new Map();

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const escapeHtml = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const toJsonScript = (v) => JSON.stringify(v).replaceAll("<", "\\u003c");
const randHex = (bytes = 6) => crypto.randomBytes(bytes).toString("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isSafeRouteSegment = (s) => typeof s === "string" && s.length > 0 && s !== "." && s !== ".." && SAFE_ROUTE_SEGMENT_RE.test(s);
const isFlatHtmlSegment = (seg) => typeof seg === "string" && seg.length > 5 && /\.html$/i.test(seg);
const isOutsideRel = (rel) => rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel);
const isSameOrInside = (parent, child) => {
  const rel = path.relative(parent, child);
  return rel === "" || !isOutsideRel(rel);
};

function assertNoBaseOverride(options) {
  if (options && typeof options === "object" && Object.hasOwn(options, "base") && options.base !== undefined) {
    throw new Error(`Custom base override is not supported; canonical base ${JSON.stringify(SITE_BASE)} from theme.json is always used`);
  }
}

function resolveLockTimeoutMs(options) {
  if (!options || !Object.hasOwn(options, "lockTimeoutMs") || options.lockTimeoutMs === undefined) return LOCK_TIMEOUT_MS;
  const v = options.lockTimeoutMs;
  if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) {
    throw new Error(`Invalid lockTimeoutMs: ${JSON.stringify(v)}`);
  }
  return v;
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
  if (!isValidVersion(version)) throw new Error(`Invalid version for ${label}: ${JSON.stringify(version)}`);
  return version;
}

function parseSemVer(version) {
  const m = SEMVER_RE.exec(assertValidVersion(version));
  return { major: BigInt(m[1]), minor: BigInt(m[2]), patch: BigInt(m[3]), pre: m[4] ? m[4].split(".") : [] };
}

function comparePrereleaseAsc(aIds, bIds) {
  if (!aIds.length && !bIds.length) return 0;
  if (!aIds.length) return 1;
  if (!bIds.length) return -1;
  for (let i = 0; i < Math.max(aIds.length, bIds.length); i += 1) {
    if (i >= aIds.length) return -1;
    if (i >= bIds.length) return 1;
    const [a, b] = [aIds[i], bIds[i]];
    if (a === b) continue;
    const [aNum, bNum] = [/^\d+$/.test(a), /^\d+$/.test(b)];
    if (aNum && bNum) return cmp(BigInt(a), BigInt(b));
    return aNum ? -1 : bNum ? 1 : cmp(a, b);
  }
  return 0;
}

export function compareVersionsDesc(a, b) {
  const [pa, pb] = [parseSemVer(a), parseSemVer(b)];
  return cmp(pb.major, pa.major) || cmp(pb.minor, pa.minor) || cmp(pb.patch, pa.patch) || comparePrereleaseAsc(pb.pre, pa.pre);
}

export function normalizeRoutePath(routePath) {
  if (typeof routePath !== "string") throw new Error(`Invalid route path: ${JSON.stringify(routePath)}`);
  const raw = routePath.split(/[?#]/, 1)[0];
  if (/[\x00-\x1f\x7f\\]/.test(raw)) throw new Error(`Invalid route path: ${JSON.stringify(routePath)}`);
  const segments = raw.split("/").filter(Boolean);
  for (const seg of segments) {
    if (!isSafeRouteSegment(seg)) throw new Error(`Invalid route path (unsafe segment ${JSON.stringify(seg)}): ${JSON.stringify(routePath)}`);
  }
  if (!segments.length) return "/";
  const last = segments[segments.length - 1];
  if (last.toLowerCase() === "index.html") {
    segments.pop();
    return segments.length ? `/${segments.join("/")}/` : "/";
  }
  if (isFlatHtmlSegment(last)) {
    return `/${segments.join("/")}`;
  }
  return `/${segments.join("/")}/`;
}

function extractRoutePaths(targetRoutes) {
  const list =
    targetRoutes && typeof targetRoutes === "object" && !Array.isArray(targetRoutes) && !(targetRoutes instanceof Set)
      ? targetRoutes.routes
      : targetRoutes;
  if (!list || typeof list[Symbol.iterator] !== "function") {
    throw new Error("Invalid targetRoutes: expected iterable of routes or routes manifest");
  }
  const out = new Set();
  for (const item of list) {
    if (typeof item === "string") out.add(normalizeRoutePath(item));
    else if (item && typeof item === "object" && typeof item.path === "string") out.add(normalizeRoutePath(item.path));
    else throw new Error(`Invalid route entry in targetRoutes: ${JSON.stringify(item)}`);
  }
  return out;
}

export function resolveVersionSwitchTarget(options) {
  assertNoBaseOverride(options);
  const { fromRoute, targetVersion, targetRoutes, currentVersion = null, useCurrentAlias = true } = options ?? {};
  assertValidVersion(targetVersion, "targetVersion");
  if (currentVersion !== null && currentVersion !== undefined) assertValidVersion(currentVersion, "currentVersion");

  let rest = normalizeRoutePath(fromRoute);
  if (SITE_BASE !== "/" && rest.startsWith(SITE_BASE)) rest = `/${rest.slice(SITE_BASE.length)}`;
  const vm = /^\/v\/([^/]+)(\/.*)$/.exec(rest);
  if (vm && isValidVersion(vm[1])) rest = vm[2];
  const normalizedFrom = normalizeRoutePath(rest);

  const targetRouteSet = extractRoutePaths(targetRoutes);
  const isCurrentTarget = Boolean(useCurrentAlias && currentVersion && targetVersion === currentVersion);
  const targetPrefix = isCurrentTarget ? SITE_BASE : `${SITE_BASE}${VERSIONS_DIR}/${targetVersion}/`;
  const toUrl = (rp) => {
    const url = rp === "/" ? targetPrefix : `${targetPrefix}${rp.slice(1)}`;
    if (!new URL(url, "https://example.invalid").pathname.startsWith(targetPrefix)) throw new Error(`Resolved URL escapes ${targetPrefix}: ${url}`);
    return url;
  };

  if (targetRouteSet.has(normalizedFrom)) {
    const targetUrl = toUrl(normalizedFrom);
    return { found: true, fallbackKind: "exact", fromRoute: normalizedFrom, targetVersion, isCurrentTarget, resolvedRoute: normalizedFrom, targetUrl, fallbackUrl: targetUrl, noticeUrl: null };
  }

  const segments = normalizedFrom.split("/").filter(Boolean);
  let resolvedRoute = "/";
  let fallbackKind = "version-root";
  for (let d = segments.length - 1; d >= 1; d -= 1) {
    const candidate = `/${segments.slice(0, d).join("/")}/`;
    if (targetRouteSet.has(candidate)) {
      resolvedRoute = candidate;
      fallbackKind = "parent-section";
      break;
    }
  }
  const fallbackUrl = toUrl(resolvedRoute);
  return {
    found: false,
    fallbackKind,
    fromRoute: normalizedFrom,
    targetVersion,
    isCurrentTarget,
    resolvedRoute,
    targetUrl: fallbackUrl,
    fallbackUrl,
    noticeUrl: `${targetPrefix}${MISSING_PAGE_DIR}/?from=${encodeURIComponent(normalizedFrom)}&target=${encodeURIComponent(targetVersion)}`,
  };
}

export function renderMissingPageHtml(options) {
  assertNoBaseOverride(options);
  const { version, routes, isCurrent = false } = options ?? {};
  assertValidVersion(version, "version");
  const routePaths = [...extractRoutePaths(routes)].sort((a, b) => (a === "/" ? -1 : b === "/" ? 1 : cmp(a, b)));
  const routeSet = new Set(routePaths);
  const versionPrefix = isCurrent ? SITE_BASE : `${SITE_BASE}${VERSIONS_DIR}/${version}/`;
  const parents = new Set();
  for (const rp of routePaths) {
    const segs = rp.split("/").filter(Boolean);
    for (let d = 1; d < segs.length; d += 1) {
      const parent = `/${segs.slice(0, d).join("/")}/`;
      if (routeSet.has(parent)) parents.add(parent);
    }
  }
  const sections = [...PREFERRED_SECTIONS.filter((p) => routeSet.has(p)), ...[...parents].filter((s) => !PREFERRED_SECTIONS.includes(s)).sort(cmp)];
  const rawEntries = Array.isArray(routes) ? routes : routes && Array.isArray(routes.routes) ? routes.routes : [];
  const labels = new Map(
    rawEntries.filter((e) => e && typeof e === "object" && typeof e.path === "string" && typeof e.title === "string").map((e) => [normalizeRoutePath(e.path), e.title]),
  );
  const items = sections.map((rp) => `          <li><a href="${escapeHtml(`${versionPrefix}${rp.slice(1)}`)}">${escapeHtml(labels.get(rp) || rp.slice(1, -1))}</a></li>`).join("\n");
  const ev = escapeHtml(version);
  const nav = items ? `\n    <nav id="missing-sections" aria-label="Available sections">\n      <h2>Sections in ${ev}</h2>\n      <ul>\n${items}\n      </ul>\n    </nav>` : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>Page not in version ${ev} | j3w1/theme</title>
<link rel="stylesheet" href="./${NOTICE_TOKENS_CSS_FILE}">
<style>
  html, body { margin: 0; padding: 0; background: var(--color-surface-canvas); color: var(--color-text-default); font-family: var(--font-family-mono); }
  .j3-missing-skip { position: absolute; top: -9999px; left: 0; color: var(--color-text-heading); }
  .j3-missing-skip:focus, .j3-missing-skip:focus-visible { position: static; display: inline-block; padding: var(--space-4) var(--space-8); outline: 1px solid var(--color-interaction-focus-ring); }
  .j3-missing-main { max-width: 72ch; margin: 0 auto; padding: var(--space-16); }
  .j3-missing-panel { background: var(--color-surface-default); border: 1px solid var(--color-border-default); padding: var(--space-16); }
  .j3-missing-main h1, .j3-missing-main h2 { color: var(--color-text-heading); font-weight: var(--font-weight-bold); }
  .j3-missing-meta { color: var(--color-text-muted); }
  .j3-missing-main a { color: var(--color-text-link); }
  .j3-missing-main a:hover { color: var(--color-text-link-hover); }
  .j3-missing-main a:focus-visible { outline: 1px solid var(--color-interaction-focus-ring); outline-offset: var(--space-2); }
  .j3-missing-actions { display: flex; flex-wrap: wrap; gap: var(--space-12); margin-top: var(--space-12); }
</style>
</head>
<body>
  <a class="j3-missing-skip" href="#main">Skip to content</a>
  <main id="main" tabindex="-1" class="j3-missing-main" data-version="${ev}" data-missing-page="true">
    <section class="j3-missing-panel" aria-labelledby="missing-heading">
      <h1 id="missing-heading">Page not available in version ${ev}</h1>
      <p id="missing-summary">The requested page does not exist in this documentation version. Choose a section below or return to the version home.</p>
      <p id="missing-detail" class="j3-missing-meta" hidden></p>
      <div class="j3-missing-actions">
        <a id="missing-recommended" href="${escapeHtml(versionPrefix)}">Open version ${ev} home</a>
        <a href="${escapeHtml(SITE_BASE)}">Open current documentation</a>
      </div>
    </section>${nav}
  </main>
  <script>
    (function () {
      var versionPrefix = ${toJsonScript(versionPrefix)};
      var knownRoutes = new Set(${toJsonScript(routePaths.filter((p) => p !== "/"))});
      var safeSegmentRe = /^[A-Za-z0-9._-]+$/;
      function isSafeSegment(seg) { return Boolean(seg) && seg !== "." && seg !== ".." && safeSegmentRe.test(seg); }
      var from = new URLSearchParams(window.location.search).get("from");
      if (!from) return;
      var raw = from.split(/[?#]/)[0];
      if (/[\\x00-\\x1f\\x7f\\\\]/.test(raw)) return;
      var segments = raw.split("/").filter(Boolean);
      if (segments.some(function (s) { return !isSafeSegment(s); })) return;
      var isFlatHtml = false;
      if (segments.length) {
        var last = segments[segments.length - 1];
        if (last.toLowerCase() === "index.html") segments.pop();
        else if (last.length > 5 && /\\.html$/i.test(last)) isFlatHtml = true;
      }
      var normalized = segments.length ? "/" + segments.join("/") + (isFlatHtml ? "" : "/") : "/";
      var detail = document.getElementById("missing-detail");
      if (detail) { detail.textContent = "Requested route: " + normalized; detail.hidden = false; }
      var resolved = "/";
      for (var d = segments.length - 1; d >= 1; d -= 1) {
        var candidate = "/" + segments.slice(0, d).join("/") + "/";
        if (knownRoutes.has(candidate)) { resolved = candidate; break; }
      }
      var recommended = document.getElementById("missing-recommended");
      if (recommended && resolved !== "/") {
        recommended.setAttribute("href", versionPrefix + resolved.slice(1));
        recommended.textContent = "Continue to " + resolved;
      }
    })();
  </script>
</body>
</html>
`;
}

function assertWithinDir(parentDir, childPath, label) {
  const resolvedChild = path.resolve(childPath);
  const rel = path.relative(path.resolve(parentDir), resolvedChild);
  if (!rel || isOutsideRel(rel)) throw new Error(`Path escapes ${label}: ${childPath}`);
  return resolvedChild;
}

async function statOrNull(p) {
  try {
    return await fs.lstat(p);
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && e.code === "ENOENT") return null;
    throw e;
  }
}

async function resolveRealPathWithAncestors(targetPath) {
  let current = path.resolve(targetPath);
  const tail = [];
  let hops = 0;
  while (true) {
    try {
      const real = await fs.realpath(current);
      return tail.length ? path.join(real, ...tail.reverse()) : real;
    } catch (err) {
      if (!err || typeof err !== "object" || !("code" in err) || (err.code !== "ENOENT" && err.code !== "ENOTDIR")) {
        throw err;
      }
      const st = await statOrNull(current);
      if (st && st.isSymbolicLink()) {
        hops += 1;
        if (hops > MAX_SYMLINK_HOPS) throw new Error(`Too many symlink levels while resolving ${targetPath}`);
        const linkTarget = await fs.readlink(current);
        current = path.resolve(path.dirname(current), linkTarget);
        continue;
      }
      const parent = path.dirname(current);
      if (parent === current) return tail.length ? path.join(current, ...tail.reverse()) : current;
      tail.push(path.basename(current));
      current = parent;
    }
  }
}

async function assertDirectoriesDisjoint(dirA, dirB, labelA, labelB) {
  const [a, b] = [path.resolve(dirA), path.resolve(dirB)];
  const [realA, realB] = await Promise.all([resolveRealPathWithAncestors(a), resolveRealPathWithAncestors(b)]);
  if (isSameOrInside(a, b) || isSameOrInside(b, a) || isSameOrInside(realA, realB) || isSameOrInside(realB, realA)) {
    throw new Error(`${labelA} (${a}) and ${labelB} (${b}) must not overlap`);
  }
}

async function assertRealDir(p, label) {
  const st = await statOrNull(p);
  if (!st || st.isSymbolicLink() || !st.isDirectory()) throw new Error(`Invalid ${label} (expected a non-symlink directory): ${p}`);
}

async function assertRegularFile(p, label) {
  const st = await statOrNull(p);
  if (!st) throw new Error(`Missing ${label}: ${p}`);
  if (st.isSymbolicLink()) throw new Error(`Refusing to use symlink ${label}: ${p}`);
  if (!st.isFile()) throw new Error(`Invalid ${label} (expected a regular file): ${p}`);
}

async function mkdir755(dirPath) {
  await fs.mkdir(dirPath, { recursive: true, mode: DIR_MODE });
  await fs.chmod(dirPath, DIR_MODE);
}

async function writeFile644(filePath, data, encoding) {
  await fs.writeFile(filePath, data, encoding ? { encoding, mode: FILE_MODE } : { mode: FILE_MODE });
  await fs.chmod(filePath, FILE_MODE);
}

const HTML_URL_ATTRS = new Set(["href", "src", "action", "poster", "xlink:href"]);

function lineNumberAtIndex(text, index, baseLine = 1) {
  let line = baseLine;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function walkHtmlTree(node, visit) {
  visit(node);
  for (const child of node.childNodes ?? []) {
    walkHtmlTree(child, visit);
  }
  if (node.tagName === "template" && node.content) {
    walkHtmlTree(node.content, visit);
  }
}

function attrFullName(attr) {
  return attr.prefix ? `${attr.prefix}:${attr.name}` : attr.name;
}

function scanCssMountUrls(cssText, baseLine, check) {
  for (const m of cssText.matchAll(/\burl\(\s*(["']?)([^)"']*)\1\s*\)/gi)) {
    check(m[2].trim(), lineNumberAtIndex(cssText, m.index ?? 0, baseLine));
  }
  for (const m of cssText.matchAll(/(?<!\\)@import\s*(["'])([^"'\r\n]*)\1/gi)) {
    check(m[2].trim(), lineNumberAtIndex(cssText, m.index ?? 0, baseLine));
  }
}

function validateFileMountUrls(text, ext, relPath, version, diagnostics) {
  const check = (url, line) => {
    if (url && url.startsWith("/") && !url.startsWith("//") && !url.startsWith(SITE_BASE)) {
      diagnostics.push({
        file: relPath,
        line,
        rule: "mount-mismatch",
        message: `Release ${version} mount mismatch in ${relPath}:${line}: URL ${JSON.stringify(url)} must start with ${JSON.stringify(SITE_BASE)}`,
      });
    }
  };

  if (ext === ".html" || ext === ".htm") {
    const doc = parse(text, { sourceCodeLocationInfo: true });
    walkHtmlTree(doc, (node) => {
      if (!node.tagName) return;
      const attrsLoc = node.sourceCodeLocation?.attrs;
      const fallbackLine = node.sourceCodeLocation?.startLine ?? node.sourceCodeLocation?.startTag?.startLine ?? 1;
      for (const attr of node.attrs ?? []) {
        const fullName = attrFullName(attr).toLowerCase();
        const attrLine = attrsLoc?.[fullName]?.startLine ?? fallbackLine;
        if (HTML_URL_ATTRS.has(fullName)) {
          check(attr.value, attrLine);
        } else if (fullName === "srcset") {
          for (const part of attr.value.split(",")) {
            check(part.trim().split(/\s+/, 1)[0], attrLine);
          }
        } else if (fullName === "style") {
          scanCssMountUrls(attr.value, attrLine, check);
        }
      }
      if (node.tagName === "style") {
        for (const child of node.childNodes ?? []) {
          if (child.nodeName === "#text" && child.value) {
            const childLine = child.sourceCodeLocation?.startLine ?? fallbackLine;
            scanCssMountUrls(child.value, childLine, check);
          }
        }
      }
    });
  } else if (ext === ".css") {
    scanCssMountUrls(text, 1, check);
  } else if ((ext === ".js" || ext === ".mjs") && /^metadata\..+\.js$/i.test(path.basename(relPath))) {
    for (const m of text.matchAll(/\\"base\\"\s*:\s*\\"([^"\\]+)\\"/g)) {
      if (m[1] !== SITE_BASE) {
        const line = lineNumberAtIndex(text, m.index ?? 0, 1);
        diagnostics.push({
          file: relPath,
          line,
          rule: "mount-mismatch",
          message: `Release ${version} mount mismatch in ${relPath}:${line}: base ${JSON.stringify(m[1])} must equal ${JSON.stringify(SITE_BASE)}`,
        });
      }
    }
  }
}

function rewriteArchiveUrl(url, versionBase) {
  if (!url.startsWith(SITE_BASE)) return url;
  const suffix = url.slice(SITE_BASE.length);
  return /^(?:v|versions\.json)(?:$|[/?#])/.test(suffix) ? url : `${versionBase}${suffix}`;
}

function rewriteCssText(s, versionBase) {
  return s
    .replace(/(\burl\(\s*)(["']?)([^)"']*)\2(\s*\))/gi, (f, o, q, u, c) => {
      const trimmed = u.trim();
      const n = rewriteArchiveUrl(trimmed, versionBase);
      return n === trimmed ? f : `${o}${q}${n}${q}${c}`;
    })
    .replace(/(?<!\\)(@import\s*)(["'])([^"'\r\n]*)\2/gi, (f, o, q, u) => {
      const trimmed = u.trim();
      const n = rewriteArchiveUrl(trimmed, versionBase);
      return n === trimmed ? f : `${o}${q}${n}${q}`;
    });
}

function buildAttrValueReplacement(text, attrLoc, transformInner) {
  if (!attrLoc || typeof attrLoc.startOffset !== "number" || typeof attrLoc.endOffset !== "number") return null;
  const rawAttr = text.slice(attrLoc.startOffset, attrLoc.endOffset);
  const eqIdx = rawAttr.indexOf("=");
  if (eqIdx === -1) return null;
  let valStart = eqIdx + 1;
  while (valStart < rawAttr.length && /\s/.test(rawAttr[valStart])) valStart += 1;
  if (valStart >= rawAttr.length) return null;

  const first = rawAttr[valStart];
  let innerStart = valStart;
  let innerEnd = rawAttr.length;
  let quote = "";
  if (first === '"' || first === "'") {
    const closeIdx = rawAttr.lastIndexOf(first);
    if (closeIdx <= valStart) return null;
    quote = first;
    innerStart = valStart + 1;
    innerEnd = closeIdx;
  }

  const rawInner = rawAttr.slice(innerStart, innerEnd);
  const nextInner = transformInner(rawInner, quote);
  if (nextInner === rawInner) return null;
  return {
    start: attrLoc.startOffset + innerStart,
    end: attrLoc.startOffset + innerEnd,
    replacement: nextInner,
  };
}

function escapeStyleAttrValue(value, quote) {
  const escapedAmp = value.replaceAll("&", "&amp;");
  if (quote === '"') return escapedAmp.replaceAll('"', "&quot;");
  if (quote === "'") return escapedAmp.replaceAll("'", "&#39;");
  return escapedAmp;
}

function rewriteArchiveText(text, ext, versionBase) {
  if (ext === ".css") return rewriteCssText(text, versionBase);
  if (ext === ".html" || ext === ".htm") {
    const doc = parse(text, { sourceCodeLocationInfo: true });
    /** @type {Array<{ start: number, end: number, replacement: string }>} */
    const edits = [];

    walkHtmlTree(doc, (node) => {
      if (!node.tagName) return;
      const attrsLoc = node.sourceCodeLocation?.attrs;
      if (attrsLoc) {
        for (const attr of node.attrs ?? []) {
          const fullName = attrFullName(attr).toLowerCase();
          const attrLoc = attrsLoc[fullName];
          if (!attrLoc) continue;
          if (HTML_URL_ATTRS.has(fullName)) {
            const edit = buildAttrValueReplacement(text, attrLoc, (rawInner) => rewriteArchiveUrl(rawInner, versionBase));
            if (edit) edits.push(edit);
          } else if (fullName === "srcset") {
            const edit = buildAttrValueReplacement(text, attrLoc, (rawInner) => {
              let changed = false;
              const next = rawInner
                .split(",")
                .map((part) =>
                  part.replace(/^(\s*)(\S+)/, (_m, ws, u) => {
                    const n = rewriteArchiveUrl(u, versionBase);
                    if (n !== u) changed = true;
                    return `${ws}${n}`;
                  }),
                )
                .join(",");
              return changed ? next : rawInner;
            });
            if (edit) edits.push(edit);
          } else if (fullName === "style") {
            const edit = buildAttrValueReplacement(text, attrLoc, (rawInner, quote) => {
              if (rawInner === attr.value) {
                return rewriteCssText(rawInner, versionBase);
              }
              const rewrittenDecoded = rewriteCssText(attr.value, versionBase);
              return rewrittenDecoded === attr.value ? rawInner : escapeStyleAttrValue(rewrittenDecoded, quote);
            });
            if (edit) edits.push(edit);
          }
        }
      }

      if (node.tagName === "style") {
        for (const child of node.childNodes ?? []) {
          if (child.nodeName !== "#text" || !child.value) continue;
          const loc = child.sourceCodeLocation;
          if (!loc || typeof loc.startOffset !== "number" || typeof loc.endOffset !== "number") continue;
          const rawCss = text.slice(loc.startOffset, loc.endOffset);
          const nextCss = rewriteCssText(rawCss, versionBase);
          if (nextCss !== rawCss) {
            edits.push({ start: loc.startOffset, end: loc.endOffset, replacement: nextCss });
          }
        }
      }
    });

    if (edits.length === 0) return text;
    edits.sort((a, b) => b.start - a.start);
    let out = text;
    let lastStart = Infinity;
    for (const edit of edits) {
      if (edit.end > lastStart) continue;
      out = `${out.slice(0, edit.start)}${edit.replacement}${out.slice(edit.end)}`;
      lastStart = edit.start;
    }
    return out;
  }
  if (ext === ".js" || ext === ".mjs") {
    const esc = escapeRegExp(SITE_BASE);
    const rewriteQuoted = (f, o, u, c) => {
      const n = rewriteArchiveUrl(u, versionBase);
      return n === u ? f : `${o}${n}${c}`;
    };
    return text
      .replace(new RegExp(`(\\\\"base\\\\"\\s*:\\s*\\\\")${esc}(\\\\")`, "g"), (_m, o, c) => `${o}${versionBase}${c}`)
      .replace(new RegExp(`((?:["']base["']|\\bbase)\\s*:\\s*)(["'\`])${esc}\\2`, "g"), (_m, p, q) => `${p}${q}${versionBase}${q}`)
      .replace(/(?<![A-Za-z0-9_-])((?:href|src|action|poster|xlink:href)\s*=\s*)(["'])([^"'`\\]*)\2/gi, (f, p, q, u) => {
        const n = rewriteArchiveUrl(u, versionBase);
        return n === u ? f : `${p}${q}${n}${q}`;
      })
      .replace(/(?<![A-Za-z0-9_-])((?:href|src|action|poster|xlink:href)\s*=\s*)(\\")([^"\\]*)(\\")/gi, (f, p, o, u, c) => {
        const n = rewriteArchiveUrl(u, versionBase);
        return n === u ? f : `${p}${o}${n}${c}`;
      })
      .replace(new RegExp(`(?<!\\\\)(\\\\")(${esc}[^"\\\\\\r\\n]*)(\\\\")`, "g"), rewriteQuoted)
      .replace(new RegExp(`(?<!\\\\)(")(${esc}[^"\\\\\\r\\n]*)(")`, "g"), rewriteQuoted)
      .replace(new RegExp(`(?<!\\\\)(')(${esc}[^'\\\\\\r\\n]*)(')`, "g"), rewriteQuoted)
      .replace(new RegExp(`(?<!\\\\)(\`)(${esc}[^\`\\\\\\r\\n]*)(\`)`, "g"), rewriteQuoted);
  }
  return text;
}

async function computeTreeDigest(rootDir) {
  const hash = crypto.createHash("sha256");
  async function walk(dir, prefix) {
    for (const e of (await fs.readdir(dir, { withFileTypes: true })).sort((a, b) => cmp(a.name, b.name))) {
      const [rel, full] = [prefix ? `${prefix}/${e.name}` : e.name, path.join(dir, e.name)];
      if (e.isSymbolicLink()) throw new Error(`Unexpected symlink in tree: ${full}`);
      if (e.isDirectory()) {
        hash.update(`D\0${rel}\0`);
        await walk(full, rel);
      } else if (e.isFile()) {
        const buf = await fs.readFile(full);
        hash.update(`F\0${rel}\0${buf.length}\0`);
        hash.update(buf);
        hash.update("\0");
      } else {
        throw new Error(`Unsupported file type in tree: ${full}`);
      }
    }
  }
  await walk(rootDir, "");
  return hash.digest("hex");
}

async function copyTree(srcDir, destDir, { excludeTopLevel = new Set(), rewriteVersionBase = null } = {}) {
  await mkdir755(destDir);
  for (const e of (await fs.readdir(srcDir, { withFileTypes: true })).sort((a, b) => cmp(a.name, b.name))) {
    if (excludeTopLevel.has(e.name)) continue;
    const [srcPath, destPath] = [path.join(srcDir, e.name), path.join(destDir, e.name)];
    if (e.isSymbolicLink()) throw new Error(`Refusing to copy symlink: ${srcPath}`);
    if (e.isDirectory()) {
      await copyTree(srcPath, destPath, { rewriteVersionBase });
    } else if (e.isFile()) {
      const ext = path.extname(e.name).toLowerCase();
      if (rewriteVersionBase && (ext === ".html" || ext === ".htm" || ext === ".css" || ext === ".js" || ext === ".mjs")) {
        await writeFile644(destPath, rewriteArchiveText(await fs.readFile(srcPath, "utf8"), ext, rewriteVersionBase), "utf8");
      } else {
        await fs.copyFile(srcPath, destPath);
        await fs.chmod(destPath, FILE_MODE);
      }
    } else {
      throw new Error(`Unsupported file type while copying: ${srcPath}`);
    }
  }
}

async function inspectRelease(releaseDir, version) {
  assertValidVersion(version, "version");
  await assertRealDir(releaseDir, `release directory for ${version}`);
  const metaByPath = new Map();
  const routesPath = path.join(releaseDir, ROUTES_MANIFEST_FILE);
  if (await statOrNull(routesPath)) {
    await assertRegularFile(routesPath, ROUTES_MANIFEST_FILE);
    const raw = JSON.parse(await fs.readFile(routesPath, "utf8"));
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.routes)) throw new Error(`Invalid ${ROUTES_MANIFEST_FILE} in ${releaseDir}`);
    for (const e of raw.routes) {
      if (!e || typeof e !== "object" || typeof e.path !== "string") throw new Error(`Invalid route entry in ${routesPath}`);
      const meta = {};
      if (typeof e.id === "string" && e.id) meta.id = e.id;
      if (typeof e.kind === "string" && e.kind) meta.kind = e.kind;
      if (typeof e.title === "string" && e.title) meta.title = e.title;
      metaByPath.set(normalizeRoutePath(e.path), meta);
    }
  }

  const hash = crypto.createHash("sha256");
  const discovered = [];
  const diagnostics = [];
  async function walk(dir, segs, skipRoutes) {
    for (const e of (await fs.readdir(dir, { withFileTypes: true })).sort((a, b) => cmp(a.name, b.name))) {
      const full = path.join(dir, e.name);
      const rel = segs.length ? `${segs.join("/")}/${e.name}` : e.name;
      if (e.isSymbolicLink()) throw new Error(`Symlink not allowed in release ${version}: ${full}`);
      if (!segs.length && (e.name === VERSIONS_DIR || e.name === VERSIONS_MANIFEST_FILE)) {
        throw new Error(`Release ${version} contains reserved top-level entry ${JSON.stringify(e.name)}`);
      }
      if (e.isDirectory()) {
        if (!isSafeRouteSegment(e.name)) throw new Error(`Invalid route path segment ${JSON.stringify(e.name)} in release ${version}: ${full}`);
        hash.update(`D\0${rel}\0`);
        await walk(full, [...segs, e.name], skipRoutes || (!segs.length && e.name === MISSING_PAGE_DIR));
      } else if (e.isFile()) {
        const buf = await fs.readFile(full);
        hash.update(`F\0${rel}\0${buf.length}\0`);
        hash.update(buf);
        hash.update("\0");
        if (!skipRoutes) {
          const ext = path.extname(e.name).toLowerCase();
          if (ext === ".html" || ext === ".htm" || ext === ".css" || ext === ".js" || ext === ".mjs") {
            validateFileMountUrls(buf.toString("utf8"), ext, rel, version, diagnostics);
          }
          if (e.name === "index.html") {
            const routePath = segs.length ? normalizeRoutePath(`/${segs.join("/")}/`) : "/";
            discovered.push({ path: routePath, outputHtml: rel, ...(metaByPath.get(routePath) || {}) });
          } else if (isFlatHtmlSegment(e.name) && !EXCLUDED_FLAT_HTML.has(e.name.toLowerCase())) {
            const routePath = normalizeRoutePath(`/${rel}`);
            discovered.push({ path: routePath, outputHtml: rel, ...(metaByPath.get(routePath) || {}) });
          }
        }
      } else {
        throw new Error(`Unsupported file type in release ${version}: ${full}`);
      }
    }
  }

  await walk(releaseDir, [], false);
  discovered.sort((a, b) => (a.path === "/" ? -1 : b.path === "/" ? 1 : cmp(a.path, b.path)));
  if (!discovered.some((e) => e.path === "/")) {
    diagnostics.push({
      file: "index.html",
      line: 1,
      rule: "missing-index",
      message: `Release ${version} is missing root index.html in ${releaseDir}`,
    });
  }
  if (diagnostics.length > 0) {
    const err = new Error(diagnostics.map((d) => d.message).join("\n"));
    err.diagnostics = diagnostics;
    throw err;
  }
  return {
    digest: hash.digest("hex"),
    routesManifest: {
      schemaVersion: 1,
      version,
      base: SITE_BASE,
      versionBase: `${SITE_BASE}${VERSIONS_DIR}/${version}/`,
      missingPagePath: `/${MISSING_PAGE_DIR}/`,
      routesCount: discovered.length,
      routes: discovered,
    },
  };
}

export async function discoverReleaseRoutes(releaseDir, options = {}) {
  assertNoBaseOverride(options);
  return (await inspectRelease(releaseDir, options.version)).routesManifest;
}

async function collectIncomingReleases({ releases, releasesDir }) {
  const result = new Map();
  if (releasesDir !== undefined && releasesDir !== null) {
    await assertRealDir(releasesDir, "releasesDir");
    for (const e of (await fs.readdir(releasesDir, { withFileTypes: true })).sort((a, b) => cmp(a.name, b.name))) {
      if (e.isSymbolicLink() || !e.isDirectory()) throw new Error(`Invalid entry in releasesDir (expected version directory): ${e.name}`);
      assertValidVersion(e.name, "releasesDir entry");
      result.set(e.name, assertWithinDir(releasesDir, path.join(releasesDir, e.name), "releasesDir"));
    }
  }
  if (releases !== undefined && releases !== null) {
    const pairs = Array.isArray(releases)
      ? releases.map((i) => {
          if (!i || typeof i !== "object") throw new Error("Invalid release specification entry");
          return [i.version, i.dir];
        })
      : releases instanceof Map
        ? [...releases.entries()]
        : typeof releases === "object"
          ? Object.entries(releases)
          : null;
    if (!pairs) throw new Error("Invalid releases option: expected object, Map, or array");
    for (const [ver, dir] of pairs) {
      assertValidVersion(ver, "releases key");
      if (typeof dir !== "string" || !dir.trim()) throw new Error(`Invalid release directory for ${ver}: ${JSON.stringify(dir)}`);
      if (result.has(ver)) throw new Error(`Duplicate release version: ${ver}`);
      result.set(ver, path.resolve(dir));
    }
  }
  return result;
}

async function readStoreMarker(storeDir) {
  const markerPath = path.join(storeDir, STORE_MARKER_FILE);
  if (!(await statOrNull(markerPath))) return null;
  await assertRegularFile(markerPath, STORE_MARKER_FILE);
  const raw = JSON.parse(await fs.readFile(markerPath, "utf8"));
  if (
    !raw || typeof raw !== "object" || raw.schemaVersion !== 1 || raw.base !== SITE_BASE ||
    !Number.isInteger(raw.nextSeq) || raw.nextSeq < 1 ||
    !raw.releases || typeof raw.releases !== "object" || Array.isArray(raw.releases) ||
    !raw.generations || typeof raw.generations !== "object" || Array.isArray(raw.generations)
  ) {
    throw new Error(`Corrupted ${STORE_MARKER_FILE} in ${storeDir}`);
  }
  for (const [ver, info] of Object.entries(raw.releases)) {
    if (!isValidVersion(ver) || !info || typeof info.digest !== "string" || !SHA256_HEX_RE.test(info.digest)) {
      throw new Error(`Corrupted release record ${JSON.stringify(ver)} in ${STORE_MARKER_FILE}`);
    }
  }
  for (const [gen, info] of Object.entries(raw.generations)) {
    const gm = GENERATION_NAME_RE.exec(gen);
    if (!gm || !isValidVersion(gm[2]) || !info || typeof info.digest !== "string" || !SHA256_HEX_RE.test(info.digest)) {
      throw new Error(`Corrupted generation record ${JSON.stringify(gen)} in ${STORE_MARKER_FILE}`);
    }
  }
  return raw;
}

async function readCurrentLinkTarget(storeDir) {
  const currentPath = path.join(storeDir, CURRENT_LINK);
  const st = await statOrNull(currentPath);
  if (!st || !st.isSymbolicLink()) throw new Error(`Invalid ${CURRENT_LINK} in ${storeDir}: expected a relative symlink`);
  const target = await fs.readlink(currentPath);
  const match = !path.isAbsolute(target) && !target.includes("\\") ? /^generations\/(gen-\d{6}-[^/]+)$/.exec(target) : null;
  const gm = match ? GENERATION_NAME_RE.exec(match[1]) : null;
  if (!match || !gm || !isValidVersion(gm[2])) {
    throw new Error(`Invalid ${CURRENT_LINK} symlink target in ${storeDir}: ${JSON.stringify(target)}`);
  }
  const genDir = assertWithinDir(path.join(storeDir, GENERATIONS_DIR), path.join(storeDir, GENERATIONS_DIR, match[1]), GENERATIONS_DIR);
  await assertRealDir(genDir, `active generation ${match[1]}`);
  return { genName: match[1], genDir, version: gm[2], target };
}

async function resolveCurrentLink(storeDir, marker) {
  const active = await readCurrentLinkTarget(storeDir);
  if (!Object.hasOwn(marker.generations, active.genName)) {
    throw new Error(`Invalid ${CURRENT_LINK} symlink target in ${storeDir}: ${JSON.stringify(active.target)}`);
  }
  return { genName: active.genName, genDir: active.genDir, version: active.version };
}

async function readManifestFileStrict(dirPath) {
  const manifestPath = path.join(dirPath, VERSIONS_MANIFEST_FILE);
  await assertRegularFile(manifestPath, VERSIONS_MANIFEST_FILE);
  const raw = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  if (!raw || typeof raw !== "object" || raw.schemaVersion !== 1 || raw.base !== SITE_BASE || !Array.isArray(raw.versions)) {
    throw new Error(`Invalid ${VERSIONS_MANIFEST_FILE} in ${dirPath}`);
  }
  assertValidVersion(raw.current, "versions.json current");
  return raw;
}

async function readStoreVersionsManifest(storeDir) {
  // Resolve `current` BEFORE reading the append-only marker: commits always update
  // the marker before atomically flipping `current`, so any generation observed via
  // `current` is guaranteed to be registered in a marker read afterward.
  const active = await readCurrentLinkTarget(storeDir);
  const marker = await readStoreMarker(storeDir);
  if (!marker || !Object.hasOwn(marker.generations, active.genName)) {
    throw new Error(`Invalid ${CURRENT_LINK} symlink target in ${storeDir}: ${JSON.stringify(active.target)}`);
  }
  return readManifestFileStrict(active.genDir);
}

export async function readVersionsManifest(targetDir) {
  const resolved = path.resolve(targetDir);
  const st = await statOrNull(resolved);
  if (!st) throw new Error(`Directory does not exist: ${resolved}`);
  if (st.isSymbolicLink()) {
    const parent = path.dirname(resolved);
    if (path.basename(resolved) === CURRENT_LINK && (await statOrNull(path.join(parent, STORE_MARKER_FILE)))) {
      return readStoreVersionsManifest(parent);
    }
    throw new Error(`Refusing to follow symlink directory: ${resolved}`);
  }
  if (!st.isDirectory()) throw new Error(`Expected directory: ${resolved}`);
  if (await statOrNull(path.join(resolved, STORE_MARKER_FILE))) {
    return readStoreVersionsManifest(resolved);
  }
  return readManifestFileStrict(resolved);
}

async function readPendingCommit(storeDir) {
  const pendingPath = path.join(storeDir, PENDING_COMMIT_FILE);
  if (!(await statOrNull(pendingPath))) return null;
  await assertRegularFile(pendingPath, PENDING_COMMIT_FILE);
  const raw = JSON.parse(await fs.readFile(pendingPath, "utf8"));
  if (
    !raw ||
    typeof raw !== "object" ||
    raw.schemaVersion !== 1 ||
    !Array.isArray(raw.releases) ||
    !Array.isArray(raw.generations) ||
    raw.releases.some((v) => !isValidVersion(v)) ||
    raw.generations.some((g) => {
      const m = typeof g === "string" ? GENERATION_NAME_RE.exec(g) : null;
      return !m || !isValidVersion(m[2]);
    })
  ) {
    throw new Error(`Corrupted ${PENDING_COMMIT_FILE} in ${storeDir}`);
  }
  return raw;
}

async function cleanAbandonedInitStages(storeDir) {
  const parentDir = path.dirname(storeDir);
  const storeName = path.basename(storeDir);
  const prefix = `.${storeName}.init-`;
  const parentStat = await statOrNull(parentDir);
  if (!parentStat || parentStat.isSymbolicLink() || !parentStat.isDirectory()) return;

  for (const e of await fs.readdir(parentDir, { withFileTypes: true })) {
    if (!e.name.startsWith(prefix) || e.isSymbolicLink() || !e.isDirectory()) continue;
    const stageDir = path.join(parentDir, e.name);
    const ownerPath = path.join(stageDir, INIT_STAGE_OWNER_FILE);
    const ownerStat = await statOrNull(ownerPath);
    if (!ownerStat || ownerStat.isSymbolicLink() || !ownerStat.isFile()) continue;
    let raw;
    try {
      raw = JSON.parse(await fs.readFile(ownerPath, "utf8"));
    } catch {
      continue;
    }
    if (raw && typeof raw === "object" && raw.schemaVersion === 1 && raw.kind === "init-stage" && raw.storeName === storeName) {
      await fs.rm(stageDir, { recursive: true, force: true });
    }
  }
}

async function inspectStore(storeDir, { requireManaged = false, pruneUncommitted = false, allowUncommitted = false } = {}) {
  const dirStat = await statOrNull(storeDir);
  if (!dirStat) {
    if (requireManaged) throw new Error(`Versioned site store does not exist: ${storeDir}`);
    return { exists: false, isManaged: false, marker: null, releases: new Map(), active: null };
  }
  if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) throw new Error(`Invalid store directory (must be a non-symlink directory): ${storeDir}`);
  const rootEntries = await fs.readdir(storeDir, { withFileTypes: true });
  if (!rootEntries.length) {
    if (requireManaged) throw new Error(`Versioned site store is empty and missing ${STORE_MARKER_FILE}: ${storeDir}`);
    return { exists: true, isManaged: false, marker: null, releases: new Map(), active: null };
  }
  const marker = await readStoreMarker(storeDir);
  if (!marker) throw new Error(`Refusing to modify non-empty unmanaged directory ${storeDir}: missing ${STORE_MARKER_FILE}`);

  const allowedRoot = new Set([STORE_MARKER_FILE, PENDING_COMMIT_FILE, INIT_STAGE_OWNER_FILE, RELEASES_DIR, GENERATIONS_DIR, CURRENT_LINK, STAGING_DIR]);
  let hasInitOwnerResidue = false;
  for (const e of rootEntries) {
    if (!allowedRoot.has(e.name)) throw new Error(`Refusing to modify store with unmanaged entry ${JSON.stringify(e.name)} in ${storeDir}`);
    if (e.name === STAGING_DIR && (e.isSymbolicLink() || !e.isDirectory())) throw new Error(`Invalid ${STAGING_DIR} in ${storeDir}`);
    if (e.name === INIT_STAGE_OWNER_FILE) {
      if (e.isSymbolicLink() || !e.isFile()) throw new Error(`Invalid ${INIT_STAGE_OWNER_FILE} in ${storeDir}`);
      hasInitOwnerResidue = true;
    }
  }
  if (pruneUncommitted && hasInitOwnerResidue) {
    await fs.unlink(path.join(storeDir, INIT_STAGE_OWNER_FILE)).catch((err) => {
      if (!err || typeof err !== "object" || !("code" in err) || err.code !== "ENOENT") throw err;
    });
  }

  const pending = await readPendingCommit(storeDir);
  const ownedPendingReleases = new Set(pending?.releases ?? []);
  const ownedPendingGenerations = new Set(pending?.generations ?? []);

  const [releasesRoot, generationsRoot] = [path.join(storeDir, RELEASES_DIR), path.join(storeDir, GENERATIONS_DIR)];
  await assertRealDir(releasesRoot, `${RELEASES_DIR}/`);
  await assertRealDir(generationsRoot, `${GENERATIONS_DIR}/`);
  const active = await resolveCurrentLink(storeDir, marker);

  const releases = new Map();
  for (const e of await fs.readdir(releasesRoot, { withFileTypes: true })) {
    if (e.isSymbolicLink() || !e.isDirectory()) {
      throw new Error(`Unmanaged or invalid entry ${JSON.stringify(e.name)} in ${releasesRoot}`);
    }
    const relDir = assertWithinDir(releasesRoot, path.join(releasesRoot, e.name), releasesRoot);
    if (Object.hasOwn(marker.releases, e.name)) {
      const { digest, routesManifest } = await inspectRelease(relDir, e.name);
      if (digest !== marker.releases[e.name].digest) throw new Error(`Integrity check failed for stored release ${e.name} (unexpected modification or unmanaged file)`);
      releases.set(e.name, { dir: relDir, digest, routesManifest });
      continue;
    }
    if ((pruneUncommitted || allowUncommitted) && ownedPendingReleases.has(e.name)) {
      if (pruneUncommitted) await fs.rm(relDir, { recursive: true, force: true });
      continue;
    }
    throw new Error(`Unmanaged or invalid entry ${JSON.stringify(e.name)} in ${releasesRoot}`);
  }
  if (releases.size !== Object.keys(marker.releases).length) throw new Error(`Missing registered release directories in ${releasesRoot}`);

  let committedGenCount = 0;
  for (const e of await fs.readdir(generationsRoot, { withFileTypes: true })) {
    if (e.isSymbolicLink() || !e.isDirectory()) {
      throw new Error(`Unmanaged or invalid entry ${JSON.stringify(e.name)} in ${generationsRoot}`);
    }
    const genDir = assertWithinDir(generationsRoot, path.join(generationsRoot, e.name), generationsRoot);
    if (Object.hasOwn(marker.generations, e.name)) {
      await readManifestFileStrict(genDir);
      if ((await computeTreeDigest(genDir)) !== marker.generations[e.name].digest) {
        throw new Error(`Integrity check failed for generation ${e.name} (unexpected modification or unmanaged file)`);
      }
      committedGenCount += 1;
      continue;
    }
    if ((pruneUncommitted || allowUncommitted) && ownedPendingGenerations.has(e.name) && e.name !== active.genName) {
      if (pruneUncommitted) await fs.rm(genDir, { recursive: true, force: true });
      continue;
    }
    throw new Error(`Unmanaged or invalid entry ${JSON.stringify(e.name)} in ${generationsRoot}`);
  }
  if (committedGenCount !== Object.keys(marker.generations).length) throw new Error(`Missing registered generation directories in ${generationsRoot}`);

  if (pruneUncommitted && pending !== null) {
    await fs.unlink(path.join(storeDir, PENDING_COMMIT_FILE)).catch((err) => {
      if (!err || typeof err !== "object" || !("code" in err) || err.code !== "ENOENT") throw err;
    });
  }

  return { exists: true, isManaged: true, marker, releases, active };
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return true;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    if (err && typeof err === "object" && "code" in err) {
      if (err.code === "ESRCH") return false;
      if (err.code === "EPERM") return true;
    }
    return true;
  }
}

async function tryRecoverDeadLock(lockDir) {
  const st = await statOrNull(lockDir);
  if (!st) return true;
  if (st.isSymbolicLink()) throw new Error(`Refusing to use symlink lock: ${lockDir}`);
  if (!st.isDirectory()) throw new Error(`Invalid lock entry (expected directory): ${lockDir}`);

  let entries;
  try {
    entries = await fs.readdir(lockDir, { withFileTypes: true });
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "ENOENT") return true;
    throw err;
  }
  if (!entries.length) return true;
  if (entries.length !== 1) return false;

  const entry = entries[0];
  const m = LOCK_OWNER_FILE_RE.exec(entry.name);
  if (!m || entry.isSymbolicLink() || !entry.isFile()) return false;

  const ownerPath = path.join(lockDir, entry.name);
  let raw;
  try {
    raw = JSON.parse(await fs.readFile(ownerPath, "utf8"));
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "ENOENT") return true;
    return false;
  }
  if (!raw || typeof raw !== "object" || !Number.isInteger(raw.pid) || raw.pid <= 0 || raw.token !== m[1]) {
    return false;
  }
  if (isPidAlive(raw.pid)) return false;

  // Dead PID confirmed: unlink only that dead owner's exact file and call non-recursive rmdir.
  await fs.unlink(ownerPath).catch((err) => {
    if (!err || typeof err !== "object" || !("code" in err) || err.code !== "ENOENT") throw err;
  });
  await fs.rmdir(lockDir).catch((err) => {
    if (!err || typeof err !== "object" || !("code" in err) || (err.code !== "ENOENT" && err.code !== "ENOTEMPTY" && err.code !== "EEXIST")) {
      throw err;
    }
  });
  return true;
}

async function withInProcessStoreQueue(storeDir, fn) {
  const prev = inProcessStoreLocks.get(storeDir) ?? Promise.resolve();
  let release;
  const tail = prev.then(() => new Promise((r) => { release = r; }));
  inProcessStoreLocks.set(storeDir, tail);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (inProcessStoreLocks.get(storeDir) === tail) inProcessStoreLocks.delete(storeDir);
  }
}

async function withFileStoreLock(storeDir, fn, { lockTimeoutMs = LOCK_TIMEOUT_MS } = {}) {
  const parentDir = path.dirname(storeDir);
  const lockDir = path.join(parentDir, `.${path.basename(storeDir)}.site-versions.lock`);
  const token = randHex(12);
  const ownerFileName = `owner-${token}.json`;
  const deadline = Date.now() + lockTimeoutMs;
  let stageDir = null;
  let acquired = false;

  try {
    stageDir = await fs.mkdtemp(path.join(parentDir, `.${path.basename(storeDir)}.lock-stage-`));
    await fs.chmod(stageDir, DIR_MODE);
    await writeFile644(
      path.join(stageDir, ownerFileName),
      JSON.stringify({ schemaVersion: 1, pid: process.pid, token }),
      "utf8",
    );

    while (!acquired) {
      try {
        await fs.rename(stageDir, lockDir);
        acquired = true;
        break;
      } catch (err) {
        const code = err && typeof err === "object" && "code" in err ? err.code : null;
        const st = await statOrNull(lockDir);
        if (st && st.isSymbolicLink()) throw new Error(`Refusing to use symlink lock: ${lockDir}`);
        if (st && !st.isDirectory()) throw new Error(`Invalid lock entry (expected directory): ${lockDir}`);
        if (code !== "ENOTEMPTY" && code !== "EEXIST") throw err;

        const recovered = await tryRecoverDeadLock(lockDir);
        if (Date.now() >= deadline) throw new Error(`Timed out waiting for publication lock on ${storeDir}`);
        if (!recovered) {
          const remaining = deadline - Date.now();
          if (remaining <= 0) throw new Error(`Timed out waiting for publication lock on ${storeDir}`);
          await sleep(Math.min(LOCK_RETRY_DELAY_MS, remaining));
          if (Date.now() >= deadline) throw new Error(`Timed out waiting for publication lock on ${storeDir}`);
        }
      }
    }

    return await fn();
  } finally {
    if (acquired) {
      await fs.unlink(path.join(lockDir, ownerFileName)).catch(() => {});
      await fs.rmdir(lockDir).catch(() => {});
    } else if (stageDir) {
      await fs.rm(stageDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}

async function buildGeneration({ genDir, releaseInfos, currentVersion, tokensCssBytes }) {
  const writeNotice = async (dir, version, routes, isCurrent) => {
    const noticeDir = path.join(dir, MISSING_PAGE_DIR);
    await mkdir755(noticeDir);
    await writeFile644(path.join(noticeDir, NOTICE_TOKENS_CSS_FILE), tokensCssBytes);
    await writeFile644(path.join(noticeDir, "index.html"), renderMissingPageHtml({ version, routes, isCurrent }), "utf8");
  };

  const cur = releaseInfos.get(currentVersion);
  await copyTree(cur.dir, genDir, { excludeTopLevel: EXCLUDE_GENERATED });
  await writeFile644(path.join(genDir, ROUTES_MANIFEST_FILE), `${JSON.stringify(cur.routesManifest, null, 2)}\n`, "utf8");
  await writeNotice(genDir, currentVersion, cur.routesManifest.routes, true);

  const versionsRoot = path.join(genDir, VERSIONS_DIR);
  await mkdir755(versionsRoot);
  const ordered = [...releaseInfos.keys()].sort(compareVersionsDesc);
  for (const version of ordered) {
    const info = releaseInfos.get(version);
    const archiveDir = assertWithinDir(versionsRoot, path.join(versionsRoot, version), versionsRoot);
    await copyTree(info.dir, archiveDir, { excludeTopLevel: EXCLUDE_GENERATED, rewriteVersionBase: `${SITE_BASE}${VERSIONS_DIR}/${version}/` });
    await writeFile644(path.join(archiveDir, ROUTES_MANIFEST_FILE), `${JSON.stringify(info.routesManifest, null, 2)}\n`, "utf8");
    await writeNotice(archiveDir, version, info.routesManifest.routes, false);
  }

  const manifest = {
    schemaVersion: 1,
    current: currentVersion,
    base: SITE_BASE,
    versions: ordered.map((v) => ({
      version: v,
      path: `${SITE_BASE}${VERSIONS_DIR}/${v}/`,
      url: `${SITE_ORIGIN}${SITE_BASE}${VERSIONS_DIR}/${v}/`,
      routesCount: releaseInfos.get(v).routesManifest.routesCount,
      isCurrent: v === currentVersion,
    })),
  };
  await writeFile644(path.join(genDir, VERSIONS_MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  return { manifest, digest: await computeTreeDigest(genDir) };
}

function resolveStoreDirOption(options) {
  const { outDir, storeDir } = options ?? {};
  if (outDir !== undefined && storeDir !== undefined && path.resolve(outDir) !== path.resolve(storeDir)) {
    throw new Error("Conflicting outDir and storeDir options");
  }
  const dir = storeDir ?? outDir;
  if (typeof dir !== "string" || !dir.trim()) throw new Error(`Invalid outDir: ${JSON.stringify(dir)}`);
  const resolved = path.resolve(dir);
  if (resolved === path.dirname(resolved)) throw new Error(`Invalid outDir (refusing filesystem root): ${resolved}`);
  return resolved;
}

async function validateExportDirOption(exportDir, storeDir, otherDirs = []) {
  if (typeof exportDir !== "string" || !exportDir.trim()) throw new Error(`Invalid exportDir: ${JSON.stringify(exportDir)}`);
  const resolvedExport = path.resolve(exportDir);
  if (resolvedExport === path.dirname(resolvedExport)) throw new Error(`Invalid exportDir (refusing filesystem root): ${resolvedExport}`);
  await assertDirectoriesDisjoint(storeDir, resolvedExport, "outDir", "exportDir");
  for (const [label, dir] of otherDirs) {
    await assertDirectoriesDisjoint(dir, resolvedExport, label, "exportDir");
  }
  return resolvedExport;
}

async function inspectExportTarget(resolvedExport, storeDir) {
  await assertDirectoriesDisjoint(storeDir, resolvedExport, "outDir", "exportDir");
  const exportStat = await statOrNull(resolvedExport);
  let removeEmptyDir = false;
  if (exportStat) {
    if (exportStat.isSymbolicLink() || !exportStat.isDirectory()) {
      throw new Error(`Refusing to export into non-directory or symlink: ${resolvedExport}`);
    }
    if ((await fs.readdir(resolvedExport)).length > 0) {
      throw new Error(`Refusing to export into non-empty directory: ${resolvedExport}`);
    }
    removeEmptyDir = true;
  }
  return { removeEmptyDir, parentDir: path.dirname(resolvedExport) };
}

async function stageExportTree(sourceGenDir, resolvedExport, storeDir) {
  const { removeEmptyDir, parentDir } = await inspectExportTarget(resolvedExport, storeDir);
  if (!(await statOrNull(parentDir))) await mkdir755(parentDir);
  const tempDir = await fs.mkdtemp(path.join(parentDir, `.${path.basename(resolvedExport)}.export-`));
  try {
    await copyTree(sourceGenDir, tempDir);
    const manifest = await readManifestFileStrict(tempDir);
    return { tempDir, removeEmptyDir, manifest };
  } catch (err) {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    throw err;
  }
}

async function publishGeneration({ storeDir, existing, incomingPaths, currentVersion, tokensCssBytes }) {
  const nextSeq = existing.isManaged ? existing.marker.nextSeq : 1;
  const genName = `gen-${String(nextSeq).padStart(6, "0")}-${currentVersion}`;
  // Both absent storeDir and existing empty storeDir initialize atomically via a sibling init stage.
  const isFresh = !existing.isManaged;
  const workRoot = isFresh
    ? await fs.mkdtemp(path.join(path.dirname(storeDir), `.${path.basename(storeDir)}.init-`))
    : path.join(storeDir, STAGING_DIR);
  let committed = false;

  try {
    if (isFresh) {
      await fs.chmod(workRoot, DIR_MODE);
      await writeFile644(
        path.join(workRoot, INIT_STAGE_OWNER_FILE),
        `${JSON.stringify({ schemaVersion: 1, kind: "init-stage", storeName: path.basename(storeDir) }, null, 2)}\n`,
        "utf8",
      );
    } else {
      await fs.chmod(storeDir, DIR_MODE);
      await fs.rm(workRoot, { recursive: true, force: true });
      await mkdir755(workRoot);
    }

    const releasesRoot = path.join(isFresh ? workRoot : storeDir, RELEASES_DIR);
    const generationsRoot = path.join(isFresh ? workRoot : storeDir, GENERATIONS_DIR);
    if (isFresh) {
      await mkdir755(releasesRoot);
      await mkdir755(generationsRoot);
    }

    // Stage incoming releases into workRoot FIRST, then validate, digest, and build
    // route manifests strictly from the staged snapshot so concurrent source mutations
    // cannot corrupt stored release digests or bypass mount/route checks.
    const releaseInfos = new Map(existing.releases);
    const stagedReleases = [];
    for (const [ver, srcDir] of incomingPaths.entries()) {
      const destDir = isFresh
        ? assertWithinDir(releasesRoot, path.join(releasesRoot, ver), releasesRoot)
        : path.join(workRoot, `release-${ver}-${randHex()}`);
      await copyTree(srcDir, destDir);
      const { digest, routesManifest } = await inspectRelease(destDir, ver);
      if (existing.releases.has(ver)) {
        if (existing.releases.get(ver).digest !== digest) {
          throw new Error(`Cannot overwrite already-published version ${JSON.stringify(ver)}: releases under ${RELEASES_DIR}/ are immutable`);
        }
        await fs.rm(destDir, { recursive: true, force: true });
        continue;
      }
      stagedReleases.push({ ver, stagedDir: destDir, digest });
      releaseInfos.set(ver, { dir: destDir, digest, routesManifest });
    }

    const stagedGenDir = isFresh
      ? assertWithinDir(generationsRoot, path.join(generationsRoot, genName), generationsRoot)
      : path.join(workRoot, `${genName}-${randHex()}`);
    const { manifest, digest: genDigest } = await buildGeneration({ genDir: stagedGenDir, releaseInfos, currentVersion, tokensCssBytes });

    const markerReleases = existing.isManaged ? { ...existing.marker.releases } : {};
    for (const item of stagedReleases) markerReleases[item.ver] = { digest: item.digest };
    const markerGenerations = existing.isManaged ? { ...existing.marker.generations } : {};
    markerGenerations[genName] = { version: currentVersion, digest: genDigest };
    const markerJson = `${JSON.stringify({ schemaVersion: 1, base: SITE_BASE, nextSeq: nextSeq + 1, releases: markerReleases, generations: markerGenerations }, null, 2)}\n`;

    if (isFresh) {
      await writeFile644(path.join(workRoot, STORE_MARKER_FILE), markerJson, "utf8");
      await fs.symlink(`${GENERATIONS_DIR}/${genName}`, path.join(workRoot, CURRENT_LINK));
      // Atomically create storeDir (if absent) or replace empty storeDir (POSIX rename over empty dir).
      await fs.rename(workRoot, storeDir);
      committed = true;
      await fs.unlink(path.join(storeDir, INIT_STAGE_OWNER_FILE)).catch((err) => {
        if (!err || typeof err !== "object" || !("code" in err) || err.code !== "ENOENT") throw err;
      });
    } else {
      await mkdir755(releasesRoot);
      await mkdir755(generationsRoot);
      // Record publisher ownership BEFORE moving staged releases/generation into the store
      // so interrupted-commit recovery prunes only publisher-owned entries and preserves untracked dirs.
      const pendingJson = `${JSON.stringify(
        {
          schemaVersion: 1,
          releases: stagedReleases.map((item) => item.ver),
          generations: [genName],
        },
        null,
        2,
      )}\n`;
      const tmpPending = path.join(workRoot, `pending-${randHex()}.json`);
      await writeFile644(tmpPending, pendingJson, "utf8");
      await fs.rename(tmpPending, path.join(storeDir, PENDING_COMMIT_FILE));

      for (const item of stagedReleases) await fs.rename(item.stagedDir, assertWithinDir(releasesRoot, path.join(releasesRoot, item.ver), releasesRoot));
      await fs.rename(stagedGenDir, assertWithinDir(generationsRoot, path.join(generationsRoot, genName), generationsRoot));
      const tmpMarker = path.join(workRoot, `store-${randHex()}.json`);
      await writeFile644(tmpMarker, markerJson, "utf8");
      await fs.rename(tmpMarker, path.join(storeDir, STORE_MARKER_FILE));
      const tmpLink = path.join(workRoot, `current-${randHex()}`);
      await fs.symlink(`${GENERATIONS_DIR}/${genName}`, tmpLink);
      await fs.rename(tmpLink, path.join(storeDir, CURRENT_LINK));
      committed = true;
      await fs.unlink(path.join(storeDir, PENDING_COMMIT_FILE)).catch((err) => {
        if (!err || typeof err !== "object" || !("code" in err) || err.code !== "ENOENT") throw err;
      });
    }

    return manifest;
  } finally {
    if (!isFresh || !committed) await fs.rm(workRoot, { recursive: true, force: true }).catch(() => {});
  }
}

export async function assembleVersionedSite(options) {
  assertNoBaseOverride(options);
  const { releases = null, releasesDir = null, currentVersion, tokensCssPath = TOKENS_CSS_SOURCE_PATH, exportDir = null } = options ?? {};
  if (options && Object.hasOwn(options, "overwriteExisting") && options.overwriteExisting !== undefined) {
    throw new Error("overwriteExisting is not supported: published releases are immutable");
  }
  if (exportDir !== null && exportDir !== undefined) {
    throw new Error("exportDir is not supported on assembleVersionedSite; call exportVersionedSite separately");
  }
  const lockTimeoutMs = resolveLockTimeoutMs(options);
  const storeDir = resolveStoreDirOption(options);
  assertValidVersion(currentVersion, "currentVersion");

  return withInProcessStoreQueue(storeDir, async () => {
    if (releasesDir !== null && releasesDir !== undefined) await assertDirectoriesDisjoint(releasesDir, storeDir, "releasesDir", "outDir");
    const incomingPaths = await collectIncomingReleases({ releases, releasesDir });
    for (const [ver, relDir] of incomingPaths.entries()) {
      await assertDirectoriesDisjoint(relDir, storeDir, `release ${ver}`, "outDir");
      await assertRealDir(relDir, `release directory for ${ver}`);
    }

    await assertRegularFile(tokensCssPath, "notice tokens stylesheet");
    const tokensCssBytes = await fs.readFile(tokensCssPath);
    const parentDir = path.dirname(storeDir);
    if (!(await statOrNull(parentDir))) {
      if (!incomingPaths.size) throw new Error("No releases found to assemble");
      if (!incomingPaths.has(currentVersion)) {
        throw new Error(`Unknown current version ${JSON.stringify(currentVersion)}; available: ${[...incomingPaths.keys()].sort(compareVersionsDesc).join(", ")}`);
      }
      await mkdir755(parentDir);
    }

    return withFileStoreLock(
      storeDir,
      async () => {
        await cleanAbandonedInitStages(storeDir);
        const existing = await inspectStore(storeDir, { requireManaged: false, pruneUncommitted: true });
        if (!incomingPaths.size && !existing.releases.size) throw new Error("No releases found to assemble");
        const allVersions = new Set([...existing.releases.keys(), ...incomingPaths.keys()]);
        if (!allVersions.has(currentVersion)) {
          throw new Error(`Unknown current version ${JSON.stringify(currentVersion)}; available: ${[...allVersions].sort(compareVersionsDesc).join(", ")}`);
        }
        return publishGeneration({ storeDir, existing, incomingPaths, currentVersion, tokensCssBytes });
      },
      { lockTimeoutMs },
    );
  });
}

export async function switchCurrentVersion(options) {
  assertNoBaseOverride(options);
  const { targetVersion, tokensCssPath = TOKENS_CSS_SOURCE_PATH, exportDir = null } = options ?? {};
  if (exportDir !== null && exportDir !== undefined) {
    throw new Error("exportDir is not supported on switchCurrentVersion; call exportVersionedSite separately");
  }
  const lockTimeoutMs = resolveLockTimeoutMs(options);
  const storeDir = resolveStoreDirOption(options);
  assertValidVersion(targetVersion, "targetVersion");

  return withInProcessStoreQueue(storeDir, async () => {
    await assertRealDir(storeDir, "versioned site store");
    await assertRegularFile(tokensCssPath, "notice tokens stylesheet");
    const tokensCssBytes = await fs.readFile(tokensCssPath);

    return withFileStoreLock(
      storeDir,
      async () => {
        await cleanAbandonedInitStages(storeDir);
        const existing = await inspectStore(storeDir, { requireManaged: true, pruneUncommitted: true });
        if (!existing.releases.has(targetVersion)) {
          throw new Error(`Unknown target version ${JSON.stringify(targetVersion)}; available: ${[...existing.releases.keys()].sort(compareVersionsDesc).join(", ") || "none"}`);
        }
        return publishGeneration({ storeDir, existing, incomingPaths: new Map(), currentVersion: targetVersion, tokensCssBytes });
      },
      { lockTimeoutMs },
    );
  });
}

export async function exportVersionedSite(options) {
  assertNoBaseOverride(options);
  const { exportDir } = options ?? {};
  const lockTimeoutMs = resolveLockTimeoutMs(options);
  const storeDir = resolveStoreDirOption(options);

  return withInProcessStoreQueue(storeDir, async () => {
    const resolvedExport = await validateExportDirOption(exportDir, storeDir);
    await assertRealDir(storeDir, "versioned site store");

    return withFileStoreLock(
      storeDir,
      async () => {
        const existing = await inspectStore(storeDir, { requireManaged: true, allowUncommitted: true });
        const staged = await stageExportTree(existing.active.genDir, resolvedExport, storeDir);
        let committed = false;
        try {
          if (staged.removeEmptyDir) await fs.rmdir(resolvedExport);
          await fs.rename(staged.tempDir, resolvedExport);
          committed = true;
          return staged.manifest;
        } finally {
          if (!committed) await fs.rm(staged.tempDir, { recursive: true, force: true }).catch(() => {});
        }
      },
      { lockTimeoutMs },
    );
  });
}
