/* Deterministic D2-09 docs chrome and page template view-model builders (#375).
   Reads exclusively from site/lib/routes.mjs, scripts/lib/ui-page-text.mjs (D2-07),
   exports/ui/contracts/<id>.json (D1), and packages/ui/examples/<Name>.vue so zero
   prose or API facts are duplicated in site/. Zero browser imports so Node unit tests
   can verify every route directly. */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import {
  docPageLead,
  A11Y_FALLBACK_NOTE,
  componentForGallerySection,
  formatComponentMetaDescription,
  getComponentPageText,
  getDocPageText,
  HOME_STARTS,
  labelForId,
  routePathForId,
} from "../../scripts/lib/ui-page-text.mjs";
import {
  buildDetailedRoutes,
  COMPONENT_SECTIONS,
  COMPONENT_TREE,
  TOP_TABS,
} from "./routes.mjs";
import { anchorFor } from "../../scripts/lib/anchors.mjs";
import { buildApiTableRows, buildInterface } from "./api-rows.mjs";
import { splitMarks } from "./marks.mjs";

/** Pages a closing link names by what the reader does there, not by their title. */
const CLOSING_LINKS = { checklist: "Accessibility checklist", forms: "Save a release draft" };

/** Per-doc-page matching repository export or rule file, always linked at tag `v<version>` (never `main`). */
const DOC_PAGE_AGENT_EXPORTS = Object.freeze({
  introduction: { label: "Identity spec", path: "spec/identity.md" },
  principles: { label: "Principles rules", path: "spec/rules/principles.md" },
  install: { label: "Package rules", path: "spec/rules/package.md" },
  "use-in-vue": { label: "Component rules", path: "spec/rules/components.md" },
  "build-docs": { label: "Docs rules", path: "spec/rules/docs-content.md" },
  colour: { label: "Colour rules", path: "spec/rules/colour.md" },
  type: { label: "Typography rules", path: "spec/rules/type.md" },
  "spacing-and-density": { label: "Density & focus rules", path: "spec/rules/lines-density-focus.md" },
  motion: { label: "Motion & mobile rules", path: "spec/rules/motion-mobile.md" },
  icons: { label: "Icon rules", path: "spec/rules/icons-brands.md" },
  scrollbar: { label: "Scrolling rules", path: "spec/rules/scrolling.md" },
  checklist: { label: "Accessibility spec", path: "spec/accessibility.md" },
  contrast: { label: "Contrast report", path: "exports/contrast.md" },
  "focus-and-selection": { label: "Focus rules", path: "spec/rules/lines-density-focus.md" },
  tokens: { label: "Resolved tokens", path: "exports/tokens.resolved.json" },
  components: { label: "Component catalogue", path: "exports/ui/components.json" },
  forms: { label: "Forms rules", path: "spec/rules/forms.md" },
  "tables-and-filters": { label: "Data & feedback rules", path: "spec/rules/data-feedback.md" },
  chat: { label: "Messaging rules", path: "spec/rules/messaging.md" },
  dashboards: { label: "Page pattern rules", path: "spec/rules/patterns.md" },
  "finance-patterns": { label: "Finance rules", path: "spec/rules/finance.md" },
  "editor-colour-scheme": { label: "Code & editor rules", path: "spec/rules/code.md" },
  "editor-syntax": { label: "Code & editor rules", path: "spec/rules/code.md" },
  "editor-chrome": { label: "Code & editor rules", path: "spec/rules/code.md" },
  "editor-diff": { label: "Code & editor rules", path: "spec/rules/code.md" },
  "editor-terminal": { label: "Code & editor rules", path: "spec/rules/code.md" },
  "editor-exports": { label: "Code & editor rules", path: "spec/rules/code.md" },
  "app-themes": { label: "Platform rules", path: "spec/rules/platforms.md" },
  changelog: { label: "Changelog", path: "CHANGELOG.md" },
  playground: { label: "Component catalogue", path: "exports/ui/components.json" },
});

/**
 * Plain, tag-pinned (`v<version>`, never `main`) links to the matching machine-readable export
 * for this page and the agents entry file.
 */
export function buildAgentLinks(route, version) {
  const tag = `v${version}`;
  const blob = `https://github.com/j3w1/theme/blob/${tag}`;
  const links = [];
  if (route.kind === "component") {
    links.push(
      { id: "brief", label: "Component brief", href: `${blob}/exports/ui/briefs/${route.id}.md` },
      { id: "contract", label: "JSON contract", href: `${blob}/exports/ui/contracts/${route.id}.json` },
    );
  } else if (route.kind === "app-theme" && route.port) {
    links.push(
      { id: "port-guide", label: `${route.title} port guide`, href: `${blob}/ports/${route.port}/README.md` },
      { id: "port-manifest", label: "Port manifest", href: `${blob}/ports/${route.port}/port.json` },
    );
  } else if (route.kind === "gallery") {
    links.push({ id: "catalogue", label: "Component catalogue", href: `${blob}/exports/ui/components.json` });
  } else if (Object.hasOwn(DOC_PAGE_AGENT_EXPORTS, route.id)) {
    const exp = DOC_PAGE_AGENT_EXPORTS[route.id];
    links.push({ id: "export", label: exp.label, href: `${blob}/${exp.path}` });
  } else {
    links.push({ id: "index", label: "Repository index", href: `${blob}/exports/llms.txt` });
  }
  links.push({ id: "agents", label: "Agent guide", href: `${blob}/agents/consume.md` });
  return links;
}

export { buildApiTableRows };

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

// The branch the published site's edit, source and guide links open.
export const DOCS_SOURCE_BRANCH = "main";
const PAGE_TEXT_PATH = `${DOCS_SOURCE_BRANCH}/packages/ui/src/metadata/page-text.json`;

export const SIDEBAR_GROUP_ORDER = Object.freeze([
  { id: "introduction", label: "Introduction", icon: "file" },
  { id: "getting-started", label: "Getting started", icon: "steps" },
  { id: "foundations", label: "Foundations", icon: "layers" },
  { id: "tokens", label: "Tokens", icon: "code" },
  { id: "components", label: "Components", icon: "grid" },
  { id: "patterns", label: "Patterns", icon: "forms" },
  { id: "app-themes", label: "App themes", icon: "screen" },
  { id: "resources", label: "Resources", icon: "folder" },
]);

const ACCESSIBILITY_SUBGROUP_IDS = Object.freeze([
  "checklist",
  "contrast",
  "focus-and-selection",
]);

const EDITOR_SUBGROUP_IDS = Object.freeze([
  "editor-colour-scheme",
  "editor-syntax",
  "editor-chrome",
  "editor-diff",
  "editor-terminal",
  "editor-exports",
]);

function normalizeSiteBase(siteBase) {
  const trimmed = String(siteBase || "/").replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}/` : "/";
}

export function withSiteBase(siteBase, routePath) {
  const base = normalizeSiteBase(siteBase);
  const rel = String(routePath || "/").replace(/^\/+/, "");
  return `${base}${rel}`;
}

function sidebarLink(route, label = route.title) {
  return {
    id: route.id,
    value: route.id,
    label,
    href: route.fullPath,
  };
}

/**
 * Build the J3SidebarNav `groups` prop matching v1.38's canonical sidebar order
 * and nested disclosure groups (Introduction, Getting started, Foundations with
 * Accessibility, Tokens, Components with 14 categories and Kits divider caption,
 * Patterns with Editor and terminal, App themes, Resources).
 */
export function buildSidebarGroups(detailed) {
  const byId = new Map(detailed.orderedRoutes.map((entry) => [entry.id, entry]));
  const componentsByCat = new Map();
  for (const comp of detailed.componentEntries) {
    const key = comp.group;
    if (!componentsByCat.has(key)) componentsByCat.set(key, []);
    componentsByCat.get(key).push(comp);
  }

  const pick = (ids) => ids.map((id) => byId.get(id)).filter(Boolean);

  const componentItems = [];
  const overview = byId.get("components");
  if (overview) componentItems.push(sidebarLink(overview, "Overview"));

  let addedKitsCaption = false;
  for (const cat of COMPONENT_TREE) {
    const members = componentsByCat.get(cat.name) ?? [];
    if (!members.length) continue;
    if (cat.kit && !addedKitsCaption) {
      componentItems.push({ caption: "Kits", divider: true });
      addedKitsCaption = true;
    }
    const children = [];
    for (const subgroup of cat.subgroups) {
      const subMembers = members.filter((entry) => entry.subgroup === subgroup);
      if (!subMembers.length) continue;
      children.push({ caption: subgroup });
      for (const comp of subMembers) {
        children.push(sidebarLink(comp, comp.title));
      }
    }
    const ungrouped = members.filter(
      (entry) => !entry.subgroup || !cat.subgroups.includes(entry.subgroup),
    );
    for (const comp of ungrouped) {
      children.push(sidebarLink(comp, comp.title));
    }
    if (cat.name === "Finance") {
      const financePatterns = byId.get("finance-patterns");
      if (financePatterns) {
        children.push({ caption: "Patterns" });
        children.push(sidebarLink(financePatterns, "Finance patterns"));
      }
    }
    componentItems.push({
      id: cat.slug,
      label: cat.name,
      count: members.length,
      open: false,
      items: children,
    });
  }

  const accessibilityEntries = pick(ACCESSIBILITY_SUBGROUP_IDS);
  const foundationsItems = [
    ...pick(["colour", "type", "spacing-and-density", "motion", "icons", "scrollbar"]).map((entry) =>
      sidebarLink(entry),
    ),
    ...(accessibilityEntries.length
      ? [
          {
            id: "accessibility-group",
            label: "Accessibility",
            open: false,
            items: accessibilityEntries.map((entry) => sidebarLink(entry)),
          },
        ]
      : []),
  ];

  const editorEntries = pick(EDITOR_SUBGROUP_IDS);
  const patternsItems = [
    ...pick(["forms", "tables-and-filters", "chat", "dashboards", "finance-patterns"]).map((entry) =>
      sidebarLink(entry),
    ),
    ...(editorEntries.length
      ? [
          {
            id: "editor-and-terminal-group",
            label: "Editor and terminal",
            open: false,
            items: editorEntries.map((entry) => sidebarLink(entry)),
          },
        ]
      : []),
  ];

  const appThemeItems = [
    ...(byId.has("app-themes") ? [sidebarLink(byId.get("app-themes"), "Overview")] : []),
    ...detailed.portEntries.map((entry) => sidebarLink(entry)),
  ];

  const groupsById = {
    introduction: pick(["introduction", "principles"]).map((entry) => sidebarLink(entry)),
    "getting-started": pick(["install", "use-in-vue", "use-with-agents", "build-docs"]).map((entry) =>
      sidebarLink(entry),
    ),
    foundations: foundationsItems,
    tokens: pick(["tokens"]).map((entry) => sidebarLink(entry)),
    components: componentItems,
    patterns: patternsItems,
    "app-themes": appThemeItems,
    resources: pick(["changelog"]).map((entry) => sidebarLink(entry)),
  };

  return SIDEBAR_GROUP_ORDER.map((meta) => {
    const items = groupsById[meta.id] ?? [];
    const count =
      meta.id === "components"
        ? detailed.componentEntries.length
        : items.length;
    return {
      id: meta.id,
      label: meta.label,
      icon: meta.icon,
      count,
      open: true,
      items,
    };
  }).filter((group) => group.items.length > 0);
}

/**
 * Flatten sidebar groups into canonical Previous / Next reading order
 * (matching v1.38 nav.js `order`: every unique sidebar leaf top-to-bottom,
 * followed by `playground`).
 */
export function buildReadingOrder(detailed) {
  const groups = buildSidebarGroups(detailed);
  const seen = new Set();
  const order = [];

  const visit = (entries) => {
    for (const entry of entries) {
      if ("caption" in entry) continue;
      if ("items" in entry && Array.isArray(entry.items)) {
        visit(entry.items);
        continue;
      }
      if (entry.id && !seen.has(entry.id)) {
        seen.add(entry.id);
        order.push(entry.id);
      }
    }
  };

  for (const group of groups) visit(group.items);
  if (!seen.has("playground") && detailed.orderedRoutes.some((r) => r.id === "playground")) {
    seen.add("playground");
    order.push("playground");
  }
  return order;
}

/**
 * Build Previous / Next destination objects for J3Pager. Home is outside the reading order and has neither, as in v1.38.
 */
export function buildPagerNeighbors(route, detailed, readingOrder = buildReadingOrder(detailed)) {
  const index = readingOrder.indexOf(route?.id);
  if (index < 0) return { previous: null, next: null };
  const byId = new Map(detailed.orderedRoutes.map((entry) => [entry.id, entry]));
  const prev = index > 0 ? byId.get(readingOrder[index - 1]) : null;
  const next = index + 1 < readingOrder.length ? byId.get(readingOrder[index + 1]) : null;
  return {
    previous: prev ? { id: prev.id, label: shownTitle(prev), href: prev.fullPath } : null,
    next: next ? { id: next.id, label: shownTitle(next), href: next.fullPath } : null,
  };
}

/** The first page in a sidebar branch, or the page with the given id. */
function firstLeaf(items, id) {
  for (const item of items) {
    const hit = item.items ? firstLeaf(item.items, id) : item.id && (!id || item.id === id) ? item : undefined;
    if (hit) return hit;
  }
  return undefined;
}

/** The page's own title. Both overviews are named as in v1.38 (A399); the browser tab and search keep "Components" and "App themes". */
const shownTitle = (route) => (["components", "app-themes"].includes(route.id) ? "Overview" : route.title);

/**
 * Build J3Breadcrumbs items (ancestors with href + current page as plain label).
 * Home's trail is its own title, as in v1.38.
 */
export function buildBreadcrumbs(route, detailed) {
  if (!route) return [];
  const title = shownTitle(route);
  if (route.id === "home") return [{ label: route.title }];
  const byId = new Map(detailed.orderedRoutes.map((entry) => [entry.id, entry]));
  const crumbs = [];

  if (route.kind === "component") {
    const overview = byId.get("components");
    if (overview) crumbs.push({ label: "Components", href: overview.fullPath });
    if (route.group && route.group !== "Components") {
      crumbs.push({ label: route.group, href: overview?.fullPath });
    }
    crumbs.push({ label: route.title });
    return crumbs;
  }

  // The gallery pages are not in the sidebar. v1.38 places them under the components overview.
  if (route.kind === "gallery") {
    const href = byId.get("components")?.fullPath;
    return [{ label: "Components", href }, { label: "Overview", href }, { label: route.title }];
  }

  if (route.kind === "app-theme") {
    const hub = byId.get("app-themes");
    if (hub) crumbs.push({ label: "App themes", href: hub.fullPath });
    crumbs.push({ label: route.title });
    return crumbs;
  }

  // A group links to its own first page, as v1.38's trail() does.
  const group = buildSidebarGroups(detailed).find(({ items }) => firstLeaf(items, route.id));
  const first = group && firstLeaf(group.items);
  if (group && group.label !== title && byId.has(first?.id)) crumbs.push({ label: group.label, href: byId.get(first.id).fullPath });
  // A nested branch links to its first page, which leaves the branch out of its own trail.
  const branch = group?.items.find((item) => item.items && firstLeaf(item.items, route.id));
  const lead = branch && firstLeaf(branch.items);
  if (branch && lead.id !== route.id) {
    crumbs.push({ label: branch.label, href: byId.get(group.label === "Components" ? "components" : lead.id).fullPath });
  }
  crumbs.push({ label: title });
  return crumbs;
}

/**
 * Build J3DocsSearch / J3CommandPalette items for all canonical routes.
 */
export function buildSearchItems(detailed) {
  const readingOrder = buildReadingOrder(detailed);
  const rank = new Map(readingOrder.map((id, idx) => [id, idx]));

  return [...detailed.orderedRoutes]
    .sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id) : Number.MAX_SAFE_INTEGER;
      const rb = rank.has(b.id) ? rank.get(b.id) : Number.MAX_SAFE_INTEGER;
      return ra - rb || a.id.localeCompare(b.id);
    })
    .map((route) => {
      const tags = [route.id, route.group, route.subgroup, route.tab]
        .filter(Boolean)
        .join(" ");
      return {
        value: route.id,
        label: route.title,
        group: route.kind === "component" ? route.group : route.group || route.tab,
        details: route.purpose || route.description,
        tags,
        href: route.fullPath,
      };
    });
}

/**
 * Split a Vue SFC example file into optional Script + Template code tabs, and a Style tab when it has styles,
 * for J3ExampleFrame / J3Code (preserving the exact source verbatim).
 */
export function splitExampleTabs(source) {
  const text = String(source ?? "").trim();
  if (!text) return undefined;
  const scriptMatch = text.match(/<script\b[^>]*>([\s\S]*?)<\/script>/);
  // Slots nest their own <template>, so the page's template ends at the last closing tag.
  const templateMatch = text.match(/^<template\b[^>]*>([\s\S]*)^<\/template>/m);
  if (!scriptMatch || !templateMatch) return undefined;
  const scriptText = scriptMatch[1].trim();
  const templateText = templateMatch[1].trim();
  if (!scriptText || !templateText) return undefined;
  const styleText = text.match(/^<style\b[^>]*>([\s\S]*?)^<\/style>/m)?.[1].trim();
  return [
    { label: "Script", lang: "ts", text: scriptText },
    { label: "Template", lang: "vue", text: templateText },
    ...(styleText ? [{ label: "Style", lang: "css", text: styleText }] : []),
  ];
}

export function buildImportSnippet(componentName, importPath = "@j3w1/ui") {
  const exported = componentName === "J3Toast" ? "J3Toast, useToast" : componentName;
  return `import { ${exported} } from '${importPath}'`;
}

/**
 * Build the complete component page template model strictly from D2-07 page-text.json,
 * D1 exports/ui/contracts/<id>.json, and packages/ui/examples/<Name>.vue.
 */
export function buildComponentMetaDescription(purpose, name) {
  return formatComponentMetaDescription(purpose, name);
}

export function buildComponentPageModel(route, { pageText, contract, contracts, exampleSource = "", galleryEntries = [], shippedIds, siteBase }) {
  const text = getComponentPageText(pageText, route.id);
  const compContract = contract?.component ?? contract;
  const importPath = route.importPath || compContract?.import || "@j3w1/ui";
  const shipped = shippedIds instanceof Set ? shippedIds : new Set(shippedIds ?? []);

  const relatedComponents = [];
  const relatedGuides = [];
  for (const relId of text.related) {
    if (Object.hasOwn(pageText.components, relId)) {
      if (shipped.has(relId)) {
        const label = labelForId(pageText, relId);
        const related = contracts.get(relId);
        const facts = related.component ?? related;
        relatedComponents.push({
          id: relId,
          label,
          href: withSiteBase(siteBase, routePathForId(relId)),
          // The card on the name (v1.38): the group, the purpose, the first five props and the import line.
          group: facts.group.split(" > ")[0],
          purpose: pageText.components[relId].purpose,
          props: Object.keys(facts.props).filter((name) => name !== "selectable").slice(0, 5),
          importSnippet: buildImportSnippet(label, facts.import),
        });
      }
    } else if (Object.hasOwn(pageText.pages, relId)) {
      relatedGuides.push({
        id: relId,
        label: labelForId(pageText, relId),
        href: withSiteBase(siteBase, routePathForId(relId)),
      });
    }
  }

  const a11yKeys = Array.isArray(text.a11y?.keys) ? text.a11y.keys.map(([k, d]) => [String(k), String(d)]) : [];
  const a11yNotes = Array.isArray(text.a11y?.notes) ? text.a11y.notes.map(String) : [];

  return {
    kind: "component",
    id: route.id,
    name: route.title,
    title: route.title,
    purpose: text.purpose,
    metaDescription: buildComponentMetaDescription(text.purpose, route.title),
    importPath,
    importSnippet: buildImportSnippet(route.title, importPath),
    example: {
      label: `${route.title}.vue`,
      source: String(exampleSource).trim(),
      tabs: splitExampleTabs(exampleSource),
      playgroundHref: withSiteBase(siteBase, `/playground/?c=${route.id}`),
    },
    usage: {
      summary: text.usage,
      doAndDont: {
        do: text.doAndDont.do,
        dont: text.doAndDont.dont,
      },
      note: text.usageNote ?? null,
      onPhones: text.onPhones,
      anatomy: { parts: text.anatomy.parts.map(splitMarks), note: text.anatomy.note },
    },
    exampleTitle: text.exampleTitle ?? null,
    examplesTitle: text.examplesTitle,
    states: [...text.states],
    accessibility: {
      keys: a11yKeys,
      notes: a11yNotes,
      fallback: A11Y_FALLBACK_NOTE,
    },
    api: {
      name: route.title,
      rows: buildApiTableRows(contract),
      contract: text.apiContract ? buildInterface(text.apiContract) : null,
      tokens: Array.isArray(compContract?.tokens) ? [...compContract.tokens] : [],
    },
    related: {
      components: relatedComponents,
      guides: relatedGuides,
      gallery: galleryEntries.find((entry) => entry.anchors.includes(anchorFor.gallerySample(route.id)))?.fullPath ?? null,
    },
    change: text.change,
    sections: COMPONENT_SECTIONS,
  };
}

/**
 * Build the complete doc, index, or app-theme page template model strictly from D2-07 page-text.json.
 */
export function buildDocPageModel(route, { pageText, portEntries = [], galleryEntries = [], shippedIds, siteBase }) {
  const doc = getDocPageText(pageText, route.id);
  const shipped = shippedIds instanceof Set ? shippedIds : new Set(shippedIds ?? []);
  const sectionById = new Map(doc.sections.map((section) => [section.id, section]));

  const sections = route.sections.map((entry) => {
    const content = sectionById.get(entry.id) ?? null;
    const links = [];
    if (route.id === "home" && entry.id === "start-here") {
      for (const { id, label } of HOME_STARTS) links.push({ id, label, href: withSiteBase(siteBase, routePathForId(id)) });
    } else if (route.id === "introduction" && entry.id === "principles") {
      for (const { id, title } of getDocPageText(pageText, "principles").sections) {
        links.push({ id, label: title, href: `${withSiteBase(siteBase, "/principles/")}#${id}` });
      }
    } else if (route.id === "app-themes" && entry.id === "all-apps") {
      for (const portRoute of portEntries) {
        links.push({ id: portRoute.id, label: portRoute.title, href: portRoute.fullPath });
      }
    } else if (route.id === "components" && entry.id === "live-specimens") {
      links.push(...galleryEntries.map(galleryLink));
    }
    if (route.kind === "app-theme" && entry.id === "install") {
      links.push({ id: "guide", label: `Full ${route.title} guide`, href: `https://github.com/j3w1/theme/blob/${DOCS_SOURCE_BRANCH}/ports/${route.port}/README.md` });
    }
    return {
      id: entry.id,
      title: entry.title,
      paragraphs: content ? [...content.paragraphs] : [],
      bullets: content ? [...content.bullets] : [],
      tables: content?.tables ? [...content.tables] : [],
      ...(content?.code && { code: content.code }),
      links,
    };
  });

  const related = [];
  for (const relId of doc.related) {
    const isDoc = Object.hasOwn(pageText.pages, relId);
    const isShippedComp = Object.hasOwn(pageText.components, relId) && shipped.has(relId);
    if (isDoc || isShippedComp) {
      related.push({
        id: relId,
        label: CLOSING_LINKS[relId] ?? labelForId(pageText, relId),
        href: withSiteBase(siteBase, routePathForId(relId)),
      });
    }
  }

  return {
    kind: route.kind,
    id: route.id,
    title: doc.title,
    description: doc.description,
    lead: docPageLead(doc),
    sections,
    related,
  };
}

const galleryLink = ({ id, title, fullPath, icon }) => ({ id, label: title, href: fullPath, icon });

/**
 * Build an example gallery page: the page itself, every gallery page for its group picker, and the component each
 * section shows. A section of the combined scene shows no single component.
 */
export function buildGalleryPageModel(route, context) {
  const page = buildDocPageModel(route, context);
  return {
    ...page,
    sections: page.sections.map((section) => ({
      ...section,
      component: componentForGallerySection(context.pageText, section.id)?.name ?? null,
    })),
    groups: context.galleryEntries.map(galleryLink),
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The date CHANGELOG.md gives a version, written short ("Sep 28"), or null while the version has no dated entry. */
export function versionDate(changelog, version) {
  const dates = [...changelog.matchAll(/^## \[([^\]]+)\] - \d{4}-(\d{2})-(\d{2})\s*$/gm)];
  const entry = dates.find(([, name]) => name === version);
  return entry ? `${MONTHS[Number(entry[2]) - 1]} ${Number(entry[3])}` : null;
}

/** The sections an outline lists. The Components overview starts with its groups and says how many each holds, as v1.38. */
function outlineSections(route, detailed) {
  // Home's first section has no heading, so v1.38 leaves it out.
  if (route.id === "home") return route.sections.filter(({ id }) => id !== "overview");
  if (route.id !== "components") return route.sections;
  const counts = new Map();
  for (const { group } of detailed.componentEntries) counts.set(group, (counts.get(group) ?? 0) + 1);
  return route.sections
    .filter(({ id }) => id !== "overview")
    .map(({ id, title }) => ({ id, title: counts.has(title) ? `${title} ${counts.get(title)}` : title }));
}

/** The version switch: the version this site documents, then the changelog. */
export function buildVersions({ version, siteBase }) {
  return [
    { id: version, label: `${version} · current`, href: siteBase },
    { id: "changelog", label: "Changelog", href: withSiteBase(siteBase, "/changelog/") },
  ];
}

/**
 * Build per-route chrome metadata (active tab, breadcrumbs, outline items,
 * pager prev/next and page actions links).
 */
export function buildPageChromeModel(route, detailed, readingOrder = buildReadingOrder(detailed), updated = null) {
  return {
    routeId: route.id,
    kind: route.kind,
    title: shownTitle(route),
    description: route.description,
    activeTab: route.tab,
    breadcrumbs: buildBreadcrumbs(route, detailed),
    outline: outlineSections(route, detailed).map(({ id, title }) => ({
      id,
      label: title,
      text: title,
      href: `${route.fullPath}#${id}`,
    })),
    pager: buildPagerNeighbors(route, detailed, readingOrder),
    actions: {
      markdownHref: route.markdownFullPath,
      editHref: `https://github.com/j3w1/theme/edit/${PAGE_TEXT_PATH}`,
      sourceHref: `https://github.com/j3w1/theme/blob/${PAGE_TEXT_PATH}`,
      playgroundHref:
        route.kind === "component"
          ? withSiteBase(detailed.siteBase, `/playground/?c=${route.id}`)
          : undefined,
    },
    agentLinks: buildAgentLinks(route, detailed.version),
    updated,
  };
}

/**
 * Load all D1 contracts and packages/ui/examples/<Name>.vue sources for shipped components
 * and build the complete site docs-data bundle used by VitePress and tests.
 */
export async function loadDocsData(inputs = {}) {
  const detailed = inputs.detailed ?? (await buildDetailedRoutes(inputs));
  const sidebarGroups = buildSidebarGroups(detailed);
  const readingOrder = buildReadingOrder(detailed);
  const searchItems = buildSearchItems(detailed);
  const updated = versionDate(await fs.readFile(path.join(rootDir, "CHANGELOG.md"), "utf8"), detailed.version);

  const contracts = new Map();
  const exampleSources = new Map();

  await Promise.all(
    detailed.componentEntries.map(async (entry) => {
      const contractPath = path.join(rootDir, "exports/ui/contracts", `${entry.id}.json`);
      const examplePath = path.join(rootDir, "packages/ui/examples", `${entry.title}.vue`);
      const [contractRaw, exampleRaw] = await Promise.all([
        fs.readFile(contractPath, "utf8"),
        fs.readFile(examplePath, "utf8").catch(() => ""),
      ]);
      contracts.set(entry.id, JSON.parse(contractRaw));
      exampleSources.set(entry.id, exampleRaw);
    }),
  );

  const pages = {};
  const chrome = {};
  for (const route of detailed.orderedRoutes) {
    chrome[route.id] = buildPageChromeModel(route, detailed, readingOrder, updated);
    if (route.kind === "component") {
      pages[route.id] = buildComponentPageModel(route, {
        pageText: detailed.pageText,
        contract: contracts.get(route.id),
        contracts,
        exampleSource: exampleSources.get(route.id) ?? "",
        galleryEntries: detailed.galleryEntries,
        shippedIds: detailed.shippedIds,
        siteBase: detailed.siteBase,
      });
    } else {
      const build = route.kind === "gallery" ? buildGalleryPageModel : buildDocPageModel;
      pages[route.id] = build(route, {
        pageText: detailed.pageText,
        portEntries: detailed.portEntries,
        galleryEntries: detailed.galleryEntries,
        shippedIds: detailed.shippedIds,
        siteBase: detailed.siteBase,
      });
    }
  }

  return {
    version: detailed.version,
    packageName: detailed.packageName,
    siteBase: detailed.siteBase,
    tabs: TOP_TABS.map((tab) => ({
      ...tab,
      href: withSiteBase(detailed.siteBase, tab.path),
    })),
    sidebarGroups,
    readingOrder,
    searchItems,
    pages,
    chrome,
  };
}

/**
 * A60 docs-CSS static guard: site stylesheets may style docs chrome only and
 * must never target any `@j3w1/ui` component class (`.j3-*`).
 * Returns an array of `{ selector, line }` violations.
 */
export function findLeakedComponentSelectors(cssText) {
  const root = postcss.parse(String(cssText ?? ""));
  const violations = [];
  root.walkRules((rule) => {
    for (const selector of rule.selectors ?? [rule.selector]) {
      if (/\.(?:j3-[a-z0-9_-]+)/i.test(selector)) {
        violations.push({
          selector: selector.trim(),
          line: rule.source?.start?.line ?? 1,
        });
      }
    }
  });
  return violations;
}
