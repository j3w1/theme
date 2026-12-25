/* Browser-safe legacy hash translation for 4.x reference-hub anchors and
   v1.38 renamed section aliases. Imports only scripts/lib/anchors.mjs and
   gallery.mjs (no Node built-ins) so VitePress can bundle it directly into Layout.vue while Node
   tests and build-time redirect generation reuse the exact same tables. */

import { anchorFor, SITE_COMPONENT_SECTIONS } from "../../scripts/lib/anchors.mjs";
import { GALLERY_PATHS } from "./gallery.mjs";

const COMPONENT_SECTION_SET = new Set(SITE_COMPONENT_SECTIONS);

/**
 * @typedef {{
 *   base?: string,
 *   components?: ReadonlyArray<string>,
 *   legacyComponents?: Readonly<Record<string, string>>,
 * }} RouteIndex
 *
 * @typedef {{
 *   path: string,
 *   fullPath: string,
 *   hash: string,
 *   search: string,
 *   url: string,
 *   samePage: boolean,
 *   targetId: string,
 * }} ResolvedLegacyHash
 */

export const LEGACY_COMPONENT_ALIASES = Object.freeze({
  scrollbar: "j3scrollarea",
});

export const COMPONENT_SECTION_ALIASES = Object.freeze({
  "keyboard-and-accessibility": anchorFor.componentSection("accessibility"),
  keyboard: anchorFor.componentSection("accessibility"),
  "do-and-dont": anchorFor.componentSection("usage"),
  purpose: anchorFor.componentSection("usage"),
  anatomy: anchorFor.componentSection("usage"),
  "non-examples": anchorFor.componentSection("usage"),
  portability: anchorFor.componentSection("usage"),
  "public-api": anchorFor.componentSection("api"),
  props: anchorFor.componentSection("api"),
});

export const PAGE_SECTION_ALIASES = Object.freeze({
  "/": Object.freeze({
    start: anchorFor.siteSection("start-here"),
  }),
  "/changelog/": Object.freeze({
    releases: anchorFor.siteSection("v5-0-0"),
  }),
  "/playground/": Object.freeze({
    "interactive-playground": anchorFor.siteSection("component"),
  }),
  "/app-themes/": Object.freeze({
    "supported-apps": anchorFor.siteSection("all-apps"),
  }),
  "/introduction/": Object.freeze({
    "principles-at-a-glance": anchorFor.siteSection("principles"),
  }),
  "/principles/": Object.freeze({
    "design-principles": anchorFor.siteSection("black-first"),
  }),
  "/install/": Object.freeze({
    "add-the-package": anchorFor.siteSection("install-the-package"),
    "without-vue": anchorFor.siteSection("install-the-package"),
    styles: anchorFor.siteSection("import-the-styles-once"),
    "import-styles": anchorFor.siteSection("import-the-styles-once"),
  }),
  "/use-in-vue/": Object.freeze({
    "provider-setup": anchorFor.siteSection("provide-inject"),
    "using-components": anchorFor.siteSection("connect-a-field"),
  }),
  "/use-with-agents/": Object.freeze({
    "agent-prompt": anchorFor.siteSection("prompt"),
    "machine-readable-files": anchorFor.siteSection("agent-files"),
  }),
  "/build-docs/": Object.freeze({
    templates: anchorFor.siteSection("getting-started"),
  }),
  "/type/": Object.freeze({
    scale: anchorFor.siteSection("reading"),
    "type-scale": anchorFor.siteSection("reading"),
    numbers: anchorFor.siteSection("values"),
    numerals: anchorFor.siteSection("values"),
    "tabular-numerals": anchorFor.siteSection("values"),
    fonts: anchorFor.siteSection("families"),
  }),
  "/colour/": Object.freeze({
    "status-colours": anchorFor.siteSection("statuses"),
  }),
  "/spacing-and-density/": Object.freeze({
    scale: anchorFor.siteSection("spacing-steps"),
  }),
  "/motion/": Object.freeze({
    durations: anchorFor.siteSection("tokens"),
  }),
  "/components/": Object.freeze({
    tools: anchorFor.siteCategory("Developer tools"),
    "editors-and-tools": anchorFor.siteCategory("Developer tools"),
    data: anchorFor.siteCategory("Data display"),
    "data-display": anchorFor.siteCategory("Data display"),
    "cat-data": anchorFor.siteCategory("Data display"),
    "cat-media": anchorFor.siteCategory("Documents and media"),
    media: anchorFor.siteCategory("Documents and media"),
    actions: anchorFor.siteCategory("Actions"),
    forms: anchorFor.siteCategory("Forms"),
    navigation: anchorFor.siteCategory("Navigation"),
    charts: anchorFor.siteCategory("Charts"),
    feedback: anchorFor.siteCategory("Feedback"),
    overlays: anchorFor.siteCategory("Overlays"),
    chat: anchorFor.siteCategory("Messaging"),
    "vue-utilities": anchorFor.siteCategory("Layout"),
    "cat-text": anchorFor.siteCategory("Text and content"),
    "cat-docs": anchorFor.siteCategory("Docs kit"),
    "cat-dev": anchorFor.siteCategory("Developer tools"),
    "cat-developer": anchorFor.siteCategory("Developer tools"),
    "cat-files": anchorFor.siteCategory("Documents and media"),
  }),
  "/icons/": Object.freeze({
    "icon-set": anchorFor.siteSection("the-set"),
    "sizing-and-stroke": anchorFor.siteSection("sizes"),
  }),
  "/scrollbar/": Object.freeze({
    "indicator-behaviour": anchorFor.siteSection("frozen-states"),
    "scroll-memory": anchorFor.siteSection("state-table"),
  }),
  "/tokens/": Object.freeze({
    "token-groups": anchorFor.siteSection("all-tokens"),
  }),
  "/checklist/": Object.freeze({
    keyboard: anchorFor.siteSection("gates"),
    "visual-and-motion": anchorFor.siteSection("gates"),
  }),
  "/focus-and-selection/": Object.freeze({
    "focus-rings": anchorFor.siteSection("focus-ring"),
    "selection-rules": anchorFor.siteSection("selection"),
  }),
  "/contrast/": Object.freeze({
    "contrast-report": anchorFor.siteSection("pairs"),
    "contrast-targets": anchorFor.siteSection("exceptions"),
    "approved-exceptions": anchorFor.siteSection("exceptions"),
  }),
  "/forms/": Object.freeze({
    "validation-and-recovery": anchorFor.siteSection("field-layout"),
  }),
  "/tables-and-filters/": Object.freeze({
    "filtering-and-selection": anchorFor.siteSection("sorting-and-filtering"),
  }),
  "/chat/": Object.freeze({
    "conversation-flow": anchorFor.siteSection("messages"),
  }),
  "/dashboards/": Object.freeze({
    "panel-isolation": anchorFor.siteSection("trade"),
  }),
  "/finance-patterns/": Object.freeze({
    "finance-composition": anchorFor.siteSection("balance-and-privacy"),
  }),
  "/editor-colour-scheme/": Object.freeze({
    "syntax-roles": anchorFor.siteSection("tokens"),
  }),
  "/editor-syntax/": Object.freeze({
    "language-samples": anchorFor.siteSection("typescript"),
  }),
  "/editor-chrome/": Object.freeze({
    "chrome-layout": anchorFor.siteSection("chrome-sample"),
  }),
  "/editor-diff/": Object.freeze({
    "diff-markers": anchorFor.siteSection("side-by-side"),
  }),
  "/editor-terminal/": Object.freeze({
    "terminal-output": anchorFor.siteSection("session"),
  }),
  "/editor-exports/": Object.freeze({
    "role-mapping": anchorFor.siteSection("targets"),
  }),
});

export const HISTORICAL_TOC_TARGETS = Object.freeze({
  "for-agents": Object.freeze({ path: "/use-with-agents/", hash: `#${anchorFor.siteSection("prompt")}` }),
  "stress-and-non-examples": Object.freeze({ path: "/checklist/", hash: `#${anchorFor.siteSection("gates")}` }),
  references: Object.freeze({ path: "/introduction/", hash: `#${anchorFor.siteSection("principles")}` }),
  "contrast-report": Object.freeze({ path: "/contrast/", hash: `#${anchorFor.siteSection("pairs")}` }),
});

export const DOC_HUB_TARGETS = Object.freeze({
  identity: "/introduction/",
  foundations: "/colour/",
  accessibility: "/checklist/",
  decisions: "/changelog/",
  portability: "/app-themes/",
  "form-patterns": "/forms/",
  consume: "/use-with-agents/",
  "figma-bridge": "/tokens/",
});

export const DOC_DEFAULT_HASHES = Object.freeze({
  decisions: `#${anchorFor.siteSection("v5-0-0")}`,
  "figma-bridge": `#${anchorFor.siteSection("all-tokens")}`,
});

export const DOC_SECTION_TARGETS = Object.freeze({
  foundations: Object.freeze({
    surfaces: { path: "/colour/", hash: `#${anchorFor.siteSection("canvas-and-text")}` },
    "text-ladder": { path: "/colour/", hash: `#${anchorFor.siteSection("canvas-and-text")}` },
    borders: { path: "/colour/", hash: `#${anchorFor.siteSection("canvas-and-text")}` },
    "interaction-states": { path: "/focus-and-selection/", hash: `#${anchorFor.siteSection("focus-ring")}` },
    actions: { path: "/components/", hash: `#${anchorFor.siteCategory("Actions")}` },
    "status-diagnostics-and-diffs-d-001": { path: "/colour/", hash: `#${anchorFor.siteSection("statuses")}` },
    "code-and-terminal": { path: "/editor-colour-scheme/", hash: `#${anchorFor.siteSection("tokens")}` },
    type: { path: "/type/", hash: "" },
    typography: { path: "/type/", hash: "" },
    "type-scale": { path: "/type/", hash: `#${anchorFor.siteSection("reading")}` },
    "typography-semantics-d-033": { path: "/type/", hash: `#${anchorFor.siteSection("reading")}` },
    spacing: { path: "/spacing-and-density/", hash: "" },
    density: { path: "/spacing-and-density/", hash: "" },
    "spacing-and-density-d-009": { path: "/spacing-and-density/", hash: `#${anchorFor.siteSection("spacing-steps")}` },
    "elevation-and-layering": { path: "/spacing-and-density/", hash: `#${anchorFor.siteSection("shapes")}` },
    layout: { path: "/spacing-and-density/", hash: `#${anchorFor.siteSection("spacing-steps")}` },
    motion: { path: "/motion/", hash: "" },
    icons: { path: "/icons/", hash: "" },
    scrollbar: { path: "/scrollbar/", hash: "" },
    colour: { path: "/colour/", hash: "" },
    color: { path: "/colour/", hash: "" },
  }),
  accessibility: Object.freeze({
    contrast: { path: "/contrast/", hash: "" },
    focus: { path: "/focus-and-selection/", hash: `#${anchorFor.siteSection("focus-ring")}` },
    motion: { path: "/motion/", hash: `#${anchorFor.siteSection("reduced-motion")}` },
    keyboard: { path: "/checklist/", hash: `#${anchorFor.siteSection("gates")}` },
  }),
  consume: Object.freeze({
    "the-short-prompt": { path: "/use-with-agents/", hash: `#${anchorFor.siteSection("prompt")}` },
    "official-web-implementations": { path: "/install/", hash: `#${anchorFor.siteSection("install-the-package")}` },
    "1-read-the-manifest": { path: "/use-with-agents/", hash: `#${anchorFor.siteSection("agent-files")}` },
    "theme-lock-json": { path: "/use-with-agents/", hash: `#${anchorFor.siteSection("agent-files")}` },
  }),
});

export const FAMILY_HUB_TARGETS = Object.freeze({
  foundations: Object.freeze({ path: "/colour/", hash: "" }),
  actions: Object.freeze({ path: "/components/", hash: `#${anchorFor.siteCategory("Actions")}` }),
  "forms-basic": Object.freeze({ path: "/components/", hash: `#${anchorFor.siteCategory("Forms")}` }),
  "forms-advanced": Object.freeze({ path: "/components/", hash: `#${anchorFor.siteCategory("Forms")}` }),
  navigation: Object.freeze({ path: "/components/", hash: `#${anchorFor.siteCategory("Navigation")}` }),
  display: Object.freeze({ path: "/components/", hash: `#${anchorFor.siteCategory("Data display")}` }),
  feedback: Object.freeze({ path: "/components/", hash: `#${anchorFor.siteCategory("Feedback")}` }),
  developer: Object.freeze({ path: "/components/", hash: `#${anchorFor.siteCategory("Developer tools")}` }),
  composed: Object.freeze({ path: "/components/", hash: "" }),
});

const DECISIONS_TARGET_HASH = `#${anchorFor.siteSection("v5-0-0")}`;
const TOKENS_TARGET_HASH = `#${anchorFor.siteSection("all-tokens")}`;
const FIXTURE_TARGET_HASH = `#${anchorFor.siteSection("gates")}`;
const STATES_TARGET_HASH = `#${anchorFor.componentSection("states")}`;
const COMPONENTS_OVERVIEW_HASH = `#${anchorFor.siteSection("overview")}`;

export const SPECIMEN_HUB_TARGETS = Object.freeze({
  "text-ladder": Object.freeze({ path: "/colour/", hash: `#${anchorFor.siteSection("canvas-and-text")}` }),
  "selection-focus": Object.freeze({ path: "/focus-and-selection/", hash: `#${anchorFor.siteSection("focus-ring")}` }),
  borders: Object.freeze({ path: "/colour/", hash: `#${anchorFor.siteSection("canvas-and-text")}` }),
  status: Object.freeze({ path: "/colour/", hash: `#${anchorFor.siteSection("statuses")}` }),
  "terminal-slots": Object.freeze({ path: "/editor-terminal/", hash: `#${anchorFor.siteSection("ansi-16")}` }),
  stress: Object.freeze({ path: "/checklist/", hash: FIXTURE_TARGET_HASH }),
  "non-examples": Object.freeze({ path: "/checklist/", hash: FIXTURE_TARGET_HASH }),
});

export const LEGACY_HASH_DATA = Object.freeze({
  componentSections: [...SITE_COMPONENT_SECTIONS],
  legacyComponentAliases: LEGACY_COMPONENT_ALIASES,
  componentSectionAliases: COMPONENT_SECTION_ALIASES,
  pageSectionAliases: PAGE_SECTION_ALIASES,
  docHubTargets: DOC_HUB_TARGETS,
  docDefaultHashes: DOC_DEFAULT_HASHES,
  docSectionTargets: DOC_SECTION_TARGETS,
  familyHubTargets: FAMILY_HUB_TARGETS,
  specimenHubTargets: SPECIMEN_HUB_TARGETS,
  historicalTocTargets: HISTORICAL_TOC_TARGETS,
  decisionsTargetHash: DECISIONS_TARGET_HASH,
  tokensTargetHash: TOKENS_TARGET_HASH,
  fixtureTargetHash: FIXTURE_TARGET_HASH,
  statesTargetHash: STATES_TARGET_HASH,
  componentsOverviewHash: COMPONENTS_OVERVIEW_HASH,
});

/**
 * @param {string | undefined} base
 * @returns {string}
 */
export function normalizeBase(base) {
  const trimmed = String(base || "/theme/").replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}/` : "/";
}

/**
 * @param {string | undefined} routePath
 * @returns {string}
 */
function normalizeRoutePath(routePath) {
  const trimmed = String(routePath || "").replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}/` : "/";
}

/**
 * @param {string | undefined} search
 * @returns {string}
 */
function normalizeSearch(search) {
  const raw = String(search || "");
  if (!raw || raw === "?") return "";
  return raw.startsWith("?") ? raw : `?${raw}`;
}

/**
 * Convert a browser pathname (with or without site base or trailing index.html)
 * into a canonical site-relative path with leading and trailing slashes.
 *
 * @param {string | undefined} pathname
 * @param {string} [base="/theme/"]
 * @returns {string}
 */
export function toSitePath(pathname, base = "/theme/") {
  const normBase = normalizeBase(base);
  let p = String(pathname || "/");
  if (/^https?:\/\//i.test(p)) {
    try {
      p = new URL(p).pathname;
    } catch {
      // Keep original string if URL parsing fails.
    }
  }
  if (normBase !== "/") {
    const bareBase = normBase.slice(0, -1);
    if (p === bareBase) p = "/";
    else if (p.startsWith(normBase)) p = `/${p.slice(normBase.length)}`;
  }
  p = p.replace(/\/index\.html$/i, "/");
  return normalizeRoutePath(p);
}

/**
 * Map a 4.x component slug (e.g. "button", "text-field") or canonical v5 id
 * ("j3button") to its canonical v5 route path, falling back cleanly to "/components/".
 *
 * @param {string} legacySlug
 * @param {RouteIndex} [routeIndex]
 * @returns {string}
 */
export function resolveLegacyComponentPath(legacySlug, routeIndex = {}) {
  const slug = String(legacySlug || "").trim().toLowerCase();
  if (!slug) return "/components/";
  const componentSet = new Set((routeIndex?.components ?? []).map((id) => String(id).toLowerCase()));
  if (componentSet.has(slug)) return `/components/${slug}/`;

  const directId = `j3${slug.replace(/-/g, "")}`;
  if (componentSet.has(directId)) return `/components/${directId}/`;

  const aliasId = Object.hasOwn(LEGACY_COMPONENT_ALIASES, slug)
    ? /** @type {Record<string, string>} */ (LEGACY_COMPONENT_ALIASES)[slug]
    : null;
  if (aliasId && componentSet.has(aliasId)) return `/components/${aliasId}/`;

  const mapped =
    routeIndex?.legacyComponents && Object.hasOwn(routeIndex.legacyComponents, slug)
      ? routeIndex.legacyComponents[slug]
      : null;
  if (typeof mapped === "string" && mapped) {
    return normalizeRoutePath(mapped);
  }

  return "/components/";
}

/**
 * Pure resolver for 4.x hub anchors and v1.38 renamed section aliases.
 * Returns null when no translation applies (safe no-op).
 *
 * @param {string} pathname
 * @param {string} hash
 * @param {string} [search=""]
 * @param {RouteIndex} [routeIndex={}]
 * @returns {ResolvedLegacyHash | null}
 */
export function resolveLegacyHash(pathname, hash, search = "", routeIndex = {}) {
  const rawHash = String(hash || "");
  if (!rawHash || rawHash === "#" || rawHash === "#main") return null;

  let decoded;
  try {
    decoded = decodeURIComponent(rawHash.startsWith("#") ? rawHash.slice(1) : rawHash);
  } catch {
    return null;
  }
  const id = decoded.trim().toLowerCase();
  if (!id || id === "main") return null;

  const base = normalizeBase(routeIndex?.base ?? "/theme/");
  const currentSitePath = toSitePath(pathname, base);
  const normSearch = normalizeSearch(search);

  /** @type {string | null} */
  let targetPath = null;
  /** @type {string} */
  let targetHash = "";

  // 1. 4.x component hub anchors: #c-<id> and #c-<id>--<sec>
  const compMatch = /^c-([a-z0-9-]+?)(?:--([a-z0-9-]+))?$/.exec(id);
  if (compMatch) {
    const [, compSlug, rawSec] = compMatch;
    targetPath = resolveLegacyComponentPath(compSlug, routeIndex);
    if (rawSec && targetPath !== "/components/") {
      const aliased = Object.hasOwn(COMPONENT_SECTION_ALIASES, rawSec)
        ? /** @type {Record<string, string>} */ (COMPONENT_SECTION_ALIASES)[rawSec]
        : null;
      const canonicalSec = aliased ?? (COMPONENT_SECTION_SET.has(rawSec) ? rawSec : "");
      targetHash = canonicalSec ? `#${canonicalSec}` : "";
    }
  }

  // 2. 4.x document hub anchors: #d-<doc> and #d-<doc>--<sec>
  if (!targetPath) {
    const docMatch = /^d-([a-z0-9-]+?)(?:--([a-z0-9-]+))?$/.exec(id);
    if (docMatch) {
      const [, docId, rawSec] = docMatch;
      if (Object.hasOwn(DOC_HUB_TARGETS, docId)) {
        const subMap = Object.hasOwn(DOC_SECTION_TARGETS, docId)
          ? /** @type {Record<string, Record<string, { path: string, hash: string }>>} */ (DOC_SECTION_TARGETS)[docId]
          : null;
        if (rawSec && subMap && Object.hasOwn(subMap, rawSec)) {
          targetPath = subMap[rawSec].path;
          targetHash = subMap[rawSec].hash;
        } else {
          targetPath = /** @type {Record<string, string>} */ (DOC_HUB_TARGETS)[docId];
          targetHash = Object.hasOwn(DOC_DEFAULT_HASHES, docId)
            ? /** @type {Record<string, string>} */ (DOC_DEFAULT_HASHES)[docId]
            : "";
        }
      }
    }
  }

  // 3. 4.x token hub anchors: #t-<token> and #tp-<profile>-<token>
  if (!targetPath) {
    if (/^tp?-[a-z0-9-]+$/.test(id)) {
      targetPath = "/tokens/";
      targetHash = TOKENS_TARGET_HASH;
    }
  }

  // 4. 4.x family hub anchors: #f-<family>
  if (!targetPath) {
    const familyMatch = /^f-([a-z0-9-]+)$/.exec(id);
    if (familyMatch) {
      const fam = Object.hasOwn(FAMILY_HUB_TARGETS, familyMatch[1])
        ? /** @type {Record<string, { path: string, hash: string }>} */ (FAMILY_HUB_TARGETS)[familyMatch[1]]
        : null;
      targetPath = fam ? fam.path : "/components/";
      targetHash = fam ? fam.hash : "";
    }
  }

  // 5. 4.x specimen hub anchors: #s-<specimen>
  if (!targetPath) {
    const specimenMatch = /^s-([a-z0-9-]+)$/.exec(id);
    if (specimenMatch) {
      const spec = Object.hasOwn(SPECIMEN_HUB_TARGETS, specimenMatch[1])
        ? /** @type {Record<string, { path: string, hash: string }>} */ (SPECIMEN_HUB_TARGETS)[specimenMatch[1]]
        : null;
      targetPath = spec ? spec.path : "/colour/";
      targetHash = spec ? spec.hash : "";
    }
  }

  // 6. 4.x fixture and non-example anchors: #fx-<fixture> and #x-<non-example>
  if (!targetPath) {
    if (/^(?:fx|x)-[a-z0-9-]+$/.test(id)) {
      targetPath = "/checklist/";
      targetHash = FIXTURE_TARGET_HASH;
    }
  }

  // 7. 4.x component state-matrix anchors: #<legacy-comp>-states
  if (!targetPath) {
    const statesMatch = /^([a-z0-9-]+)-states$/.exec(id);
    if (statesMatch) {
      const compSlug = statesMatch[1];
      const resolvedCompPath = resolveLegacyComponentPath(compSlug, routeIndex);
      const isKnownLegacy =
        resolvedCompPath !== "/components/" ||
        !!(routeIndex?.legacyComponents && Object.hasOwn(routeIndex.legacyComponents, compSlug));
      if (isKnownLegacy) {
        targetPath = resolvedCompPath;
        targetHash = resolvedCompPath === "/components/" ? COMPONENTS_OVERVIEW_HASH : STATES_TARGET_HASH;
      }
    }
  }

  // 8. v1.38 renamed section aliases (same-page)
  if (!targetPath) {
    if (currentSitePath.startsWith("/components/") && currentSitePath !== "/components/") {
      const aliased = Object.hasOwn(COMPONENT_SECTION_ALIASES, id)
        ? /** @type {Record<string, string>} */ (COMPONENT_SECTION_ALIASES)[id]
        : null;
      if (aliased) {
        targetPath = currentSitePath;
        targetHash = `#${aliased}`;
      }
    } else if (Object.hasOwn(PAGE_SECTION_ALIASES, currentSitePath)) {
      const pageMap = /** @type {Record<string, Record<string, string>>} */ (PAGE_SECTION_ALIASES)[currentSitePath];
      const aliased = pageMap && Object.hasOwn(pageMap, id) ? pageMap[id] : null;
      if (aliased) {
        targetPath = currentSitePath;
        targetHash = `#${aliased}`;
      }
    }
  }

  // 8b. Historical 4.x reference TOC / contrast-summary anchors (#for-agents, #stress-and-non-examples, #references, #contrast-report)
  if (!targetPath && Object.hasOwn(HISTORICAL_TOC_TARGETS, id)) {
    const toc = /** @type {Record<string, { path: string, hash: string }>} */ (HISTORICAL_TOC_TARGETS)[id];
    targetPath = toc.path;
    targetHash = toc.hash;
  }

  // 9. v1.38 example gallery pages, and the second view of the graph page
  if (!targetPath) {
    if (id === "gallery-graph-crown") {
      targetPath = GALLERY_PATHS["gallery-graph"];
      targetHash = `#${anchorFor.siteSection("crown")}`;
    } else if (Object.hasOwn(GALLERY_PATHS, id)) {
      targetPath = /** @type {Record<string, string>} */ (GALLERY_PATHS)[id];
    }
  }

  if (!targetPath) return null;

  const samePage = targetPath === currentSitePath;
  const normalizedOriginalHash = `#${id}`;
  if (samePage && targetHash === normalizedOriginalHash) return null;

  const fullPath = `${base}${targetPath === "/" ? "" : targetPath.slice(1)}`;
  return {
    path: targetPath,
    fullPath,
    hash: targetHash,
    search: normSearch,
    url: `${fullPath}${normSearch}${targetHash}`,
    samePage,
    targetId: targetHash ? targetHash.slice(1) : "",
  };
}

/**
 * Browser helper wired into Layout.vue. Applies cross-page redirects via
 * location.replace() and same-page hash rewrites via history.replaceState()
 * plus scrolling and focusing the resolved target element.
 *
 * @param {RouteIndex} [routeIndex={}]
 * @param {any} [win=globalThis.window]
 * @returns {ResolvedLegacyHash | null}
 */
export function applyLegacyHashTranslation(routeIndex = {}, win = globalThis.window) {
  if (!win || !win.location) return null;
  const resolved = resolveLegacyHash(
    win.location.pathname,
    win.location.hash,
    win.location.search,
    routeIndex,
  );
  if (!resolved) return null;

  if (!resolved.samePage) {
    win.location.replace(resolved.url);
    return resolved;
  }

  win.history?.replaceState?.(win.history.state, "", resolved.url);
  const doc = win.document;
  if (doc && resolved.targetId) {
    const target = doc.getElementById(resolved.targetId);
    if (target) {
      target.scrollIntoView?.();
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
      }
      target.focus?.({ preventScroll: true });
    }
  }
  return resolved;
}
