import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, link, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";
import { readJson, repoRoot } from "../scripts/lib/fs.mjs";

const skill = "skills/j3w1-ui/SKILL.md";
const bundled = `packages/ui/${skill}`;
const windows = "skills/windows-theme-update/SKILL.md";

const fixture = async (t, files) => {
  const root = await mkdtemp(join(tmpdir(), "theme-skill-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const file of files) await cp(join(repoRoot, file), join(root, file));
  return root;
};

test("the packaged skill matches the shared rules and pinned shipped briefs", async () => {
  const bytes = await readFile(join(repoRoot, skill));
  assert.deepEqual(await readFile(join(repoRoot, bundled)), bytes);
  const { buildShortStartLinks, SHORT_START, UI_REUSE, UI_CHECK } = await import("../scripts/lib/ui-rules.mjs");
  const manifest = await readJson("theme.json");
  const ui = await readJson("packages/ui/package.json");
  const raw = manifest.sourceRevision.rawBase.replace("{rev}", `v${manifest.version}`);
  const [, front, body] = bytes.toString().split(/^---\n/m);
  const metadata = parse(front);
  assert.equal(metadata.name, "j3w1-ui");
  assert.ok(metadata.description.includes(ui.name));
  assert.ok(body.includes(`${ui.name} ${ui.version}`));
  assert.ok(body.includes(SHORT_START));
  assert.ok(body.includes(UI_REUSE));
  assert.ok(body.trimEnd().endsWith(UI_CHECK));
  const { components } = await readJson("exports/ui/components.json");
  assert.deepEqual([...body.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]), [
    ...buildShortStartLinks(manifest.version),
    `${raw}exports/llms.txt`, `${raw}exports/ui/components.json`,
    ...components.map(({ id }) => `${raw}exports/ui/briefs/${id}.md`),
  ]);
});

test("skill regeneration repairs only its own two directories", async (t) => {
  const root = await fixture(t, [windows, "scripts/lib/fs.mjs", "scripts/lib/ui-rules.mjs", "scripts/lib/ui-skill.mjs",
    "packages/ui/package.json", "packages/ui/src/metadata/navigation.json"]);
  await symlink(join(repoRoot, "node_modules"), join(root, "node_modules"), "junction");
  const { uiSkillGenerator } = await import(pathToFileURL(join(root, "scripts/lib/ui-skill.mjs")));
  const manifest = await readJson("theme.json");
  const run = (check) => uiSkillGenerator.run({ manifest, check });
  const original = await readFile(join(root, windows));
  const targets = [skill, bundled];
  assert.deepEqual((await run(true)).changed, targets);
  await run(false);
  const strays = targets.map((file) => file.replace("SKILL.md", "old.md"));
  for (const file of [...targets, ...strays]) await writeFile(join(root, file), "stale");
  const drift = await run(true);
  assert.deepEqual(drift.changed, targets);
  assert.deepEqual(drift.orphans.sort(), strays.sort());
  for (const file of [...targets, ...strays]) assert.equal(await readFile(join(root, file), "utf8"), "stale");
  await run(false);
  assert.deepEqual((await run(true)).changed, []);
  for (const file of strays) await assert.rejects(readFile(join(root, file)), { code: "ENOENT" });
  assert.deepEqual(await readFile(join(root, windows)), original);
  await rm(join(root, skill));
  await link(join(root, windows), join(root, skill));
  await assert.rejects(run(false), /hard link/);
  assert.deepEqual(await readFile(join(root, windows)), original);
  await rm(join(root, "skills/j3w1-ui"), { recursive: true });
  await symlink(join(root, "skills/windows-theme-update"), join(root, "skills/j3w1-ui"), "junction");
  await assert.rejects(run(false), /symlink/);
  assert.deepEqual(await readFile(join(root, windows)), original);
});

test("the real pack command rejects a package missing the UI skill", async (t) => {
  const root = await fixture(t, ["package.json", "pnpm-workspace.yaml", "packages/ui/package.json",
    "packages/ui/cli/j3w1-ui.mjs", "packages/ui/cli/init.mjs", "packages/ui/cli/check.mjs",
    "packages/ui/cli/metadata.mjs", "packages/ui/cli/metadata.generated.json",
    "packages/ui/LICENSE.md", "packages/ui/THIRD-PARTY-NOTICES.md",
    "scripts/pack-ui.mjs", "scripts/lib/fs.mjs", "scripts/tooling/npm.mjs"]);
  const pack = () => spawnSync(process.execPath, ["scripts/pack-ui.mjs"], { cwd: root, encoding: "utf8" });
  await cp(join(repoRoot, skill), join(root, skill));
  const absent = pack();
  assert.notEqual(absent.status, 0);
  assert.match(absent.stderr, /skills\/j3w1-ui\/SKILL\.md/);
  await cp(join(repoRoot, bundled), join(root, bundled));
  const present = pack();
  assert.equal(present.status, 0, present.stderr);
  const release = join(root, ".cache/packages/release.json");
  const metadata = await readFile(release);
  const archive = join(root, ".cache/packages", JSON.parse(metadata).file);
  const verified = await readFile(archive);
  await rm(join(root, bundled));
  const rejected = pack();
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /skills\/j3w1-ui\/SKILL\.md/);
  assert.deepEqual(await readFile(release), metadata);
  assert.deepEqual(await readFile(archive), verified);
});
