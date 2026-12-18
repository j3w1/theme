import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { readJson, readText, sha256 } from "../scripts/lib/fs.mjs";

test("every shipped brief and validated contract describe the same component", async () => {
  const catalogue = await readJson("exports/ui/components.json");
  const schema = z.fromJSONSchema(await readJson("schemas/json/ui-contract.schema.json"));
  for (const component of catalogue.components) {
    const contract = await readJson(`exports/ui/contracts/${component.id}.json`);
    assert.deepEqual(schema.parse(contract), { schemaVersion: 1, package: catalogue.package,
      version: catalogue.version, component });
    assert.equal(schema.safeParse({ ...contract, component: { ...component, props: null } }).success, false);
    const brief = await readText(`exports/ui/briefs/${component.id}.md`);
    for (const text of [catalogue.package.name, catalogue.package.version, catalogue.version,
      component.name, component.keyboard, component.accessibility, component.docsUrl,
      `../contracts/${component.id}.json`, `../components/${component.id}.md`]) {
      assert.ok(brief.includes(text), text);
    }
  }
});

test("the two agent blocks and both generated references carry identical reuse rules", async () => {
  const { UI_RULES, applyUiRules } = await import("../scripts/lib/ui-rules.mjs");
  const outside = (text) => text.replace(/<!-- ui-rules:start -->[\s\S]*?<!-- ui-rules:end -->/, "");
  for (const file of ["AGENTS.md", "agents/consume.md", "exports/llms.txt", "exports/theme.compact.md"]) {
    const text = await readText(file);
    assert.equal(text.split("\n").filter((line) => line === UI_RULES).length, 1, file);
    if (file.startsWith("exports/")) continue;
    const stale = text.replace(UI_RULES, "stale");
    const regenerated = applyUiRules(stale);
    assert.equal(sha256(outside(stale)), sha256(outside(regenerated)));
    assert.equal(regenerated, text);
    assert.throws(() => applyUiRules(outside(text)), /marker/);
  }
});
