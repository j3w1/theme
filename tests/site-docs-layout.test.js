import assert from "node:assert/strict";
import test from "node:test";
import routes from "../site/pages/[route].paths.mjs";
import { listFiles, readText } from "../scripts/lib/fs.mjs";
import { findLeakedComponentSelectors } from "../site/lib/docs-data.mjs";

test("each VitePress page receives only its own chrome, template model and Markdown", async () => {
  const entries = await routes.paths();
  for (const { params, content } of entries) {
    const { docs } = routes.transformPageData({ params });
    assert.equal(docs.model.id, docs.chrome.routeId);
    // A399: only the two overviews show another title than their browser tab.
    const tab = { "components/index": "Components", "app-themes/index": "App themes" }[params.route];
    if (tab) assert.deepEqual([docs.chrome.title, params.title], ["Overview", tab]);
    else assert.equal(docs.chrome.title, params.title);
    assert.ok(content.endsWith(docs.markdown));
    assert.ok(docs.markdown.length > 0);
    if (docs.model.accessibility) {
      const { keys, notes, fallback } = docs.model.accessibility;
      assert.equal(docs.markdown.includes(fallback), !keys.length && !notes.length, docs.model.id);
    }
    if (params.route === "components/j3kbd/index") {
      assert.match(docs.model.example.source, /<J3Kbd/);
      assert.ok(docs.model.api.rows.length);
    }
    if (params.route === "introduction/index") {
      assert.ok(docs.model.sections[0].links.length);
    }
  }
});

test("docs chrome never targets kit component selectors", async () => {
  for (const file of ["packages/ui/src/docs/vitepress.css", "site/.vitepress/theme/docs-chrome.css"]) {
    assert.deepEqual(findLeakedComponentSelectors(await readText(file)), [], file);
  }
});

test("each doc page component fills only slots of its own sections and never targets kit selectors", async () => {
  const entries = await routes.paths();
  const models = new Map(entries.map(({ params }) => {
    const { model } = routes.transformPageData({ params }).docs;
    return [model.id, model];
  }));
  const files = await listFiles("site/.vitepress/theme/pages", { filter: (file) => file.endsWith(".vue") });
  assert.ok(files.length > 0);
  for (const file of files) {
    const id = file.split("/").at(-1).slice(0, -".vue".length);
    const model = models.get(id);
    assert.ok(model, `${file} names no doc page`);
    const source = await readText(file);
    const sections = new Set(model.sections.map((section) => section.id));
    for (const [, name] of source.matchAll(/#(?:body|section)-([a-z0-9-]+)/g)) {
      assert.ok(sections.has(name), `${file} fills a slot of the unknown section ${name}`);
    }
    const styles = [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(([, css]) => css).join("\n");
    assert.deepEqual(findLeakedComponentSelectors(styles), [], file);
  }
});
