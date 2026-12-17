import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { browserImporters, CONTROLS, globToRegExp, MANDATORY_JOBS, plan, summary } from "../scripts/ci/select.mjs";

const rawRegistry = readFileSync("scripts/ci/proofs.json", "utf8");
const registry = JSON.parse(rawRegistry);
const workflow = parseYaml(readFileSync(".github/workflows/ci.yml", "utf8"));
const ciDoc = readFileSync("docs/ci.md", "utf8");
const run = (event, paths, extra = {}) => plan({ registry, event, paths, ...extra });

const EXPECTED_MANDATORY = [
  "check",
  "clean-install-proof",
  "pack",
  "ui-browser",
  "windows-install",
  "windows-lockscreen",
  "windows-native",
  "windows-port",
];

const EXPECTED_CONDITIONAL = [
  "dependabot-refresh",
  "release",
  "telegram",
  "telegram-gate",
];

test("proofs.json matches every mandatory and conditional job in ci.yml with no retired v4 proofs", () => {
  assert.equal(registry.proofs.smoke, undefined, "deleted smoke proof must not be listed");
  assert.equal(registry.proofs.build, undefined, "old 4.0 Astro build/test:dist proof must not be listed");
  assert.doesNotMatch(rawRegistry, /test:smoke|test:dist|build-ui\.mjs|ui-consumer-examples\.mjs|\bnpm run\b/);

  const gateNeeds = [...workflow.jobs["release-gate"].needs].sort();
  assert.deepEqual(gateNeeds, EXPECTED_MANDATORY);
  assert.deepEqual([...registry.mandatory].sort(), gateNeeds, "registry.mandatory must match release-gate.needs");
  assert.deepEqual([...MANDATORY_JOBS].sort(), gateNeeds, "select.mjs MANDATORY_JOBS must match release-gate.needs");
  assert.deepEqual(Object.keys(registry.proofs).sort(), gateNeeds, "registry.proofs keys must match mandatory CI jobs");

  const workflowNonGateNonMandatory = Object.keys(workflow.jobs)
    .filter((name) => name !== "release-gate" && !gateNeeds.includes(name))
    .sort();
  assert.deepEqual(workflowNonGateNonMandatory, EXPECTED_CONDITIONAL);
  assert.deepEqual(
    Object.keys(registry.conditional).sort(),
    workflowNonGateNonMandatory,
    "registry.conditional must match all non-mandatory ci.yml jobs",
  );

  for (const job of [...EXPECTED_MANDATORY, ...EXPECTED_CONDITIONAL, "release-gate"]) {
    assert.ok(ciDoc.includes(`\`${job}\``), `docs/ci.md must document job ${job}`);
  }
});

test("mandatory proof descriptions follow the workflow commands after install", () => {
  for (const name of EXPECTED_MANDATORY) {
    const job = workflow.jobs[name];
    const commands = job.steps.flatMap((step) => step.run?.trim().split("\n") ?? []);
    assert.equal(commands.shift(), "pnpm install --frozen-lockfile", name);
    const prefix = job["runs-on"] === "windows-latest" ? "windows-latest: " : "";
    assert.equal(registry.proofs[name], prefix + commands.join(" && "), name);
  }
});

test("globs: ** crosses folders, * does not, {name} captures one segment", () => {
  assert.ok(globToRegExp("packages/ui/**").re.test("packages/ui/src/components/J3Button.vue"));
  assert.ok(!globToRegExp("tests/*.test.js").re.test("tests/dist/a.test.js"));
  assert.ok(globToRegExp("a/**/b").re.test("a/b") && globToRegExp("a/**/b").re.test("a/x/y/b"));
  assert.ok(!globToRegExp("a/**/b").re.test("a/xb"));
});

test("docs-only, port-only, and package PRs all plan the full mandatory v5 pipeline that ci.yml actually runs", () => {
  for (const paths of [
    ["docs/ci.md"],
    ["AGENTS.md", "docs/ci.md"],
    ["ports/telegram/publish.mjs"],
    ["ports/orca/install/J3w1Orca.psm1"],
    ["packages/ui/src/index.ts"],
    ["tokens/semantic.tokens.json"],
  ]) {
    const p = run("pull_request", paths);
    assert.equal(p.floor, true, `${paths.join(",")}: ci.yml runs mandatory pipeline unconditionally`);
    assert.deepEqual(p.proofs, EXPECTED_MANDATORY, `${paths.join(",")}: must plan all 8 mandatory jobs`);
    assert.deepEqual(p.conditional, ["dependabot-refresh"]);
  }
});

test("push and workflow_dispatch events report matching mandatory and conditional jobs", () => {
  const pushGeneric = run("push", ["docs/ci.md"]);
  assert.deepEqual(pushGeneric.proofs, EXPECTED_MANDATORY);
  assert.deepEqual(pushGeneric.conditional, ["release", "telegram", "telegram-gate"]);

  const pushTag = run("push", ["package.json"], { ref: "refs/tags/v5.0.0" });
  assert.deepEqual(pushTag.proofs, EXPECTED_MANDATORY);
  assert.deepEqual(pushTag.conditional, ["release"]);

  const pushMain = run("push", ["ports/telegram/dist/j3w1.tdesktop-theme"], { ref: "refs/heads/main" });
  assert.deepEqual(pushMain.proofs, EXPECTED_MANDATORY);
  assert.deepEqual(pushMain.conditional, ["telegram", "telegram-gate"]);

  const pushBranch = run("push", ["docs/ci.md"], { ref: "refs/heads/v5" });
  assert.deepEqual(pushBranch.proofs, EXPECTED_MANDATORY);
  assert.deepEqual(pushBranch.conditional, []);

  const manual = run("workflow_dispatch", null, { full: true });
  assert.equal(manual.floor, true);
  assert.deepEqual(manual.proofs, EXPECTED_MANDATORY);
  assert.deepEqual(manual.conditional, []);
});

test("control files are recorded in reasons and browserImporters discovers active v5 browser fixtures", () => {
  for (const file of [
    "package.json",
    "pnpm-lock.yaml",
    "packages/ui/package.json",
    ".github/workflows/ci.yml",
    "scripts/ci/proofs.json",
    "playwright.ui.config.mjs",
  ]) {
    const p = run("pull_request", [file]);
    assert.equal(p.floor, true, file);
    assert.deepEqual(p.proofs, EXPECTED_MANDATORY);
    assert.ok(p.reasons.includes(`${file}: control file`), `${file} should be noted as a control file`);
  }
  assert.ok(CONTROLS.includes("pnpm-lock.yaml"));
  assert.ok(CONTROLS.includes("packages/*/playwright.config.mjs"));

  const importers = browserImporters();
  assert.ok(Object.hasOwn(importers, "tests/browser/evidence-fixture.mjs"));
});

test("planHash is stable and summary formats mandatory and conditional jobs cleanly", () => {
  const a = run("pull_request", ["docs/ci.md"]);
  const b = run("pull_request", ["docs/ci.md"]);
  const c = run("push", ["docs/ci.md"]);
  assert.equal(a.planHash, b.planHash);
  assert.notEqual(a.planHash, c.planHash);
  const text = summary(a);
  assert.match(text, /Plan `[0-9a-f]{12}`/);
  assert.match(text, /windows-port/);
  assert.match(text, /dependabot-refresh/);
});
