import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { parse as parseYaml } from "yaml";
import { listFiles, readJson, repoRoot } from "../scripts/lib/fs.mjs";
import { digestLedger } from "../scripts/lib/digest-ledger.mjs";
import { GENERATORS } from "../scripts/lib/generators.mjs";
import { validateAll } from "../scripts/lib/validators.mjs";
import { preflightTokenTables } from "../scripts/lib/exports.mjs";

const DIGESTS = "exports/digests.json";
const TOKENS = "exports/tokens.resolved.json";
const COMPACT = "exports/theme.compact.md";

/* The real generator over a copy of the exports, so a test can damage them. */
const scratchRepo = async (t) => {
  const root = mkdtempSync(path.join(os.tmpdir(), "j3w1-digest-ledger-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const file of ["scripts/lib/fs.mjs", "scripts/lib/digest-ledger.mjs", "exports"]) cpSync(path.join(repoRoot, file), path.join(root, file), { recursive: true });
  const { digestsGenerator } = await import(pathToFileURL(path.join(root, "scripts/lib/digest-ledger.mjs")).href);
  const manifest = await readJson("theme.json");
  const at = (file) => path.join(root, file);
  return {
    generate: (options = {}) => digestsGenerator.run({ manifest, check: false, ...options }),
    stale: async (options = {}) => (await digestsGenerator.run({ manifest, check: true, ...options })).changed,
    touch: (file) => writeFileSync(at(file), `${readFileSync(at(file), "utf8")}\n`),
    exported: async () => (await listFiles("exports", { filter: (file) => file !== DIGESTS })).sort(),
    listed: () => Object.keys(JSON.parse(readFileSync(at(DIGESTS), "utf8")).files),
    remove: (file) => rmSync(at(file)),
  };
};

test("the drift check fails on a stale short ledger and on a stale full ledger", async (t) => {
  const repo = await scratchRepo(t);
  repo.remove(DIGESTS);
  await repo.generate();
  assert.deepEqual(repo.listed(), [TOKENS]);
  assert.deepEqual(await repo.stale(), []);
  repo.touch(COMPACT);
  assert.deepEqual(await repo.stale(), [], "another export does not touch the short ledger");
  repo.touch(TOKENS);
  assert.deepEqual(await repo.stale(), [DIGESTS], "stale short ledger");

  await repo.generate({ release: true });
  const everyExport = await repo.exported();
  assert.ok(everyExport.length > 400);
  assert.deepEqual(repo.listed().sort(), everyExport);
  assert.deepEqual(await repo.stale(), [], "an exact full ledger passes the ordinary check");
  await repo.generate();
  assert.deepEqual(repo.listed().sort(), everyExport, "generate keeps an exact full ledger");
  repo.touch(COMPACT);
  assert.deepEqual(await repo.stale(), [DIGESTS], "stale full ledger");
  await repo.generate();
  assert.deepEqual(repo.listed(), [TOKENS], "the next change returns to the short ledger");
});

test("the release check refuses a short, incomplete or inexact ledger", async (t) => {
  const repo = await scratchRepo(t);
  repo.remove(DIGESTS);
  assert.deepEqual(await repo.stale({ release: true }), [DIGESTS], "missing");
  await repo.generate();
  assert.deepEqual(await repo.stale({ release: true }), [DIGESTS], "short");
  await repo.generate({ release: true });
  assert.deepEqual(await repo.stale({ release: true }), []);
  repo.touch(COMPACT);
  assert.deepEqual(await repo.stale({ release: true }), [DIGESTS], "inexact");
  await repo.generate({ release: true });
  repo.remove(COMPACT);
  assert.deepEqual(await repo.stale({ release: true }), [DIGESTS], "lists a missing export");
});

test("the release job runs the release ledger check before it publishes", () => {
  const { steps } = parseYaml(readFileSync(path.join(repoRoot, ".github/workflows/ci.yml"), "utf8")).jobs.release;
  const check = steps.findIndex((s) => s.run === "node scripts/generate.mjs --check --release --only=digests");
  const publish = steps.findIndex((s) => s.run?.includes("gh release create"));
  assert.ok(check >= 0 && publish >= 0 && check < publish);
  assert.equal(steps[check].if, undefined);
  assert.equal(steps[check]["continue-on-error"], undefined);
});

test("a failed release check names the command that writes the full ledger", async () => {
  const committed = Object.keys((await readJson(DIGESTS)).files);
  const run = spawnSync(process.execPath, ["scripts/generate.mjs", "--check", "--release", "--only=digests"], { cwd: repoRoot, encoding: "utf8" });
  if (committed.length > 1) return assert.equal(run.status, 0, run.stderr); // a release commit
  assert.equal(run.status, 1);
  assert.match(run.stderr, /run node scripts\/generate\.mjs --release$/m);
});

test("every export is compared with its source by the generator that writes it", async () => {
  const context = await validateAll({ requirePortArtifacts: true });
  preflightTokenTables(context);
  context.check = true;
  const claimed = new Set();
  for (const generator of GENERATORS) for (const file of (await generator.run(context)).files ?? []) claimed.add(file);
  assert.deepEqual((await listFiles("exports")).filter((file) => !claimed.has(file)), []);
  assert.equal(Object.keys((await digestLedger(context.manifest)).files).length, 1);
});
