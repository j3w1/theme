import assert from "node:assert/strict";
import test from "node:test";
import { readJson, readText } from "../scripts/lib/fs.mjs";
import {
  buildPagesExport,
  getComponentPageText,
  getDocPageText,
  loadPageText,
  validatePageText,
} from "../scripts/lib/ui-page-text.mjs";
import { buildDetailedRoutes } from "../site/lib/routes.mjs";
import { generateAgentFiles } from "../site/lib/agent-files.mjs";

test("page-text.json and exports/ui/pages.json cover all 153 components and 41 doc pages deterministically", async () => {
  const pageText = await loadPageText();
  const pagesExport = await readJson("exports/ui/pages.json");
  const catalogue = await readJson("exports/ui/components.json");
  const manifest = await readJson("theme.json");
  const pkg = await readJson("packages/ui/package.json");
  const { orderedRoutes, docEntries, portEntries } = await buildDetailedRoutes();
  const shippedIds = new Set(catalogue.components.map((c) => c.id));

  assert.equal(Object.keys(pageText.components).length, 153);
  assert.equal(Object.keys(pageText.pages).length, 41);
  assert.equal(pagesExport.counts.components, 153);
  assert.equal(pagesExport.counts.shippedComponents, shippedIds.size);
  assert.equal(pagesExport.counts.pages, 41);
  assert.equal(pagesExport.counts.total, 194);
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

  // Site twins, llms.txt, and llms-full.txt carry the exact page-text.json content for every live route (41 doc + 37 shipped components).
  const agent = await generateAgentFiles();
  for (const route of orderedRoutes) {
    const twin = agent.twins.get(route.markdownPath);
    assert.ok(typeof twin === "string", `Missing site twin for ${route.path}`);
    assert.ok(agent.llmsTxt.includes(route.markdownUrl), `llms.txt missing ${route.markdownUrl}`);
    assert.ok(agent.llmsFullTxt.includes(`PAGE: ${route.path}`), `llms-full.txt missing ${route.path}`);
    if (route.kind === "component") {
      const src = getComponentPageText(pageText, route.id);
      assert.ok(twin.includes(src.purpose), `Site twin ${route.markdownPath} missing purpose`);
      assert.ok(twin.includes(src.usage), `Site twin ${route.markdownPath} missing usage`);
    } else {
      const src = getDocPageText(pageText, route.id);
      assert.ok(twin.includes(src.description), `Site twin ${route.markdownPath} missing description`);
      const firstPara = src.sections[0]?.paragraphs[0];
      if (firstPara) assert.ok(twin.includes(firstPara), `Site twin ${route.markdownPath} missing section text`);
    }
  }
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
