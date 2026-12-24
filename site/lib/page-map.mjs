/* Canonical route-to-v1.38 page map for Theme 5.0 (D2-06, #372).
   Maps every canonical route from site/lib/routes.mjs (orderedRoutes) to its
   exact docs-site-v1.38.html #<id> page or an explicit "no v1.38 reference"
   entry (A47.2), reusing D2-02's legacy-hash tables for section aliases and
   reverse hash resolution. */

import { REFERENCE_SHA256 } from "../../scripts/tooling/parity-lib.mjs";
import {
  COMPONENT_SECTION_ALIASES,
  DOC_HUB_TARGETS,
  FAMILY_HUB_TARGETS,
  HISTORICAL_TOC_TARGETS,
  LEGACY_COMPONENT_ALIASES,
  PAGE_SECTION_ALIASES,
  resolveLegacyHash,
  SPECIMEN_HUB_TARGETS,
  toSitePath,
} from "./legacy-hash.mjs";
import { GALLERY_PATHS } from "./gallery.mjs";
import { buildDetailedRoutes, SITE_BASE } from "./routes.mjs";

// Verified against docs-site-v1.38.html (SHA-256 = REFERENCE_SHA256) and
// design/build/v138/{pages.js,topics.js,App.vue}: all 59 canonical non-component
// doc/index/gallery/app-theme pages exist as dedicated #<id> pages.
export const V138_DOC_PAGE_IDS = Object.freeze([
  "app-chatgpt",
  "app-claude-code",
  "app-codex",
  "app-ghostty",
  "app-obsidian",
  "app-orca",
  "app-telegram",
  "app-themes",
  "app-warp",
  "app-windows",
  "build-docs",
  "changelog",
  "chat",
  "checklist",
  "colour",
  "components",
  "contrast",
  "dashboards",
  "editor-chrome",
  "editor-colour-scheme",
  "editor-diff",
  "editor-exports",
  "editor-syntax",
  "editor-terminal",
  "finance-patterns",
  "focus-and-selection",
  "forms",
  "gallery-actions",
  "gallery-charts",
  "gallery-data",
  "gallery-docs",
  "gallery-documents",
  "gallery-fields",
  "gallery-finance",
  "gallery-graph",
  "gallery-layout",
  "gallery-media",
  "gallery-messages",
  "gallery-overlays",
  "gallery-pickers",
  "gallery-shell",
  "gallery-status",
  "gallery-timeline",
  "gallery-tools",
  "gallery-trade-operations",
  "home",
  "icons",
  "install",
  "introduction",
  "motion",
  "playground",
  "principles",
  "scrollbar",
  "spacing-and-density",
  "tables-and-filters",
  "tokens",
  "type",
  "use-in-vue",
  "use-with-agents",
]);

// Verified against docs-site-v1.38.html and COMPONENT-INVENTORY-5.0.md:
// all 153 components have dedicated #<id> pages in docs-site-v1.38.html.
export const V138_COMPONENT_PAGE_IDS = Object.freeze([
  "j3activityrow",
  "j3alert",
  "j3allocationsplit",
  "j3amountfield",
  "j3apitable",
  "j3appbar",
  "j3assetrow",
  "j3avatar",
  "j3badge",
  "j3balancehero",
  "j3banner",
  "j3barcodelabel",
  "j3board",
  "j3breadcrumbs",
  "j3budget",
  "j3button",
  "j3buttongroup",
  "j3callout",
  "j3card",
  "j3cashflow",
  "j3chart",
  "j3chatrow",
  "j3checkbox",
  "j3chip",
  "j3cluster",
  "j3code",
  "j3codeeditor",
  "j3colorfield",
  "j3commandpalette",
  "j3composer",
  "j3confirmdialog",
  "j3copybutton",
  "j3currencycoin",
  "j3datatable",
  "j3datepicker",
  "j3descriptionlist",
  "j3diagnostics",
  "j3dialog",
  "j3diffview",
  "j3disclosure",
  "j3docslayout",
  "j3docsoutline",
  "j3docssearch",
  "j3documentcard",
  "j3documentgallery",
  "j3documentviewer",
  "j3dosanddonts",
  "j3drawer",
  "j3editorsearch",
  "j3emptystate",
  "j3errorstate",
  "j3exampleframe",
  "j3field",
  "j3fieldset",
  "j3filebrowser",
  "j3fileinput",
  "j3filterbar",
  "j3funnel",
  "j3fxconverter",
  "j3fxrate",
  "j3gantt",
  "j3gauge",
  "j3graph",
  "j3grid",
  "j3heatmap",
  "j3hovercard",
  "j3icon",
  "j3iconbutton",
  "j3imageviewer",
  "j3inlineedit",
  "j3jsonviewer",
  "j3kbd",
  "j3latency",
  "j3ledger",
  "j3lightbox",
  "j3link",
  "j3list",
  "j3listrow",
  "j3loadingindicator",
  "j3logviewer",
  "j3match",
  "j3menu",
  "j3messagebubble",
  "j3messagelist",
  "j3milestonetrack",
  "j3money",
  "j3multiselect",
  "j3nodechip",
  "j3numberfield",
  "j3page",
  "j3pageactions",
  "j3pageheader",
  "j3pager",
  "j3pagination",
  "j3panel",
  "j3platformmark",
  "j3pnlcalendar",
  "j3popover",
  "j3pricechart",
  "j3progress",
  "j3prose",
  "j3provider",
  "j3quickactions",
  "j3radiogroup",
  "j3range",
  "j3rangeslider",
  "j3reconcile",
  "j3relativetime",
  "j3remoteframe",
  "j3routeprogress",
  "j3scrollarea",
  "j3searchfield",
  "j3segmented",
  "j3select",
  "j3settingspanel",
  "j3sheetviewer",
  "j3shortcutsdialog",
  "j3sidebarnav",
  "j3skeleton",
  "j3skiplink",
  "j3sparkline",
  "j3splitbutton",
  "j3splitter",
  "j3stack",
  "j3stackbar",
  "j3stat",
  "j3statlist",
  "j3status",
  "j3switch",
  "j3table",
  "j3tabs",
  "j3taginput",
  "j3terminal",
  "j3text",
  "j3textarea",
  "j3textfield",
  "j3textviewer",
  "j3thumbnail",
  "j3timeline",
  "j3timepicker",
  "j3timerange",
  "j3toast",
  "j3togglebutton",
  "j3toolbar",
  "j3tooltip",
  "j3tree",
  "j3uptimebar",
  "j3versionswitch",
  "j3virtuallist",
  "j3waitstate",
  "j3watchlist",
  "j3wizard",
  "j3workspaceswitcher",
]);

export const V138_PAGE_IDS = Object.freeze(
  new Set([...V138_DOC_PAGE_IDS, ...V138_COMPONENT_PAGE_IDS]),
);

// Explicit A47.2 "no v1.38 reference" map (route id -> reason).
// Confirmed empty across all 212 v1.38 target IDs (59 doc/index/gallery/app-theme pages
// including playground, build-docs, changelog, app-themes, and all nine app-<port>
// pages, plus all 153 inventory components) and all currently registered site
// routes in orderedRoutes.
export const NO_V138_REFERENCE = Object.freeze({});

// Optional route-id -> v1.38 hash overrides when a route id differs from its
// docs-site-v1.38.html #<id>. Currently every canonical route id matches 1:1.
export const ROUTE_TO_V138_OVERRIDES = Object.freeze({});

/**
 * Build a reverse index from canonical site path -> sorted legacy hash strings
 * sourced directly from site/lib/legacy-hash.mjs.
 */
function buildLegacyHashesByPath() {
  /** @type {Map<string, Set<string>>} */
  const map = new Map();
  const add = (routePath, hash) => {
    if (!map.has(routePath)) map.set(routePath, new Set());
    map.get(routePath).add(hash);
  };

  for (const [docId, routePath] of Object.entries(DOC_HUB_TARGETS)) {
    add(routePath, `#d-${docId}`);
  }
  for (const [familyId, target] of Object.entries(FAMILY_HUB_TARGETS)) {
    add(target.path, `#f-${familyId}`);
  }
  for (const [specId, target] of Object.entries(SPECIMEN_HUB_TARGETS)) {
    add(target.path, `#s-${specId}`);
  }
  for (const [tocId, target] of Object.entries(HISTORICAL_TOC_TARGETS)) {
    add(target.path, `#${tocId}`);
  }
  for (const [galleryId, routePath] of Object.entries(GALLERY_PATHS)) {
    add(routePath, `#${galleryId}`);
  }
  for (const [legacySlug, componentId] of Object.entries(LEGACY_COMPONENT_ALIASES)) {
    add(`/components/${componentId}/`, `#c-${legacySlug}`);
  }

  return map;
}

const LEGACY_HASHES_BY_PATH = buildLegacyHashesByPath();

function sectionAliasesForRoute(route) {
  if (route.kind === "component") {
    return { ...COMPONENT_SECTION_ALIASES };
  }
  if (Object.hasOwn(PAGE_SECTION_ALIASES, route.path)) {
    return { ...PAGE_SECTION_ALIASES[route.path] };
  }
  return {};
}

function legacyHashesForRoute(route) {
  const hashes = new Set(LEGACY_HASHES_BY_PATH.get(route.path) ?? []);
  if (route.kind === "component" && route.id.startsWith("j3")) {
    hashes.add(`#c-${route.id.slice(2)}`);
  }
  return [...hashes].sort();
}

/**
 * Build the deterministic route-to-v1.38 page map for every route in
 * site/lib/routes.mjs `orderedRoutes`. Fails closed if any route is neither
 * mapped to a verified v1.38 page id nor explicitly declared in
 * `noV138Reference` with a non-empty reason.
 */
export async function buildPageMap(inputs = {}) {
  const orderedRoutes = inputs.orderedRoutes ?? (await buildDetailedRoutes(inputs)).orderedRoutes;
  const v138Ids = inputs.v138PageIds ? new Set(inputs.v138PageIds) : V138_PAGE_IDS;
  const noRefMap = inputs.noV138Reference ?? NO_V138_REFERENCE;
  const overrides = inputs.routeOverrides ?? ROUTE_TO_V138_OVERRIDES;

  const routes = [];
  const noV138Reference = [];
  const byPath = Object.create(null);
  const byId = Object.create(null);
  const byV138Hash = Object.create(null);

  for (const route of orderedRoutes) {
    if (Object.hasOwn(byId, route.id)) {
      throw new Error(`Duplicate route id in page map: ${route.id}`);
    }
    if (Object.hasOwn(byPath, route.path)) {
      throw new Error(`Duplicate route path in page map: ${route.path}`);
    }

    const declaredNoRef = Object.hasOwn(noRefMap, route.id) ? noRefMap[route.id] : null;
    const candidateHash = Object.hasOwn(overrides, route.id) ? overrides[route.id] : route.id;

    let entry;
    if (declaredNoRef !== null) {
      if (typeof declaredNoRef !== "string" || !declaredNoRef.trim()) {
        throw new Error(`noV138Reference entry for ${route.id} must provide a non-empty reason`);
      }
      entry = {
        id: route.id,
        kind: route.kind,
        path: route.path,
        fullPath: route.fullPath,
        url: route.url,
        title: route.title,
        status: "no-v138-reference",
        v138Hash: null,
        v138Url: null,
        noV138Reason: declaredNoRef.trim(),
        sectionAliases: sectionAliasesForRoute(route),
        legacyHashes: legacyHashesForRoute(route),
      };
      noV138Reference.push(entry);
    } else if (v138Ids.has(candidateHash)) {
      if (Object.hasOwn(byV138Hash, candidateHash)) {
        throw new Error(
          `Duplicate v1.38 page hash #${candidateHash} mapped by both ${byV138Hash[candidateHash].path} and ${route.path}`,
        );
      }
      entry = {
        id: route.id,
        kind: route.kind,
        path: route.path,
        fullPath: route.fullPath,
        url: route.url,
        title: route.title,
        status: "mapped",
        v138Hash: candidateHash,
        v138Url: `docs-site-v1.38.html#${candidateHash}`,
        noV138Reason: null,
        sectionAliases: sectionAliasesForRoute(route),
        legacyHashes: legacyHashesForRoute(route),
      };
      byV138Hash[candidateHash] = entry;
    } else {
      throw new Error(
        `Route ${route.path} (${route.id}) has no v1.38 page #${candidateHash} in V138_PAGE_IDS and is not declared in NO_V138_REFERENCE`,
      );
    }

    routes.push(entry);
    byPath[route.path] = entry;
    byId[route.id] = entry;
  }

  return {
    schemaVersion: 1,
    referenceSha256: REFERENCE_SHA256,
    counts: {
      total: routes.length,
      mapped: routes.length - noV138Reference.length,
      noV138Reference: noV138Reference.length,
      docs: routes.filter((r) => r.kind !== "component" && r.kind !== "app-theme").length,
      components: routes.filter((r) => r.kind === "component").length,
      appThemes: routes.filter((r) => r.kind === "app-theme").length,
    },
    routes,
    noV138Reference,
    byPath,
    byId,
    byV138Hash,
  };
}

/**
 * Verify a page map against orderedRoutes and v138PageIds, returning A52
 * file-scoped diagnostics.
 */
export function verifyPageMap(pageMap, { orderedRoutes, v138PageIds = V138_PAGE_IDS, file = "site/lib/page-map.mjs" } = {}) {
  const errors = [];
  const push = (rule, message) => errors.push({ file, line: 1, rule, message });

  if (!pageMap || !Array.isArray(pageMap.routes)) {
    push("invalid-page-map", "Page map is missing its routes array");
    return { ok: false, errors };
  }

  const seenIds = new Set();
  const seenPaths = new Set();
  const seenHashes = new Set();

  for (const entry of pageMap.routes) {
    if (!entry || typeof entry.id !== "string" || !entry.id) {
      push("invalid-entry", "Page map entry is missing a valid id");
      continue;
    }
    if (seenIds.has(entry.id)) {
      push("duplicate-id", `Duplicate route id ${entry.id} in page map`);
    }
    seenIds.add(entry.id);

    if (seenPaths.has(entry.path)) {
      push("duplicate-path", `Duplicate route path ${entry.path} in page map`);
    }
    seenPaths.add(entry.path);

    if (entry.status === "mapped") {
      if (typeof entry.v138Hash !== "string" || !v138PageIds.has(entry.v138Hash)) {
        push("unknown-v138-hash", `Route ${entry.path} maps to unknown v1.38 hash ${JSON.stringify(entry.v138Hash)}`);
      } else {
        if (seenHashes.has(entry.v138Hash)) {
          push("duplicate-v138-hash", `Duplicate v1.38 hash #${entry.v138Hash}`);
        }
        seenHashes.add(entry.v138Hash);
      }
      if (entry.v138Url !== `docs-site-v1.38.html#${entry.v138Hash}`) {
        push("invalid-v138-url", `Route ${entry.path} has mismatched v138Url ${JSON.stringify(entry.v138Url)}`);
      }
      if (entry.noV138Reason !== null) {
        push("unexpected-no-ref-reason", `Mapped route ${entry.path} must have noV138Reason === null`);
      }
    } else if (entry.status === "no-v138-reference") {
      if (entry.v138Hash !== null || entry.v138Url !== null) {
        push("invalid-no-ref-entry", `no-v138-reference route ${entry.path} must have v138Hash === null and v138Url === null`);
      }
      if (typeof entry.noV138Reason !== "string" || !entry.noV138Reason.trim()) {
        push("missing-no-ref-reason", `no-v138-reference route ${entry.path} must state a non-empty reason`);
      }
    } else {
      push("invalid-status", `Route ${entry.path} has unknown status ${JSON.stringify(entry.status)}`);
    }
  }

  if (Array.isArray(orderedRoutes)) {
    for (const route of orderedRoutes) {
      if (!seenPaths.has(route.path)) {
        push("unmapped-route", `orderedRoutes entry ${route.path} (${route.id}) is missing from page map`);
      }
    }
    if (pageMap.routes.length !== orderedRoutes.length) {
      push("route-count-mismatch", `Page map has ${pageMap.routes.length} routes, orderedRoutes has ${orderedRoutes.length}`);
    }
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Find a page-map entry by id, canonical site path, or fullPath (with SITE_BASE).
 */
export function findPageMapEntry(query, pageMap, { base = SITE_BASE } = {}) {
  const raw = String(query ?? "").trim();
  if (!raw || !pageMap) return null;
  const noHash = raw.replace(/^#/, "");
  if (Object.hasOwn(pageMap.byId, noHash)) return pageMap.byId[noHash];
  if (Object.hasOwn(pageMap.byV138Hash, noHash)) return pageMap.byV138Hash[noHash];
  const sitePath = toSitePath(noHash, base);
  if (Object.hasOwn(pageMap.byPath, sitePath)) return pageMap.byPath[sitePath];
  return null;
}

/**
 * Resolve any v1.38 page hash (`#j3button`, `#j3button-do-and-dont`, `#install-without-vue`)
 * or 4.x legacy hash (`#c-button--public-api`, `#for-agents`, `#d-identity`) to its canonical
 * site route + section hash, reusing D2-02's legacy-hash tables.
 */
export function resolveRouteForV138Hash(rawHash, pageMap, { routeIndex = {}, base = SITE_BASE } = {}) {
  const cleaned = String(rawHash ?? "").trim().replace(/^#/, "").replace(/\.md$/i, "").toLowerCase();
  if (!cleaned || !pageMap) return null;

  // 1. Direct v1.38 page id
  if (Object.hasOwn(pageMap.byV138Hash, cleaned)) {
    const route = pageMap.byV138Hash[cleaned];
    return { route, path: route.path, hash: "", source: "v138-page" };
  }

  // 2. v1.38 `<pageId>-<section>` deep link (longest page id wins, matching v1.38 App.vue)
  const sortedHashes = Object.keys(pageMap.byV138Hash).sort((a, b) => b.length - a.length);
  for (const pageHash of sortedHashes) {
    if (cleaned.startsWith(`${pageHash}-`)) {
      const route = pageMap.byV138Hash[pageHash];
      const rawSection = cleaned.slice(pageHash.length + 1);
      if (!rawSection) break;
      const canonicalSection = Object.hasOwn(route.sectionAliases, rawSection)
        ? route.sectionAliases[rawSection]
        : rawSection;
      return {
        route,
        path: route.path,
        hash: `#${canonicalSection}`,
        source: "v138-section",
      };
    }
  }

  // 3. Delegate 4.x hub/TOC/component legacy hashes directly to D2-02 resolveLegacyHash
  const effectiveIndex = {
    base,
    components: pageMap.routes.filter((r) => r.kind === "component").map((r) => r.id),
    ...routeIndex,
  };
  const resolved = resolveLegacyHash("/", `#${cleaned}`, "", effectiveIndex);
  if (resolved && Object.hasOwn(pageMap.byPath, resolved.path)) {
    return {
      route: pageMap.byPath[resolved.path],
      path: resolved.path,
      hash: resolved.hash,
      source: "legacy-hash",
    };
  }

  return null;
}
