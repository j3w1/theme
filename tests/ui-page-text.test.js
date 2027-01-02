import assert from "node:assert/strict";
import test from "node:test";
import { exists, listFiles, readJson, readText } from "../scripts/lib/fs.mjs";
import navigation from "../packages/ui/src/metadata/navigation.json" with { type: "json" };
import {
  docPageLead,
  buildPagesExport,
  getComponentPageText,
  getDocPageText,
  loadPageText,
  parseChangelogReleases,
  renderRouteMarkdown,
  validatePageText,
} from "../scripts/lib/ui-page-text.mjs";
import { anchorFor } from "../scripts/lib/anchors.mjs";
import { contrastHex } from "../scripts/lib/contrast.mjs";
import { describeApis } from "../scripts/lib/ui-metadata.mjs";
import { buildDetailedRoutes } from "../site/lib/routes.mjs";
import { splitPortFiles } from "../site/lib/port-files.mjs";
import { generateAgentFiles } from "../site/lib/agent-files.mjs";

test("page-text.json and exports/ui/pages.json cover all 158 components and all doc pages deterministically", async () => {
  const pageText = await loadPageText();
  const pagesExport = await readJson("exports/ui/pages.json");
  const catalogue = await readJson("exports/ui/components.json");
  const manifest = await readJson("theme.json");
  const pkg = await readJson("packages/ui/package.json");
  const { orderedRoutes, docEntries, portEntries } = await buildDetailedRoutes();
  const shippedIds = new Set(catalogue.components.map((c) => c.id));

  assert.equal(Object.keys(pageText.components).length, 158);
  const pageCount = docEntries.length + portEntries.length;
  assert.equal(Object.keys(pageText.pages).length, pageCount);
  assert.equal(pagesExport.counts.components, 158);
  assert.equal(pagesExport.counts.shippedComponents, shippedIds.size);
  assert.equal(pagesExport.counts.pages, pageCount);
  assert.equal(pagesExport.counts.total, pageCount + pagesExport.counts.components);
  assert.equal(pagesExport.version, pkg.version);

  // Generated export matches fresh deterministic build byte-for-byte.
  assert.deepEqual(pagesExport, buildPagesExport({ pageText, pkg, manifest, shippedIds }));

  // Only shipped components advertise live docsUrl / markdownUrl; unshipped components keep null URLs.
  for (const comp of pagesExport.components) {
    if (shippedIds.has(comp.id)) {
      assert.equal(comp.shipped, true);
      assert.ok(comp.docsUrl && comp.markdownUrl, `Shipped ${comp.id} must have docsUrl and markdownUrl`);
    } else {
      assert.equal(comp.shipped, false);
      assert.equal(comp.docsUrl, null, `Unshipped ${comp.id} must not advertise a 404 docsUrl`);
      assert.equal(comp.markdownUrl, null, `Unshipped ${comp.id} must not advertise a 404 markdownUrl`);
    }
  }

  // Every canonical doc/index/app-theme route has matching page text and section IDs.
  for (const route of [...docEntries, ...portEntries]) {
    const entry = getDocPageText(pageText, route.id);
    assert.equal(entry.title, route.title);
    assert.equal(entry.description, route.description);
    const entrySectionIds = new Set(entry.sections.map((s) => s.id));
    for (const sec of route.sections) {
      assert.ok(entrySectionIds.has(sec.id), `Missing section ${sec.id} in page-text.json for ${route.id}`);
    }
  }

  // Site twins carry the exact page-text.json content for every live route; site llms.txt links to repository files at v<version> and llms-full.txt is not generated.
  const agent = await generateAgentFiles();
  assert.equal(agent.llmsFullTxt, undefined, "site must not generate llms-full.txt");
  assert.ok(agent.llmsTxt.includes(`/v${agent.version}/agents/consume.md`), "site llms.txt must link to agents/consume.md at release tag");
  assert.ok(agent.llmsTxt.includes(`/v${agent.version}/exports/llms.txt`), "site llms.txt must link to exports/llms.txt at release tag");
  assert.equal(agent.llmsTxt.includes("llms-full.txt"), false, "site llms.txt must not link to llms-full.txt");
  for (const route of orderedRoutes) {
    const twin = agent.twins.get(route.markdownPath);
    assert.ok(typeof twin === "string", `Missing site twin for ${route.path}`);
    if (route.kind === "component") {
      const src = getComponentPageText(pageText, route.id);
      assert.ok(twin.includes(src.purpose), `Site twin ${route.markdownPath} missing purpose`);
      assert.ok(twin.includes(src.usage), `Site twin ${route.markdownPath} missing usage`);
    } else {
      const src = getDocPageText(pageText, route.id);
      assert.ok(twin.includes(docPageLead(src)), `Site twin ${route.markdownPath} missing lead`);
      const firstPara = src.sections[0]?.paragraphs[0];
      if (firstPara) assert.ok(twin.includes(firstPara), `Site twin ${route.markdownPath} missing section text`);
      for (const { columns, rows } of src.sections.flatMap((section) => section.tables ?? [])) {
        for (const cells of [columns, ...rows]) {
          assert.ok(twin.includes(`| ${cells.join(" | ")} |`), `Site twin ${route.markdownPath} missing table row ${cells[0]}`);
        }
      }
    }
  }
});

test("the Components overview counts the shipped components and carries every interaction rule in its twin", async () => {
  const pageText = await loadPageText();
  const { components } = await readJson("exports/ui/components.json");
  const section = (id) => pageText.pages.components.sections.find((entry) => entry.id === id);
  assert.match(section("all-apis").paragraphs[0], new RegExp(`^Search all ${components.length} Vue components\\.`));
  assert.match(section("overview").paragraphs[0], new RegExp(`^${components.length} Vue 3\\.5 components `));
  const groups = Map.groupBy(navigation, ({ group }) => group.split(" > ")[0]);
  for (const { title, paragraphs } of pageText.pages.components.sections.filter(({ id }) => id.startsWith("cat-"))) {
    assert.ok(paragraphs[0].startsWith(`${groups.get(title).length} components across `), `${title}: ${paragraphs[0]}`);
  }
  const { rows } = section("interaction-rules").tables[0];
  assert.deepEqual(rows.map(([name]) => name), ["Selection", "Disabled", "Focus", "Busy", "Scroll", "Motion", "Shape", "Print"]);
  const route = { id: "components", kind: "components-index", title: "Components", sections: pageText.pages.components.sections };
  const twin = renderRouteMarkdown(route, { pageText });
  const listed = pageText.pages.components.sections
    .filter(({ id }) => id.startsWith("cat-"))
    .map(({ id, title }) => ({ id, title }));
  const full = renderRouteMarkdown({ ...route, sections: listed }, { pageText });
  for (const { id } of components) assert.equal(full.split(`(/components/${id}/)`).length, 2, `${id} is not listed once`);
  assert.equal(full.match(/^- /gm).length, components.length);
  for (const [name] of rows) assert.ok(twin.includes(`| ${name} | `), `${name} is missing from the Markdown twin`);
});

test("every shipped component in components.json and its Markdown twin share exact page-text.json fields", async () => {
  const pageText = await loadPageText();
  const catalogue = await readJson("exports/ui/components.json");

  for (const comp of catalogue.components) {
    const src = getComponentPageText(pageText, comp.id);
    assert.equal(comp.purpose, src.purpose);
    assert.equal(comp.usage, src.usage);
    assert.equal(comp.onPhones, src.onPhones);
    assert.deepEqual(comp.doAndDont, src.doAndDont);
    assert.deepEqual(comp.states, src.states);
    assert.deepEqual(comp.related, src.related);
    assert.equal(comp.change, src.change);

    const twin = await readText(`exports/ui/components/${comp.id}.md`);
    assert.ok(twin.includes(src.purpose), `${comp.id}.md missing purpose`);
    assert.ok(twin.includes(src.usage), `${comp.id}.md missing usage`);
    assert.ok(twin.includes(src.onPhones), `${comp.id}.md missing onPhones`);
    for (const state of src.states) {
      assert.ok(twin.includes(`- ${state}`), `${comp.id}.md missing state ${state}`);
    }
    if (src.change) {
      assert.ok(twin.includes(src.change), `${comp.id}.md missing change note`);
    }
  }
});

test("validatePageText rejects banned wording, unsorted keys, and unknown related ids", async () => {
  const valid = await loadPageText();

  // Forbidden strings rejected
  for (const bad of ["Moving from 4.x", "Theme 4.0.0", "See v1.38", "Ruling D-061", "Slice C1-02", "[NEW]", "Without Vue", "Figma export"]) {
    const mutated = structuredClone(valid);
    mutated.components.j3button.purpose = bad;
    assert.throws(() => validatePageText(mutated), /forbidden/i, `Expected rejection for ${bad}`);
  }

  // A table row without one cell per column rejected
  const ragged = structuredClone(valid);
  ragged.pages.motion.sections[0].tables[0].rows[0].pop();
  assert.throws(() => validatePageText(ragged), /one cell per column/);

  // Unknown related id rejected
  const badRelated = structuredClone(valid);
  badRelated.components.j3button.related = ["nonexistent-route"];
  assert.throws(() => validatePageText(badRelated), /unknown related id/i);

  // Unsorted component keys rejected
  const keys = Object.keys(valid.components);
  const unsorted = {
    schemaVersion: 1,
    components: Object.fromEntries([...keys].reverse().map((k) => [k, valid.components[k]])),
    pages: valid.pages,
  };
  assert.throws(() => validatePageText(unsorted), /sorted/i);
});

test("site/lib/routes.mjs contains no duplicated doc or port descriptions (single text source)", async () => {
  const routesSource = await readText("site/lib/routes.mjs");
  assert.doesNotMatch(routesSource, /PORT_META\s*=/);
  assert.doesNotMatch(routesSource, /Placeholder section for/);
  assert.doesNotMatch(routesSource, /component documentation and API reference/);
});

test("the editor tables take their colours from the tokens and their files from the ports", async () => {
  const pageText = await loadPageText();
  const rowsOf = (page, id) => getDocPageText(pageText, page).sections.find((section) => section.id === id).tables[0].rows;
  const { defaultProfile, profiles } = await readJson("exports/tokens.resolved.json");
  const { tokens } = profiles[defaultProfile];

  const folders = [...new Set((await listFiles("ports")).map((file) => file.split("/")[1]))];
  const shipped = new Map();
  for (const folder of folders) {
    const file = `ports/${folder}/port.json`;
    if (await exists(file)) shipped.set(folder, (await readJson(file)).files.map(({ path }) => `\`ports/${folder}/${path}\``).join(", "));
  }
  const targets = rowsOf("editor-exports", "targets");
  assert.deepEqual(targets.map(([name]) => name.toLowerCase().replaceAll(" ", "-")).sort(), [...shipped.keys()].sort());
  for (const [name, files] of targets) assert.equal(files, shipped.get(name.toLowerCase().replaceAll(" ", "-")), name);

  const ansi = rowsOf("editor-terminal", "ansi-16");
  for (const [index, [, normal, , bright]] of ansi.entries()) {
    assert.equal(normal, tokens[`color.terminal.ansi.${index}`].css);
    assert.equal(bright, tokens[`color.terminal.ansi.${index + 8}`].css);
  }
  const roles = rowsOf("editor-colour-scheme", "tokens");
  assert.equal(roles.length, 13);
  for (const [role, colour, ratio] of roles) {
    assert.equal(colour, tokens[role === "background" ? "color.v5.code-surface" : `color.v5.syntax-${role}`].css, role);
    assert.equal(ratio, `${contrastHex(colour, "#000000").toFixed(2)}:1`, role);
  }
  const [{ code }] = getDocPageText(pageText, "editor-exports").sections;
  assert.deepEqual(JSON.parse(code.text), Object.fromEntries(roles.map(([role, colour]) => [role, colour])));
});

test("a port shows up to five files, or its first four and the folder that holds them all", () => {
  const cell = (count) => Array.from({ length: count }, (_, index) => `\`ports/sample/dist/${index + 1}.json\``).join(", ");
  const five = splitPortFiles(cell(5));
  assert.equal(five.shown.length, 5);
  assert.equal(five.rest, 0);
  assert.deepEqual(splitPortFiles(cell(6)), {
    shown: [1, 2, 3, 4].map((name) => `ports/sample/dist/${name}.json`),
    rest: 2,
    total: 6,
    folder: "ports/sample/dist",
  });
});

test("the Markdown twins hold the samples of the syntax page and the resolved roles", async () => {
  const detailed = await buildDetailedRoutes();
  const route = detailed.orderedRoutes.find(({ id }) => id === "editor-syntax");
  const twin = renderRouteMarkdown(route, detailed);
  const { sections } = getDocPageText(detailed.pageText, "editor-syntax");
  assert.equal(sections.length, 12);
  for (const { title, code } of sections) assert.ok(twin.includes(`\`\`\`${code.lang}\n${code.text}\n\`\`\``), title);
  const exportsTwin = renderRouteMarkdown(detailed.orderedRoutes.find(({ id }) => id === "editor-exports"), detailed);
  assert.match(exportsTwin, /"keyword": "#[0-9a-f]{6}"/);
});

test("every component needs either anatomy parts or an anatomy note, never both or neither", async () => {
  const valid = await loadPageText();
  for (const anatomy of [{ parts: [], note: null }, { parts: ["One part."], note: "And a note." }]) {
    const mutated = structuredClone(valid);
    mutated.components.j3button.anatomy = anatomy;
    assert.throws(() => validatePageText(mutated), /anatomy/i);
  }
});

test("API notes prefer the component's own wording, and null keeps unfitting shared wording out", () => {
  const record = {
    name: "J3Sample",
    props: { label: { type: "string" }, name: { type: "string" }, open: { type: "boolean" }, size: { type: "string" } },
    slots: { default: {} },
    events: { "update:open": {} },
    methods: { focus: {} },
  };
  const common = { label: "Shared label.", name: "Name of the displayed item.", "#default": "Shared slot." };
  const describe = (own, extra = {}) =>
    describeApis({ common, components: { J3Sample: own, ...extra } }, [record], ["J3Planned"])[0];
  const api = describe({ label: "Own label.", name: null, "v-model:open": "Bound state.", "focus()": "Focus it." });
  assert.equal(api.props.label.description, "Own label.");
  assert.equal("description" in api.props.name, false);
  assert.equal("description" in api.props.size, false);
  assert.equal(api.props.open.description, "Bound state.");
  assert.equal(api.slots.default.description, "Shared slot.");
  assert.equal(api.methods.focus.description, "Focus it.");
  assert.doesNotThrow(() => describe({}, { J3Planned: { later: "Not shipped yet." } }));

  // A bound prop's own note wins over the shared one under either name, and it cannot have two.
  const shared = { ...common, "v-model:open": "Shared state." };
  const open = (own) => describeApis({ common: shared, components: { J3Sample: own } }, [record])[0].props.open.description;
  assert.equal(open({}), "Shared state.");
  assert.equal(open({ open: "Own state." }), "Own state.");
  assert.equal(open({ open: null }), undefined);
  assert.throws(() => open({ open: "One.", "v-model:open": "Two." }), /J3Sample describes one prop twice: v-model:open, open/);

  assert.throws(() => describe({ lable: "Typo." }), /J3Sample has notes for no API entry: lable/);
  assert.throws(() => describe({ focus: "A method needs its brackets." }), /no API entry: focus/);
  assert.throws(() => describe({}, { J3Smaple: { label: "Typo." } }), /unknown component: J3Smaple/);
  assert.throws(() => describe({ label: "" }));
  assert.throws(() => describeApis({ common, components: {}, extra: {} }, [record]));
});

test("changelog page loads releases after 5.0.0 from CHANGELOG.md alongside 5.0.0", async () => {
  const pageText = await loadPageText();
  const uiPkg = await readJson("packages/ui/package.json");
  const changelog = getDocPageText(pageText, "changelog");
  assert.ok(changelog.description.includes(uiPkg.version), `expected ${uiPkg.version} in description: ${changelog.description}`);
  assert.equal(changelog.sections[0].id, anchorFor.siteSection(`v${uiPkg.version}`));
  assert.equal(changelog.sections.at(-1).id, "v5-0-0");
  assert.equal(changelog.sections.at(-1).title, "5.0.0 · Vue components");
  const v510 = changelog.sections.find((section) => section.id === "v5-1-0");
  assert.ok(v510, "expected v5-1-0 section on /changelog/");
  assert.equal(v510.title, "5.1.0 · Dec 25, 2026");
  const rows = v510.tables[0].rows;
  assert.equal(rows[0][0], "Added");
  assert.match(rows[0][1], /Remembered sidebar groups/);
  assert.ok(rows.some(([type, text]) => type === "Fixed" && text.includes("**Reduced motion in J3TimeRange:**")));
  assert.ok(rows.every(([, text]) => !/\bD-\d{3}\b/.test(text)), "internal decision IDs must not appear on /changelog/");

  const detailed = await buildDetailedRoutes();
  const route = detailed.orderedRoutes.find(({ id }) => id === "changelog");
  assert.deepEqual(route.anchors, changelog.sections.map((section) => section.id));
  const twin = renderRouteMarkdown(route, detailed);
  assert.match(twin, /^## 5\.1\.0 · Dec 25, 2026 \{#v5-1-0\}$/m);
  assert.match(twin, /^## 5\.0\.0 · Vue components \{#v5-0-0\}$/m);
});

test("parseChangelogReleases parses releases after 5.0.0, strips internal decision ids, and ignores older or unreleased entries", () => {
  const sample = [
    "# Changelog",
    "",
    "## [Unreleased]",
    "",
    "- Not shipped yet.",
    "",
    "## [5.2.0] - 2027-01-10",
    "",
    "Summary intro across",
    "two lines.",
    "",
    "### Added",
    "",
    "- **New `J3Sample` feature:** works cleanly (D-101) with [docs](https://example.com) and",
    "  wrapped continuation text (#1100, D-102).",
    "  - Sub-item detail.",
    "",
    "## [5.0.1] - 2026-12-26",
    "",
    "- Direct bullet without a subheading.",
    "",
    "## [5.0.0] - 2026-12-25",
    "",
    "- Should stay curated in page-text.json.",
    "",
    "## [4.0.0] - 2026-09-28",
    "",
    "- Legacy 4.0.0 entry must be ignored.",
    "",
    "[5.2.0]: https://github.com/j3w1/theme/releases/tag/v5.2.0",
  ].join("\n");

  const parsed = parseChangelogReleases(sample);
  assert.deepEqual(parsed.map(({ id, title }) => [id, title]), [
    ["v5-2-0", "5.2.0 · Jan 10, 2027"],
    ["v5-0-1", "5.0.1 · Dec 26, 2026"],
  ]);
  assert.deepEqual(parsed[0].paragraphs, ["Summary intro across two lines."]);
  assert.deepEqual(parsed[0].bullets, []);
  assert.deepEqual(parsed[0].tables, [
    {
      label: "Version 5.2.0",
      columns: ["Type", "Version 5.2.0"],
      rows: [
        [
          "Added",
          "**New J3Sample feature:** works cleanly with docs and wrapped continuation text (#1100). Sub-item detail.",
        ],
      ],
    },
  ]);
  assert.deepEqual(parsed[1].bullets, ["Direct bullet without a subheading."]);
  assert.equal(parsed[1].tables, undefined);

  assert.throws(
    () => parseChangelogReleases("## [5.1.0] - 2026-12-25\n\n- A.\n\n## [5.1.0] - 2026-12-26\n\n- B.\n"),
    /repeats release section v5-1-0/,
  );
});
