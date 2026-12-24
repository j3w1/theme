import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { parse } from "parse5";
import { listFiles, readJson, readText, repoRoot } from "../scripts/lib/fs.mjs";
import { PORTS } from "../scripts/ci/shards.mjs";
import { plan as ciPlan } from "../scripts/ci/select.mjs";
import { attribute, walkMarkup } from "../scripts/lib/markup.mjs";
import { assertInventory, readInventoryManifest } from "./helpers/inventory.mjs";

const LITERAL_COLOR_RE = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;

const HISTORICAL_4X_SLUGS = [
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
];

function runAsyncCommand(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { ...options, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr?.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", reject);
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
}

const textOf = (node) =>
  node.nodeName === "#text"
    ? node.value
    : (node.childNodes ?? []).map(textOf).join("");

function extractInlineScripts(doc) {
  const scripts = [];
  walkMarkup(doc, (node) => {
    if (node.tagName === "script" && !attribute(node, "src")) {
      scripts.push(textOf(node));
    }
  });
  return scripts;
}

function runRedirectScript(scriptSource, { pathname, search = "", hash = "" }) {
  let replacedUrl = null;
  const location = {
    pathname,
    search,
    hash,
    replace(url) {
      replacedUrl = String(url);
    },
  };
  const sandbox = {
    window: { location },
    location,
    decodeURIComponent,
    URL,
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(scriptSource, sandbox, { timeout: 1000 });
  return replacedUrl;
}

test("redirect table covers all /reference/*, legacy sections, ports, and 4.x component slugs without colliding with canonical routes", async () => {
  const { buildRouteTable } = await import("../site/lib/routes.mjs");
  const { buildRedirectContext, listLegacyComponentSlugs, renderRedirectHtml } = await import(
    "../site/lib/redirects.mjs"
  );

  const routeTable = await buildRouteTable();
  const canonicalPaths = new Set(routeTable.routes.map((r) => r.path));
  const canonicalOutputs = new Set(routeTable.routes.map((r) => r.outputHtml));
  const legacySlugs = listLegacyComponentSlugs();
  assert.equal(HISTORICAL_4X_SLUGS.length, 68, "pinned historical 4.x component inventory must have 68 slugs");
  assert.deepEqual([...legacySlugs].sort(), [...HISTORICAL_4X_SLUGS].sort(), "the pinned list is the only source of 4.x slugs");
  for (const slug of HISTORICAL_4X_SLUGS) {
    assert.ok(legacySlugs.includes(slug), `missing historical 4.x component slug: ${slug}`);
  }

  const { redirects, routeIndex } = await buildRedirectContext();
  const byFrom = new Map(redirects.map((entry) => [entry.from, entry]));
  assert.equal(byFrom.size, redirects.length, "redirect table must not contain duplicate source paths");

  for (const entry of redirects) {
    assert.ok(!canonicalPaths.has(entry.from), `redirect collides with canonical route: ${entry.from}`);
    assert.ok(!canonicalOutputs.has(entry.outputHtml), `redirect output collides with canonical HTML: ${entry.outputHtml}`);
    assert.ok(canonicalPaths.has(entry.to), `redirect target is not a canonical route: ${entry.from} -> ${entry.to}`);
    assert.ok(entry.from.startsWith("/") && entry.from.endsWith("/"), `trailing slash required on from: ${entry.from}`);
    assert.ok(entry.to.startsWith("/") && entry.to.endsWith("/"), `trailing slash required on to: ${entry.to}`);
    assert.equal(entry.toFullPath, `/theme/${entry.to.slice(1)}`);
    assert.equal(entry.toUrl, `https://j3w1.github.io/theme/${entry.to.slice(1)}`);
  }

  // Required static legacy redirects
  for (const [from, expectedTo] of [
    ["/reference/", "/introduction/"],
    ["/reference/contrast/", "/contrast/"],
    ["/reference/decisions/", "/changelog/"],
    ["/reference/fixtures/", "/checklist/"],
    ["/foundations/", "/colour/"],
    ["/ports/", "/app-themes/"],
    ["/agents/", "/use-with-agents/"],
  ]) {
    const entry = byFrom.get(from);
    assert.ok(entry, `missing required redirect for ${from}`);
    assert.equal(entry.to, expectedTo, `wrong redirect target for ${from}`);
  }

  // All permanent ports redirect from /ports/<id>/ -> /app-themes/<id>/
  for (const port of PORTS) {
    const entry = byFrom.get(`/ports/${port}/`);
    assert.ok(entry, `missing port redirect for /ports/${port}/`);
    assert.equal(entry.to, `/app-themes/${port}/`);
  }

  // Every 4.x component slug is covered
  for (const slug of legacySlugs) {
    const from = `/components/${slug}/`;
    if (canonicalPaths.has(from)) continue;
    const entry = byFrom.get(from);
    assert.ok(entry, `missing legacy component redirect for ${from}`);
    assert.ok(
      entry.to === "/components/" || /^\/components\/j3[a-z0-9]+\/$/.test(entry.to),
      `unexpected legacy component target for ${from}: ${entry.to}`,
    );
  }

  // Landed v5 components map directly (including already-retired 4.x specs)
  assert.equal(byFrom.get("/components/button/")?.to, "/components/j3button/");
  assert.equal(byFrom.get("/components/checkbox/")?.to, "/components/j3checkbox/");
  assert.equal(byFrom.get("/components/field/")?.to, "/components/j3field/");
  assert.equal(byFrom.get("/components/fieldset/")?.to, "/components/j3fieldset/");
  assert.equal(byFrom.get("/components/kbd/")?.to, "/components/j3kbd/");
  assert.equal(byFrom.get("/components/loading-indicator/")?.to, "/components/j3loadingindicator/");
  assert.equal(byFrom.get("/components/switch/")?.to, "/components/j3switch/");
  assert.equal(byFrom.get("/components/tooltip/")?.to, "/components/j3tooltip/");
  assert.equal(byFrom.get("/components/popover/")?.to, "/components/j3popover/");
  assert.equal(byFrom.get("/components/avatar/")?.to, "/components/j3avatar/");
  assert.equal(byFrom.get("/components/badge/")?.to, "/components/j3badge/");
  assert.equal(byFrom.get("/components/chip/")?.to, "/components/j3chip/");
  assert.equal(byFrom.get("/components/progress/")?.to, "/components/j3progress/");
  assert.equal(byFrom.get("/components/skeleton/")?.to, "/components/j3skeleton/");
  assert.equal(byFrom.get("/components/scrollbar/")?.to, "/components/j3scrollarea/");

  // Explicitly non-v5 retired 4.x slugs (verified dynamically against exports/ui/components.json) fall back to /components/
  const baseComponents = await readJson("exports/ui/components.json");
  const landedIds = new Set(baseComponents.components.map((c) => c.id));
  for (const retiredSlug of ["i3-window-frame", "repeater"]) {
    assert.equal(
      landedIds.has(`j3${retiredSlug.replace(/-/g, "")}`),
      false,
      `retired non-v5 slug ${retiredSlug} must not be landed in exports/ui/components.json`,
    );
    assert.equal(byFrom.get(`/components/${retiredSlug}/`)?.to, "/components/");
  }

  // Dynamic mapping automatically picks up future v5 components once they land in exports/ui/components.json
  const sample = baseComponents.components[0];
  const syntheticIds = new Set(["j3textfield", "j3radiogroup", "j3sidebarnav"]);
  const syntheticComponents = [
    ...baseComponents.components.filter((c) => !syntheticIds.has(c.id)),
    {
      ...sample,
      id: "j3textfield",
      name: "J3TextField",
      group: "Forms > Text entry",
      docsUrl: "https://j3w1.github.io/theme/components/j3textfield/",
      markdownUrl: "https://j3w1.github.io/theme/components/j3textfield.md",
    },
    {
      ...sample,
      id: "j3radiogroup",
      name: "J3RadioGroup",
      group: "Forms > Choices",
      docsUrl: "https://j3w1.github.io/theme/components/j3radiogroup/",
      markdownUrl: "https://j3w1.github.io/theme/components/j3radiogroup.md",
    },
    {
      ...sample,
      id: "j3sidebarnav",
      name: "J3SidebarNav",
      group: "Navigation > App shell",
      docsUrl: "https://j3w1.github.io/theme/components/j3sidebarnav/",
      markdownUrl: "https://j3w1.github.io/theme/components/j3sidebarnav.md",
    },
  ];
  const synthetic = await buildRedirectContext({
    componentsExport: { ...baseComponents, components: syntheticComponents },
    legacyComponentSlugs: ["button", "text-field", "radio-group", "sidebar-nav", "j3button", "i3-window-frame"],
  });
  const syntheticMap = new Map(synthetic.redirects.map((e) => [e.from, e]));
  assert.equal(syntheticMap.get("/components/text-field/")?.to, "/components/j3textfield/");
  assert.equal(syntheticMap.get("/components/radio-group/")?.to, "/components/j3radiogroup/");
  assert.equal(syntheticMap.get("/components/sidebar-nav/")?.to, "/components/j3sidebarnav/");
  assert.equal(syntheticMap.get("/components/i3-window-frame/")?.to, "/components/");
  assert.equal(syntheticMap.has("/components/j3button/"), false, "colliding canonical component slug must be skipped");

  // Never hand-write redirect pages under site/pages/
  const pageFiles = await listFiles("site/pages");
  assert.deepEqual(
    pageFiles.sort(),
    ["site/pages/[route].md", "site/pages/[route].paths.mjs"],
    "redirect pages must be generated at build time, never hand-written under site/pages/",
  );

  // Determinism check (no timestamps or commit hashes)
  const firstHtml = renderRedirectHtml(byFrom.get("/reference/"), routeIndex);
  const secondHtml = renderRedirectHtml(byFrom.get("/reference/"), routeIndex);
  assert.equal(firstHtml, secondHtml, "generated redirect HTML must be byte-deterministic");
  assert.doesNotMatch(firstHtml, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/);
  assert.doesNotMatch(firstHtml, /\b[0-9a-f]{40}\b/i);
});

test("resolveLegacyHash translates 4.x hub anchors and v1.38 aliases, preserves query strings, and safely no-ops on normal/unknown hashes", async () => {
  const { resolveLegacyHash, applyLegacyHashTranslation } = await import("../site/lib/legacy-hash.mjs");
  const { buildRedirectContext } = await import("../site/lib/redirects.mjs");
  const { routeIndex } = await buildRedirectContext();

  // 4.x component hub anchors
  assert.deepEqual(resolveLegacyHash("/theme/", "#c-button", "?from=bookmark", routeIndex), {
    path: "/components/j3button/",
    fullPath: "/theme/components/j3button/",
    hash: "",
    search: "?from=bookmark",
    url: "/theme/components/j3button/?from=bookmark",
    samePage: false,
    targetId: "",
  });

  assert.deepEqual(resolveLegacyHash("/theme/reference/", "#c-button--states", "?tab=1", routeIndex), {
    path: "/components/j3button/",
    fullPath: "/theme/components/j3button/",
    hash: "#states",
    search: "?tab=1",
    url: "/theme/components/j3button/?tab=1#states",
    samePage: false,
    targetId: "states",
  });

  assert.deepEqual(resolveLegacyHash("/theme/", "#c-button--keyboard-and-accessibility", "", routeIndex), {
    path: "/components/j3button/",
    fullPath: "/theme/components/j3button/",
    hash: "#accessibility",
    search: "",
    url: "/theme/components/j3button/#accessibility",
    samePage: false,
    targetId: "accessibility",
  });

  assert.deepEqual(resolveLegacyHash("/theme/", "#c-button--do-and-dont", "", routeIndex), {
    path: "/components/j3button/",
    fullPath: "/theme/components/j3button/",
    hash: "#usage",
    search: "",
    url: "/theme/components/j3button/#usage",
    samePage: false,
    targetId: "usage",
  });
  // v1.38's gallery pages, and the second view of the graph page.
  assert.equal(resolveLegacyHash("/theme/", "#gallery-trade-operations", "", routeIndex)?.url, "/theme/gallery-trade-operations/");
  assert.equal(resolveLegacyHash("/theme/", "#gallery-graph-crown", "", routeIndex)?.url, "/theme/gallery-graph/#crown");
  assert.equal(resolveLegacyHash("/theme/", "#gallery-unknown", "", routeIndex), null);

  assert.deepEqual(resolveLegacyHash("/theme/", "#c-button--anatomy", "", routeIndex), {
    path: "/components/j3button/",
    fullPath: "/theme/components/j3button/",
    hash: "#usage",
    search: "",
    url: "/theme/components/j3button/#usage",
    samePage: false,
    targetId: "usage",
  });

  const componentsExport = await readJson("exports/ui/components.json");
  const landedSet = new Set(componentsExport.components.map((c) => c.id));
  assert.equal(landedSet.has("j3i3windowframe"), false);
  assert.equal(landedSet.has("j3repeater"), false);

  assert.equal(resolveLegacyHash("/theme/", "#c-checkbox", "", routeIndex)?.url, "/theme/components/j3checkbox/");
  assert.equal(resolveLegacyHash("/theme/", "#c-field", "", routeIndex)?.url, "/theme/components/j3field/");
  assert.equal(resolveLegacyHash("/theme/", "#c-loading-indicator", "", routeIndex)?.url, "/theme/components/j3loadingindicator/");
  assert.equal(resolveLegacyHash("/theme/", "#c-i3-window-frame", "", routeIndex)?.url, "/theme/components/");
  assert.equal(resolveLegacyHash("/theme/", "#c-repeater", "", routeIndex)?.url, "/theme/components/");

  // Future component in custom routeIndex
  const futureIndex = { ...routeIndex, components: [...routeIndex.components, "j3textfield"] };
  assert.equal(
    resolveLegacyHash("/theme/", "#c-text-field--api", "?v=5", futureIndex)?.url,
    "/theme/components/j3textfield/?v=5#api",
  );

  // 4.x document, decision, token, family, specimen, fixture, and component-states hub anchors
  assert.equal(resolveLegacyHash("/theme/", "#d-identity", "?q=1", routeIndex)?.url, "/theme/introduction/?q=1");
  assert.equal(resolveLegacyHash("/theme/", "#d-foundations", "", routeIndex)?.url, "/theme/colour/");
  assert.equal(resolveLegacyHash("/theme/", "#d-accessibility", "", routeIndex)?.url, "/theme/checklist/");
  assert.equal(resolveLegacyHash("/theme/", "#d-decisions", "", routeIndex)?.url, "/theme/changelog/#releases");
  assert.equal(
    resolveLegacyHash("/theme/reference/", "#d-decisions--d-024", "?ref=old", routeIndex)?.url,
    "/theme/changelog/?ref=old#releases",
  );
  assert.equal(
    resolveLegacyHash("/theme/changelog/", "#d-decisions--d-024", "", routeIndex)?.url,
    "/theme/changelog/#releases",
  );
  assert.equal(
    resolveLegacyHash("/theme/changelog/", "#releases", "", routeIndex),
    null,
    "canonical #releases on /changelog/ must no-op to avoid redirect loops",
  );
  assert.equal(
    resolveLegacyHash("/theme/", "#t-color-text-default", "?profile=default", routeIndex)?.url,
    "/theme/tokens/?profile=default#all-tokens",
  );
  assert.equal(
    resolveLegacyHash("/theme/reference/", "#tp-extended-color-text-default", "", routeIndex)?.url,
    "/theme/tokens/#all-tokens",
  );
  assert.equal(
    resolveLegacyHash("/theme/tokens/", "#t-color-text-default", "", routeIndex)?.url,
    "/theme/tokens/#all-tokens",
  );
  assert.equal(
    resolveLegacyHash("/theme/tokens/", "#all-tokens", "", routeIndex),
    null,
    "canonical #all-tokens on /tokens/ must no-op to avoid redirect loops",
  );
  assert.equal(resolveLegacyHash("/theme/", "#f-actions", "", routeIndex)?.url, "/theme/components/#cat-actions");
  assert.equal(resolveLegacyHash("/theme/", "#f-display", "", routeIndex)?.url, "/theme/components/#cat-data-display");
  assert.equal(resolveLegacyHash("/theme/", "#f-foundations", "", routeIndex)?.url, "/theme/colour/");
  assert.equal(resolveLegacyHash("/theme/", "#s-text-ladder", "", routeIndex)?.url, "/theme/colour/#canvas-and-text");
  assert.equal(
    resolveLegacyHash("/theme/", "#s-selection-focus", "", routeIndex)?.url,
    "/theme/focus-and-selection/#focus-ring",
  );
  assert.equal(
    resolveLegacyHash("/theme/reference/", "#s-stress", "?from=old", routeIndex)?.url,
    "/theme/checklist/?from=old#gates",
  );
  assert.equal(
    resolveLegacyHash("/theme/reference/", "#fx-overflow", "", routeIndex)?.url,
    "/theme/checklist/#gates",
  );
  assert.equal(
    resolveLegacyHash("/theme/reference/", "#button-states", "?from=hub", routeIndex)?.url,
    "/theme/components/j3button/?from=hub#states",
  );
  assert.equal(
    resolveLegacyHash("/theme/components/button/", "#button-states", "?tab=1", routeIndex)?.url,
    "/theme/components/j3button/?tab=1#states",
  );
  assert.equal(
    resolveLegacyHash("/theme/components/j3button/", "#button-states", "", routeIndex)?.url,
    "/theme/components/j3button/#states",
  );
  assert.equal(
    resolveLegacyHash("/theme/reference/", "#loading-indicator-states", "", routeIndex)?.url,
    "/theme/components/j3loadingindicator/#states",
  );
  assert.equal(
    resolveLegacyHash("/theme/reference/", "#scrollbar-states", "", routeIndex)?.url,
    "/theme/components/j3scrollarea/#states",
  );
  assert.equal(
    resolveLegacyHash("/theme/reference/", "#i3-window-frame-states", "", routeIndex)?.url,
    "/theme/components/#overview",
  );
  assert.equal(
    resolveLegacyHash("/theme/components/i3-window-frame/", "#i3-window-frame-states", "", routeIndex)?.url,
    "/theme/components/#overview",
  );

  // v1.38 renamed section aliases (same-page), including all pinned component-index aliases
  const samePageChecks = [
    ["/theme/components/j3button/", "#keyboard-and-accessibility", "?x=1", "/theme/components/j3button/?x=1#accessibility", "accessibility"],
    ["/theme/components/j3button/", "#do-and-dont", "", "/theme/components/j3button/#usage", "usage"],
    ["/theme/components/j3button/", "#button-states", "", "/theme/components/j3button/#states", "states"],
    ["/theme/install/", "#add-the-package", "?pm=pnpm", "/theme/install/?pm=pnpm#install-the-package", "install-the-package"],
    ["/theme/install/", "#import-styles", "", "/theme/install/#import-the-styles-once", "import-the-styles-once"],
    ["/theme/install/", "#without-vue", "", "/theme/install/#install-the-package", "install-the-package"],
    ["/theme/use-in-vue/", "#provider-setup", "", "/theme/use-in-vue/#provide-inject", "provide-inject"],
    ["/theme/use-with-agents/", "#agent-prompt", "", "/theme/use-with-agents/#prompt", "prompt"],
    ["/theme/use-with-agents/", "#machine-readable-files", "", "/theme/use-with-agents/#agent-files", "agent-files"],
    ["/theme/build-docs/", "#templates", "", "/theme/build-docs/#getting-started", "getting-started"],
    ["/theme/introduction/", "#principles-at-a-glance", "?x=1", "/theme/introduction/?x=1#principles", "principles"],
    ["/theme/principles/", "#design-principles", "", "/theme/principles/#black-first", "black-first"],
    ["/theme/type/", "#scale", "", "/theme/type/#reading", "reading"],
    ["/theme/type/", "#type-scale", "", "/theme/type/#reading", "reading"],
    ["/theme/type/", "#numbers", "", "/theme/type/#values", "values"],
    ["/theme/type/", "#numerals", "", "/theme/type/#values", "values"],
    ["/theme/type/", "#fonts", "", "/theme/type/#families", "families"],
    ["/theme/colour/", "#status-colours", "", "/theme/colour/#statuses", "statuses"],
    ["/theme/spacing-and-density/", "#scale", "", "/theme/spacing-and-density/#spacing-steps", "spacing-steps"],
    ["/theme/motion/", "#durations", "", "/theme/motion/#tokens", "tokens"],
    ["/theme/forms/", "#validation-and-recovery", "", "/theme/forms/#field-layout", "field-layout"],
    ["/theme/tables-and-filters/", "#filtering-and-selection", "", "/theme/tables-and-filters/#sorting-and-filtering", "sorting-and-filtering"],
    ["/theme/chat/", "#conversation-flow", "", "/theme/chat/#messages", "messages"],
    ["/theme/dashboards/", "#panel-isolation", "", "/theme/dashboards/#trade", "trade"],
    ["/theme/finance-patterns/", "#finance-composition", "", "/theme/finance-patterns/#balance-and-privacy", "balance-and-privacy"],
    ["/theme/icons/", "#icon-set", "", "/theme/icons/#the-set", "the-set"],
    ["/theme/icons/", "#sizing-and-stroke", "", "/theme/icons/#sizes", "sizes"],
    ["/theme/scrollbar/", "#indicator-behaviour", "", "/theme/scrollbar/#frozen-states", "frozen-states"],
    ["/theme/scrollbar/", "#scroll-memory", "", "/theme/scrollbar/#state-table", "state-table"],
    ["/theme/tokens/", "#token-groups", "", "/theme/tokens/#all-tokens", "all-tokens"],
    ["/theme/checklist/", "#keyboard", "", "/theme/checklist/#gates", "gates"],
    ["/theme/checklist/", "#visual-and-motion", "", "/theme/checklist/#gates", "gates"],
    ["/theme/focus-and-selection/", "#focus-rings", "", "/theme/focus-and-selection/#focus-ring", "focus-ring"],
    ["/theme/focus-and-selection/", "#selection-rules", "", "/theme/focus-and-selection/#selection", "selection"],
    ["/theme/contrast/", "#contrast-targets", "", "/theme/contrast/#exceptions", "exceptions"],
    ["/theme/contrast/", "#approved-exceptions", "", "/theme/contrast/#exceptions", "exceptions"],
    ["/theme/editor-colour-scheme/", "#syntax-roles", "", "/theme/editor-colour-scheme/#tokens", "tokens"],
    ["/theme/editor-syntax/", "#language-samples", "", "/theme/editor-syntax/#typescript", "typescript"],
    ["/theme/editor-chrome/", "#chrome-layout", "", "/theme/editor-chrome/#chrome-sample", "chrome-sample"],
    ["/theme/editor-diff/", "#diff-markers", "", "/theme/editor-diff/#side-by-side", "side-by-side"],
    ["/theme/editor-terminal/", "#terminal-output", "", "/theme/editor-terminal/#session", "session"],
    ["/theme/editor-exports/", "#role-mapping", "", "/theme/editor-exports/#targets", "targets"],
    ["/theme/components/", "#tools", "?from=bookmark", "/theme/components/?from=bookmark#cat-developer-tools", "cat-developer-tools"],
    ["/theme/components/", "#editors-and-tools", "?from=bookmark", "/theme/components/?from=bookmark#cat-developer-tools", "cat-developer-tools"],
    ["/theme/components/", "#data", "?from=bookmark", "/theme/components/?from=bookmark#cat-data-display", "cat-data-display"],
    ["/theme/components/", "#data-display", "?from=bookmark", "/theme/components/?from=bookmark#cat-data-display", "cat-data-display"],
    ["/theme/components/", "#cat-data", "", "/theme/components/#cat-data-display", "cat-data-display"],
    ["/theme/components/", "#cat-media", "", "/theme/components/#cat-documents-and-media", "cat-documents-and-media"],
    ["/theme/components/", "#media", "", "/theme/components/#cat-documents-and-media", "cat-documents-and-media"],
    ["/theme/components/", "#actions", "", "/theme/components/#cat-actions", "cat-actions"],
    ["/theme/components/", "#forms", "", "/theme/components/#cat-forms", "cat-forms"],
    ["/theme/components/", "#navigation", "", "/theme/components/#cat-navigation", "cat-navigation"],
    ["/theme/components/", "#charts", "", "/theme/components/#cat-charts", "cat-charts"],
    ["/theme/components/", "#feedback", "", "/theme/components/#cat-feedback", "cat-feedback"],
    ["/theme/components/", "#overlays", "", "/theme/components/#cat-overlays", "cat-overlays"],
    ["/theme/components/", "#chat", "", "/theme/components/#cat-messaging", "cat-messaging"],
    ["/theme/components/", "#vue-utilities", "", "/theme/components/#cat-layout", "cat-layout"],
  ];
  for (const [pathname, hash, search, expectedUrl, expectedTargetId] of samePageChecks) {
    const res = resolveLegacyHash(pathname, hash, search, routeIndex);
    assert.ok(res, `expected translation for ${pathname}${hash}`);
    assert.equal(res.samePage, true, `${pathname}${hash} should be same-page`);
    assert.equal(res.url, expectedUrl);
    assert.equal(res.targetId, expectedTargetId);
  }

  // Safe no-ops: canonical anchors, unknown anchors, empty, #main, malformed encoding
  for (const [pathname, hash] of [
    ["/theme/", ""],
    ["/theme/", "#"],
    ["/theme/", "#main"],
    ["/theme/", "#overview"],
    ["/theme/", "#unknown-anchor"],
    ["/theme/", "#%E0%A4%A"],
    ["/theme/components/j3button/", "#api"],
    ["/theme/components/j3button/", "#accessibility"],
    ["/theme/components/j3button/", "#unknown"],
    ["/theme/spacing-and-density/", "#spacing-steps"],
    ["/theme/type/", "#reading"],
    ["/theme/components/", "#cat-data-display"],
    ["/theme/", "#d-not-a-real-doc"],
    ["/theme/components/j3button/", "#constructor"],
    ["/theme/type/", "#toString"],
    ["/theme/reference/", "#unknown-bogus-states"],
    ["/theme/reference/", "#constructor-states"],
  ]) {
    assert.equal(resolveLegacyHash(pathname, hash, "", routeIndex), null, `expected no-op for ${pathname}${hash}`);
  }
  assert.equal(resolveLegacyHash("/theme/", "#c-constructor", "", routeIndex)?.url, "/theme/components/");

  // Browser helper: cross-page uses location.replace
  let replaced = null;
  const crossWin = {
    location: { pathname: "/theme/", hash: "#c-button", search: "?a=1", replace: (u) => { replaced = u; } },
    history: { state: null, replaceState: () => { throw new Error("replaceState must not be called for cross-page"); } },
    document: { getElementById: () => null },
  };
  applyLegacyHashTranslation(routeIndex, crossWin);
  assert.equal(replaced, "/theme/components/j3button/?a=1");

  // Browser helper: same-page uses history.replaceState + scroll + focus
  let pushedUrl = null;
  let scrolled = false;
  let focusedOpts = null;
  const attrs = new Map();
  const targetEl = {
    scrollIntoView: () => { scrolled = true; },
    hasAttribute: (k) => attrs.has(k),
    setAttribute: (k, v) => { attrs.set(k, v); },
    focus: (opts) => { focusedOpts = opts; },
  };
  const sameWin = {
    location: {
      pathname: "/theme/components/j3button/",
      hash: "#keyboard-and-accessibility",
      search: "?b=2",
      replace: () => { throw new Error("location.replace must not be called for same-page"); },
    },
    history: { state: { k: 1 }, replaceState: (_s, _t, u) => { pushedUrl = u; } },
    document: { getElementById: (id) => (id === "accessibility" ? targetEl : null) },
  };
  applyLegacyHashTranslation(routeIndex, sameWin);
  assert.equal(pushedUrl, "/theme/components/j3button/?b=2#accessibility");
  assert.equal(scrolled, true);
  assert.equal(attrs.get("tabindex"), "-1");
  assert.deepEqual(focusedOpts, { preventScroll: true });

  // Browser helper: /components/?from=bookmark#tools rewrites, preserves query, and focuses #cat-developer-tools
  let toolsUrl = null;
  let toolsScrolled = false;
  let toolsFocused = null;
  const toolsAttrs = new Map();
  const toolsEl = {
    scrollIntoView: () => { toolsScrolled = true; },
    hasAttribute: (k) => toolsAttrs.has(k),
    setAttribute: (k, v) => { toolsAttrs.set(k, v); },
    focus: (opts) => { toolsFocused = opts; },
  };
  const toolsWin = {
    location: {
      pathname: "/theme/components/",
      hash: "#tools",
      search: "?from=bookmark",
      replace: () => { throw new Error("location.replace must not be called for same-page"); },
    },
    history: { state: null, replaceState: (_s, _t, u) => { toolsUrl = u; } },
    document: { getElementById: (id) => (id === "cat-developer-tools" ? toolsEl : null) },
  };
  applyLegacyHashTranslation(routeIndex, toolsWin);
  assert.equal(toolsUrl, "/theme/components/?from=bookmark#cat-developer-tools");
  assert.equal(toolsScrolled, true);
  assert.equal(toolsAttrs.get("tabindex"), "-1");
  assert.deepEqual(toolsFocused, { preventScroll: true });
});

test("inline redirect script and resolveLegacyHash maintain exact parity across all hub, alias, component, and passthrough cases", async () => {
  const { buildRedirectContext, renderRedirectHtml } = await import("../site/lib/redirects.mjs");
  const { resolveLegacyHash } = await import("../site/lib/legacy-hash.mjs");
  const { redirects, routeIndex } = await buildRedirectContext();
  const byFrom = new Map(redirects.map((entry) => [entry.from, entry]));

  const parityCases = [
    ["/reference/", "", ""],
    ["/reference/", "?q=1", ""],
    ["/reference/", "?q=1", "#c-button"],
    ["/reference/", "?q=1", "#c-button--states"],
    ["/reference/", "?q=1", "#c-button--keyboard-and-accessibility"],
    ["/reference/", "", "#c-button--do-and-dont"],
    ["/reference/", "", "#c-button--unknown-section"],
    ["/reference/", "", "#c-field"],
    ["/reference/", "", "#c-loading-indicator--api"],
    ["/reference/", "", "#c-scrollbar"],
    ["/reference/", "", "#c-i3-window-frame"],
    ["/reference/", "", "#c-i3-window-frame--states"],
    ["/reference/", "?q=1", "#d-identity"],
    ["/reference/", "", "#d-foundations"],
    ["/reference/", "", "#d-foundations--type-scale"],
    ["/reference/", "", "#d-accessibility--focus"],
    ["/reference/", "", "#d-decisions"],
    ["/reference/", "?ref=old", "#d-decisions--d-024"],
    ["/reference/", "?profile=default", "#t-color-text-default"],
    ["/reference/", "", "#tp-extended-color-text-default"],
    ["/reference/", "", "#f-actions"],
    ["/reference/", "", "#f-developer"],
    ["/reference/", "", "#f-unknown-family"],
    ["/reference/", "", "#s-text-ladder"],
    ["/reference/", "", "#s-selection-focus"],
    ["/reference/", "?from=old", "#s-stress"],
    ["/reference/", "", "#fx-overflow"],
    ["/reference/", "?from=hub", "#button-states"],
    ["/reference/", "", "#loading-indicator-states"],
    ["/reference/", "", "#scrollbar-states"],
    ["/reference/", "", "#i3-window-frame-states"],
    ["/reference/", "", "#unknown-bogus-states"],
    ["/reference/", "", "#constructor-states"],
    ["/reference/", "?q=1", "#custom-anchor"],
    ["/reference/", "", "#C-Button--Keyboard-And-Accessibility"],
    ["/reference/", "", "#%E0%A4%A"],
    ["/reference/decisions/", "?ref=old", "#d-decisions--d-024"],
    ["/reference/fixtures/", "", "#fx-wrap"],
    ["/foundations/", "", "#d-foundations--motion"],
    ["/components/button/", "?tab=vue", "#do-and-dont"],
    ["/components/button/", "?tab=vue", "#button-states"],
    ["/components/button/", "?tab=vue", "#api"],
    ["/components/field/", "", "#field-states"],
    ["/components/switch/", "", "#keyboard-and-accessibility"],
    ["/components/i3-window-frame/", "?from=bookmark", "#tools"],
    ["/components/i3-window-frame/", "?from=bookmark", "#editors-and-tools"],
    ["/components/i3-window-frame/", "?from=bookmark", "#data"],
    ["/components/i3-window-frame/", "?from=bookmark", "#data-display"],
    ["/components/i3-window-frame/", "", "#i3-window-frame-states"],
    ["/ports/windows/", "?v=5", "#install"],
  ];

  const scriptCache = new Map();
  for (const [from, search, hash] of parityCases) {
    const entry = byFrom.get(from);
    assert.ok(entry, `missing redirect entry for parity test: ${from}`);
    let script = scriptCache.get(from);
    if (!script) {
      const html = renderRedirectHtml(entry, routeIndex);
      script = extractInlineScripts(parse(html))[0];
      scriptCache.set(from, script);
    }
    const inlineDest = runRedirectScript(script, { pathname: entry.fromFullPath, search, hash });
    const resolved = resolveLegacyHash(entry.toFullPath, hash, search, routeIndex);
    const normSearch = search === "?" ? "" : search;
    const expectedDest = resolved ? resolved.url : `${entry.toFullPath}${normSearch}${hash}`;
    assert.equal(
      inlineDest,
      expectedDest,
      `inline redirect script and resolveLegacyHash disagree for ${from}${search}${hash}`,
    );
  }
});

test("CI selector keeps tests/browser/site-links.spec.js on core without widening to ports", async () => {
  const registry = await readJson("scripts/ci/proofs.json");
  const selected = ciPlan({
    registry,
    event: "pull_request",
    paths: ["tests/browser/site-links.spec.js"],
  });
  assert.deepEqual(selected.ports, []);
  assert.equal(selected.windows, false);
});

test("withVitePressBuildLock serializes concurrent callers, recovers stale locks, and runs parallel VitePress builds cleanly", async (t) => {
  const { withVitePressBuildLock } = await import("../site/lib/build-lock.mjs");
  const scratch = await fs.mkdtemp(path.join(tmpdir(), "vp-lock-test-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  // 1. Concurrent async callers never overlap inside the critical section
  const lockDir = path.join(scratch, "serial.lock");
  let active = 0;
  let maxActive = 0;
  const order = [];
  await Promise.all([
    withVitePressBuildLock(
      async () => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        order.push("a:start");
        await new Promise((r) => setTimeout(r, 80));
        order.push("a:end");
        active -= 1;
      },
      { lockDir, pollMs: 15, timeoutMs: 5000 },
    ),
    withVitePressBuildLock(
      async () => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        order.push("b:start");
        await new Promise((r) => setTimeout(r, 40));
        order.push("b:end");
        active -= 1;
      },
      { lockDir, pollMs: 15, timeoutMs: 5000 },
    ),
  ]);
  assert.equal(maxActive, 1, "lock must prevent overlapping critical sections");
  assert.equal(order.length, 4);
  await assert.rejects(fs.access(lockDir), "lock dir must be removed after completion");

  // 2. Lock is released even when the wrapped function throws
  await assert.rejects(
    withVitePressBuildLock(
      async () => {
        throw new Error("boom");
      },
      { lockDir, pollMs: 15, timeoutMs: 5000 },
    ),
    /boom/,
  );
  await assert.rejects(fs.access(lockDir), "lock dir must be removed when callback throws");

  // 3. Stale lock owned by a dead PID is recovered automatically
  const deadChild = spawnSync(process.execPath, ["-e", ""], { encoding: "utf8" });
  assert.ok(deadChild.pid > 0, "expected a exited child PID");
  const deadLockDir = path.join(scratch, "dead-pid.lock");
  await fs.mkdir(deadLockDir, { recursive: true });
  await fs.writeFile(
    path.join(deadLockDir, "owner.json"),
    JSON.stringify({ pid: deadChild.pid, createdAt: Date.now(), token: "stale-dead" }),
    "utf8",
  );
  let recoveredDead = false;
  await withVitePressBuildLock(
    async () => {
      recoveredDead = true;
    },
    { lockDir: deadLockDir, pollMs: 15, timeoutMs: 5000, staleMs: 60_000 },
  );
  assert.equal(recoveredDead, true, "stale lock from dead PID must be recovered");
  await assert.rejects(fs.access(deadLockDir));

  // 4. Aged lock held by a LIVE PID past staleMs must NOT be evicted (a4.1)
  const liveAgedLockDir = path.join(scratch, "live-aged.lock");
  await fs.mkdir(liveAgedLockDir, { recursive: true });
  await fs.writeFile(
    path.join(liveAgedLockDir, "owner-live-token.json"),
    JSON.stringify({ pid: process.pid, createdAt: Date.now() - 600_000, token: "live-token" }),
    "utf8",
  );
  await assert.rejects(
    withVitePressBuildLock(
      async () => {},
      { lockDir: liveAgedLockDir, pollMs: 15, timeoutMs: 120, staleMs: 30 },
    ),
    /Timed out/,
    "live PID lock past staleMs must never be evicted",
  );
  await fs.access(path.join(liveAgedLockDir, "owner-live-token.json"));

  // 4b. Competing stale recoverers on a dead-PID lock keep strict mutual exclusion (a4.1)
  const raceDeadLockDir = path.join(scratch, "race-dead.lock");
  await fs.mkdir(raceDeadLockDir, { recursive: true });
  await fs.writeFile(
    path.join(raceDeadLockDir, "owner-dead-race.json"),
    JSON.stringify({ pid: deadChild.pid, createdAt: Date.now() - 600_000, token: "dead-race" }),
    "utf8",
  );
  let raceActive = 0;
  let raceMaxActive = 0;
  const runRecoverer = () =>
    withVitePressBuildLock(
      async () => {
        raceActive += 1;
        raceMaxActive = Math.max(raceMaxActive, raceActive);
        await new Promise((r) => setTimeout(r, 45));
        raceActive -= 1;
      },
      { lockDir: raceDeadLockDir, pollMs: 10, timeoutMs: 5000, staleMs: 30 },
    );
  await Promise.all([runRecoverer(), runRecoverer(), runRecoverer(), runRecoverer()]);
  assert.equal(raceMaxActive, 1, "competing stale recoverers must never overlap inside the lock");
  await assert.rejects(fs.access(raceDeadLockDir));

  // 4c. Empty orphaned lock dir past staleMs grace period is recovered automatically
  const agedLockDir = path.join(scratch, "aged.lock");
  await fs.mkdir(agedLockDir, { recursive: true });
  await new Promise((r) => setTimeout(r, 60));
  let recoveredAged = false;
  await withVitePressBuildLock(
    async () => {
      recoveredAged = true;
    },
    { lockDir: agedLockDir, pollMs: 15, timeoutMs: 5000, staleMs: 30 },
  );
  assert.equal(recoveredAged, true, "aged empty lock dir must be recovered");
  await assert.rejects(fs.access(agedLockDir));

  // 4d. Unexpected non-empty entry in lockDir where rmdir fails must respect timeoutMs deadline (a5.2)
  const blockedLockDir = path.join(scratch, "blocked-unexpected.lock");
  await fs.mkdir(blockedLockDir, { recursive: true });
  await fs.writeFile(path.join(blockedLockDir, "unexpected-marker.txt"), "keep", "utf8");
  const blockedStart = Date.now();
  await assert.rejects(
    withVitePressBuildLock(
      async () => {},
      { lockDir: blockedLockDir, pollMs: 15, timeoutMs: 60, staleMs: 10 },
    ),
    /Timed out/,
    "failed rmdir on unexpected lockDir entry must still respect timeoutMs deadline",
  );
  assert.ok(Date.now() - blockedStart < 1000, "deadline timeout must return promptly");

  // 4e. Waiter whose pollMs exceeds timeoutMs must cap sleep and never enter callback after deadline (a6.1)
  const capLockDir = path.join(scratch, "deadline-cap.lock");
  let waiterEntered = false;
  let releaseHolder;
  const holderReady = new Promise((resolve) => {
    releaseHolder = resolve;
  });
  const holderPromise = withVitePressBuildLock(
    async () => {
      releaseHolder();
      await new Promise((r) => setTimeout(r, 120));
    },
    { lockDir: capLockDir, pollMs: 10, timeoutMs: 5000 },
  );
  await holderReady;
  const capStart = Date.now();
  await assert.rejects(
    withVitePressBuildLock(
      async () => {
        waiterEntered = true;
      },
      { lockDir: capLockDir, pollMs: 400, timeoutMs: 50 },
    ),
    /Timed out/,
    "waiter with pollMs > timeoutMs must time out instead of entering callback after holder releases past deadline",
  );
  const capElapsed = Date.now() - capStart;
  await holderPromise;
  assert.equal(waiterEntered, false, "timed-out waiter must never execute callback");
  assert.ok(capElapsed < 250, `sleep must be capped at remaining timeout budget, elapsed=${capElapsed}ms`);

  // 5. Two parallel real VitePress builds serialized by withVitePressBuildLock both succeed cleanly
  const outA = path.join(scratch, "dist-a");
  const cacheA = path.join(scratch, "cache-a");
  const outB = path.join(scratch, "dist-b");
  const cacheB = path.join(scratch, "cache-b");
  const [resA, resB] = await Promise.all([
    withVitePressBuildLock(() =>
      runAsyncCommand("pnpm", ["exec", "vitepress", "build", "site", "--outDir", outA, "--cacheDir", cacheA], {
        cwd: repoRoot,
      }),
    ),
    withVitePressBuildLock(() =>
      runAsyncCommand("pnpm", ["exec", "vitepress", "build", "site", "--outDir", outB, "--cacheDir", cacheB], {
        cwd: repoRoot,
      }),
    ),
  ]);
  assert.equal(resA.status, 0, `parallel build A failed:\n${resA.stdout}\n${resA.stderr}`);
  assert.equal(resB.status, 0, `parallel build B failed:\n${resB.stdout}\n${resB.stderr}`);
});

test("built site emits valid redirect pages and real prerendered 404.html under dist/", async (t) => {
  const { buildRedirectContext } = await import("../site/lib/redirects.mjs");
  const { LEGACY_HASH_DATA, resolveLegacyHash, toSitePath } = await import("../site/lib/legacy-hash.mjs");
  const { withVitePressBuildLock } = await import("../site/lib/build-lock.mjs");
  const { detailed, redirects, routeIndex } = await buildRedirectContext();

  const outDir = await fs.mkdtemp(path.join(tmpdir(), "site-links-dist-"));
  const cacheDir = await fs.mkdtemp(path.join(tmpdir(), "site-links-cache-"));
  t.after(async () => {
    await fs.rm(outDir, { recursive: true, force: true });
    await fs.rm(cacheDir, { recursive: true, force: true });
  });

  const build = await withVitePressBuildLock(() =>
    spawnSync("pnpm", ["exec", "vitepress", "build", "site", "--outDir", outDir, "--cacheDir", cacheDir], {
      cwd: repoRoot,
      encoding: "utf8",
    }),
  );
  assert.equal(build.status, 0, `vitepress build failed:\n${build.stdout}\n${build.stderr}`);

  // Collect all real id attributes on every built canonical HTML page
  const idsByPath = new Map();
  for (const route of detailed.orderedRoutes) {
    const html = await fs.readFile(path.join(outDir, route.outputHtml), "utf8");
    const ids = new Set();
    walkMarkup(parse(html), (node) => {
      const id = attribute(node, "id");
      if (id) ids.add(id);
    });
    idsByPath.set(route.path, ids);
  }

  function assertFragmentExists(urlStr, label) {
    const hashIndex = urlStr.indexOf("#");
    const withoutHash = hashIndex >= 0 ? urlStr.slice(0, hashIndex) : urlStr;
    const withoutQuery = withoutHash.split("?")[0];
    const targetPath = toSitePath(withoutQuery, routeIndex.base);
    const ids = idsByPath.get(targetPath);
    assert.ok(ids, `${label}: target page ${targetPath} (from ${urlStr}) is not a built canonical HTML page`);
    if (hashIndex >= 0) {
      const frag = urlStr.slice(hashIndex + 1);
      if (frag) {
        assert.ok(
          ids.has(frag),
          `${label}: target fragment #${frag} does not exist as an id in built ${targetPath} (${urlStr})`,
        );
      }
    }
  }

  // Crawl every generated redirect HTML in the built output
  for (const entry of redirects) {
    const htmlPath = path.join(outDir, entry.outputHtml);
    const html = await fs.readFile(htmlPath, "utf8");
    assert.match(html, /^<!doctype html>/i, `${entry.outputHtml}: missing doctype`);
    assert.doesNotMatch(html, /\/_astro\//, `${entry.outputHtml}: leftover _astro reference`);
    assert.doesNotMatch(html, LITERAL_COLOR_RE, `${entry.outputHtml}: contains literal colour`);
    assert.doesNotMatch(html, /81\.25%/, `${entry.outputHtml}: must not set 81.25% root font-size`);

    const doc = parse(html);
    let refreshContent = null;
    let canonicalHref = null;
    let robotsContent = null;
    let fallbackLinkHref = null;
    let mainFound = false;
    const badPaths = [];

    walkMarkup(doc, (node) => {
      if (node.tagName === "meta") {
        const httpEquiv = (attribute(node, "http-equiv") ?? "").toLowerCase();
        const name = (attribute(node, "name") ?? "").toLowerCase();
        if (httpEquiv === "refresh") refreshContent = attribute(node, "content");
        if (name === "robots") robotsContent = attribute(node, "content");
      }
      if (node.tagName === "link" && attribute(node, "rel") === "canonical") {
        canonicalHref = attribute(node, "href");
      }
      if (node.tagName === "main" && attribute(node, "id") === "main") {
        mainFound = true;
      }
      if (node.tagName === "a" && !fallbackLinkHref) {
        fallbackLinkHref = attribute(node, "href");
      }
      for (const attrName of ["href", "src"]) {
        const val = attribute(node, attrName);
        if (val && val.startsWith("/") && !val.startsWith("//") && !val.startsWith("/theme/")) {
          badPaths.push(`${attrName}=${val}`);
        }
      }
    });

    assert.equal(refreshContent, `0;url=${entry.toFullPath}`, `${entry.outputHtml}: wrong meta refresh`);
    assert.equal(canonicalHref, entry.toUrl, `${entry.outputHtml}: wrong canonical href`);
    assert.equal(robotsContent, "noindex", `${entry.outputHtml}: missing noindex robots meta`);
    assert.equal(mainFound, true, `${entry.outputHtml}: missing <main id="main">`);
    assert.equal(fallbackLinkHref, entry.toFullPath, `${entry.outputHtml}: missing accessible fallback link`);
    assert.deepEqual(badPaths, [], `${entry.outputHtml}: root-absolute links outside /theme/`);

    const scripts = extractInlineScripts(doc);
    assert.ok(scripts.length >= 1, `${entry.outputHtml}: missing inline redirect script`);
    assert.match(scripts[0], /location\.replace\(/, `${entry.outputHtml}: inline script must use location.replace`);
    assert.match(scripts[0], /location\.search/, `${entry.outputHtml}: inline script must preserve location.search`);
    assert.match(scripts[0], /location\.hash/, `${entry.outputHtml}: inline script must read location.hash`);
  }

  // Execute the built inline redirect scripts in Node VM to verify query/hash preservation, translation, and real target fragments
  const refDoc = parse(await fs.readFile(path.join(outDir, "reference/index.html"), "utf8"));
  const refScript = extractInlineScripts(refDoc)[0];
  for (const [hash, search, expected] of [
    ["", "?q=1", "/theme/introduction/?q=1"],
    ["#c-button--keyboard-and-accessibility", "?q=1", "/theme/components/j3button/?q=1#accessibility"],
    ["#d-decisions", "?q=1", "/theme/changelog/?q=1#releases"],
    ["#d-decisions--d-024", "?q=1", "/theme/changelog/?q=1#releases"],
    ["#t-color-text-default", "?q=1", "/theme/tokens/?q=1#all-tokens"],
    ["#tp-extended-color-text-default", "?q=1", "/theme/tokens/?q=1#all-tokens"],
    ["#s-stress", "?q=1", "/theme/checklist/?q=1#gates"],
    ["#s-non-examples", "?q=1", "/theme/checklist/?q=1#gates"],
    ["#x-glass", "?q=1", "/theme/checklist/?q=1#gates"],
    ["#fx-overflow", "?q=1", "/theme/checklist/?q=1#gates"],
    ["#for-agents", "?q=1", "/theme/use-with-agents/?q=1#prompt"],
    ["#stress-and-non-examples", "?q=1", "/theme/checklist/?q=1#gates"],
    ["#references", "?q=1", "/theme/introduction/?q=1#principles"],
    ["#d-consume--the-short-prompt", "?q=1", "/theme/use-with-agents/?q=1#prompt"],
    ["#d-figma-bridge", "?q=1", "/theme/tokens/?q=1#all-tokens"],
    ["#d-figma-bridge--supported-mapping", "?q=1", "/theme/tokens/?q=1#all-tokens"],
    ["#d-foundations--spacing-and-density-d-009", "?q=1", "/theme/spacing-and-density/?q=1#spacing-steps"],
    ["#button-states", "?q=1", "/theme/components/j3button/?q=1#states"],
    ["#i3-window-frame-states", "?q=1", "/theme/components/?q=1#overview"],
  ]) {
    const out = runRedirectScript(refScript, { pathname: "/theme/reference/", search, hash });
    assert.equal(out, expected);
    assertFragmentExists(out, `reference/index.html ${hash}`);
  }
  assert.equal(
    runRedirectScript(refScript, { pathname: "/theme/reference/", search: "?q=1", hash: "#custom-anchor" }),
    "/theme/introduction/?q=1#custom-anchor",
  );

  // Verify /reference/fixtures/ redirect script translates #s-non-examples and #x-* to /theme/checklist/#gates (a4.3)
  const fixturesDoc = parse(await fs.readFile(path.join(outDir, "reference/fixtures/index.html"), "utf8"));
  const fixturesScript = extractInlineScripts(fixturesDoc)[0];
  for (const [hash, expected] of [
    ["#s-non-examples", "/theme/checklist/?from=fixtures#gates"],
    ["#x-glass", "/theme/checklist/?from=fixtures#gates"],
    ["#x-pills", "/theme/checklist/?from=fixtures#gates"],
    ["#fx-fx-long", "/theme/checklist/?from=fixtures#gates"],
  ]) {
    const out = runRedirectScript(fixturesScript, {
      pathname: "/theme/reference/fixtures/",
      search: "?from=fixtures",
      hash,
    });
    assert.equal(out, expected);
    assertFragmentExists(out, `reference/fixtures/index.html ${hash}`);
  }

  // Verify /reference/contrast/#contrast-report redirects to /theme/contrast/#pairs (a5.3)
  const contrastDoc = parse(await fs.readFile(path.join(outDir, "reference/contrast/index.html"), "utf8"));
  const contrastScript = extractInlineScripts(contrastDoc)[0];
  const contrastOut = runRedirectScript(contrastScript, {
    pathname: "/theme/reference/contrast/",
    search: "?from=summary",
    hash: "#contrast-report",
  });
  assert.equal(contrastOut, "/theme/contrast/?from=summary#pairs");
  assertFragmentExists(contrastOut, "reference/contrast/index.html #contrast-report");

  // Crawl EVERY historical published anchor from tests/fixtures/reference-anchors.txt + retired figma-bridge & TOC anchors (a4.2, a4.3, a5.3)
  const fixtureAnchors = (await readText("tests/fixtures/reference-anchors.txt"))
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const historicalAnchors = [
    ...fixtureAnchors,
    "d-figma-bridge",
    "d-figma-bridge--supported-mapping",
    "d-figma-bridge--generate-a-pinned-payload",
    "d-figma-bridge--reviewed-import-route",
    "d-figma-bridge--rollback-and-conflicts",
    "d-figma-bridge--actual-verification-status",
    "for-agents",
    "stress-and-non-examples",
    "references",
    "contrast-report",
  ];
  assert.equal(historicalAnchors.length, fixtureAnchors.length + 10);
  assertInventory("anchors", historicalAnchors.length, await readInventoryManifest());
  for (const anchorId of historicalAnchors) {
    const hash = `#${anchorId}`;
    const resolved = resolveLegacyHash("/theme/reference/", hash, "", routeIndex);
    assert.ok(resolved, `historical anchor ${hash} must translate via resolveLegacyHash`);
    const scriptOut = runRedirectScript(refScript, { pathname: "/theme/reference/", search: "", hash });
    assert.equal(scriptOut, resolved.url, `redirect script must match resolveLegacyHash for ${hash}`);
    assertFragmentExists(scriptOut, `historical reference anchor ${hash}`);
  }

  const btnDoc = parse(await fs.readFile(path.join(outDir, "components/button/index.html"), "utf8"));
  const btnScript = extractInlineScripts(btnDoc)[0];
  for (const [hash, expected] of [
    ["#do-and-dont", "/theme/components/j3button/?tab=vue#usage"],
    ["#button-states", "/theme/components/j3button/?tab=vue#states"],
    ["#api", "/theme/components/j3button/?tab=vue#api"],
  ]) {
    const out = runRedirectScript(btnScript, { pathname: "/theme/components/button/", search: "?tab=vue", hash });
    assert.equal(out, expected);
    assertFragmentExists(out, `components/button/index.html ${hash}`);
  }

  // Verify retired landed 4.x component redirect pages were emitted in built dist/
  for (const [slug, targetId] of [
    ["field", "j3field"],
    ["fieldset", "j3fieldset"],
    ["kbd", "j3kbd"],
    ["loading-indicator", "j3loadingindicator"],
    ["switch", "j3switch"],
  ]) {
    const compDoc = parse(await fs.readFile(path.join(outDir, `components/${slug}/index.html`), "utf8"));
    const compScript = extractInlineScripts(compDoc)[0];
    const out = runRedirectScript(compScript, { pathname: `/theme/components/${slug}/`, search: "", hash: `#${slug}-states` });
    assert.equal(out, `/theme/components/${targetId}/#states`);
    assertFragmentExists(out, `components/${slug}/index.html #${slug}-states`);
  }

  const winPortDoc = parse(await fs.readFile(path.join(outDir, "ports/windows/index.html"), "utf8"));
  const winPortScript = extractInlineScripts(winPortDoc)[0];
  const winOut = runRedirectScript(winPortScript, { pathname: "/theme/ports/windows/", search: "?v=5", hash: "#install" });
  assert.equal(winOut, "/theme/app-themes/windows/?v=5#install");
  assertFragmentExists(winOut, "ports/windows/index.html #install");

  // Crawl EVERY target #fragment that resolveLegacyHash can emit across all tables in LEGACY_HASH_DATA
  const resolverProbes = [
    ["/theme/reference/", "#c-button"],
    ["/theme/reference/", "#c-i3-window-frame"],
    ["/theme/reference/", "#d-decisions"],
    ["/theme/reference/", "#d-decisions--d-024"],
    ["/theme/reference/", "#t-color-text-default"],
    ["/theme/reference/", "#tp-extended-color-text-default"],
    ["/theme/reference/", "#fx-overflow"],
    ["/theme/reference/", "#button-states"],
    ["/theme/reference/", "#i3-window-frame-states"],
  ];
  for (const sec of Object.keys(LEGACY_HASH_DATA.componentSectionAliases)) {
    resolverProbes.push(["/theme/reference/", `#c-button--${sec}`]);
    resolverProbes.push(["/theme/components/j3button/", `#${sec}`]);
  }
  for (const sec of LEGACY_HASH_DATA.componentSections) {
    resolverProbes.push(["/theme/reference/", `#c-button--${sec}`]);
  }
  for (const docId of Object.keys(LEGACY_HASH_DATA.docHubTargets)) {
    resolverProbes.push(["/theme/reference/", `#d-${docId}`]);
  }
  for (const [docId, sections] of Object.entries(LEGACY_HASH_DATA.docSectionTargets)) {
    for (const sec of Object.keys(sections)) {
      resolverProbes.push(["/theme/reference/", `#d-${docId}--${sec}`]);
    }
  }
  for (const fam of Object.keys(LEGACY_HASH_DATA.familyHubTargets)) {
    resolverProbes.push(["/theme/reference/", `#f-${fam}`]);
  }
  for (const sp of Object.keys(LEGACY_HASH_DATA.specimenHubTargets)) {
    resolverProbes.push(["/theme/reference/", `#s-${sp}`]);
  }
  for (const [pagePath, aliases] of Object.entries(LEGACY_HASH_DATA.pageSectionAliases)) {
    for (const alias of Object.keys(aliases)) {
      resolverProbes.push([`/theme${pagePath}`, `#${alias}`]);
    }
  }
  for (const [probePath, probeHash] of resolverProbes) {
    const resolved = resolveLegacyHash(probePath, probeHash, "", routeIndex);
    assert.ok(resolved, `expected resolveLegacyHash to resolve ${probePath}${probeHash}`);
    assertFragmentExists(resolved.url, `resolveLegacyHash(${probePath}, ${probeHash})`);
  }

  // Verify real prerendered dist/404.html
  const notFoundHtml = await fs.readFile(path.join(outDir, "404.html"), "utf8");
  assert.match(notFoundHtml, /^<!doctype html>/i, "dist/404.html: missing doctype");
  assert.doesNotMatch(notFoundHtml, /\/_astro\//, "dist/404.html: leftover _astro reference");

  const notFoundDoc = parse(notFoundHtml);
  let nfMainFound = false;
  let nfH1 = "";
  const nfLinks = new Set();
  const nfBadPaths = [];

  walkMarkup(notFoundDoc, (node) => {
    if (node.tagName === "main" && attribute(node, "id") === "main") nfMainFound = true;
    if (node.tagName === "h1" && !nfH1) nfH1 = textOf(node).trim();
    if (node.tagName === "a") {
      const href = attribute(node, "href");
      if (href) nfLinks.add(href);
    }
    for (const attrName of ["href", "src"]) {
      const val = attribute(node, attrName);
      if (val && val.startsWith("/") && !val.startsWith("//") && !val.startsWith("/theme/")) {
        nfBadPaths.push(`${attrName}=${val}`);
      }
    }
  });

  assert.equal(nfMainFound, true, 'dist/404.html: missing <main id="main">');
  assert.equal(nfH1, "Page not found", "dist/404.html: <h1> must be 'Page not found'");
  for (const expectedLink of ["/theme/", "/theme/introduction/", "/theme/components/", "/theme/tokens/"]) {
    assert.ok(nfLinks.has(expectedLink), `dist/404.html: missing recovery link ${expectedLink}`);
  }
  assert.deepEqual(nfBadPaths, [], "dist/404.html: root-absolute links outside /theme/");

  // Layout.vue must remain token-styled (no literal colours, no 81.25%) and gate hash translation on 404 pages
  const layoutText = await readText("site/.vitepress/theme/Layout.vue");
  for (const text of [layoutText, await readText("packages/ui/src/docs/VitePressLayout.vue")]) {
    assert.doesNotMatch(text, LITERAL_COLOR_RE, "Layout.vue must not contain literal colours");
    assert.doesNotMatch(text, /81\.25%/, "Layout.vue must not set 81.25% root font-size");
  }
  assert.match(
    layoutText,
    /if\s*\(\s*page\.value\.isNotFound\s*\)\s*return/,
    "Layout.vue must not run applyLegacyHashTranslation on 404 pages (page.value.isNotFound)",
  );
});
