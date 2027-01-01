import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import manifestJson from "../../theme.json" with { type: "json" };
import { PORTS } from "../../scripts/ci/shards.mjs";
import { anchorFor, SITE_COMPONENT_SECTIONS } from "../../scripts/lib/anchors.mjs";
import {
  formatComponentMetaDescription,
  getComponentPageText,
  getDocPageText,
  loadPageText,
  renderRouteMarkdown as renderPageTextMarkdown,
} from "../../scripts/lib/ui-page-text.mjs";
import { GALLERY_FAMILIES } from "./gallery.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const readJson = async (relPath) =>
  JSON.parse(await fs.readFile(path.join(rootDir, relPath), "utf8"));

function normalizeBase(base) {
  const trimmed = String(base || "/").replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}/` : "/";
}

const manifestSiteUrl = new URL(manifestJson.site.url);
export const SITE_BASE = normalizeBase(manifestJson.site.base);
export const SITE_URL = `${manifestSiteUrl.origin}${SITE_BASE}`;

export const TOP_TABS = Object.freeze([
  { label: "Docs", id: "introduction", path: "/introduction/" },
  { label: "Components", id: "components", path: "/components/" },
  { label: "Tokens", id: "tokens", path: "/tokens/" },
  { label: "Icons", id: "icons", path: "/icons/" },
  { label: "App themes", id: "app-themes", path: "/app-themes/" },
  { label: "Playground", id: "playground", path: "/playground/" },
]);

const COMPONENT_SECTION_TITLES = Object.freeze({
  example: "Example",
  usage: "Usage",
  examples: "Examples",
  states: "States",
  accessibility: "Accessibility",
  api: "API",
  related: "Related",
});

export const COMPONENT_ANCHORS = Object.freeze(
  SITE_COMPONENT_SECTIONS.map((id) => anchorFor.componentSection(id)),
);

export const COMPONENT_SECTIONS = Object.freeze(
  COMPONENT_ANCHORS.map((id) => ({
    id,
    title: COMPONENT_SECTION_TITLES[id],
  })),
);

const section = (name, title) => ({ id: anchorFor.siteSection(name), title });

// Canonical component tree order (v1.38 nav.js + spec docs.pages).
export const COMPONENT_TREE = Object.freeze(
  [
    { name: "Layout", kit: false, subgroups: ["Page", "Arrange", "Surface"] },
    { name: "Text and content", kit: false, subgroups: ["Text", "Icons and marks"] },
    { name: "Actions", kit: false, subgroups: ["Buttons", "Links"] },
    { name: "Forms", kit: false, subgroups: ["Text entry", "Choices", "Date and time", "Pickers and ranges", "Form structure"] },
    { name: "Navigation", kit: false, subgroups: ["App shell", "In the page", "Commands"] },
    { name: "Data display", kit: false, subgroups: ["Labels and status", "Values", "Lists", "Tables"] },
    { name: "Charts", kit: false, subgroups: ["Trends", "Comparisons", "Flows and pipelines", "Schedules", "Status"] },
    { name: "Feedback", kit: false, subgroups: ["Messages", "Progress", "States"] },
    { name: "Overlays", kit: false, subgroups: ["Dialogs", "Floating"] },
    { name: "Finance", kit: true, subgroups: ["Amounts", "Markets", "Ledger", "Planning"] },
    { name: "Documents and media", kit: true, subgroups: ["Files", "Viewers", "Media"] },
    { name: "Messaging", kit: true, subgroups: ["Conversations"] },
    { name: "Docs kit", kit: true, subgroups: ["Navigation", "Page content"] },
    { name: "Developer tools", kit: true, subgroups: ["Code", "Runtime", "Settings"] },
  ].map((cat) => ({ ...cat, slug: anchorFor.siteCategory(cat.name) })),
);

// Route topology only; page titles, descriptions and prose live exclusively in
// packages/ui/src/metadata/page-text.json (D2-07, #373).
const DOC_PAGES = Object.freeze([
  { id: "home", kind: "home", path: "/", group: "Introduction", subgroup: null, tab: "Docs", sections: [section("overview", "Overview"), section("whats-new", "Vue components in 5.0"), section("start-here", "Start here"), section("try", "Try the components")] },
  { id: "introduction", kind: "doc", path: "/introduction/", group: "Introduction", subgroup: null, tab: "Docs", sections: [section("principles", "Principles")] },
  { id: "principles", kind: "doc", path: "/principles/", group: "Introduction", subgroup: null, tab: "Docs", sections: [section("black-first", "Black first"), section("red-with-restraint", "Red with restraint"), section("say-it-once", "Say it once"), section("compact", "Compact, never cramped"), section("nothing-jumps", "Nothing jumps"), section("glyphs", "Glyphs over words"), section("one-voice", "One monospace voice"), section("people-and-agents", "Made for people and agents")] },
  { id: "install", kind: "doc", path: "/install/", group: "Getting started", subgroup: null, tab: "Docs", sections: [section("requirements", "Requirements"), section("install-the-package", "1. Install the package"), section("import-the-styles-once", "2. Import the styles once"), section("use-a-component", "3. Use a component"), section("update", "4. Update"), section("fonts", "Install fonts"), section("configuration", "Configuration"), section("licences", "Licences")] },
  { id: "use-in-vue", kind: "doc", path: "/use-in-vue/", group: "Getting started", subgroup: null, tab: "Docs", sections: [section("start-a-vue-project", "Start a Vue project"), section("render-a-release-summary", "Render a release summary"), section("connect-a-field", "Connect a field"), section("define-model", "Models and modifiers"), section("generics", "Typed choices"), section("scoped-slots", "Scoped slots"), section("provide-inject", "Shared defaults"), section("composables", "Composable helpers"), section("teleport-transitions", "Teleport and transitions"), section("suspense-errors", "Async loading and recovery"), section("keep-alive", "KeepAlive tabs"), section("directives", "Directives and wrappers"), section("vue-router", "Router integration"), section("refs-ssr-hydration", "Template refs and hydration")] },
  { id: "use-with-agents", kind: "doc", path: "/use-with-agents/", group: "Getting started", subgroup: null, tab: "Docs", sections: [section("start", "Start"), section("entry-points", "Entry points"), section("what-an-agent-must-keep", "What an agent must keep"), section("agents-rule", "The AGENTS.md rule"), section("prompt", "Copy-ready prompt"), section("agent-files", "Agent files")] },
  { id: "build-docs", kind: "doc", path: "/build-docs/", group: "Getting started", subgroup: null, tab: "Docs", sections: [section("setup", "Set up Portlight docs"), section("getting-started", "Getting started"), section("guides", "Guides"), section("reference", "Reference"), section("changelog", "Changelog")] },
  { id: "colour", kind: "doc", path: "/colour/", group: "Foundations", subgroup: null, tab: "Docs", sections: [section("ramps", "Tone ramps"), section("surfaces", "Surfaces"), section("contrast", "Text contrast"), section("canvas-and-text", "Canvas and text"), section("red-for-interaction", "Red for interaction"), section("lines", "Lines"), section("statuses", "Status colours"), section("meaning", "Colour in use")] },
  { id: "type", kind: "doc", path: "/type/", group: "Foundations", subgroup: null, tab: "Docs", sections: [section("reading", "Reading standard"), section("values", "Values in a sentence"), section("families", "Font families"), section("focus", "Keyboard focus")] },
  { id: "spacing-and-density", kind: "doc", path: "/spacing-and-density/", group: "Foundations", subgroup: null, tab: "Docs", sections: [section("spacing-steps", "Spacing steps"), section("compact-sizes", "Compact component sizes"), section("touch-hit-areas", "Touch: at least 24 px of reach"), section("reading-measure", "Reading measure"), section("shapes", "Shapes")] },
  { id: "motion", kind: "doc", path: "/motion/", group: "Foundations", subgroup: null, tab: "Docs", sections: [section("tokens", "Motion tokens"), section("allowed", "Allowed motions"), section("vue-transitions", "Vue transitions"), section("reduced-motion", "Reduced-motion still states")] },
  { id: "icons", kind: "doc", path: "/icons/", group: "Foundations", subgroup: null, tab: "Icons", sections: [section("the-set", "The set"), section("sizes", "Sizes"), section("glyphs-vs-icons", "Status glyphs vs icons")] },
  { id: "scrollbar", kind: "doc", path: "/scrollbar/", group: "Foundations", subgroup: null, tab: "Docs", sections: [section("frozen-states", "Windows-style scrollbar states"), section("live-areas", "Live J3ScrollArea panes"), section("state-table", "From rest to drag"), section("v-j3-scroll", "Use the same scrolling region"), section("css", "Overlay measurements")] },
  { id: "checklist", kind: "doc", path: "/checklist/", group: "Foundations", subgroup: "Accessibility", tab: "Docs", sections: [section("gates", "Per-component gates")] },
  { id: "contrast", kind: "doc", path: "/contrast/", group: "Foundations", subgroup: "Accessibility", tab: "Docs", sections: [section("pairs", "Measured colour pairs"), section("exceptions", "Known exceptions")] },
  { id: "focus-and-selection", kind: "doc", path: "/focus-and-selection/", group: "Foundations", subgroup: "Accessibility", tab: "Docs", sections: [section("focus-ring", "Focus ring and filled surfaces"), section("selection", "Text selection colour"), section("hover", "Hover (border-only on fields, clickable only)"), section("per-component-selectable", "Selection by component")] },
  { id: "tokens", kind: "doc", path: "/tokens/", group: "Tokens", subgroup: null, tab: "Tokens", sections: [section("all-tokens", "All tokens"), section("use-a-token", "Use a token")] },
  {
    id: "components",
    kind: "components-index",
    path: "/components/",
    group: "Components",
    subgroup: null,
    tab: "Components",
    sections: [
      section("overview", "Overview"),
      ...COMPONENT_TREE.map((cat) => ({ id: cat.slug, title: cat.name })),
      section("live-specimens", "Live specimens"),
      section("all-apis", "Component reference"),
      section("theme-tokens", "Theme tokens"),
      section("interaction-rules", "Interaction rules"),
    ],
  },
  // Their sections come from page-text.json, one for each component that ships.
  ...GALLERY_FAMILIES.map(({ id, path, icon }) => ({ id, kind: "gallery", path, group: "Specimen gallery", subgroup: null, tab: "Components", icon })),
  { id: "forms", kind: "doc", path: "/forms/", group: "Patterns", subgroup: null, tab: "Docs", sections: [section("field-layout", "Release settings"), section("what-to-keep-on-failure", "What to keep on failure"), section("repeating-fields", "Repeating fields"), section("settings-forms", "Admin and settings forms")] },
  { id: "tables-and-filters", kind: "doc", path: "/tables-and-filters/", group: "Patterns", subgroup: null, tab: "Docs", sections: [section("sorting-and-filtering", "Sorting, filter bar and row selection"), section("empty-and-loading", "Empty, loading, skeleton and error states")] },
  { id: "chat", kind: "doc", path: "/chat/", group: "Patterns", subgroup: null, tab: "Docs", sections: [section("messages", "Messages"), section("rules", "Type by role"), section("desktop-layout", "Desktop layout"), section("phone-layout", "Phone layout")] },
  { id: "dashboards", kind: "doc", path: "/dashboards/", group: "Patterns", subgroup: null, tab: "Docs", sections: [section("trade", "Trade operations"), section("shipping", "Shipping"), section("developer", "Developer workboard")] },
  { id: "finance-patterns", kind: "doc", path: "/finance-patterns/", group: "Patterns", subgroup: null, tab: "Docs", sections: [section("balance-and-privacy", "Balance hero, quick actions & session privacy"), section("markets-and-curves", "Price chart, time range & watchlist"), section("ledger-and-reconciliation", "Day-grouped ledger & reconciliation"), section("planning-and-scores", "Budget, cash flow, P&L calendar & score")] },
  { id: "editor-colour-scheme", kind: "doc", path: "/editor-colour-scheme/", group: "Patterns", subgroup: "Editor and terminal", tab: "Docs", sections: [section("candidates", "Ember in use"), section("tokens", "Ember token roles")] },
  { id: "editor-syntax", kind: "doc", path: "/editor-syntax/", group: "Patterns", subgroup: "Editor and terminal", tab: "Docs", sections: [
      section("typescript", "TypeScript"),
      section("vue", "Vue"),
      section("css", "CSS"),
      section("html", "HTML"),
      section("json", "JSON"),
      section("yaml", "YAML"),
      section("python", "Python"),
      section("rust", "Rust"),
      section("shell", "Shell"),
      section("markdown", "Markdown"),
      section("javascript", "JavaScript"),
      section("sql", "SQL"),
    ] },
  { id: "editor-chrome", kind: "doc", path: "/editor-chrome/", group: "Patterns", subgroup: "Editor and terminal", tab: "Docs", sections: [section("chrome-sample", "All chrome roles together")] },
  { id: "editor-diff", kind: "doc", path: "/editor-diff/", group: "Patterns", subgroup: "Editor and terminal", tab: "Docs", sections: [section("side-by-side", "Side by side"), section("inline", "Inline")] },
  { id: "editor-terminal", kind: "doc", path: "/editor-terminal/", group: "Patterns", subgroup: "Editor and terminal", tab: "Docs", sections: [section("ansi-16", "16 ANSI colours"), section("session", "Realistic terminal session")] },
  { id: "editor-exports", kind: "doc", path: "/editor-exports/", group: "Patterns", subgroup: "Editor and terminal", tab: "Docs", sections: [section("targets", "Export targets")] },
  { id: "app-themes", kind: "app-themes-index", path: "/app-themes/", group: "App themes", subgroup: null, tab: "App themes", sections: [section("all-apps", "App themes"), section("install-any", "Use an app profile")] },
  // Sections come from page-text.json with releases after 5.0.0 read from CHANGELOG.md.
  { id: "changelog", kind: "doc", path: "/changelog/", group: "Resources", subgroup: null, tab: "Docs" },
  { id: "playground", kind: "doc", path: "/playground/", group: "Playground", subgroup: null, tab: "Playground", sections: [section("component", "Component"), section("props", "Props")] },
]);

const PORT_ORDER = Object.freeze([
  "windows",
  "telegram",
  "orca",
  "obsidian",
  "ghostty",
  "warp",
  "claude-code",
  "codex",
  "antigravity-cli",
  "chatgpt",
]);

const portSections = (app) => Object.freeze([
  section("install", "Install"),
  section("preview", `${app} preview · simulated`),
  section("what-it-themes", "What it themes"),
  section("update", "Update"),
]);

function normalizeRoutePath(routePath) {
  const trimmed = String(routePath || "").replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}/` : "/";
}

function makeRouteEntry({
  id,
  kind,
  title,
  description,
  group,
  subgroup = null,
  tab,
  version,
  siteBase,
  siteOrigin,
  routePath,
  sections,
}) {
  const normalizedPath = normalizeRoutePath(routePath);
  const slug = normalizedPath === "/" ? "" : normalizedPath.slice(1, -1);
  const fullPath = `${siteBase}${slug ? `${slug}/` : ""}`;
  const outputHtml = slug ? `${slug}/index.html` : "index.html";
  const routeParam = slug ? `${slug}/index` : "index";
  const markdownPath = slug ? `${slug}.md` : "index.md";
  const markdownFullPath = `${siteBase}${markdownPath}`;
  const anchors = sections.map((entry) => entry.id);
  return {
    id,
    kind,
    title,
    description,
    group,
    subgroup,
    tab,
    version,
    path: normalizedPath,
    fullPath,
    url: `${siteOrigin}${fullPath}`,
    outputHtml,
    routeParam,
    markdownPath,
    markdownFullPath,
    markdownUrl: `${siteOrigin}${markdownFullPath}`,
    anchors,
    sections,
  };
}

function parseComponentGroup(groupText) {
  const parts = String(groupText || "")
    .split(">")
    .map((part) => part.trim())
    .filter(Boolean);
  return {
    group: parts[0] || "Components",
    subgroup: parts[1] || null,
  };
}

// Inside a subgroup the order is that of packages/ui/src/metadata/navigation.json, most used first (A297).
// The sidebar, Previous and Next, the overview, search, llms.txt and the Markdown twins all follow it.
function componentSortKey(component) {
  const { group, subgroup } = parseComponentGroup(component.group);
  const catIndex = COMPONENT_TREE.findIndex((cat) => cat.name === group);
  const cat = catIndex >= 0 ? COMPONENT_TREE[catIndex] : null;
  const subIndex = cat && subgroup ? cat.subgroups.indexOf(subgroup) : -1;
  return [
    catIndex >= 0 ? catIndex : Number.MAX_SAFE_INTEGER,
    subIndex >= 0 ? subIndex : Number.MAX_SAFE_INTEGER,
  ];
}

export async function buildDetailedRoutes(inputs = {}) {
  const [manifest, uiPkg, componentsExport, pageText] = await Promise.all([
    inputs.manifest ? Promise.resolve(inputs.manifest) : readJson("theme.json"),
    inputs.uiPkg ? Promise.resolve(inputs.uiPkg) : readJson("packages/ui/package.json"),
    inputs.componentsExport ? Promise.resolve(inputs.componentsExport) : readJson("exports/ui/components.json"),
    inputs.pageText ? Promise.resolve(inputs.pageText) : loadPageText(),
  ]);

  const siteUrlObj = new URL(manifest.site.url);
  const siteBase = normalizeBase(manifest.site.base);
  const siteOrigin = siteUrlObj.origin;
  const siteUrl = `${siteOrigin}${siteBase}`;
  const version = uiPkg.version;

  for (const port of PORTS) {
    getDocPageText(pageText, `app-${port}`);
  }
  const orderedPorts = [
    ...PORT_ORDER.filter((port) => PORTS.includes(port)),
    ...PORTS.filter((port) => !PORT_ORDER.includes(port)).sort(),
  ];

  const shipping = new Set(componentsExport.components.map(({ id }) => id));
  const unshipped = new Set(Object.keys(pageText.components).filter((id) => !shipping.has(id)).map(anchorFor.gallerySample));

  const docEntries = DOC_PAGES.map((doc) => {
    const text = getDocPageText(pageText, doc.id);
    const entry = makeRouteEntry({
      ...doc,
      sections: doc.sections ?? text.sections.filter(({ id }) => !unshipped.has(id)).map(({ id, title }) => ({ id, title })),
      title: text.title,
      description: text.description,
      version,
      siteBase,
      siteOrigin,
      routePath: doc.path,
    });
    return doc.icon ? { ...entry, icon: doc.icon } : entry;
  });

  const componentEntries = [...componentsExport.components]
    .sort((a, b) => {
      const ka = componentSortKey(a);
      const kb = componentSortKey(b);
      if (ka[0] !== kb[0]) return ka[0] - kb[0];
      return ka[1] - kb[1];
    })
    .map((comp) => {
      if (!/^j3[a-z0-9]+$/.test(comp.id)) {
        throw new Error(`Invalid component route id in exports/ui/components.json: ${comp.id}`);
      }
      const { group, subgroup } = parseComponentGroup(comp.group);
      const rawPurpose =
        typeof comp.purpose === "string" && comp.purpose
          ? comp.purpose
          : Object.hasOwn(pageText.components, comp.id)
            ? getComponentPageText(pageText, comp.id).purpose
            : "";
      const description = rawPurpose
        ? formatComponentMetaDescription(rawPurpose, comp.name)
        : `${comp.name} (${uiPkg.name}).`;
      const entry = {
        ...makeRouteEntry({
          id: comp.id,
          kind: "component",
          title: comp.name,
          description,
          group,
          subgroup,
          tab: "Components",
          version,
          siteBase,
          siteOrigin,
          routePath: `/components/${comp.id}/`,
          sections: COMPONENT_SECTIONS,
        }),
        purpose: rawPurpose,
        importPath: comp.import || uiPkg.name,
      };
      if (comp.docsUrl !== entry.url) {
        throw new Error(`Route URL mismatch for ${comp.name}: expected ${entry.url}, got ${JSON.stringify(comp.docsUrl)}`);
      }
      if (comp.markdownUrl !== entry.markdownUrl) {
        throw new Error(`Markdown twin URL mismatch for ${comp.name}: expected ${entry.markdownUrl}, got ${JSON.stringify(comp.markdownUrl)}`);
      }
      return entry;
    });

  const portEntries = orderedPorts.map((port) => {
    const text = getDocPageText(pageText, `app-${port}`);
    return {
      ...makeRouteEntry({
        id: `app-${port}`,
        kind: "app-theme",
        title: text.title,
        description: text.description,
        group: "App themes",
        subgroup: null,
        tab: "App themes",
        version,
        siteBase,
        siteOrigin,
        routePath: `/app-themes/${port}/`,
        sections: portSections(text.title),
      }),
      port,
    };
  });

  // Assemble routes in canonical sidebar reading order.
  const orderedRoutes = [];
  for (const doc of docEntries) {
    orderedRoutes.push(doc);
    if (doc.id === "components") {
      orderedRoutes.push(...componentEntries);
    } else if (doc.id === "app-themes") {
      orderedRoutes.push(...portEntries);
    }
  }

  const shippedIds = new Set(componentEntries.map((entry) => entry.id));

  return {
    version,
    packageName: uiPkg.name,
    siteBase,
    siteOrigin,
    siteUrl,
    pageText,
    shippedIds,
    docEntries,
    componentEntries,
    galleryEntries: docEntries.filter((entry) => entry.kind === "gallery"),
    portEntries,
    orderedRoutes,
  };
}

export async function buildRouteTable(inputs = {}) {
  const {
    version,
    packageName,
    siteBase,
    siteUrl,
    docEntries,
    componentEntries,
    portEntries,
    orderedRoutes,
  } = await buildDetailedRoutes(inputs);

  return {
    schemaVersion: 1,
    package: {
      name: packageName,
      version,
    },
    version,
    site: {
      url: siteUrl,
      base: siteBase,
    },
    counts: {
      total: orderedRoutes.length,
      docs: docEntries.length,
      components: componentEntries.length,
      appThemes: portEntries.length,
    },
    routes: orderedRoutes.map(
      ({ sections: _sections, importPath: _importPath, port: _port, routeParam: _routeParam, icon: _icon, ...route }) => route,
    ),
  };
}

export function renderRouteMarkdown(route, options = {}) {
  return renderPageTextMarkdown(route, options);
}
