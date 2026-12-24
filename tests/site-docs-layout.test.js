import assert from "node:assert/strict";
import test from "node:test";
import routes from "../site/pages/[route].paths.mjs";
import { readText } from "../scripts/lib/fs.mjs";
import { findLeakedComponentSelectors } from "../site/lib/docs-data.mjs";

test("each VitePress page receives only its own chrome, template model and Markdown", async () => {
  const entries = await routes.paths();
  for (const { params, content } of entries) {
    const { docs } = routes.transformPageData({ params });
    assert.equal(docs.model.id, docs.chrome.routeId);
    assert.equal(docs.chrome.title, params.title);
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
