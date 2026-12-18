import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { z } from "zod";
import { readJson, readText, repoRoot, sha256 } from "../scripts/lib/fs.mjs";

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

test("quoted markers and handwritten bytes survive updates to both guides", async () => {
  const { applyUiRules, UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const { POLICY_TEXT } = await import("../scripts/lib/eligibility.mjs");
  for (const file of ["AGENTS.md", "agents/consume.md"]) {
    const policy = file === "AGENTS.md" ? undefined : POLICY_TEXT;
    const quote = "Quote `<!-- ui-rules:start -->` and `<!-- eligibility:start -->` here.\r\nKeep this paragraph.\r\n";
    const expected = quote + (await readText(file)).replaceAll("\n", "\r\n") + "Keep this tail.";
    const stale = expected.replace(UI_RULES, "old rules").replace(POLICY_TEXT, "old policy");
    assert.equal(sha256(applyUiRules(stale, policy)), sha256(expected), file);
  }
});

test("ambiguous, reversed, incomplete and overlapping guide markers are rejected", async () => {
  const { applyUiRules } = await import("../scripts/lib/ui-rules.mjs");
  const source = await readText("agents/consume.md");
  for (const name of ["ui-rules", "eligibility"]) {
    const start = `<!-- ${name}:start -->`;
    const end = `<!-- ${name}:end -->`;
    for (const invalid of [start + "\n" + source, source + "\n" + end,
      source.replace(start, ""), source.replace(end, ""),
      source.replace(start, "placeholder").replace(end, start).replace("placeholder", end)]) {
      assert.throws(() => applyUiRules(invalid, "policy"), /marker/);
    }
  }
  const overlap = source.replace("<!-- eligibility:start -->", "")
    .replace("<!-- ui-rules:end -->", "<!-- eligibility:start -->\n<!-- ui-rules:end -->");
  assert.throws(() => applyUiRules(overlap, "policy"), /marker/);
});

test("the README writer validates both guides before changing either", async (t) => {
  const { docsGenerator, readmeGenerator } = await import("../scripts/lib/generators.mjs");
  const { validateAll } = await import("../scripts/lib/validators.mjs");
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const context = await validateAll();
  context.check = true;
  await docsGenerator.run(context);
  context.check = false;
  const files = new Map();
  const expected = new Map();
  for (const file of ["agents/consume.md", "AGENTS.md"]) {
    const path = join(repoRoot, file);
    const source = "Keep `<!-- ui-rules:start -->` here.\r\nHandwritten text.\r\n" + await readText(file);
    expected.set(path, sha256(source));
    files.set(path, Buffer.from(source.replace(UI_RULES, "stale")));
  }
  const read = fs.readFile;
  t.mock.method(fs, "readFile", async (path, encoding) => {
    if (!files.has(path)) return read(path, encoding);
    return encoding ? files.get(path).toString(encoding) : files.get(path);
  });
  const written = new Map();
  t.mock.method(fs, "writeFile", async (path, data) => { written.set(path, sha256(data)); });
  const agents = join(repoRoot, "AGENTS.md");
  const valid = files.get(agents);
  files.set(agents, Buffer.concat([Buffer.from("<!-- ui-rules:start -->\n"), valid]));
  await assert.rejects(readmeGenerator.run(context), /marker/);
  assert.equal(written.size, 0);
  files.set(agents, valid);
  await readmeGenerator.run(context);
  assert.deepEqual(written, expected);
});

test("only standalone top-level HTML comments delimit the generated rules", async () => {
  const { applyUiRules, UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const start = "<!-- ui-rules:start -->";
  for (const file of ["AGENTS.md", "agents/consume.md"]) {
    const guide = await readText(file);
    for (const example of [`\`\`\`md\n${start}\n\`\`\``, `~~~~\n${start}\n~~~~`, `> ${start}`, `    ${start}`]) {
      const prefix = example + "\n\nKeep this handwritten paragraph.\n\n";
      assert.throws(() => applyUiRules(prefix + guide.replace(start, "")), /marker/);
      assert.equal(applyUiRules(prefix + guide.replace(UI_RULES, "old rules")), prefix + guide);
    }
  }
});

test("the guide writer never replaces a concurrent handwritten append with its earlier snapshot", async (t) => {
  const { docsGenerator, readmeGenerator } = await import("../scripts/lib/generators.mjs");
  const { validateAll } = await import("../scripts/lib/validators.mjs");
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const context = { ...await validateAll(), check: true };
  await docsGenerator.run(context);
  context.check = false;
  const consume = join(repoRoot, "agents/consume.md");
  const agents = join(repoRoot, "AGENTS.md");
  const current = await fs.readFile(consume);
  const read = fs.readFile;
  let source;
  let edit;
  t.mock.method(fs, "readFile", async (path, encoding) => {
    if (path === agents && edit) {
      source = Buffer.concat([source, Buffer.from(edit)]);
      edit = "";
    }
    if (path === consume) return encoding ? source.toString(encoding) : source;
    return read(path, encoding);
  });
  const writes = [];
  t.mock.method(fs, "writeFile", async (path) => { writes.push(path); });
  for (const original of [current, Buffer.from(current.toString().replace(UI_RULES, "stale"))]) {
    source = original;
    edit = "\nHandwritten append.\n";
    await assert.rejects(readmeGenerator.run(context), /agents\/consume.md.*changed/);
    assert.deepEqual(writes, []);
  }
  source = current;
  await readmeGenerator.run(context);
  assert.deepEqual(writes, []);
});

test("a guide edited after pair validation is rechecked before publication", async (t) => {
  const { docsGenerator, readmeGenerator } = await import("../scripts/lib/generators.mjs");
  const { validateAll } = await import("../scripts/lib/validators.mjs");
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const context = { ...await validateAll(), check: true };
  await docsGenerator.run(context);
  const consume = join(repoRoot, "agents/consume.md");
  const agents = join(repoRoot, "AGENTS.md");
  const stale = (await readText("agents/consume.md")).replace(UI_RULES, "old rules");
  const read = fs.readFile;
  let source = Buffer.from(stale);
  let seen = 0;
  t.mock.method(fs, "readFile", async (path, encoding) => {
    if (path === agents && ++seen === 2) source = Buffer.from(stale + "New note.\n");
    if (path === consume) return encoding ? source.toString(encoding) : source;
    return read(path, encoding);
  });
  const writes = [];
  t.mock.method(fs, "writeFile", async (path) => { writes.push(path); });
  await assert.rejects(readmeGenerator.run({ ...context, check: false }), /agents\/consume.md.*changed/);
  assert.deepEqual(writes, []);
  source = Buffer.from(stale);
  assert.deepEqual((await readmeGenerator.run(context)).changed, ["agents/consume.md"]);
  assert.deepEqual(writes, []);
});
