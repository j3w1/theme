import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { readJson, readText, repoRoot } from "../scripts/lib/fs.mjs";
import { anchorFor, SITE_COMPONENT_SECTIONS } from "../scripts/lib/anchors.mjs";
import { loadPageText } from "../scripts/lib/ui-page-text.mjs";
import {
  DOCS_SOURCE_BRANCH,
  buildAgentLinks,
  buildApiTableRows,
  buildBreadcrumbs,
  buildComponentMetaDescription,
  buildPageChromeModel,
  buildPagerNeighbors,
  buildReadingOrder,
  buildSearchItems,
  buildSidebarGroups,
  buildVersions,
  findLeakedComponentSelectors,
  loadDocsData,
  splitExampleTabs,
  versionDate,
} from "../site/lib/docs-data.mjs";
import { COMPONENT_TREE, buildDetailedRoutes } from "../site/lib/routes.mjs";

test("docs-data builds deterministic chrome and page models for every canonical route", async () => {
  const detailed = await buildDetailedRoutes();
  const first = await loadDocsData({ detailed });
  const second = await loadDocsData({ detailed });

  assert.deepEqual(first, second, "loadDocsData must be deterministic");
  assert.equal(Object.keys(first.pages).length, detailed.orderedRoutes.length);
  assert.equal(Object.keys(first.chrome).length, detailed.orderedRoutes.length);

  // Zero timestamps or commit SHAs in serialized view-models.
  const serialized = JSON.stringify(first);
  assert.doesNotMatch(serialized, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/);

  // Every route has valid chrome data, /theme/ links, and non-empty outline items.
  for (const route of detailed.orderedRoutes) {
    const c = first.chrome[route.id];
    assert.ok(c, `missing chrome model for ${route.id}`);
    assert.equal(c.routeId, route.id);
    assert.ok(c.outline.length > 0, `empty outline on ${route.id}`);
    for (const item of c.outline) {
      assert.equal(item.href, `${route.fullPath}#${item.id}`);
    }
    assert.ok(c.actions.markdownHref.startsWith(detailed.siteBase));
    assert.ok(c.actions.markdownHref.endsWith(".md"));
    assert.equal(c.actions.editHref, `https://github.com/j3w1/theme/edit/${DOCS_SOURCE_BRANCH}/packages/ui/src/metadata/page-text.json`);
    if (route.kind === "component") {
      assert.equal(c.actions.playgroundHref, `${detailed.siteBase}playground/?c=${route.id}`);
    } else {
      assert.equal(c.actions.playgroundHref, undefined);
    }
  }
});

test("the Components overview's outline starts with its groups and their counts, and Home's leaves out its opening", async () => {
  const detailed = await buildDetailedRoutes();
  const { chrome } = await loadDocsData({ detailed });
  const groups = Map.groupBy(detailed.componentEntries, ({ group }) => group);
  const { outline } = chrome.components;
  assert.deepEqual(
    outline.slice(0, COMPONENT_TREE.length).map(({ label }) => label),
    COMPONENT_TREE.map(({ name }) => `${name} ${groups.get(name).length}`),
  );
  assert.deepEqual(outline.slice(COMPONENT_TREE.length).map(({ id }) => id), ["live-specimens", "all-apis", "theme-tokens", "interaction-rules"]);
  // The first section of Home has no heading to list.
  assert.deepEqual(chrome.home.outline.map(({ id }) => id), ["whats-new", "start-here", "try"]);
});

test("Home names as many pages as search finds", async () => {
  const detailed = await buildDetailedRoutes();
  const { searchItems } = await loadDocsData({ detailed });
  const found = new Set(searchItems.map(({ href }) => href.split(/[#?]/)[0]));
  const news = detailed.pageText.pages.home.sections.find(({ id }) => id === "whats-new").bullets;
  assert.ok(news.some((line) => line.startsWith(`Search by task or name across ${found.size} pages.`)), news.join("\n"));
});

test("sidebar groups match J3SidebarNav contract with real base-prefixed hrefs and full route coverage", async () => {
  const detailed = await buildDetailedRoutes();
  const groups = buildSidebarGroups(detailed);
  assert.deepEqual(
    groups.map((g) => g.label),
    [
      "Introduction",
      "Getting started",
      "Foundations",
      "Tokens",
      "Components",
      "Patterns",
      "App themes",
      "Resources",
    ],
  );

  const compGroup = groups.find((g) => g.id === "components");
  assert.equal(compGroup.count, detailed.componentEntries.length);

  const leafIds = new Set();
  const checkEntries = (entries) => {
    for (const entry of entries) {
      if ("caption" in entry) {
        assert.equal(typeof entry.caption, "string");
        assert.ok(entry.caption.length > 0);
        continue;
      }
      if ("items" in entry) {
        assert.equal(typeof entry.id, "string");
        assert.equal(typeof entry.label, "string");
        checkEntries(entry.items);
        continue;
      }
      assert.equal(typeof entry.id, "string");
      assert.equal(entry.value, entry.id);
      assert.ok(entry.href.startsWith(detailed.siteBase), `sidebar href outside siteBase: ${entry.href}`);
      assert.ok(entry.href.endsWith("/"), `sidebar href missing trailing slash: ${entry.href}`);
      leafIds.add(entry.id);
    }
  };
  for (const g of groups) checkEntries(g.items);

  for (const comp of detailed.componentEntries) {
    assert.ok(leafIds.has(comp.id), `shipped component missing from sidebar: ${comp.id}`);
  }
  for (const port of detailed.portEntries) {
    assert.ok(leafIds.has(port.id), `app-theme port missing from sidebar: ${port.id}`);
  }
});

test("reading order, pager neighbors, breadcrumbs, and search items cover every route cleanly", async () => {
  const detailed = await buildDetailedRoutes();
  const order = buildReadingOrder(detailed);
  assert.equal(new Set(order).size, order.length, "reading order must contain unique ids");
  assert.equal(order[0], "introduction");
  assert.equal(order.at(-1), "playground");

  const home = detailed.orderedRoutes.find((r) => r.id === "home");
  assert.deepEqual(buildBreadcrumbs(home, detailed), [{ label: home.title }]);
  const homePager = buildPagerNeighbors(home, detailed, order);
  assert.equal(homePager.previous, null);
  assert.equal(homePager.next, null);

  const btn = detailed.orderedRoutes.find((r) => r.id === "j3button");
  const btnCrumbs = buildBreadcrumbs(btn, detailed);
  assert.equal(btnCrumbs[0].label, "Components");
  assert.equal(btnCrumbs[1].label, "Actions");
  assert.equal(btnCrumbs.at(-1).label, "J3Button");
  assert.equal(btnCrumbs.at(-1).href, undefined);

  // v1.38 links each group to its own first page.
  const crumbs = (id) => buildBreadcrumbs(detailed.orderedRoutes.find((r) => r.id === id), detailed);
  for (const [id, label, first] of [
    ["use-in-vue", "Getting started", "install"],
    ["icons", "Foundations", "colour"],
    ["dashboards", "Patterns", "forms"],
  ]) {
    assert.equal(crumbs(id)[0].label, label, id);
    assert.equal(crumbs(id)[0].href, detailed.orderedRoutes.find((r) => r.id === first).fullPath, id);
    assert.equal(crumbs(id).length, 2, id);
  }
  const trail = (id) => crumbs(id).map(({ label }) => label);
  assert.deepEqual(trail("checklist"), ["Foundations", "Checklist"]);
  assert.deepEqual(trail("contrast"), ["Foundations", "Accessibility", "Contrast"]);
  assert.equal(crumbs("contrast")[1].href, detailed.orderedRoutes.find((r) => r.id === "checklist").fullPath);
  assert.deepEqual(trail("components"), ["Components", "Overview"]);
  assert.deepEqual(trail("app-themes"), ["App themes", "Overview"]);
  for (const route of detailed.orderedRoutes) assert.equal(trail(route.id).at(-1), buildPageChromeModel(route, detailed).title, route.id);
  assert.deepEqual(trail("finance-patterns"), ["Components", "Finance", "Finance patterns"]);

  const btnPager = buildPagerNeighbors(btn, detailed, order);
  assert.ok(btnPager.previous?.href.startsWith(detailed.siteBase));
  assert.ok(btnPager.next?.href.startsWith(detailed.siteBase));
  const pager = (id) => buildPagerNeighbors(detailed.orderedRoutes.find((r) => r.id === id), detailed, order);
  assert.equal(pager("tokens").next.label, "Overview");
  assert.equal(pager("j3provider").previous.label, "Overview");
  assert.equal(pager("editor-exports").next.label, "Overview");
  assert.equal(pager("app-windows").previous.label, "Overview");

  const searchItems = buildSearchItems(detailed);
  assert.equal(searchItems.length, detailed.orderedRoutes.length);
  for (const item of searchItems) {
    assert.ok(item.value && item.label && item.group);
    assert.ok(item.href.startsWith(detailed.siteBase));
  }
});

test("the 18 gallery pages show every component once, outside the sidebar, and link both ways", async () => {
  const detailed = await buildDetailedRoutes();
  const data = await loadDocsData({ detailed });
  const galleries = detailed.orderedRoutes.filter((r) => r.kind === "gallery");
  assert.equal(galleries.length, 18);

  const shown = new Map();
  for (const route of galleries) {
    const model = data.pages[route.id];
    assert.equal(route.path, `/${route.id}/`);
    assert.equal(route.tab, "Components");
    assert.equal(data.readingOrder.includes(route.id), false, `${route.id} is in Previous / Next`);
    assert.deepEqual(data.chrome[route.id].pager, { previous: null, next: null });
    assert.deepEqual(buildBreadcrumbs(route, detailed).map(({ label }) => label), ["Components", "Overview", route.title]);
    assert.deepEqual(model.groups.map(({ id }) => id), galleries.map(({ id }) => id));
    for (const { id, title, component } of model.sections) {
      if (route.id === "gallery-trade-operations") {
        assert.equal(component, null, `${route.id} ${id}`);
        continue;
      }
      assert.equal(component, title);
      assert.equal(shown.has(component), false, `${component} is on two gallery pages`);
      shown.set(component, route);
    }
  }
  assert.deepEqual([...shown.keys()].sort(), detailed.componentEntries.map((entry) => entry.title).sort());
  for (const entry of detailed.componentEntries) {
    assert.equal(data.pages[entry.id].related.gallery, shown.get(entry.title).fullPath, entry.id);
    for (const card of data.pages[entry.id].related.components) {
      assert.ok(card.group && !card.group.includes(">") && card.purpose, `${entry.id}: ${card.id}`);
      assert.ok(card.props.length <= 5 && !card.props.includes("selectable"), `${entry.id}: ${card.id}`);
      assert.match(card.importSnippet, new RegExp(`^import \\{ ${card.label}\\b.* \\} from '@j3w1/ui(/[a-z]+)?'$`));
    }
  }

  const contract = await readJson("exports/ui/contracts/j3dialog.json");
  const { components } = await readJson("packages/ui/src/metadata/page-text.json");
  const dialog = data.pages.j3button.related.components.find((card) => card.id === "j3dialog");
  assert.deepEqual(dialog.props, Object.keys((contract.component ?? contract).props).filter((name) => name !== "selectable").slice(0, 5));
  assert.ok(dialog.props.length > 0);
  assert.equal(dialog.purpose, components.j3dialog.purpose);

  const index = data.pages.components.sections.find((section) => section.title === "Live specimens");
  assert.ok(index, "the overview links the gallery pages");
  assert.deepEqual(index.links.map(({ label, href }) => [label, href]), galleries.map((r) => [r.title, r.fullPath]));
  assert.ok(index.links.every((link) => link.icon));
});

test("a documentation page's headings are the ones in the page text", async () => {
  const data = await loadDocsData();
  const raw = await readJson("packages/ui/src/metadata/page-text.json");
  const { pages } = await loadPageText();
  const changelog = await readText("CHANGELOG.md");
  const { version } = await readJson("packages/ui/package.json");
  const changelogReleases = [...changelog.matchAll(/^## \[((\d+)\.(\d+)\.(\d+)(?:-[0-9A-Za-z.-]+)?)\]/gm)]
    .filter(([, , major, minor, patch]) => Number(major) > 5 || (Number(major) === 5 && (Number(minor) > 0 || Number(patch) > 0)))
    .map(([, ver]) => ver);
  for (const [id, page] of Object.entries(pages)) {
    const shown = data.pages[id].sections.map((section) => [section.id, section.title]);
    assert.deepEqual(shown, page.sections.map((section) => [section.id, section.title]), id);
    const rawSections = raw.pages[id].sections.map((section) => [section.id, section.title]);
    if (id === "changelog") {
      const extra = shown.slice(0, shown.length - rawSections.length);
      assert.deepEqual(shown.slice(extra.length), rawSections, `${id} raw sections`);
      assert.deepEqual(
        extra.map(([sectionId]) => sectionId),
        changelogReleases.map((ver) => anchorFor.siteSection(`v${ver}`)),
        `${id} CHANGELOG.md releases`,
      );
      assert.equal(changelogReleases[0], version, `${id} first CHANGELOG.md release matches ${version}`);
      assert.ok(extra[0][1].startsWith(version), `${id} first heading names ${version}`);
    } else {
      assert.deepEqual(shown, rawSections, id);
    }
  }
});

test("component page models load live example source, API rows, and all seven canonical sections", async () => {
  const detailed = await buildDetailedRoutes();
  const data = await loadDocsData({ detailed });

  for (const route of detailed.componentEntries) {
    const model = data.pages[route.id];
    assert.equal(model.kind, "component");
    assert.equal(model.name, route.title);
    assert.ok(model.purpose.length > 0, `${route.id}: empty purpose`);
    assert.ok(model.metaDescription.length < 155, `${route.id}: metaDescription >= 155 chars`);
    assert.ok(model.importSnippet.includes(route.title), `${route.id}: bad importSnippet`);
    assert.ok(model.example.source.length > 0, `${route.id}: missing packages/ui/examples/${route.title}.vue`);
    assert.ok(model.usage.summary.length > 0, `${route.id}: empty usage summary`);
    assert.ok(model.usage.onPhones.length > 0, `${route.id}: empty onPhones`);
    const { source, tabs } = model.example;
    if (tabs) {
      const [open, close] = [source.indexOf("\n<template>"), source.lastIndexOf("</template>")];
      assert.equal(tabs[1].text, source.slice(open + "\n<template>".length, close).trim(), `${route.id}: Template tab`);
      const opened = tabs[1].text.match(/<template\b/g)?.length ?? 0;
      assert.equal(tabs[1].text.match(/<\/template>/g)?.length ?? 0, opened, `${route.id}: unclosed slot template`);
    }
    assert.ok(model.states.length > 0, `${route.id}: empty states`);
    assert.deepEqual(
      model.sections.map((s) => s.id),
      [...SITE_COMPONENT_SECTIONS],
      `${route.id}: canonical section anchors mismatch`,
    );
  }

  assert.equal(
    buildComponentMetaDescription("Copy a value with one action.", "J3CopyButton"),
    "Copy a value with one action. J3CopyButton for Vue 3.5 in @j3w1/ui.",
  );

  const buttonContract = await readJson("exports/ui/contracts/j3button.json");
  const rows = buildApiTableRows(buttonContract);
  assert.ok(rows.some(([name]) => name === "variant"));
  assert.ok(rows.some(([name]) => name === "@click"));
  assert.ok(rows.some(([name]) => name === "#default"));
  assert.ok(rows.some(([name]) => name === "focus()"));
  // Every description comes from the contract; the site never writes its own.
  const { props, events, slots, methods } = buttonContract.component;
  const described = [props, events, slots, methods].flatMap((members) => Object.values(members).map((spec) => spec.description));
  assert.ok(described.every(Boolean));
  assert.deepEqual(rows.map((row) => row[2]), described);
  assert.equal(
    buildApiTableRows({ props: { label: { type: "string", description: "Names the button." } } })[0][2],
    "Names the button.",
  );

  // An exposed property is not a method, and only two pages carry extra text.
  assert.deepEqual(data.pages.j3graph.api.rows.find(([name]) => name.startsWith("zoom")),
    ["zoom", "readonly number", "Current zoom ratio. 1 means 100%."]);
  assert.equal(data.pages.j3graph.usage.note.title, "Identity colours");
  const contract = data.pages.j3barcodelabel.api.contract;
  assert.equal(contract.title, "Print and export");
  assert.ok(contract.rows.every(([name, type, text]) => name && type === "contract" && text));
  // CSS variables belong to the contract and the Markdown, not to the page.
  const select = (await readJson("exports/ui/contracts/j3select.json")).component;
  assert.match(select.stylingHooks, /--j3-select-trigger-min-width/);
  for (const [id, page] of Object.entries(data.pages)) {
    if (page.kind === "component") assert.doesNotMatch(page.usage.summary, /--(j3|v5)-|data-j3-/, id);
  }
  assert.equal(data.pages.j3button.usage.note, null);
  assert.equal(data.pages.j3button.api.contract, null);

  const tabs = splitExampleTabs(data.pages.j3button.example.source);
  assert.equal(tabs?.length, 2);
  assert.equal(tabs[0].label, "Script");
  assert.equal(tabs[1].label, "Template");

  const styled = splitExampleTabs(data.pages.j3stat.example.source);
  assert.deepEqual(styled.map(({ label, lang }) => [label, lang]), [["Script", "ts"], ["Template", "vue"], ["Style", "css"]]);
  assert.ok(data.pages.j3stat.example.source.includes(styled[2].text) && !/<\/?style/.test(styled[2].text));
});

test("A60 findLeakedComponentSelectors flags any .j3-* selector and allows pure chrome selectors", () => {
  const cleanCss = `
    .docs-shell-header { display: flex; }
    .docs-chrome-footer > span { color: var(--color-v5-muted); }
  `;
  assert.deepEqual(findLeakedComponentSelectors(cleanCss), []);

  const leakedCss = `
    .docs-shell .j3-button { padding: 8px; }
    .j3-prose p { margin: 0; }
  `;
  const violations = findLeakedComponentSelectors(leakedCss);
  assert.equal(violations.length, 2);
  assert.match(violations[0].selector, /\.j3-button/);
  assert.match(violations[1].selector, /\.j3-prose/);
});

test("the docs stylesheets pass A60, zero literal colours, zero 81.25%, and resolve every var() in exports/tokens.css", async () => {
  const declaredVars = new Set([...(await readText("exports/tokens.css")).matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1]));
  for (const file of ["packages/ui/src/docs/vitepress.css", "site/.vitepress/theme/docs-chrome.css"]) {
    const css = await readText(file);
    assert.deepEqual(findLeakedComponentSelectors(css), [], `${file} must never target any .j3-* component selector (A60)`);
    assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i, `${file} must not contain literal colour values`);
    assert.doesNotMatch(css, /81\.25%/, `${file} must not set 81.25% root font-size (A16)`);
    const referencedVars = [...new Set([...css.matchAll(/var\((--[a-z0-9-]+)/gi)].map((m) => m[1]))];
    assert.ok(referencedVars.length > 0, `${file} should reference v5 token custom properties`);
    for (const name of referencedVars) assert.ok(declaredVars.has(name), `${file} references unknown token ${name}`);
  }
});

test("the version switch names the shown version first, then the changelog", () => {
  assert.deepEqual(buildVersions({ version: "5.0.0", siteBase: "/theme/" }), [
    { id: "5.0.0", label: "5.0.0 · current", href: "/theme/" },
    { id: "changelog", label: "Changelog", href: "/theme/changelog/" },
  ]);
});

test("Last updated is the changelog date of the shown version, or absent without one", () => {
  const changelog = "## [Unreleased]\n\n## [5.0.0] - 2026-12-05\n\n## [4.0.0] - 2026-09-28\n";
  assert.equal(versionDate(changelog, "4.0.0"), "Sep 28");
  assert.equal(versionDate(changelog, "5.0.0"), "Dec 5");
  assert.equal(versionDate(changelog, "5.0.0-alpha.0"), null);
});

test("one component list sets the order everywhere: complete, without duplicates, at most 8 in a subgroup", async () => {
  const detailed = await buildDetailedRoutes();
  const nav = (await readJson("packages/ui/src/metadata/navigation.json")).map(({ id, group }) => ({ id, group }));
  const ids = nav.map(({ id }) => id);
  const exported = (await readJson("exports/ui/components.json")).components.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length, "a component is listed twice");
  assert.deepEqual([...ids].sort(), [...exported].sort(), "the list and the components differ");
  for (const [group, members] of Map.groupBy(nav, ({ group }) => group)) {
    assert.ok(members.length <= 8, `${group} has ${members.length} components`);
  }

  // The most used component comes first (A297).
  const inGroup = (name) => nav.filter(({ group }) => group === name).map(({ id }) => id);
  assert.equal(inGroup("Data display > Labels and status")[0], "j3badge");
  assert.equal(inGroup("Actions > Buttons")[1], "j3iconbutton");

  const isComponent = new Set(ids);
  const only = (list) => list.filter((id) => isComponent.has(id));
  const sidebar = [];
  const visit = (items) => items.forEach((item) => (item.items ? visit(item.items) : item.id && sidebar.push(item.id)));
  buildSidebarGroups(detailed).forEach((group) => visit(group.items));
  assert.deepEqual(only(sidebar), ids, "sidebar");
  assert.deepEqual(only(buildReadingOrder(detailed)), ids, "Previous and Next");
  assert.deepEqual(only(buildSearchItems(detailed).map(({ value }) => value)), ids, "search");
  assert.deepEqual(only(detailed.orderedRoutes.map(({ id }) => id)), ids, "llms.txt and the Markdown twins");
});

test("the Icons page lists each icon the kit draws once, with search words in three languages for every tagged one", async () => {
  const read = async (path) => JSON.parse(await readText(path));
  const [listed, paths, glyphs, brands, display] = await Promise.all([
    read("site/.vitepress/theme/pages/icons.json"),
    read("packages/ui/src/icons/paths.json"),
    read("packages/ui/src/icons/glyphs.json"),
    readText("packages/ui/src/icons/brand-registry.ts"),
    import("../packages/ui/src/metadata/display.ts"),
  ]);
  const drawn = new Set([
    "j3w1",
    ...Object.keys(paths),
    ...Object.keys(glyphs.line),
    ...Object.keys(glyphs.role).map((name) => `rm-${name}`),
    ...[...Object.keys(glyphs.status), ...Object.keys(display.STATUS_GLYPHS)].map((name) => `sg-${name}`),
    ...brands.match(/KNOWN_BRANDS =\s*"([^"]+)"/)[1].split("|").filter(Boolean),
  ]);
  assert.deepEqual(listed.map(({ name }) => name).sort(), [...drawn].sort());
  for (const { name, set, en, es, zh } of listed) {
    assert.match(set, /^(?:platform|work|interface)$/, name);
    assert.ok([en, es, zh].every(Boolean) || ![en, es, zh].some(Boolean), `${name} has words in all three languages or none`);
  }
  const carton = listed.find(({ name }) => name === "carton");
  for (const word of ["box", "caja", "纸箱"]) assert.ok(`${carton.en} ${carton.es} ${carton.zh}`.includes(word), word);
});

test("every example has one script and one style block, so its Script and Style tabs are complete", async () => {
  const dir = path.join(repoRoot, "packages/ui/examples");
  const files = (await fs.readdir(dir, { recursive: true })).filter((name) => name.endsWith(".vue"));
  assert.ok(files.length > 150);
  for (const name of files) {
    const source = await fs.readFile(path.join(dir, name), "utf8");
    assert.ok((source.match(/^<script\b/gm) ?? []).length <= 1, `${name}: a second <script> is missing from the Script tab`);
    assert.ok((source.match(/^<style\b/gm) ?? []).length <= 1, `${name}: a second <style> is missing from the Style tab`);
  }
  const [script] = splitExampleTabs(await fs.readFile(path.join(dir, "J3Ledger.vue"), "utf8"));
  assert.match(script.text, /import \{ J3Ledger, .*"@j3w1\/ui"/);
});

test("every canonical route exposes tag-pinned agent export links (never main) pointing to real repo files", async () => {
  const detailed = await buildDetailedRoutes();
  const tagPrefix = `https://github.com/j3w1/theme/blob/v${detailed.version}/`;
  const agentsEntry = `${tagPrefix}agents/consume.md`;
  const checkedPaths = new Set();

  for (const route of detailed.orderedRoutes) {
    const links = buildAgentLinks(route, detailed.version);
    assert.ok(links.length >= 2, `${route.id} must have matching export + agents entry links`);
    assert.ok(links.some((link) => link.href === agentsEntry), `${route.id} must link to ${agentsEntry}`);
    for (const link of links) {
      assert.ok(link.href.startsWith(tagPrefix), `${route.id} link ${link.href} must pin tag v${detailed.version}`);
      assert.equal(link.href.includes("/blob/main/"), false, `${route.id} link must never use main`);
      const relPath = link.href.slice(tagPrefix.length);
      if (!checkedPaths.has(relPath)) {
        checkedPaths.add(relPath);
        await fs.access(path.join(repoRoot, relPath));
      }
    }
    if (route.kind === "component") {
      assert.ok(links.some((link) => link.href === `${tagPrefix}exports/ui/briefs/${route.id}.md`), `${route.id} brief link`);
      assert.ok(links.some((link) => link.href === `${tagPrefix}exports/ui/contracts/${route.id}.json`), `${route.id} contract link`);
    }
    if (route.id === "checklist") {
      assert.ok(links.some((link) => link.href === `${tagPrefix}spec/accessibility.md`), "checklist must link to spec/accessibility.md");
    }
    if (route.id === "introduction") {
      assert.ok(links.some((link) => link.href === `${tagPrefix}spec/identity.md`), "introduction must link to spec/identity.md");
    }
    if (route.id === "changelog") {
      assert.ok(links.some((link) => link.href === `${tagPrefix}CHANGELOG.md`), "changelog must link to CHANGELOG.md");
    }
  }
});
