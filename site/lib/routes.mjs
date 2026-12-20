import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import manifestJson from "../../theme.json" with { type: "json" };
import { PORTS } from "../../scripts/ci/shards.mjs";
import { anchorFor, SITE_COMPONENT_SECTIONS } from "../../scripts/lib/anchors.mjs";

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
    { name: "Forms", kit: false, subgroups: ["Text entry", "Choices", "Pickers and ranges", "Form structure"] },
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

const DOC_PAGES = Object.freeze([
  {
    id: "home",
    kind: "home",
    path: "/",
    title: "j3w1/theme",
    description: "Compact, dark Vue 3.5 components, design tokens and app themes.",
    group: "Introduction",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("overview", "Overview"),
      section("start", "Start here"),
    ],
  },
  {
    id: "introduction",
    kind: "doc",
    path: "/introduction/",
    title: "Introduction",
    description: "Explore the principles and identity screen built from @j3w1/ui components.",
    group: "Introduction",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("principles-at-a-glance", "Principles at a glance"),
      section("identity-in-one-screen", "Identity in one screen"),
    ],
  },
  {
    id: "principles",
    kind: "doc",
    path: "/principles/",
    title: "Principles",
    description: "Design principles for compact, dark j3w1 interfaces.",
    group: "Introduction",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("design-principles", "Design principles"),
    ],
  },
  {
    id: "install",
    kind: "doc",
    path: "/install/",
    title: "Installation",
    description: "Install @j3w1/ui, import styles once and render your first component.",
    group: "Getting started",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("install-the-package", "Install the package"),
      section("import-styles", "Import styles"),
    ],
  },
  {
    id: "use-in-vue",
    kind: "doc",
    path: "/use-in-vue/",
    title: "Usage with Vue",
    description: "Set up J3Provider, components and composables in a Vue 3.5 application.",
    group: "Getting started",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("provider-setup", "Provider setup"),
      section("using-components", "Using components"),
    ],
  },
  {
    id: "use-with-agents",
    kind: "doc",
    path: "/use-with-agents/",
    title: "Use with agents",
    description: "Give coding agents the pinned package contract, Markdown twins and reuse rules.",
    group: "Getting started",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("agent-prompt", "Copy-ready prompt"),
      section("machine-readable-files", "Machine-readable files"),
    ],
  },
  {
    id: "build-docs",
    kind: "doc",
    path: "/build-docs/",
    title: "Build a docs site",
    description: "Build documentation with @j3w1/ui/docs templates for Getting started, Guides, Reference and Changelog.",
    group: "Getting started",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("templates", "Templates"),
      section("setup", "VitePress setup"),
    ],
  },
  {
    id: "colour",
    kind: "doc",
    path: "/colour/",
    title: "Colour",
    description: "Semantic colour roles across canvas, surfaces, text, borders and status.",
    group: "Foundations",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("canvas-and-text", "Canvas and text"),
      section("red-for-interaction", "Red for interaction"),
      section("status-colours", "Status colours"),
    ],
  },
  {
    id: "type",
    kind: "doc",
    path: "/type/",
    title: "Typography and fonts",
    description: "Font families, fallback stacks, type scale and tabular numerals.",
    group: "Foundations",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("type-scale", "Type scale"),
      section("numerals", "Numerals"),
      section("fonts", "Fonts"),
    ],
  },
  {
    id: "spacing-and-density",
    kind: "doc",
    path: "/spacing-and-density/",
    title: "Spacing and density",
    description: "Compact visual scale, spacing tokens, square shapes and touch hit areas.",
    group: "Foundations",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("scale", "Spacing scale"),
      section("shapes", "Shapes"),
    ],
  },
  {
    id: "motion",
    kind: "doc",
    path: "/motion/",
    title: "Motion",
    description: "Duration tokens, easing curves and reduced-motion rules.",
    group: "Foundations",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("durations", "Durations"),
      section("reduced-motion", "Reduced motion"),
    ],
  },
  {
    id: "icons",
    kind: "doc",
    path: "/icons/",
    title: "Icons",
    description: "Icon symbols, strokes, sizing and accessible labelling.",
    group: "Foundations",
    subgroup: null,
    tab: "Icons",
    sections: [
      section("icon-set", "Icon set"),
      section("sizing-and-stroke", "Sizing and stroke"),
    ],
  },
  {
    id: "scrollbar",
    kind: "doc",
    path: "/scrollbar/",
    title: "Scrollbars",
    description: "Scroll area indicators, expanded thumbs, scroll memory and reduced motion.",
    group: "Foundations",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("indicator-behaviour", "Indicator behaviour"),
      section("scroll-memory", "Scroll memory"),
    ],
  },
  {
    id: "checklist",
    kind: "doc",
    path: "/checklist/",
    title: "Checklist",
    description: "Accessibility checklist for keyboard navigation, narrow viewports and reduced motion.",
    group: "Foundations",
    subgroup: "Accessibility",
    tab: "Docs",
    sections: [
      section("keyboard", "Keyboard"),
      section("visual-and-motion", "Visual and motion"),
    ],
  },
  {
    id: "contrast",
    kind: "doc",
    path: "/contrast/",
    title: "Contrast",
    description: "Computed foreground and background luminance ratios for approved token pairs.",
    group: "Foundations",
    subgroup: "Accessibility",
    tab: "Docs",
    sections: [
      section("contrast-targets", "Contrast targets"),
      section("approved-exceptions", "Approved exceptions"),
    ],
  },
  {
    id: "focus-and-selection",
    kind: "doc",
    path: "/focus-and-selection/",
    title: "Focus and selection",
    description: "Focus ring placement, keyboard visibility and content selection defaults.",
    group: "Foundations",
    subgroup: "Accessibility",
    tab: "Docs",
    sections: [
      section("focus-rings", "Focus rings"),
      section("selection-rules", "Selection rules"),
    ],
  },
  {
    id: "tokens",
    kind: "doc",
    path: "/tokens/",
    title: "Token reference",
    description: "Browse canonical design token names, CSS custom properties and values.",
    group: "Tokens",
    subgroup: null,
    tab: "Tokens",
    sections: [
      section("token-groups", "Token groups"),
    ],
  },
  {
    id: "components",
    kind: "components-index",
    path: "/components/",
    title: "Components",
    description: "Vue 3.5 components grouped by job and domain kit.",
    group: "Components",
    subgroup: null,
    tab: "Components",
    sections: [
      section("overview", "Overview"),
      ...COMPONENT_TREE.map((cat) => ({ id: cat.slug, title: cat.name })),
    ],
  },
  {
    id: "forms",
    kind: "doc",
    path: "/forms/",
    title: "Forms",
    description: "Validate fields, handle failed submissions and recover without losing edits.",
    group: "Patterns",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("validation-and-recovery", "Validation and recovery"),
    ],
  },
  {
    id: "tables-and-filters",
    kind: "doc",
    path: "/tables-and-filters/",
    title: "Tables and filters",
    description: "Filter rows, preserve selection across pages and recover from empty queries.",
    group: "Patterns",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("filtering-and-selection", "Filtering and selection"),
    ],
  },
  {
    id: "chat",
    kind: "doc",
    path: "/chat/",
    title: "Chat",
    description: "Compose bilingual message threads with stable chronology and retry recovery.",
    group: "Patterns",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("conversation-flow", "Conversation flow"),
    ],
  },
  {
    id: "dashboards",
    kind: "doc",
    path: "/dashboards/",
    title: "Dashboards",
    description: "Keep unrelated metrics readable while individual panels update or retry.",
    group: "Patterns",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("panel-isolation", "Panel isolation"),
    ],
  },
  {
    id: "finance-patterns",
    kind: "doc",
    path: "/finance-patterns/",
    title: "Finance patterns",
    description: "Balance heroes, privacy masking, watchlists, ledgers, budgets and P&L calendars.",
    group: "Patterns",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("finance-composition", "Finance composition"),
    ],
  },
  {
    id: "editor-colour-scheme",
    kind: "doc",
    path: "/editor-colour-scheme/",
    title: "Ember colour scheme",
    description: "Syntax colour roles that stay distinct from red error states.",
    group: "Patterns",
    subgroup: "Editor and terminal",
    tab: "Docs",
    sections: [
      section("syntax-roles", "Syntax roles"),
    ],
  },
  {
    id: "editor-syntax",
    kind: "doc",
    path: "/editor-syntax/",
    title: "Syntax samples",
    description: "Highlighted code samples across supported languages on true black.",
    group: "Patterns",
    subgroup: "Editor and terminal",
    tab: "Docs",
    sections: [
      section("language-samples", "Language samples"),
    ],
  },
  {
    id: "editor-chrome",
    kind: "doc",
    path: "/editor-chrome/",
    title: "Editor chrome",
    description: "Filename headers, inline find controls and read-only code alignment.",
    group: "Patterns",
    subgroup: "Editor and terminal",
    tab: "Docs",
    sections: [
      section("chrome-layout", "Chrome layout"),
    ],
  },
  {
    id: "editor-diff",
    kind: "doc",
    path: "/editor-diff/",
    title: "Diff",
    description: "Line signs, markers and subtle tints for readable keyboard patch review.",
    group: "Patterns",
    subgroup: "Editor and terminal",
    tab: "Docs",
    sections: [
      section("diff-markers", "Diff markers"),
    ],
  },
  {
    id: "editor-terminal",
    kind: "doc",
    path: "/editor-terminal/",
    title: "Terminal",
    description: "Prompt markers, selectable output and severity emphasis in terminal transcripts.",
    group: "Patterns",
    subgroup: "Editor and terminal",
    tab: "Docs",
    sections: [
      section("terminal-output", "Terminal output"),
    ],
  },
  {
    id: "editor-exports",
    kind: "doc",
    path: "/editor-exports/",
    title: "Editor exports",
    description: "Token role mappings shared with terminal and editor app themes.",
    group: "Patterns",
    subgroup: "Editor and terminal",
    tab: "Docs",
    sections: [
      section("role-mapping", "Role mapping"),
    ],
  },
  {
    id: "app-themes",
    kind: "app-themes-index",
    path: "/app-themes/",
    title: "App themes",
    description: "Nine permanent app themes generated from the same canonical design tokens.",
    group: "App themes",
    subgroup: null,
    tab: "App themes",
    sections: [
      section("overview", "Overview"),
      section("supported-apps", "Supported apps"),
    ],
  },
  {
    id: "changelog",
    kind: "doc",
    path: "/changelog/",
    title: "Changelog",
    description: "Release notes for @j3w1/ui, design tokens and app themes.",
    group: "Resources",
    subgroup: null,
    tab: "Docs",
    sections: [
      section("releases", "Releases"),
    ],
  },
  {
    id: "playground",
    kind: "doc",
    path: "/playground/",
    title: "Playground",
    description: "Inspect component props and copy generated Vue markup.",
    group: "Playground",
    subgroup: null,
    tab: "Playground",
    sections: [
      section("interactive-playground", "Interactive playground"),
    ],
  },
]);

const PORT_META = Object.freeze({
  windows: {
    title: "Windows",
    description: "Windows 11 native, Windhawk and Windows Terminal colour scheme.",
  },
  telegram: {
    title: "Telegram",
    description: "Telegram Android and Desktop themes built from the canonical palette.",
  },
  orca: {
    title: "Orca",
    description: "Orca app, editor and terminal theme.",
  },
  obsidian: {
    title: "Obsidian",
    description: "Obsidian theme stylesheet for notes, reading mode and fenced code.",
  },
  ghostty: {
    title: "Ghostty",
    description: "Ghostty terminal palette, cursor and selection colours.",
  },
  warp: {
    title: "Warp",
    description: "Warp terminal theme YAML (also compatible with Orca Import from YAML).",
  },
  "claude-code": {
    title: "Claude Code",
    description: "Claude Code custom terminal palette for tool output and diffs.",
  },
  codex: {
    title: "Codex",
    description: "Codex CLI tmTheme palette for streamed output and code blocks.",
  },
  chatgpt: {
    title: "ChatGPT",
    description: "ChatGPT desktop Appearance dark-theme presets imported via Settings > Appearance preset strings or manual values.",
  },
});

const PORT_ORDER = Object.freeze([
  "windows",
  "telegram",
  "orca",
  "obsidian",
  "ghostty",
  "warp",
  "claude-code",
  "codex",
  "chatgpt",
]);

const PORT_SECTIONS = Object.freeze([
  section("overview", "Overview"),
  section("install", "Install"),
  section("verification", "Verification"),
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

function componentSortKey(component) {
  const { group, subgroup } = parseComponentGroup(component.group);
  const catIndex = COMPONENT_TREE.findIndex((cat) => cat.name === group);
  const cat = catIndex >= 0 ? COMPONENT_TREE[catIndex] : null;
  const subIndex = cat && subgroup ? cat.subgroups.indexOf(subgroup) : -1;
  return [
    catIndex >= 0 ? catIndex : Number.MAX_SAFE_INTEGER,
    subIndex >= 0 ? subIndex : Number.MAX_SAFE_INTEGER,
    component.id,
  ];
}

export async function buildDetailedRoutes(inputs = {}) {
  const [manifest, uiPkg, componentsExport] = await Promise.all([
    inputs.manifest ? Promise.resolve(inputs.manifest) : readJson("theme.json"),
    inputs.uiPkg ? Promise.resolve(inputs.uiPkg) : readJson("packages/ui/package.json"),
    inputs.componentsExport ? Promise.resolve(inputs.componentsExport) : readJson("exports/ui/components.json"),
  ]);

  const siteUrlObj = new URL(manifest.site.url);
  const siteBase = normalizeBase(manifest.site.base);
  const siteOrigin = siteUrlObj.origin;
  const siteUrl = `${siteOrigin}${siteBase}`;
  const version = uiPkg.version;

  for (const port of PORTS) {
    if (!PORT_META[port]) {
      throw new Error(`Missing route metadata for permanent port: ${port}`);
    }
  }
  const orderedPorts = [
    ...PORT_ORDER.filter((port) => PORTS.includes(port)),
    ...PORTS.filter((port) => !PORT_ORDER.includes(port)).sort(),
  ];

  const docEntries = DOC_PAGES.map((doc) =>
    makeRouteEntry({
      ...doc,
      version,
      siteBase,
      siteOrigin,
      routePath: doc.path,
    }),
  );

  const componentEntries = [...componentsExport.components]
    .sort((a, b) => {
      const ka = componentSortKey(a);
      const kb = componentSortKey(b);
      if (ka[0] !== kb[0]) return ka[0] - kb[0];
      if (ka[1] !== kb[1]) return ka[1] - kb[1];
      return ka[2].localeCompare(kb[2]);
    })
    .map((comp) => {
      if (!/^j3[a-z0-9]+$/.test(comp.id)) {
        throw new Error(`Invalid component route id in exports/ui/components.json: ${comp.id}`);
      }
      const { group, subgroup } = parseComponentGroup(comp.group);
      const entry = {
        ...makeRouteEntry({
          id: comp.id,
          kind: "component",
          title: comp.name,
          description: `${comp.name} component documentation and API reference for ${uiPkg.name}.`,
          group,
          subgroup,
          tab: "Components",
          version,
          siteBase,
          siteOrigin,
          routePath: `/components/${comp.id}/`,
          sections: COMPONENT_SECTIONS,
        }),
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

  const portEntries = orderedPorts.map((port) => ({
    ...makeRouteEntry({
      id: `app-${port}`,
      kind: "app-theme",
      title: PORT_META[port].title,
      description: PORT_META[port].description,
      group: "App themes",
      subgroup: null,
      tab: "App themes",
      version,
      siteBase,
      siteOrigin,
      routePath: `/app-themes/${port}/`,
      sections: PORT_SECTIONS,
    }),
    port,
  }));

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

  return {
    version,
    packageName: uiPkg.name,
    siteBase,
    siteOrigin,
    siteUrl,
    docEntries,
    componentEntries,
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
      ({ sections: _sections, importPath: _importPath, port: _port, routeParam: _routeParam, ...route }) => route,
    ),
  };
}

export function renderPlaceholderMarkdown(route, { portEntries = [] } = {}) {
  const lines = [
    `# ${route.title}`,
    "",
    route.description,
    "",
  ];
  for (const entry of route.sections) {
    lines.push(`## ${entry.title} {#${entry.id}}`, "");
    if (route.id === "home" && entry.id === anchorFor.siteSection("start")) {
      lines.push(
        "- [Introduction](/introduction/)",
        "- [Components](/components/)",
        "- [Token reference](/tokens/)",
        "- [App themes](/app-themes/)",
        "",
      );
    } else if (route.id === "app-themes" && entry.id === anchorFor.siteSection("supported-apps")) {
      for (const portRoute of portEntries) {
        lines.push(`- [${portRoute.title}](${portRoute.path})`);
      }
      lines.push("");
    } else {
      lines.push(`Placeholder section for \`${route.path}\`.`, "");
    }
  }
  return `${lines.join("\n").trimEnd()}\n`;
}
