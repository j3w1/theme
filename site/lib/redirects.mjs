/* Build-time redirect table and HTML generator for VitePress buildEnd.
   Never hand-writes redirect pages under site/pages/; every redirect is
   derived dynamically from site/lib/routes.mjs and spec/components/*.md. */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDetailedRoutes } from "./routes.mjs";
import { LEGACY_HASH_DATA, resolveLegacyComponentPath } from "./legacy-hash.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const defaultSpecComponentsDir = path.join(rootDir, "spec/components");

export const STATIC_REDIRECTS = Object.freeze([
  Object.freeze({ from: "/reference/", to: "/introduction/", reason: "legacy-reference" }),
  Object.freeze({ from: "/reference/contrast/", to: "/contrast/", reason: "legacy-reference" }),
  Object.freeze({ from: "/reference/decisions/", to: "/changelog/", reason: "legacy-reference" }),
  Object.freeze({ from: "/reference/fixtures/", to: "/checklist/", reason: "legacy-reference" }),
  Object.freeze({ from: "/foundations/", to: "/colour/", reason: "legacy-section" }),
  Object.freeze({ from: "/ports/", to: "/app-themes/", reason: "legacy-port" }),
  Object.freeze({ from: "/agents/", to: "/use-with-agents/", reason: "legacy-section" }),
]);

/**
 * @param {string} routePath
 * @returns {string}
 */
function normalizeRoutePath(routePath) {
  const trimmed = String(routePath || "").replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}/` : "/";
}

/**
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Serialize JSON safely for embedding inside an inline <script> tag.
 *
 * @param {unknown} value
 * @returns {string}
 */
function safeJsonForScript(value) {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}

/* Complete historical 4.x component slug inventory pinned from origin/main:spec/components/.
   Kept pinned so already-retired 4.x component specs still generate redirects
   even after their spec/components/<slug>.md file is removed in v5. */
export const HISTORICAL_4X_COMPONENT_SLUGS = Object.freeze([
  "admin-form",
  "alert",
  "avatar",
  "badge",
  "breadcrumbs",
  "button",
  "button-group",
  "card",
  "chart",
  "checkbox",
  "chip",
  "code-editor",
  "combobox",
  "command-palette",
  "compact-dashboard",
  "data-table",
  "date-picker",
  "description-list",
  "diagnostics",
  "dialog",
  "diff-view",
  "disclosure",
  "drawer",
  "editor-search",
  "empty-state",
  "error-state",
  "field",
  "fieldset",
  "file-browser",
  "file-input",
  "filterable-table",
  "form-builder",
  "i3-window-frame",
  "icon-button",
  "kbd",
  "link",
  "list",
  "loading-indicator",
  "menu",
  "multiselect",
  "number-field",
  "pagination",
  "popover",
  "progress",
  "radio-group",
  "range",
  "repeater",
  "scrollbar",
  "search-field",
  "segmented-control",
  "select",
  "settings-panel",
  "sidebar-nav",
  "skeleton",
  "skip-link",
  "switch",
  "table",
  "tabs",
  "terminal",
  "textarea",
  "text-field",
  "timeline",
  "time-picker",
  "toast",
  "toolbar",
  "tooltip",
  "tree",
  "wizard",
]);

/**
 * Return the sorted union of the pinned historical 4.x component slug
 * inventory and any remaining spec/components/*.md files.
 *
 * @param {string} [specComponentsDir]
 * @returns {Promise<string[]>}
 */
export async function listLegacyComponentSlugs(specComponentsDir = defaultSpecComponentsDir) {
  const slugs = new Set(HISTORICAL_4X_COMPONENT_SLUGS);
  try {
    const entries = await fs.readdir(specComponentsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith(".md")) {
        slugs.add(entry.name.slice(0, -3));
      }
    }
  } catch (err) {
    if (/** @type {{ code?: string }} */ (err)?.code !== "ENOENT") throw err;
  }
  return [...slugs].sort((a, b) => a.localeCompare(b));
}

/**
 * Build the complete redirect table and browser routeIndex from canonical
 * routes and legacy 4.x component specs.
 *
 * @param {{
 *   manifest?: any,
 *   uiPkg?: any,
 *   componentsExport?: any,
 *   legacyComponentSlugs?: ReadonlyArray<string>,
 * }} [inputs={}]
 */
export async function buildRedirectContext(inputs = {}) {
  const [detailed, legacySlugs] = await Promise.all([
    buildDetailedRoutes(inputs),
    inputs.legacyComponentSlugs
      ? Promise.resolve([...inputs.legacyComponentSlugs].sort((a, b) => a.localeCompare(b)))
      : listLegacyComponentSlugs(),
  ]);

  const { siteBase, siteOrigin, orderedRoutes, componentEntries, portEntries } = detailed;
  const canonicalByPath = new Map(orderedRoutes.map((route) => [route.path, route]));
  const componentIds = componentEntries.map((entry) => entry.id);

  /** @type {Record<string, string>} */
  const legacyComponents = {};
  const baseIndex = { base: siteBase, components: componentIds };

  for (const slug of legacySlugs) {
    legacyComponents[slug] = resolveLegacyComponentPath(slug, baseIndex);
  }

  const routeIndex = {
    base: siteBase,
    components: componentIds,
    legacyComponents,
  };

  /** @type {Array<{ from: string, to: string, reason: string }>} */
  const candidates = [
    ...STATIC_REDIRECTS,
    ...portEntries.map((entry) => ({
      from: `/ports/${entry.port}/`,
      to: entry.path,
      reason: "legacy-port",
    })),
    ...legacySlugs.map((slug) => {
      const target = resolveLegacyComponentPath(slug, routeIndex);
      return {
        from: `/components/${slug}/`,
        to: target,
        reason: target === "/components/" ? "legacy-component-fallback" : "legacy-component",
      };
    }),
  ];

  const seenFrom = new Set();
  const redirects = [];

  for (const item of candidates) {
    const from = normalizeRoutePath(item.from);
    const to = normalizeRoutePath(item.to);

    // Never collide with or overwrite a canonical route.
    if (canonicalByPath.has(from)) continue;
    if (seenFrom.has(from)) continue;

    const targetRoute = canonicalByPath.get(to);
    if (!targetRoute) {
      throw new Error(`Redirect target is not a canonical route: ${from} -> ${to}`);
    }

    seenFrom.add(from);
    const slug = from.slice(1, -1);
    const fromFullPath = `${siteBase}${slug}/`;
    const outputHtml = `${slug}/index.html`;

    redirects.push({
      from,
      fromFullPath,
      outputHtml,
      to,
      toFullPath: targetRoute.fullPath,
      toUrl: targetRoute.url,
      toTitle: targetRoute.title,
      reason: item.reason,
      origin: siteOrigin,
    });
  }

  redirects.sort((a, b) => a.from.localeCompare(b.from));

  return {
    detailed,
    routeIndex,
    redirects,
  };
}

/**
 * Convenience wrapper returning only the sorted redirect entries.
 *
 * @param {Parameters<typeof buildRedirectContext>[0]} [inputs={}]
 */
export async function buildRedirectTable(inputs = {}) {
  const { redirects } = await buildRedirectContext(inputs);
  return redirects;
}

/**
 * Build the self-contained inline client script embedded into every generated
 * redirect HTML page. Preserves location.search and translates/preserves
 * location.hash using the exact tables from site/lib/legacy-hash.mjs, then
 * navigates with location.replace().
 *
 * @param {{ to: string, toFullPath: string }} entry
 * @param {{ base: string, components: ReadonlyArray<string>, legacyComponents: Readonly<Record<string, string>> }} routeIndex
 * @returns {string}
 */
function buildRedirectInlineScript(entry, routeIndex) {
  const payload = safeJsonForScript({
    targetPath: entry.to,
    targetFullPath: entry.toFullPath,
    base: routeIndex.base,
    components: routeIndex.components,
    legacyComponents: routeIndex.legacyComponents,
    data: LEGACY_HASH_DATA,
  });

  return `(function(){var C=${payload};var has=function(o,k){return !!o&&Object.prototype.hasOwnProperty.call(o,k);};var search=window.location.search||"";if(search==="?")search="";var rawHash=window.location.hash||"";var dest=C.targetFullPath+search+rawHash;if(rawHash&&rawHash!=="#"&&rawHash!=="#main"){var dec="";try{dec=decodeURIComponent(rawHash.slice(1));}catch(_e){dec="";}var id=dec.trim().toLowerCase();if(id&&id!=="main"){var d=C.data;var compSet=Object.create(null);for(var i=0;i<C.components.length;i++)compSet[C.components[i].toLowerCase()]=true;var secSet=Object.create(null);for(var j=0;j<d.componentSections.length;j++)secSet[d.componentSections[j]]=true;function compPath(slug){if(compSet[slug])return "/components/"+slug+"/";var direct="j3"+slug.replace(/-/g,"");if(compSet[direct])return "/components/"+direct+"/";var alias=has(d.legacyComponentAliases,slug)?d.legacyComponentAliases[slug]:null;if(alias&&compSet[alias])return "/components/"+alias+"/";if(has(C.legacyComponents,slug)&&C.legacyComponents[slug])return C.legacyComponents[slug];return "/components/";}var tPath=null;var tHash="";var m=/^c-([a-z0-9-]+?)(?:--([a-z0-9-]+))?$/.exec(id);if(m){tPath=compPath(m[1]);if(m[2]&&tPath!=="/components/"){var s=has(d.componentSectionAliases,m[2])?d.componentSectionAliases[m[2]]:(secSet[m[2]]?m[2]:"");tHash=s?"#"+s:"";}}if(!tPath){m=/^d-([a-z0-9-]+?)(?:--([a-z0-9-]+))?$/.exec(id);if(m){if(has(d.docHubTargets,m[1])){var sub=has(d.docSectionTargets,m[1])?d.docSectionTargets[m[1]]:null;if(m[2]&&has(sub,m[2])){tPath=sub[m[2]].path;tHash=sub[m[2]].hash;}else{tPath=d.docHubTargets[m[1]];tHash=has(d.docDefaultHashes,m[1])?d.docDefaultHashes[m[1]]:"";}}}}if(!tPath&&/^tp?-[a-z0-9-]+$/.test(id)){tPath="/tokens/";tHash=d.tokensTargetHash;}if(!tPath){m=/^f-([a-z0-9-]+)$/.exec(id);if(m){var fam=has(d.familyHubTargets,m[1])?d.familyHubTargets[m[1]]:null;tPath=fam?fam.path:"/components/";tHash=fam?fam.hash:"";}}if(!tPath){m=/^s-([a-z0-9-]+)$/.exec(id);if(m){var sp=has(d.specimenHubTargets,m[1])?d.specimenHubTargets[m[1]]:null;tPath=sp?sp.path:"/colour/";tHash=sp?sp.hash:"";}}if(!tPath&&/^(?:fx|x)-[a-z0-9-]+$/.test(id)){tPath="/checklist/";tHash=d.fixtureTargetHash;}if(!tPath){m=/^([a-z0-9-]+)-states$/.exec(id);if(m){var stPath=compPath(m[1]);if(stPath!=="/components/"||has(C.legacyComponents,m[1])){tPath=stPath;tHash=stPath==="/components/"?d.componentsOverviewHash:d.statesTargetHash;}}}if(!tPath){if(C.targetPath.indexOf("/components/")===0&&C.targetPath!=="/components/"){if(has(d.componentSectionAliases,id)){tPath=C.targetPath;tHash="#"+d.componentSectionAliases[id];}}else if(has(d.pageSectionAliases,C.targetPath)){var pm=d.pageSectionAliases[C.targetPath];if(has(pm,id)){tPath=C.targetPath;tHash="#"+pm[id];}}}if(!tPath&&has(d.historicalTocTargets,id)){tPath=d.historicalTocTargets[id].path;tHash=d.historicalTocTargets[id].hash;}if(tPath){var full=C.base+(tPath==="/"?"":tPath.slice(1));dest=full+search+tHash;}}}window.location.replace(dest);})();`;
}

/**
 * Render one deterministic redirect HTML document with zero literal colours.
 *
 * @param {{ to: string, toFullPath: string, toUrl: string, toTitle: string }} entry
 * @param {{ base: string, components: ReadonlyArray<string>, legacyComponents: Readonly<Record<string, string>> }} routeIndex
 * @returns {string}
 */
export function renderRedirectHtml(entry, routeIndex) {
  const title = escapeHtml(entry.toTitle);
  const fullPath = escapeHtml(entry.toFullPath);
  const canonicalUrl = escapeHtml(entry.toUrl);
  const script = buildRedirectInlineScript(entry, routeIndex);

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <meta name="color-scheme" content="dark">',
    '  <meta name="robots" content="noindex">',
    `  <title>Redirecting to ${title} — j3w1/theme</title>`,
    `  <link rel="canonical" href="${canonicalUrl}">`,
    `  <meta http-equiv="refresh" content="0;url=${fullPath}">`,
    "  <style>html{color-scheme:dark;font-family:ui-monospace,monospace}body{margin:2rem;line-height:1.5}</style>",
    `  <script>${script}</script>`,
    "</head>",
    "<body>",
    '  <main id="main">',
    "    <h1>Redirecting</h1>",
    `    <p>This page has moved to <a href="${fullPath}">${title}</a>.</p>`,
    "  </main>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}

/**
 * Generate and write all redirect HTML files into VitePress outDir.
 *
 * @param {string} outDir
 * @param {Parameters<typeof buildRedirectContext>[0]} [inputs={}]
 */
export async function writeRedirectPages(outDir, inputs = {}) {
  const { detailed, routeIndex, redirects } = await buildRedirectContext(inputs);
  const canonicalOutputs = new Set(detailed.orderedRoutes.map((route) => route.outputHtml));
  canonicalOutputs.add("404.html");

  const written = [];
  for (const entry of redirects) {
    if (canonicalOutputs.has(entry.outputHtml)) {
      throw new Error(`Refusing to overwrite canonical output: ${entry.outputHtml}`);
    }
    const targetFile = path.join(outDir, entry.outputHtml);
    await fs.mkdir(path.dirname(targetFile), { recursive: true });
    await fs.writeFile(targetFile, renderRedirectHtml(entry, routeIndex), "utf8");
    written.push(entry.outputHtml);
  }

  return { redirects, routeIndex, written };
}
