import assert from "node:assert/strict";
import fs from "node:fs/promises";
import sync from "node:fs";
import { tmpdir } from "node:os";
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

const scratchGuides = async (t) => {
  const { updateAgentGuides } = await import("../scripts/lib/generators.mjs");
  const root = await fs.mkdtemp(join(tmpdir(), "theme-guides-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const consume = join(root, "agents/consume.md");
  const agents = join(root, "AGENTS.md");
  await fs.mkdir(join(root, "agents"));
  for (const file of ["agents/consume.md", "AGENTS.md"]) {
    await fs.copyFile(join(repoRoot, file), join(root, file));
  }
  return { root, consume, agents, run: (check = false) => updateAgentGuides(root, check) };
};

test("the guide writer validates both guides before changing either", async (t) => {
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const { consume, agents, run } = await scratchGuides(t);
  const expected = new Map();
  for (const path of [consume, agents]) {
    const source = "\uFEFFKeep \`<!-- ui-rules:start -->\` here.\r\nHandwritten text.\r\n" + await fs.readFile(path, "utf8");
    expected.set(path, sha256(source));
    await fs.writeFile(path, source.replace(UI_RULES, "stale"));
  }
  const written = new Map();
  const valid = await fs.readFile(agents);
  await fs.writeFile(agents, Buffer.concat([Buffer.from("<!-- ui-rules:start -->\n"), valid]));
  const before = await fs.readFile(consume);
  const invalid = await fs.readFile(agents);
  await assert.rejects(run(), /marker/);
  for (const [path, bytes] of [[consume, before], [agents, invalid]]) {
    const actual = await fs.readFile(path);
    if (!actual.equals(bytes)) written.set(path, sha256(actual));
  }
  assert.equal(written.size, 0);
  await fs.writeFile(agents, valid);
  await run();
  for (const path of [consume, agents]) written.set(path, sha256(await fs.readFile(path)));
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

test("the guide writer preserves an intervening edit even when no update was needed", async (t) => {
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const { consume, agents, run } = await scratchGuides(t);
  const current = await fs.readFile(consume, "utf8");
  const read = fs.readFile;
  let edit;
  const open = fs.open;
  t.mock.method(fs, "open", async (path, flags) => {
    if (path === agents && edit) {
      await fs.appendFile(consume, edit);
      edit = "";
    }
    return open(path, flags);
  });
  for (const original of [current, current.replace(UI_RULES, "stale")]) {
    await fs.writeFile(consume, original);
    edit = "\nHandwritten append.\n";
    const expected = original + edit;
    await assert.rejects(run(), /agents\/consume.md.*changed/);
    assert.equal(await read(consume, "utf8"), expected);
  }
  await fs.writeFile(consume, current);
  const original = await fs.stat(consume);
  assert.deepEqual((await run()).changed, []);
  assert.equal((await fs.stat(consume)).ino, original.ino);
});

test("a guide edited after pair validation is rechecked before publication", async (t) => {
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const { consume, agents, run } = await scratchGuides(t);
  const stale = (await fs.readFile(consume, "utf8")).replace(UI_RULES, "old rules");
  await fs.writeFile(consume, stale);
  const read = fs.readFile;
  let seen = 0;
  const open = fs.open;
  t.mock.method(fs, "open", async (path, flags) => {
    if (path === agents && ++seen === 2) await fs.appendFile(consume, "New note.\n");
    return open(path, flags);
  });
  await assert.rejects(run(), /agents\/consume.md.*changed/);
  assert.equal(await read(consume, "utf8"), stale + "New note.\n");
  assert.deepEqual((await run(true)).changed, ["agents/consume.md"]);
  assert.equal(await read(consume, "utf8"), stale + "New note.\n");
});

for (const lateFile of ["consume", "agents"]) {
  test(`an append to ${lateFile} between the final handle read and path check is refused`, async (t) => {
    const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
    const fixture = await scratchGuides(t);
    const target = fixture[lateFile];
    const expected = new Map();
    for (const path of [fixture.consume, fixture.agents]) {
      const stale = (await fs.readFile(path, "utf8")).replace(UI_RULES, "stale");
      await fs.writeFile(path, stale);
      expected.set(path, stale + (path === target ? "Late append.\n" : ""));
    }
    const open = fs.open;
    let opened = 0;
    t.mock.method(fs, "open", async (path, flags) => {
      const handle = await open(path, flags);
      // The first open takes the snapshot; the second is the final recheck.
      if (path === target && ++opened === 2) {
        const read = handle.readFile.bind(handle);
        handle.readFile = async (...args) => {
          const source = await read(...args);
          sync.appendFileSync(target, "Late append.\n");
          return source;
        };
      }
      return handle;
    });
    const rename = t.mock.method(sync, "renameSync");
    await assert.rejects(fixture.run(), /changed during generation/);
    assert.equal(opened, 2);
    assert.equal(rename.mock.callCount(), 0);
    for (const [path, text] of expected) assert.equal(await fs.readFile(path, "utf8"), text);
  });
}

test("a UTF-8 BOM does not shift marker offsets", async () => {
  const { applyUiRules, UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const guide = "\uFEFF" + await readText("AGENTS.md");
  assert.equal(applyUiRules(guide.replace(UI_RULES, "outdated")), guide);
});

for (const lateFile of ["consume", "agents"]) {
  test(`recheck after syncing the temporary file preserves a late ${lateFile} edit`, async (t) => {
    const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
    const fixture = await scratchGuides(t);
    const { consume, agents, run } = fixture;
    const before = new Map();
    for (const path of [consume, agents]) {
      const stale = (await fs.readFile(path, "utf8")).replace(UI_RULES, "stale");
      await fs.writeFile(path, stale);
      before.set(path, stale);
    }
    const flush = sync.fsyncSync;
    let count = 0;
    t.mock.method(sync, "fsyncSync", (fd) => {
      flush(fd);
      if (++count === (lateFile === "consume" ? 1 : 2)) {
        sync.appendFileSync(fixture[lateFile], "Late edit.\n");
      }
    });
    await assert.rejects(run(), /changed/);
    for (const [path, source] of before) {
      assert.equal(await fs.readFile(path, "utf8"), source + (path === fixture[lateFile] ? "Late edit.\n" : ""));
    }
    assert.deepEqual((await fs.readdir(fixture.root)).sort(), ["AGENTS.md", "agents"]);
    assert.deepEqual(await fs.readdir(join(fixture.root, "agents")), ["consume.md"]);
  });
}

test("guide updates preserve mode 0644 under umask 077", async (t) => {
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const { consume, agents, run } = await scratchGuides(t);
  for (const path of [consume, agents]) {
    await fs.writeFile(path, (await fs.readFile(path, "utf8")).replace(UI_RULES, "stale"));
    await fs.chmod(path, 0o644);
  }
  const previous = process.umask(0o077);
  try {
    await run();
  } finally {
    process.umask(previous);
  }
  for (const path of [consume, agents]) assert.equal((await fs.stat(path)).mode & 0o777, 0o644);
});

test("a symlinked guide is refused even when its content is current", async (t) => {
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const { consume, agents, run } = await scratchGuides(t);
  const stale = (await fs.readFile(consume, "utf8")).replace(UI_RULES, "stale");
  await fs.writeFile(consume, stale);
  await fs.rename(agents, agents + ".saved");
  await fs.symlink(agents + ".saved", agents);
  await assert.rejects(run(), /AGENTS\.md.*regular file/);
  assert.ok((await fs.lstat(agents)).isSymbolicLink());
  assert.equal(await fs.readFile(consume, "utf8"), stale);
});

test("a same-byte symlink substituted during staging cannot replace a guide", async (t) => {
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const { consume, run } = await scratchGuides(t);
  const stale = (await fs.readFile(consume, "utf8")).replace(UI_RULES, "stale");
  await fs.writeFile(consume, stale);
  const flush = sync.fsyncSync;
  t.mock.method(sync, "fsyncSync", (fd) => {
    flush(fd);
    sync.renameSync(consume, consume + ".saved");
    sync.symlinkSync(consume + ".saved", consume);
  }, { times: 1 });
  await assert.rejects(run(), /consume\.md.*(regular file|changed)/);
  assert.ok((await fs.lstat(consume)).isSymbolicLink());
  assert.equal(await fs.readFile(consume, "utf8"), stale);
});

test("second rename failure reports the first update and a rerun finishes", async (t) => {
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const { consume, agents, run } = await scratchGuides(t);
  const originals = new Map();
  for (const path of [consume, agents]) {
    const current = await fs.readFile(path, "utf8");
    originals.set(path, current);
    await fs.writeFile(path, current.replace(UI_RULES, "stale"));
  }
  const rename = sync.renameSync;
  const failure = new Error("second rename failed");
  const mock = t.mock.method(sync, "renameSync", (from, to) => {
    if (to === agents) throw failure;
    rename(from, to);
  });
  await assert.rejects(run(), (error) => {
    assert.match(error.message, /second rename failed/);
    assert.match(error.message, /agents\/consume\.md.*updated.*re-run/i);
    assert.equal(error.cause, failure);
    return true;
  });
  mock.mock.restore();
  assert.equal(await fs.readFile(consume, "utf8"), originals.get(consume));
  assert.deepEqual((await run()).changed, ["AGENTS.md"]);
  assert.equal(await fs.readFile(agents, "utf8"), originals.get(agents));
  assert.deepEqual((await run()).changed, []);
});

test("edits to both guides during the second sync abort before either rename", async (t) => {
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const { consume, agents, run } = await scratchGuides(t);
  const expected = new Map();
  for (const path of [consume, agents]) {
    const stale = (await fs.readFile(path, "utf8")).replace(UI_RULES, "stale");
    await fs.writeFile(path, stale);
    expected.set(path, stale + "Note.\n");
  }
  const flush = sync.fsyncSync;
  let count = 0;
  t.mock.method(sync, "fsyncSync", (fd) => {
    flush(fd);
    if (++count === 2) for (const path of expected.keys()) sync.appendFileSync(path, "Note.\n");
  });
  const rename = t.mock.method(sync, "renameSync");
  await assert.rejects(run(), /changed/);
  assert.equal(rename.mock.callCount(), 0);
  for (const [path, text] of expected) assert.equal(await fs.readFile(path, "utf8"), text);
});

test("a same-byte symlink swapped in after the final lstat is refused", async (t) => {
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const { consume, run } = await scratchGuides(t);
  const stale = (await fs.readFile(consume, "utf8")).replace(UI_RULES, "stale");
  await fs.writeFile(consume, stale);
  const stat = sync.lstatSync;
  let staged = false;
  const flush = sync.fsyncSync;
  t.mock.method(sync, "fsyncSync", (fd) => { flush(fd); staged = true; });
  t.mock.method(sync, "lstatSync", (path, options) => {
    const result = stat(path, options);
    if (path === consume && staged) {
      staged = false;
      sync.renameSync(consume, consume + ".saved");
      sync.symlinkSync(consume + ".saved", consume);
    }
    return result;
  });
  await assert.rejects(run(), /regular file|symlink|ELOOP|changed/);
  assert.ok((await fs.lstat(consume)).isSymbolicLink());
  assert.equal(await fs.readFile(consume, "utf8"), stale);
});

test("cleanup EACCES retains the second rename failure and partial update diagnostic", async (t) => {
  const { UI_RULES } = await import("../scripts/lib/ui-rules.mjs");
  const { consume, agents, run } = await scratchGuides(t);
  for (const path of [consume, agents]) {
    await fs.writeFile(path, (await fs.readFile(path, "utf8")).replace(UI_RULES, "stale"));
  }
  const rename = sync.renameSync;
  const failure = new Error("primary rename failed");
  t.mock.method(sync, "renameSync", (from, to) => {
    if (to === agents) throw failure;
    rename(from, to);
  });
  t.mock.method(sync, "rmSync", () => { throw new Error("cleanup EACCES"); });
  await assert.rejects(run(), (error) => {
    assert.match(error.message, /primary rename failed/);
    assert.match(error.message, /agents\/consume.md.*updated.*re-run/i);
    assert.match(error.message, /cleanup EACCES/);
    assert.equal(error.cause, failure);
    return true;
  });
});
