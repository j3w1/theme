import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { scratchDirSync } from "./helpers/scratch.mjs";
import { CORE_FIRST_SHARD, PORTS, linuxJobs, shardFiles } from "../scripts/ci/shards.mjs";
import { browserImporters, changedPaths, verifyGate, CONTROLS, globToRegExp, MANDATORY_JOBS, plan, summary, verifySizeBudgets } from "../scripts/ci/select.mjs";

const rawRegistry = readFileSync("scripts/ci/proofs.json", "utf8");
const registry = JSON.parse(rawRegistry);
const workflow = parseYaml(readFileSync(".github/workflows/ci.yml", "utf8"));
const ciDoc = readFileSync("docs/ci.md", "utf8");
const run = (event, paths, extra = {}) => plan({ registry, event, paths, ...extra });

const EXPECTED_MANDATORY = [
  "check",
  "clean-install-proof",
  "docs-browser",
  "linux-core",
  "linux-exports",
  "pack",
  "release-dry-run",
  "select",
  "ui-browser",
];
const WINDOWS = [
  "windows-install",
  "windows-lockscreen",
  "windows-native",
  "windows-port",
];

const ROUTED = ["linux-host", "linux-orca", "linux-ports", "linux-windows", "linux-windows-port", ...WINDOWS];
const ALL = [...EXPECTED_MANDATORY, ...ROUTED].sort();
const ALL_PORTS = ["chatgpt", "claude-code", "codex", "ghostty", "obsidian", "orca", "telegram", "warp", "windows"];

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

for (const [label, paths, ports, extra = {}, event = "pull_request"] of [
  ["docs", ["AGENTS.md", "docs/ci.md"], []],
  ["component and regenerated metadata", ["packages/ui/src/index.ts", "spec/rules/actions.md", "exports/ui/contracts/j3button.json", "exports/digests.json", "exports/theme.full.md"], []],
  ["one port", ["ports/warp/dist/j3w1.yaml"], ["warp"]],
  ["regenerated contrast report", ["spec/contrast.json", "exports/contrast.json", "exports/contrast.md", "exports/digests.json"], ["telegram"]],
  ["agent host map", ["ports/codex/host.json"], ["codex", "orca"]],
  ["mixed ports", ["ports/telegram/publish.mjs", "ports/orca/install/J3w1Orca.psm1"], ["orca", "telegram"]],
  ["token source", ["tokens/semantic.tokens.json"], ALL_PORTS],
  ["resolved tokens", ["exports/tokens.resolved.json"], ALL_PORTS],
  ["shared generator", ["scripts/lib/port-artifacts.mjs"], ALL_PORTS],
  ["shared schema", ["schemas/json/port-mapping.schema.json"], ALL_PORTS],
  ["setup", ["setup.mjs"], ALL_PORTS],
  ["shared host installer", ["scripts/lib/host-install/files.mjs"], ALL_PORTS],
  ["test helpers", ["tests/helpers/powershell.mjs"], ALL_PORTS],
  ["dedicated generator", ["scripts/lib/obsidian-port.mjs"], ["obsidian"]],
  ["dedicated schema", ["schemas/chatgpt.mjs"], ["chatgpt"]],
  ["host schema", ["schemas/lock.mjs"], ["claude-code", "codex", "orca"]],
  ["tool", ["scripts/tooling/npm.mjs"], ["telegram"]],
  ["compiler", ["scripts/ci/prepare-windows-compiler.ps1"], ["windows"]],
  ["unknown mixed input", ["docs/ci.md", "ports/warp/port.json", "scripts/lib/new-input.mjs"], ALL_PORTS],
  ["unknown port", ["ports/new/host.json"], ALL_PORTS],
  ["missing history", null, ALL_PORTS],
  ["tag", [], ALL_PORTS, { ref: "refs/tags/nightly" }, "push"],
  ["manual", ["docs/ci.md"], ALL_PORTS, {}, "workflow_dispatch"],
  ["explicit full", [], ALL_PORTS, { full: true }],
]) {
  test(label + " selects the exact jobs and rejects failed or skipped proofs", () => {
    const p = run(event, paths, extra);
    assert.deepEqual(p.ports, ports);
    const expected = [...EXPECTED_MANDATORY];
    if (ports.length) expected.push("linux-ports", ...WINDOWS);
    if (ports.some(id => ["claude-code", "codex", "orca"].includes(id))) expected.push("linux-host");
    if (ports.includes("orca")) expected.push("linux-orca");
    if (ports.includes("windows")) expected.push("linux-windows", "linux-windows-port");
    assert.equal(p.floor, true);
    assert.deepEqual(p.proofs, expected.sort());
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
    for (const ref of ["refs/heads/v5", "refs/pull/1/merge", undefined]) verifySizeBudgets(ref, open);
  }
  assert.throws(() => verifySizeBudgets("refs/tags/v5.0.0", {}), /report-only/, "a missing assertion fails closed");
});

test("the release-gate command reads the real lighthouserc.json on a tag (A173)", () => {
  const needs = results(run("push", [], { ref: "refs/tags/v5.0.0" }));
  const gate = (ref) => spawnSync(process.execPath, ["scripts/ci/select.mjs", "--gate"], {
    cwd: path.resolve(import.meta.dirname, ".."),
    encoding: "utf8",
    env: { ...process.env, NEEDS: JSON.stringify(needs), GITHUB_EVENT_NAME: "push", GITHUB_REF: ref },
  });
  const { assertions } = JSON.parse(readFileSync(new URL("../lighthouserc.json", import.meta.url), "utf8")).ci.assert;
  const reportOnly = Object.keys(assertions).some((key) => key.startsWith("resource-summary:") && assertions[key][0] !== "error");
  const tagged = gate("refs/tags/v5.0.0");
  assert.equal(tagged.status === 0, !reportOnly, tagged.stderr);
  if (reportOnly) assert.match(tagged.stderr, /size budgets are still report-only/);
  assert.equal(gate("refs/heads/v5").status, 0);
});

test("generated doc tables and UI references stay on core", () => {
  const p = run("pull_request", ["exports/token-tables/semantic.md", "exports/ui/api/button.mdx"]);
  assert.deepEqual(p.ports, []);
  assert.deepEqual(p.proofs, EXPECTED_MANDATORY);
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
  ["tests/site-docs-layout.test.js", "tests/site-docs-layout.mjs"],
  ["tests/ui-docs.test.js", "tests/helpers/ui-docs.mjs"],
  ["tests/browser/docs-shell.spec.js", "tests/browser/docs-other.spec.js"],
  ["tests/page-allow/_frame.json", "tests/page-allow/_frame.mjs"],
  ["tests/page-leak/j3button.json", "tests/page-other/j3button.json"],
];

for (const [file, neighbour] of KIT_ONLY) {
  test(`${file} stays on core, and everything runs with ${neighbour}, in a batch, on v5 and on a tag`, () => {
    const p = run("pull_request", [file], { headRef: "theme5/703-docs-pages" });
    assert.deepEqual(p.ports, []);
    assert.deepEqual(p.proofs, EXPECTED_MANDATORY);
    verifyGate(results(p), "pull_request", "refs/pull/1/merge", "theme5/703-docs-pages");
    for (const [event, paths, extra] of [
      ["pull_request", [file, neighbour], {}],
      ["pull_request", [file], { headRef: "theme5/batch-34" }],
      ["push", [file], { ref: "refs/heads/v5" }],
      ["push", [file], { ref: "refs/tags/v5.0.0" }],
      ["workflow_dispatch", [file], {}],
    ]) assert.deepEqual(run(event, paths, extra).proofs, ALL, `${event} ${JSON.stringify(extra)}`);
  });
}

test("no port, host, Orca, Telegram or Windows suite imports or names a kit-only input", () => {
  // Every module those suites and the installers they start can load. The generator and validate.mjs are not among
  // them: only the Telegram publisher starts those, and its tests replace that command.
  const portJobs = linuxJobs(PORTS).filter(job => !EXPECTED_MANDATORY.includes(job));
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

  const names = /llms-full|\.changeset|packages\/ui\/(?:examples|cli)|ui-(?:cli-metadata|metadata|page-text|skill|contract)|retired-values|verify-clean-install|docs-shell|page-(?:allow|leak)|tests\/(?:site|ui)-/;
  const naming = [...seen].filter(file => names.test(readFileSync(file, "utf8")));
  // The compact export's text links to exports/llms-full.txt; no port suite builds that export.
  assert.deepEqual(naming, ["scripts/lib/exports.mjs"]);
});

test("v5 pushes and batch pull requests run everything, and the gate refuses a narrow one", () => {
  const narrow = results(run("pull_request", ["docs/ci.md"]));
  const batch = run("pull_request", ["docs/ci.md"], { headRef: "theme5/batch-34" });
  assert.deepEqual(batch.proofs, ALL);
  assert.ok(batch.reasons.includes("batch pull request"));
  verifyGate(results(batch), "pull_request", "refs/pull/1/merge", "theme5/batch-34");
  assert.throws(() => verifyGate(narrow, "pull_request", "refs/pull/1/merge", "theme5/batch-34"), /Invalid port selection/);
  const push = run("push", ["docs/ci.md"], { ref: "refs/heads/v5" });
  assert.ok(push.reasons.includes("push to v5"));
  verifyGate(results(push), "push", "refs/heads/v5");
  assert.throws(() => verifyGate(narrow, "push", "refs/heads/v5"), /Invalid port selection/);
  // A documentation generator alone skips the native Windows jobs; a batch may not.
  const generators = results(run("pull_request", ["scripts/lib/generators.mjs"]));
  assert.throws(() => verifyGate(generators, "pull_request", undefined, "theme5/batch-34"), /Invalid native Windows/);
  assert.deepEqual(run("pull_request", ["scripts/lib/generators.mjs"], { headRef: "theme5/batch-34" }).proofs, ALL);
  for (const headRef of ["theme5/batch", "theme5/batch-34-fix", "x/theme5/batch-34", "", undefined]) {
    assert.deepEqual(run("pull_request", ["docs/ci.md"], { headRef }).proofs, EXPECTED_MANDATORY, String(headRef));
    verifyGate(narrow, "pull_request", "refs/pull/1/merge", headRef);
  }

  // The commands read the branch name that GitHub sets for a pull request.
  const env = { ...process.env, GITHUB_EVENT_NAME: "pull_request", GITHUB_REF: "refs/pull/1/merge", GITHUB_HEAD_REF: "theme5/batch-34" };
  for (const name of ["GITHUB_OUTPUT", "GITHUB_STEP_SUMMARY"]) delete env[name];
  const cli = (args, extra) => spawnSync(process.execPath, ["scripts/ci/select.mjs", ...args], { encoding: "utf8", env: { ...env, ...extra } });
  const selected = JSON.parse(cli(["--event", "pull_request", "--base", "HEAD", "--head", "HEAD"], {}).stdout);
  assert.deepEqual(selected.proofs, ALL);
  assert.equal(cli(["--gate"], { NEEDS: JSON.stringify(narrow) }).status, 1);
  assert.equal(cli(["--gate"], { NEEDS: JSON.stringify(results(batch)) }).status, 0);
});

test("documentation generators run every Linux shard and widen to Windows for qualifying changes", () => {
  const generators = ["scripts/generate.mjs", "scripts/lib/exports.mjs", "scripts/lib/generators.mjs"];
  for (const file of generators) {
    const p = run("pull_request", [file, "exports/ui/api/button.mdx"]);
    assert.deepEqual(p.ports, ALL_PORTS, file);
    assert.equal(p.windows, false, file);
    assert.deepEqual(p.proofs, ALL.filter(job => !WINDOWS.includes(job)), file);
    verifyGate(results(p), "pull_request");
    assert.throws(() => verifyGate(results(p), "push", "refs/tags/v5.0.0"));
    assert.throws(() => verifyGate(results(p), "workflow_dispatch"));
    const incomplete = results(p);
    incomplete.select.outputs.proofs = JSON.stringify([...p.proofs, WINDOWS[0]].sort());
    assert.throws(() => verifyGate(incomplete, "pull_request"));
    incomplete.select.outputs.proofs = JSON.stringify(p.proofs.filter(job => job !== "linux-windows-port"));
    assert.throws(() => verifyGate(incomplete, "pull_request"));
  }

  for (const file of ["ports/warp/dist/j3w1.yaml", "scripts/windows/compiler.ps1",
    "scripts/ci/prepare-windows-compiler.ps1", "scripts/lib/new-input.mjs"]) {
    const p = run("pull_request", [generators[0], file]);
    assert.equal(p.windows, true, file);
    assert.deepEqual(p.proofs, ALL, file);
    verifyGate(results(p), "pull_request");
  }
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
  const all = linuxJobs(PORTS).flatMap(job => shardFiles(job, PORTS));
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
  assert.deepEqual(pushGeneric.proofs, EXPECTED_MANDATORY);
  assert.deepEqual(pushGeneric.conditional, ["deploy", "npm", "release", "telegram", "telegram-gate"]);

  const pushTag = run("push", ["package.json"], { ref: "refs/tags/v5.0.0" });
  assert.deepEqual(pushTag.proofs, ALL);
  assert.deepEqual(pushTag.conditional, ["deploy", "npm", "release"]);

  const pushMain = run("push", ["ports/telegram/dist/j3w1.tdesktop-theme"], { ref: "refs/heads/main" });
  assert.deepEqual(pushMain.proofs, [...EXPECTED_MANDATORY, "linux-ports", ...WINDOWS].sort());
  assert.deepEqual(pushMain.conditional, ["telegram", "telegram-gate"]);

  const pushBranch = run("push", ["docs/ci.md"], { ref: "refs/heads/v5" });
  assert.deepEqual(pushBranch.proofs, ALL);
  assert.deepEqual(pushBranch.conditional, []);

  const manual = run("workflow_dispatch", null, { full: true });
  assert.equal(manual.floor, true);
  assert.deepEqual(manual.proofs, ALL);
  assert.deepEqual(manual.conditional, ["npm"]);
  assert.deepEqual(run("workflow_dispatch", null, { ref: "refs/heads/v5" }).conditional, []);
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
    assert.deepEqual(p.proofs, ALL);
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
  assert.match(text, /linux-core/);
  assert.match(summary(run("push", null)), /windows-port/);
  assert.match(text, /dependabot-refresh/);
});
