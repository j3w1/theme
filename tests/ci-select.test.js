import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { browserImporters, CONTROLS, globToRegExp, plan, summary } from "../scripts/ci/select.mjs";

const rawRegistry = readFileSync("scripts/ci/proofs.json", "utf8");
const registry = JSON.parse(rawRegistry);
const importers = browserImporters();
const run = (event, paths, extra = {}) => plan({ registry, event, paths, importers, ...extra });

test("proofs.json describes only real v5 workflow proofs with no deleted smoke, test:dist, or v4 generators", () => {
  assert.equal(registry.proofs.smoke, undefined, "deleted smoke proof must not be listed");
  assert.equal(registry.proofs.build, undefined, "old 4.0 Astro build/test:dist proof must not be listed");
  for (const proof of ["sources", "unit", "unit-install", "unit-install-windows", "ui", "pack", "clean-install-proof", "ui-browser"]) {
    assert.ok(registry.proofs[proof], `missing v5 proof: ${proof}`);
  }
  assert.doesNotMatch(rawRegistry, /test:smoke|test:dist|build-ui\.mjs|ui-consumer-examples\.mjs|\bnpm run\b/);

  const declared = new Set(Object.keys(registry.proofs));
  for (const rule of registry.rules) {
    for (const proof of rule.proofs) {
      assert.ok(declared.has(proof), `rule references undeclared proof: ${proof}`);
    }
  }
});

test("globs: ** crosses folders, * does not, {name} captures one segment", () => {
  assert.ok(globToRegExp("packages/ui/**").re.test("packages/ui/src/components/J3Button.vue"));
  assert.ok(!globToRegExp("tests/*.test.js").re.test("tests/dist/a.test.js"));
  assert.ok(globToRegExp("a/**/b").re.test("a/b") && globToRegExp("a/**/b").re.test("a/x/y/b"));
  assert.ok(!globToRegExp("a/**/b").re.test("a/xb"));
});

test("package changes select ui, pack, clean-install-proof and ui-browser", () => {
  for (const file of ["packages/ui/src/index.ts", "scripts/pack-ui.mjs", "scripts/verify-clean-install.mjs"]) {
    const p = run("pull_request", [file]);
    assert.equal(p.floor, false, file);
    for (const proof of ["sources", "unit", "ui", "pack", "clean-install-proof", "ui-browser"]) {
      assert.ok(p.proofs.includes(proof), `${file} should select ${proof}`);
    }
  }
});

test("Windows port browser specs and shared evidence fixtures trigger ui-browser", () => {
  for (const file of [
    "ports/windows/dist/markdown-theme.css",
    "tests/browser/windows-search.spec.js",
    "tests/browser/evidence-fixture.mjs",
  ]) {
    const p = run("pull_request", [file]);
    assert.ok(p.proofs.includes("ui-browser"), `${file} must trigger ui-browser`);
  }
});

test("installer, telegram, and docs-only rules stay narrow without claiming control files", () => {
  const orca = run("push", ["ports/orca/install/J3w1Orca.psm1", "tests/orca-install.test.js"]);
  assert.deepEqual(orca.proofs, ["sources", "unit", "unit-install", "unit-install-windows"]);
  assert.equal(orca.floor, false);

  const telegram = run("push", ["ports/telegram/publish.mjs", "ports/telegram/PUBLISHING.md"]);
  assert.deepEqual(telegram.proofs, ["sources", "unit"]);
  assert.equal(telegram.floor, false);

  const docs = run("pull_request", ["AGENTS.md", "docs/ci.md"]);
  assert.deepEqual(docs.proofs, ["sources", "unit"]);
  assert.equal(docs.floor, false);
});

test("unclaimed paths, control files, unknown paths and --full run every v5 proof", () => {
  for (const file of [
    "tokens/semantic.tokens.json",
    "scripts/lib/exports.mjs",
    "package.json",
    "pnpm-lock.yaml",
    "packages/ui/package.json",
    ".github/workflows/ci.yml",
    "scripts/ci/proofs.json",
    "playwright.ui.config.mjs",
  ]) {
    const p = run("pull_request", [file]);
    assert.equal(p.floor, true, file);
    for (const proof of ["sources", "unit", "unit-install", "unit-install-windows", "ui", "pack", "clean-install-proof", "ui-browser"]) {
      assert.ok(p.proofs.includes(proof), `${file}: missing ${proof}`);
    }
    assert.ok(!p.proofs.includes("smoke"), `${file}: must not include deleted smoke proof`);
  }

  assert.equal(run("push", null).floor, true);
  assert.equal(run("workflow_dispatch", [], { full: true }).floor, true);
  assert.ok(CONTROLS.includes("pnpm-lock.yaml"));
  assert.ok(CONTROLS.includes("packages/*/playwright.config.mjs"));
});

test("planHash is stable and summary formats cleanly", () => {
  const a = run("pull_request", ["docs/ci.md"]);
  const b = run("pull_request", ["docs/ci.md"]);
  const c = run("push", ["docs/ci.md"]);
  assert.equal(a.planHash, b.planHash);
  assert.notEqual(a.planHash, c.planHash);
  assert.match(summary(a), /Plan `[0-9a-f]{12}`/);
});
