import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { scratchDirSync } from "./helpers/scratch.mjs";
import { CORE_FIRST_SHARD, PACK_TESTS, PORTS, WINDOWS_RUNNER_TESTS, linuxJobs, shardFiles } from "../scripts/ci/shards.mjs";
import { UI_BROWSER_DIR, uiShardSpecs } from "../scripts/ci/ui-shards.mjs";
import { browserImporters, changedPaths, verifyGate, CONTROLS, globToRegExp, MANDATORY_JOBS, plan, summary, verifySizeBudgets } from "../scripts/ci/select.mjs";

const rawRegistry = readFileSync("scripts/ci/proofs.json", "utf8");
const registry = JSON.parse(rawRegistry);
const workflow = parseYaml(readFileSync(".github/workflows/ci.yml", "utf8"));
const ciDoc = readFileSync("docs/ci.md", "utf8");
const run = (event, paths, extra = {}) => plan({ registry, event, paths, ...extra });

const EXPECTED_MANDATORY = [
  "check",
  "linux-exports",
  "pack",
  "select",
];
const WINDOWS = [
  "windows-install",
  "windows-lockscreen",
  "windows-native",
  "windows-port",
];

const ROUTED = [
  "clean-install-proof",
  "docs-browser",
  "linux-core",
  "linux-host",
  "linux-orca",
  "linux-ports",
  "linux-windows",
  "release-dry-run",
  "ui-browser",
  ...WINDOWS,
];
const ALL = [...EXPECTED_MANDATORY, ...ROUTED].sort();
const ALL_PORTS = ["antigravity-cli", "chatgpt", "claude-code", "codex", "ghostty", "obsidian", "orca", "telegram", "warp", "windows"];

const EXPECTED_CONDITIONAL = [
  "dependabot-refresh",
  "deploy",
  "npm",
  "release",
  "telegram",
  "telegram-gate",
];

test("proofs.json matches every mandatory and conditional job in ci.yml with no retired v4 proofs", () => {
  assert.equal(registry.proofs.smoke, undefined, "deleted smoke proof must not be listed");
  assert.equal(registry.proofs.build, undefined, "old 4.0 Astro build/test:dist proof must not be listed");
  assert.doesNotMatch(rawRegistry, /test:smoke|test:dist|build-ui\.mjs|ui-consumer-examples\.mjs|\bnpm run\b/);

  const gateNeeds = [...workflow.jobs["release-gate"].needs].sort();
  assert.deepEqual(gateNeeds, ALL);
  assert.deepEqual([...registry.mandatory].sort(), EXPECTED_MANDATORY);
  assert.deepEqual([...registry.routed].sort(), ROUTED);
  assert.deepEqual([...MANDATORY_JOBS].sort(), EXPECTED_MANDATORY);
  assert.deepEqual(Object.keys(registry.proofs).sort(), gateNeeds);
  assert.deepEqual(PORTS, ALL_PORTS);
  assert.deepEqual(readdirSync("ports", { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort(), ALL_PORTS);

  const workflowNonGateNonMandatory = Object.keys(workflow.jobs)
    .filter((name) => name !== "release-gate" && !gateNeeds.includes(name))
    .sort();
  assert.deepEqual(workflowNonGateNonMandatory, EXPECTED_CONDITIONAL);
  assert.deepEqual(
    Object.keys(registry.conditional).sort(),
    workflowNonGateNonMandatory,
    "registry.conditional must match all non-mandatory ci.yml jobs",
  );

  for (const job of [...ALL, ...EXPECTED_CONDITIONAL, "release-gate"]) {
    assert.ok(ciDoc.includes(`\`${job}\``), `docs/ci.md must document job ${job}`);
  }
});

test("all proof descriptions follow the workflow commands after install", () => {
  for (const name of ALL) {
    const job = workflow.jobs[name];
    const commands = job.steps.filter(step => step.id !== "store").flatMap((step) => step.run?.trim().split("\n") ?? []);
    if (name !== "select") assert.equal(commands.shift(), "pnpm install --frozen-lockfile", name);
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

function results(p) {
  const needs = Object.fromEntries(ALL.map(job => [job, { result: p.proofs.includes(job) ? "success" : "skipped" }]));
  needs.select.outputs = {
    ports: JSON.stringify(p.ports),
    proofs: JSON.stringify(p.proofs),
    windows: JSON.stringify(p.windows),
  };
  return needs;
}

for (const [label, paths, ports, extra = {}, event = "pull_request", extraJobs = []] of [
  ["docs", ["AGENTS.md", "docs/ci.md"], [], {}, "pull_request", ["docs-browser"]],
  ["component and regenerated metadata", ["packages/ui/src/index.ts", "spec/rules/actions.md", "exports/ui/contracts/j3button.json", "exports/digests.json", "exports/theme.full.md"], [], {}, "pull_request", ["clean-install-proof", "docs-browser", "ui-browser"]],
  ["one port", ["ports/warp/dist/j3w1.yaml"], ["warp"]],
  ["regenerated contrast report", ["spec/contrast.json", "exports/contrast.json", "exports/contrast.md", "exports/digests.json"], ["telegram"], {}, "pull_request", ["docs-browser"]],
  ["agent host map", ["ports/codex/host.json"], ["codex", "orca"]],
  ["mixed ports", ["ports/telegram/publish.mjs", "ports/orca/install/J3w1Orca.psm1"], ["orca", "telegram"]],
  ["token source", ["tokens/semantic.tokens.json"], ALL_PORTS, {}, "pull_request", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["resolved tokens", ["exports/tokens.resolved.json"], ALL_PORTS, {}, "pull_request", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["shared generator", ["scripts/lib/port-artifacts.mjs"], ALL_PORTS, {}, "pull_request", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["shared schema", ["schemas/json/port-mapping.schema.json"], ALL_PORTS, {}, "pull_request", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["setup", ["setup.mjs"], ALL_PORTS, {}, "pull_request", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["shared host installer", ["scripts/lib/host-install/files.mjs"], ALL_PORTS, {}, "pull_request", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["test helpers", ["tests/helpers/powershell.mjs"], ALL_PORTS, {}, "pull_request", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["dedicated generator", ["scripts/lib/obsidian-port.mjs"], ["obsidian"]],
  ["dedicated schema", ["schemas/chatgpt.mjs"], ["chatgpt"]],
  ["host schema", ["schemas/lock.mjs"], ["claude-code", "codex", "orca"]],
  ["tool", ["scripts/tooling/npm.mjs"], ["telegram"]],
  ["compiler", ["scripts/ci/prepare-windows-compiler.ps1"], ["windows"]],
  ["unknown mixed input", ["docs/ci.md", "ports/warp/port.json", "scripts/lib/new-input.mjs"], ALL_PORTS, {}, "pull_request", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["unknown port", ["ports/new/host.json"], ALL_PORTS, {}, "pull_request", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["missing history", null, ALL_PORTS, {}, "pull_request", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["tag", [], ALL_PORTS, { ref: "refs/tags/nightly" }, "push", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["nightly schedule", ["docs/ci.md"], ALL_PORTS, {}, "schedule", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["manual", ["docs/ci.md"], ALL_PORTS, {}, "workflow_dispatch", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
  ["explicit full", [], ALL_PORTS, { full: true }, "pull_request", ["clean-install-proof", "docs-browser", "release-dry-run", "ui-browser"]],
]) {
  test(label + " selects the exact jobs and rejects failed or skipped proofs", () => {
    const p = run(event, paths, extra);
    assert.deepEqual(p.ports, ports);
    const expected = [...EXPECTED_MANDATORY, "linux-core", ...extraJobs];
    if (ports.length) expected.push("linux-ports");
    if (ports.some(id => ["claude-code", "codex", "orca"].includes(id))) expected.push("linux-host");
    if (ports.includes("orca")) expected.push("linux-orca");
    if (ports.includes("windows")) expected.push("linux-windows", ...WINDOWS);
    assert.equal(p.floor, true);
    assert.deepEqual(p.proofs, [...new Set(expected)].sort());
    if (event === "pull_request") assert.deepEqual(p.conditional, ["dependabot-refresh"]);
    const needs = results(p);
    verifyGate(needs, event, extra.ref);
    for (const name of ALL) {
      for (const result of ["failure", "cancelled", expected.includes(name) ? "skipped" : "success"]) {
        assert.throws(() => verifyGate({ ...needs, [name]: { ...needs[name], result } }, event, extra.ref), name);
      }
    }
  });
}

test("missing results, invalid selection and a narrow tag cannot pass", () => {
  const needs = results(run("pull_request", ["docs/ci.md"]));
  assert.throws(() => verifyGate(needs, "push", "refs/tags/v5"));
  for (const outputs of [{}, { ports: "[]", proofs: "[]" }, { ...needs.select.outputs, ports: '["unknown"]' }]) {
    assert.throws(() => verifyGate({ ...needs, select: { result: "success", outputs } }));
  }
  delete needs["windows-native"];
  assert.throws(() => verifyGate(needs));
});

test("a release tag cannot pass while site size budgets are report-only (A173)", () => {
  const kinds = ["document", "stylesheet", "script", "total"];
  const config = (level) => ({ ci: { assert: { assertions: Object.fromEntries(
    kinds.map((kind) => [`resource-summary:${kind}:size`, [level(kind), { maxNumericValue: 1 }]]),
  ) } } });
  verifySizeBudgets("refs/tags/v5.0.0", config(() => "error"));
  for (const kind of kinds) {
    const open = config((name) => (name === kind ? "warn" : "error"));
    for (const tag of ["refs/tags/v5.0.0", "refs/tags/v5.0.0-rc.1"]) {
      assert.throws(() => verifySizeBudgets(tag, open), new RegExp(`report-only \\(${kind}\\)`));
    }
    for (const ref of ["refs/heads/main", "refs/pull/1/merge", undefined]) verifySizeBudgets(ref, open);
  }
  assert.throws(() => verifySizeBudgets("refs/tags/v5.0.0", {}), /report-only/, "a missing assertion fails closed");
});

test("the release-gate command reads the real lighthouserc.json on a tag (A173)", () => {
  const tagNeeds = results(run("push", [], { ref: "refs/tags/v5.0.0" }));
  const mainNeeds = results(run("push", [], { ref: "refs/heads/main" }));
  const gate = (ref, needs) => spawnSync(process.execPath, ["scripts/ci/select.mjs", "--gate"], {
    cwd: path.resolve(import.meta.dirname, ".."),
    encoding: "utf8",
    env: { ...process.env, NEEDS: JSON.stringify(needs), GITHUB_EVENT_NAME: "push", GITHUB_REF: ref },
  });
  const { assertions } = JSON.parse(readFileSync(new URL("../lighthouserc.json", import.meta.url), "utf8")).ci.assert;
  const reportOnly = Object.keys(assertions).some((key) => key.startsWith("resource-summary:") && assertions[key][0] !== "error");
  const tagged = gate("refs/tags/v5.0.0", tagNeeds);
  assert.equal(tagged.status === 0, !reportOnly, tagged.stderr);
  if (reportOnly) assert.match(tagged.stderr, /size budgets are still report-only/);
  assert.equal(gate("refs/heads/main", mainNeeds).status, 0);
});

test("generated doc tables and UI references stay on core", () => {
  const p = run("pull_request", ["exports/token-tables/semantic.md", "exports/ui/api/button.mdx"]);
  assert.deepEqual(p.ports, []);
  assert.equal(p.windows, false);
  assert.deepEqual(p.proofs, [...EXPECTED_MANDATORY, "docs-browser", "linux-core"].sort());
  verifyGate(results(p), "pull_request");
});

// Kit-only and docs-site-only inputs, each with a neighbour that no rule names.
const KIT_ONLY = [
  ["exports/llms-full.txt", "exports/llms-other.txt"],
  [".changeset/button-mark-slot.md", ".changeset/hooks/run.mjs"],
  [".changeset/config.json", ".changeset/config.mjs"],
  ["packages/ui/examples/J3Ledger.vue", "packages/ui/vite.config.ts"],
  ["packages/ui/cli/metadata.generated.json", "packages/ui/vitest.config.ts"],
  ["scripts/lib/ui-metadata.mjs", "scripts/lib/ui-rules.mjs"],
  ["scripts/lib/ui-cli-metadata.mjs", "scripts/lib/ui-cli-metadata.json"],
  ["scripts/lib/ui-page-text.mjs", "scripts/lib/ui-new.mjs"],
  ["scripts/lib/ui-skill.mjs", "scripts/lib/skill.mjs"],
  ["scripts/lib/retired-values.json", "scripts/lib/release-scan.mjs"],
  ["scripts/verify-clean-install.mjs", "scripts/verify-other.mjs"],
  ["schemas/ui-contract.mjs", "schemas/ui-other.mjs"],
  ["schemas/json/ui-contract.schema.json", "schemas/json/ui-other.schema.json"],
  ["tests/helpers/site-dist.mjs", "tests/helpers/other.mjs"],
  ["tests/site-docs-layout.test.js", "tests/site-docs-layout.mjs"],
  ["tests/ui-docs.test.js", "tests/helpers/ui-docs.mjs"],
  ["tests/browser/docs-shell.spec.js", "tests/browser/docs-other.spec.js"],
];

for (const [file, neighbour] of KIT_ONLY) {
  test(`${file} stays on core, and everything runs with ${neighbour}, on a tag, nightly, and workflow_dispatch`, () => {
    const p = run("pull_request", [file]);
    assert.deepEqual(p.ports, []);
    assert.equal(p.windows, false);
    assert.ok(p.proofs.includes("linux-core"));
    for (const w of WINDOWS) assert.ok(!p.proofs.includes(w));
    verifyGate(results(p), "pull_request", "refs/pull/1/merge");
    for (const [event, paths, extra] of [
      ["pull_request", [file, neighbour], {}],
      ["push", [file], { ref: "refs/tags/v5.0.0" }],
      ["schedule", [file], {}],
      ["workflow_dispatch", [file], {}],
    ]) assert.deepEqual(run(event, paths, extra).proofs, ALL, `${event} ${JSON.stringify(extra)}`);
  });
}

test("no port, host, Orca, Telegram or Windows suite imports or names a kit-only input", () => {
  // Every module those suites and the installers they start can load. The generator and validate.mjs are not among
  // them: only the Telegram publisher starts those, and its tests replace that command.
  const portJobs = linuxJobs(PORTS).filter(job => !EXPECTED_MANDATORY.includes(job) && job !== "linux-core");
  const todo = [
    ...portJobs.flatMap(job => shardFiles(job, PORTS)),
    ...readdirSync("ports", { recursive: true }).map(f => path.posix.join("ports", f.replaceAll("\\", "/"))).filter(f => /\.[cm]?js$/.test(f)),
    "setup.mjs",
  ];
  const seen = new Set();
  while (todo.length) {
    const file = todo.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    if (!/\.[cm]?js$/.test(file)) continue;
    for (const m of readFileSync(file, "utf8").matchAll(/(?:from\s*|import\s*\(\s*|import\s+|new URL\(\s*)["'`](\.{1,2}\/[^"'`]+)["'`]/g)) {
      const target = path.posix.join(path.posix.dirname(file), m[1]);
      if (existsSync(target) && statSync(target).isFile()) todo.push(target);
    }
  }
  assert.ok(seen.has("scripts/lib/validators.mjs") && seen.has("scripts/lib/host-install/cli.mjs"), "the walk follows imports");
  assert.ok(seen.has("scripts/lib/ui-rules.mjs"), "ui-rules.mjs is a port input and must not be listed as kit-only");
  assert.deepEqual(KIT_ONLY.map(([file]) => file).filter(file => seen.has(file)), []);

  const names = /llms-full|\.changeset|packages\/ui\/(?:examples|cli)|ui-(?:cli-metadata|metadata|page-text|skill|contract)|retired-values|verify-clean-install|docs-shell|tests\/(?:site|ui)-/;
  const naming = [...seen].filter(file => names.test(readFileSync(file, "utf8")));
  // The compact export's text links to exports/llms-full.txt; no port suite builds that export.
  assert.deepEqual(naming, ["scripts/lib/exports.mjs"]);
});

test("tag pushes and workflow_dispatch run everything, and the gate refuses a narrow one", () => {
  const narrow = results(run("pull_request", ["docs/ci.md"]));
  const tag = run("push", ["docs/ci.md"], { ref: "refs/tags/v5.0.0" });
  assert.deepEqual(tag.proofs, ALL);
  assert.ok(tag.reasons.includes("tag push"));
  verifyGate(results(tag), "push", "refs/tags/v5.0.0");
  assert.throws(() => verifyGate(narrow, "push", "refs/tags/v5.0.0"), /Invalid port selection/);

  const manual = run("workflow_dispatch", ["docs/ci.md"], { ref: "refs/heads/main" });
  assert.deepEqual(manual.proofs, ALL);
  assert.ok(manual.reasons.includes("full run requested"));
  verifyGate(results(manual), "workflow_dispatch", "refs/heads/main");
  assert.throws(() => verifyGate(narrow, "workflow_dispatch", "refs/heads/main"), /Invalid port selection/);

  // A documentation generator alone skips the native Windows jobs; tags and manual runs may not.
  const generators = results(run("pull_request", ["scripts/lib/generators.mjs"]));
  assert.throws(() => verifyGate(generators, "push", "refs/tags/v5.0.0"), /Invalid native Windows/);
  assert.throws(() => verifyGate(generators, "workflow_dispatch", "refs/heads/main"), /Invalid native Windows/);

  const env = { ...process.env, GITHUB_EVENT_NAME: "workflow_dispatch", GITHUB_REF: "refs/heads/main" };
  for (const name of ["GITHUB_OUTPUT", "GITHUB_STEP_SUMMARY"]) delete env[name];
  const cli = (args, extra) => spawnSync(process.execPath, ["scripts/ci/select.mjs", ...args], { encoding: "utf8", env: { ...env, ...extra } });
  assert.equal(cli(["--gate"], { NEEDS: JSON.stringify(narrow) }).status, 1);
  assert.equal(cli(["--gate"], { NEEDS: JSON.stringify(results(manual)) }).status, 0);
});

test("documentation generators run every Linux shard and widen to Windows for qualifying changes", () => {
  const generators = ["scripts/generate.mjs", "scripts/lib/exports.mjs", "scripts/lib/generators.mjs"];
  for (const file of generators) {
    const p = run("pull_request", [file, "exports/ui/api/button.mdx"]);
    assert.deepEqual(p.ports, ALL_PORTS, file);
    assert.equal(p.windows, false, file);
    assert.deepEqual(p.proofs, ALL.filter(job => !WINDOWS.includes(job) && !["clean-install-proof", "release-dry-run", "ui-browser"].includes(job)), file);
    verifyGate(results(p), "pull_request");
    assert.throws(() => verifyGate(results(p), "push", "refs/tags/v5.0.0"));
    assert.throws(() => verifyGate(results(p), "schedule"));
    assert.throws(() => verifyGate(results(p), "workflow_dispatch"));
    const incomplete = results(p);
    incomplete.select.outputs.proofs = JSON.stringify([...p.proofs, WINDOWS[0]].sort());
    assert.throws(() => verifyGate(incomplete, "pull_request"));
    incomplete.select.outputs.proofs = JSON.stringify(p.proofs.filter(job => job !== "linux-windows"));
    assert.throws(() => verifyGate(incomplete, "pull_request"));
  }

  const warpGen = run("pull_request", [generators[0], "ports/warp/dist/j3w1.yaml"]);
  assert.equal(warpGen.windows, false, "ports/warp/dist/j3w1.yaml does not widen to native Windows");
  assert.deepEqual(warpGen.proofs, ALL.filter(job => !WINDOWS.includes(job) && !["clean-install-proof", "release-dry-run", "ui-browser"].includes(job)));
  verifyGate(results(warpGen), "pull_request");

  for (const file of ["ports/windows/port.json", "scripts/windows/compiler.ps1",
    "scripts/ci/prepare-windows-compiler.ps1", "scripts/lib/new-input.mjs", "package.json"]) {
    const p = run("pull_request", [generators[0], file]);
    assert.equal(p.windows, true, file);
    for (const w of WINDOWS) assert.ok(p.proofs.includes(w), `${file} must select ${w}`);
    verifyGate(results(p), "pull_request");
  }
  // Standalone Windows-port, shared/control, and unknown paths still select all Windows jobs, and unknown paths run ALL.
  for (const file of ["ports/windows/port.json", "tokens/semantic.tokens.json", "package.json", "scripts/lib/new-input.mjs"]) {
    const p = run("pull_request", [file]);
    assert.equal(p.windows, true, file);
    for (const w of WINDOWS) assert.ok(p.proofs.includes(w), `${file} must select ${w}`);
    verifyGate(results(p), "pull_request");
  }
  assert.deepEqual(run("pull_request", ["scripts/lib/new-input.mjs"]).proofs, ALL);
  assert.deepEqual(run("push", generators, { ref: "refs/tags/v5.0.0" }).proofs, ALL);
});

test("the gate requires a strict Windows flag and checks it against the selected proofs", () => {
  const needs = results(run("pull_request", ["scripts/lib/generators.mjs"]));
  for (const windows of [undefined, false, "False", "null", "", "true"]) {
    needs.select.outputs.windows = windows;
    assert.throws(() => verifyGate(needs, "pull_request"));
  }
  const full = results(run("pull_request", ["scripts/lib/new-input.mjs"]));
  full.select.outputs.windows = "false";
  assert.throws(() => verifyGate(full, "pull_request"));
});

test("all root files have one full-run owner and dedicated suites follow the selected ports", () => {
  const all = [
    ...linuxJobs(PORTS).flatMap(job => shardFiles(job, PORTS)),
    ...PACK_TESTS.map(f => "tests/" + f),
    ...WINDOWS_RUNNER_TESTS.map(f => "tests/" + f),
  ];
  assert.deepEqual(all.sort(), readdirSync("tests").filter(f => f.endsWith(".test.js")).map(f => "tests/" + f).sort());
  const warp = linuxJobs(["warp"]).flatMap(job => shardFiles(job, ["warp"]));
  assert.ok(warp.includes("tests/port-setup.test.js"));
  assert.ok(warp.includes("tests/port-artifacts.test.js"));
  assert.ok(!warp.some(f => /\/(?:windows|orca|obsidian|telegram|host|chatgpt)-/.test(f)));
  for (const id of ["chatgpt", "obsidian", "telegram"]) {
    const selected = shardFiles("linux-ports", [id]);
    assert.ok(selected.includes("tests/" + id + "-port.test.js"));
    assert.ok(selected.every(f => warp.includes(f) || f.startsWith("tests/" + id + "-")));
  }
  assert.throws(() => shardFiles("linux-core", [], []), /Empty shard/);
  assert.throws(() => shardFiles("linux-windows", ["warp"]), /unselected/);
  assert.deepEqual(shardFiles("linux-core", [], ["new.test.js"]), ["tests/new.test.js"]);
});

test("the two linux-core halves hold every file of the job once, and new files land in the second", () => {
  const first = shardFiles("linux-core", PORTS, undefined, "1/2");
  const second = shardFiles("linux-core", PORTS, undefined, "2/2");
  assert.deepEqual([...first, ...second].sort(), shardFiles("linux-core", PORTS));
  // A renamed or deleted file would silently move the time back into one half.
  assert.deepEqual(first, CORE_FIRST_SHARD.map(file => `tests/${file}`).sort());
  assert.deepEqual(shardFiles("linux-core", [], ["new.test.js"], "2/2"), ["tests/new.test.js"]);
  assert.throws(() => shardFiles("linux-core", [], ["new.test.js"], "1/2"), /Empty shard/);
  for (const part of ["", "/", "0/2", "3/2", "1/3", "1"]) {
    assert.throws(() => shardFiles("linux-core", PORTS, undefined, part), /Unknown shard part/, part);
  }
  assert.throws(() => shardFiles("linux-exports", PORTS, undefined, "1/2"), /Unknown shard part/);
});

test("the shard command fails on empty files, skipped-only suites and failed assertions", t => {
  const cwd = scratchDirSync(t, "ci-shard-");
  mkdirSync(path.join(cwd, "tests"));
  const env = { ...process.env, PORTS: "[]" };
  delete env.NODE_TEST_CONTEXT;
  for (const [code, expected] of [
    ["", 1],
    ['test.skip("skipped", () => {})', 1],
    ['test("broken", () => { throw Error("fixture") })', 1],
    ['test("passing", () => {})', 0],
  ]) {
    writeFileSync(path.join(cwd, "tests/fixture.test.js"), 'const test = require("node:test");' + code);
    const child = spawnSync(process.execPath, [path.resolve("scripts/ci/shards.mjs"), "linux-core"], { cwd, env, encoding: "utf8" });
    assert.equal(child.status, expected, child.stdout + child.stderr);
  }
});

test("PR merge base and push endpoints retain deletions, both rename sides and unusual names", t => {
  const cwd = scratchDirSync(t, "ci-diff-");
  const git = (...args) => execFileSync("git", ["-c", "user.email=ci@example.org", "-c", "user.name=CI", ...args], { cwd, encoding: "utf8" }).trim();
  function commit() {
    git("add", ".");
    git("commit", "-qm", "fixture");
    return git("rev-parse", "HEAD");
  }
  git("init", "-q");
  mkdirSync(path.join(cwd, "ports/warp"), { recursive: true });
  writeFileSync(path.join(cwd, "ports/warp/source"), "original");
  const fork = commit();
  writeFileSync(path.join(cwd, "base-only"), "removed by push");
  const base = commit();
  git("checkout", "-q", "--detach", fork);
  const target = process.platform === "win32" ? "new name" : "new\nname ";
  renameSync(path.join(cwd, "ports/warp/source"), path.join(cwd, target));
  const head = commit();
  assert.deepEqual(changedPaths(base, head, "pull_request", cwd), [target, "ports/warp/source"]);
  assert.deepEqual(changedPaths(base, head, "push", cwd), ["base-only", target, "ports/warp/source"]);
  assert.equal(changedPaths("0".repeat(40), head, "push", cwd), null);

  const unknownPaths = ["\uFEFFexports/ui/api.md", "\uFEFFscripts/generate.mjs"];
  for (const file of unknownPaths) {
    const previous = git("rev-parse", "HEAD");
    mkdirSync(path.dirname(path.join(cwd, file)), { recursive: true });
    writeFileSync(path.join(cwd, file), "unknown input");
    const paths = changedPaths(previous, commit(), "pull_request", cwd);
    assert.deepEqual(paths, [file]);
    assert.deepEqual(run("pull_request", paths).proofs, ALL);
  }
});

test("push and workflow_dispatch events report matching mandatory and conditional jobs", () => {
  const pushGeneric = run("push", ["docs/ci.md"]);
  assert.deepEqual(pushGeneric.proofs, [...EXPECTED_MANDATORY, "docs-browser", "linux-core"].sort());
  assert.deepEqual(pushGeneric.conditional, ["deploy", "npm", "release", "telegram", "telegram-gate"]);

  const pushTag = run("push", ["package.json"], { ref: "refs/tags/v5.0.0" });
  assert.deepEqual(pushTag.proofs, ALL);
  assert.deepEqual(pushTag.conditional, ["deploy", "npm", "release"]);

  // Push to main runs fast checks only (D-106); conditional Telegram publication stays gated on release-gate.
  const pushMain = run("push", ["ports/telegram/dist/j3w1.tdesktop-theme"], { ref: "refs/heads/main" });
  assert.deepEqual(pushMain.proofs, EXPECTED_MANDATORY);
  assert.equal(pushMain.windows, false);
  assert.deepEqual(pushMain.conditional, ["telegram", "telegram-gate"]);
  verifyGate(results(pushMain), "push", "refs/heads/main");

  const pushBranch = run("push", ["docs/ci.md"], { ref: "refs/heads/feature" });
  assert.deepEqual(pushBranch.proofs, [...EXPECTED_MANDATORY, "docs-browser", "linux-core"].sort());
  assert.deepEqual(pushBranch.conditional, []);

  const manual = run("workflow_dispatch", null, { full: true });
  assert.equal(manual.floor, true);
  assert.deepEqual(manual.proofs, ALL);
  assert.deepEqual(manual.conditional, ["npm"]);
  assert.deepEqual(run("workflow_dispatch", null, { ref: "refs/heads/main" }).conditional, []);
});

test("control files are recorded in reasons and browserImporters discovers active browser fixtures", () => {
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
    assert.deepEqual(p.proofs, ALL);
    assert.ok(p.reasons.includes(`${file}: control file`), `${file} should be noted as a control file`);
  }
  assert.ok(CONTROLS.includes("pnpm-lock.yaml"));
  assert.ok(CONTROLS.includes("packages/*/playwright.config.mjs"));

  const importers = browserImporters();
  assert.ok(Object.hasOwn(importers, "tests/browser/evidence-fixture.mjs"));
});

test("core root tests, ssr-consumers-entries, and ui skills stay on core; windows skill selects windows", () => {
  for (const [file, extra] of [
    ["tests/heading-usage.test.js", []],
    ["tests/handover-entrances.test.js", []],
    ["scripts/ssr-consumers-entries.mjs", ["clean-install-proof"]],
    ["skills/j3w1-ui/SKILL.md", ["clean-install-proof"]],
  ]) {
    const p = run("pull_request", [file]);
    assert.deepEqual(p.ports, [], file);
    assert.equal(p.windows, false, file);
    assert.deepEqual(p.proofs, [...EXPECTED_MANDATORY, "linux-core", ...extra].sort(), file);
  }
  const winSkill = run("pull_request", ["skills/windows-theme-update/SKILL.md"]);
  assert.deepEqual(winSkill.ports, ["windows"]);
  assert.equal(winSkill.windows, true);
});

test("ui-browser duration-balanced shards partition every spec file once with no gaps", () => {
  const total = workflow.jobs["ui-browser"].strategy.matrix.shard.length;
  const seen = [];
  for (let i = 1; i <= total; i += 1) {
    const part = uiShardSpecs(`${i}/${total}`);
    assert.ok(part.length > 0, `shard ${i}/${total} must be non-empty`);
    seen.push(...part);
  }
  const expected = readdirSync(UI_BROWSER_DIR).filter(f => f.endsWith(".spec.mjs")).map(f => `tests/browser/${f}`).sort();
  assert.equal(seen.length, expected.length, "no duplicate specs across ui-browser shards");
  assert.deepEqual(seen.sort(), expected);
  // New unlisted specs are still assigned to a shard.
  const withNew = [];
  const fakeFiles = [...readdirSync(UI_BROWSER_DIR), "brand-new.spec.mjs"];
  for (let i = 1; i <= total; i += 1) withNew.push(...uiShardSpecs(`${i}/${total}`, fakeFiles));
  assert.ok(withNew.includes("tests/browser/brand-new.spec.mjs"));
  for (const bad of ["", "0/6", "7/6", "1", "a/b"]) {
    assert.throws(() => uiShardSpecs(bad), /Invalid UI browser shard/, bad);
  }
});

test("planHash is stable and summary formats mandatory and conditional jobs cleanly", () => {
  const a = run("pull_request", ["docs/ci.md"]);
  const b = run("pull_request", ["docs/ci.md"]);
  const c = run("push", ["docs/ci.md"]);
  assert.equal(a.planHash, b.planHash);
  assert.notEqual(a.planHash, c.planHash);
  const text = summary(a);
  assert.match(text, /Plan `[0-9a-f]{12}`/);
  assert.match(text, /linux-core/);
  assert.match(summary(run("push", null)), /windows-port/);
  assert.match(text, /dependabot-refresh/);
});
