import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { scratchDirSync } from "./helpers/scratch.mjs";
import { plan } from "../scripts/ci/select.mjs";

const PARITY_WORKFLOW = ".github/workflows/parity.yml";
const PARITY_SCRIPT = "scripts/ci/hosted-parity.mjs";

test("parity.yml is workflow_dispatch-only, pinned to ui-browser's Playwright image, uses deploy-key sparse checkout, and never gates release-gate", () => {
  assert.ok(existsSync(PARITY_WORKFLOW), `${PARITY_WORKFLOW} must exist`);
  const raw = readFileSync(PARITY_WORKFLOW, "utf8");
  const workflow = parseYaml(raw);
  const ciWorkflow = parseYaml(readFileSync(".github/workflows/ci.yml", "utf8"));

  assert.deepEqual(Object.keys(workflow.on), ["workflow_dispatch"]);
  const inputs = workflow.on.workflow_dispatch?.inputs ?? {};
  assert.ok(inputs.components, "components input defined");
  assert.ok(inputs.ref, "ref input defined");
  assert.ok(inputs.scales, "scales input defined");
  assert.ok(inputs.states, "states input defined");

  assert.deepEqual(workflow.permissions, { contents: "read" });
  const job = workflow.jobs["ui-parity"];
  assert.ok(job, "ui-parity job present");
  assert.equal(job["runs-on"], "ubuntu-24.04");
  assert.equal(job.container?.image, ciWorkflow.jobs["ui-browser"].container.image, "must pin exact ui-browser Playwright image");
  assert.equal(job.env?.VISUAL_RUNNER_IMAGE, job.container.image);
  assert.ok(!ciWorkflow.jobs["release-gate"].needs.includes("ui-parity"), "ui-parity must never gate release-gate");

  // No direct shell interpolation of untrusted inputs inside run: blocks.
  for (const step of job.steps) {
    if (typeof step.run === "string") {
      assert.doesNotMatch(step.run, /\$\{\{\s*inputs\./, `step ${step.name ?? step.id} must pass inputs via env, not shell interpolation`);
    }
  }

  // Private reference checkout uses deploy key + sparse checkout, before target-ref install.
  const refCheckoutIdx = job.steps.findIndex(s => s.uses?.startsWith("actions/checkout@") && s.with?.repository === "${{ vars.V138_REFERENCE_REPO }}");
  assert.ok(refCheckoutIdx >= 0, "private reference checkout step present");
  const refCheckout = job.steps[refCheckoutIdx];
  assert.equal(refCheckout.with["ssh-key"], "${{ secrets.V138_REFERENCE_DEPLOY_KEY }}");
  assert.equal(refCheckout.with.path, "reference");
  assert.equal(refCheckout.with["sparse-checkout"], "docs-site-v1.38.html");
  assert.equal(refCheckout.with["persist-credentials"], false);

  const installIdx = job.steps.findIndex(s => s.run === "pnpm install --frozen-lockfile");
  assert.ok(installIdx > refCheckoutIdx, "v1.38 reference must be staged before target-ref pnpm install");
  assert.ok(job.steps.some(s => s.uses?.startsWith("pnpm/action-setup@")));
  assert.equal(job.steps.find(s => s.uses?.startsWith("actions/setup-node@"))?.with?.["package-manager-cache"], false);
  const pwStep = job.steps.find(s => s.uses === "./.github/actions/playwright");
  assert.equal(pwStep?.with?.browsers, "chromium");
  assert.equal(pwStep?.with?.["system-deps"], "false");

  const runStep = job.steps.find(s => s.id === "parity");
  assert.ok(runStep, "parity runner step present");
  assert.equal(runStep.env?.V138_REFERENCE_DEPLOY_KEY, undefined, "deploy key must never enter parity runner env");
  assert.equal(runStep.env?.PARITY_OUT, "${{ runner.temp }}/j3w1-parity-out");
  assert.equal(runStep.env?.PARITY_REF_DIR, "${{ runner.temp }}/j3w1-parity-ref");

  const uploadStep = job.steps.find(s => s.uses?.startsWith("actions/upload-artifact@"));
  assert.ok(uploadStep, "upload-artifact step present");
  assert.match(String(uploadStep.if), /always\(\)/);
  assert.equal(uploadStep.with?.path, "${{ runner.temp }}/j3w1-parity-out/");
  assert.notEqual(uploadStep.with?.path, "${{ runner.temp }}/j3w1-parity-ref/");
});

test("select.mjs selects changes to parity.yml and hosted-parity.mjs without making ui-parity a required gate", () => {
  const registry = JSON.parse(readFileSync("scripts/ci/proofs.json", "utf8"));
  const p = plan({ registry, event: "pull_request", paths: [PARITY_WORKFLOW, PARITY_SCRIPT] });
  assert.equal(p.ports.length, 9);
  assert.ok(!p.proofs.includes("ui-parity"), "ui-parity must not be a required release-gate proof");
});

test("docs/ci.md and AGENTS.md document hosted parity workflow_dispatch, deploy-key config, and gh run download", () => {
  const ciDoc = readFileSync("docs/ci.md", "utf8");
  const agentsDoc = readFileSync("AGENTS.md", "utf8");
  for (const [label, text] of [["docs/ci.md", ciDoc], ["AGENTS.md", agentsDoc]]) {
    assert.ok(text.includes(".github/workflows/parity.yml") || text.includes("parity.yml"), `${label} names parity.yml`);
    assert.ok(text.includes("gh run download"), `${label} documents gh run download`);
  }
  assert.ok(ciDoc.includes("V138_REFERENCE_REPO"), "docs/ci.md documents V138_REFERENCE_REPO");
  assert.ok(ciDoc.includes("V138_REFERENCE_DEPLOY_KEY"), "docs/ci.md documents V138_REFERENCE_DEPLOY_KEY");
});

test("hosted-parity.mjs enforces SHA-256 + symlink staging, strips secrets from child envs, classifies not-comparable, and propagates allowance failures (a1.1-a1.4)", async t => {
  assert.ok(existsSync(PARITY_SCRIPT), `${PARITY_SCRIPT} must exist`);
  const mod = await import(`../${PARITY_SCRIPT}`);

  // Component parsing and changed-component inference.
  assert.deepEqual(mod.parseComponents("j3radiogroup, j3button j3radiogroup"), ["j3radiogroup", "j3button"]);
  assert.throws(() => mod.parseComponents("../escape"), /kebab-case/);
  assert.throws(() => mod.parseComponents("j3nonexistent-component"), /no parity description/i);
  assert.deepEqual(
    mod.resolveChangedComponents([
      "packages/ui/tests/parity/j3radiogroup.mjs",
      "packages/ui/src/components/J3Button.vue",
      "packages/ui/src/styles/components/j3checkbox.css",
      "docs/ci.md",
    ]),
    ["j3button", "j3checkbox", "j3radiogroup"],
  );

  // Scales and states validation.
  assert.deepEqual(mod.parseScales("0.8, 1, 2"), ["0.8", "1", "2"]);
  assert.deepEqual(mod.parseScales("0.8,1,1.15,1.3,2"), ["0.8", "1", "1.15", "1.3", "2"]);
  assert.throws(() => mod.parseScales("3"), /scale/i);
  assert.deepEqual(mod.parseStates(""), null);
  assert.deepEqual(mod.parseStates("rest, error"), ["rest", "error"]);
  assert.throws(() => mod.parseStates("rest;rm -rf /"), /state/i);

  // Directory isolation: refDir and outDir must be outside repo and disjoint.
  const tmp = scratchDirSync(t, "hosted-parity-");
  const outDir = path.join(tmp, "out");
  const refDir = path.join(tmp, "ref");
  mod.assertSafeDirs({ repoDir: process.cwd(), outDir, refDir });
  assert.throws(() => mod.assertSafeDirs({ repoDir: process.cwd(), outDir, refDir: path.join(outDir, "ref") }), /disjoint|inside/i);
  assert.throws(() => mod.assertSafeDirs({ repoDir: process.cwd(), outDir: path.join(process.cwd(), "tmp-out"), refDir }), /repository/i);

  // Staging SHA-256 verification and symlink / O_EXCL refusal (a1.2).
  const srcDir = path.join(tmp, "src");
  mkdirSync(srcDir, { recursive: true });
  const payload = Buffer.from("<!doctype html><title>fixture</title>\n");
  const payloadSha = createHash("sha256").update(payload).digest("hex");
  const srcFile = path.join(srcDir, "docs-site-v1.38.html");
  writeFileSync(srcFile, payload);

  assert.throws(
    () => mod.stageReference({ sourceFile: srcFile, refDir, outDir, expectedSha256: "0".repeat(64) }),
    /SHA-256/i,
  );
  assert.equal(existsSync(path.join(refDir, "docs-site-v1.38.html")), false, "mismatched bytes must never be written");

  // Pre-existing symlink at destination must be refused (O_EXCL | O_NOFOLLOW, a1.2).
  const evilRefDir = path.join(tmp, "evil-ref");
  mkdirSync(evilRefDir, { recursive: true });
  mkdirSync(outDir, { recursive: true });
  symlinkSync(path.join(outDir, "leaked.html"), path.join(evilRefDir, "docs-site-v1.38.html"));
  assert.throws(
    () => mod.stageReference({ sourceFile: srcFile, refDir: evilRefDir, outDir, expectedSha256: payloadSha }),
    /EEXIST|ELOOP/,
  );
  assert.equal(existsSync(path.join(outDir, "leaked.html")), false, "must not write through symlink into outDir");

  // Valid staging succeeds cleanly.
  const staged = mod.stageReference({ sourceFile: srcFile, refDir, outDir, expectedSha256: payloadSha });
  assert.equal(staged, path.join(refDir, "docs-site-v1.38.html"));
  assert.deepEqual(readFileSync(staged), payload);

  // a1.3: not-comparable captures carry pass: false in real parity.mjs output and must classify as notComparable, not failed.
  const counts = mod.summarizeCaptures({
    captures: [
      { status: "pass", pass: true },
      { status: "raster-only", pass: true },
      { status: "not comparable (crop exceeds viewport)", pass: false },
      { status: "FAIL", pass: false },
    ],
  });
  assert.deepEqual(counts, { total: 4, passed: 1, rasterOnly: 1, failed: 1, notComparable: 1, other: 0 });

  // a1.4: allowances evaluation distinguishes intentional OPEN triggers from closed-trigger missing SHA or other failures.
  const openOnly = mod.evaluateAllowancesReport(1, {
    schemaErrors: [],
    commentOnlyErrors: [],
    evidenceErrors: [],
    openTriggers: [{ issue: 337, state: "OPEN" }],
    problems: ["Temporary allowance j3button-b2 (A18) waits on issue #337 (OPEN) (144 pins also missing v138Sha256 pending #337)"],
  });
  assert.equal(openOnly.ok, true);
  assert.equal(openOnly.openTriggers, 1);

  const closedMissingSha = mod.evaluateAllowancesReport(1, {
    schemaErrors: [],
    commentOnlyErrors: [],
    evidenceErrors: [],
    openTriggers: [],
    problems: ["Allowance j3button-b2 (A18) still has 144 pins missing v138Sha256 even though trigger issue #337 is CLOSED"],
  });
  assert.equal(closedMissingSha.ok, false, "closed trigger missing v138Sha256 must fail hosted parity");
  assert.equal(closedMissingSha.nonOpenProblems, 1);

  const silentNonZero = mod.evaluateAllowancesReport(1, {
    schemaErrors: [],
    commentOnlyErrors: [],
    evidenceErrors: [],
    openTriggers: [],
    problems: [],
  });
  assert.equal(silentNonZero.ok, false, "non-zero allowances exit with empty problems must fail");

  // a1.1 + a1.2 + serial execution in runHostedParity:
  const runTmp = scratchDirSync(t, "hosted-parity-run-");
  const runOut = path.join(runTmp, "out");
  const runRef = path.join(runTmp, "ref");
  const refFile = mod.stageReference({ sourceFile: srcFile, refDir: runRef, outDir: runOut, expectedSha256: payloadSha });
  const summaryPath = path.join(runTmp, "step-summary.md");
  const order = [];
  const seenEnvs = [];
  const execStub = (cmd, args, opts) => {
    const script = path.basename(args[0]);
    seenEnvs.push({ script, env: opts?.env ?? {} });
    if (script === "parity.mjs") {
      const comp = args[args.indexOf("--component") + 1];
      const compOut = args[args.indexOf("--out") + 1];
      order.push(comp);
      mkdirSync(compOut, { recursive: true });
      const fail = comp === "j3radiogroup";
      writeFileSync(path.join(compOut, "summary.json"), JSON.stringify({
        component: comp,
        pass: !fail,
        captures: fail
          ? [{ status: "pass", pass: true }, { status: "not comparable (crop exceeds viewport)", pass: false }, { status: "FAIL", pass: false }]
          : [{ status: "pass", pass: true }, { status: "raster-only", pass: true }],
      }));
      return { status: fail ? 1 : 0, stdout: "", stderr: "" };
    }
    if (script === "parity-allowances.mjs") {
      assert.ok(args.includes("--no-write"), "allowance check must pass --no-write so checkout stays clean");
      assert.ok(args.includes("--json"), "allowance check must pass --json");
      return { status: 0, stdout: JSON.stringify({ pass: true, entries: [], schemaErrors: [], commentOnlyErrors: [], evidenceErrors: [], openTriggers: [], problems: [] }), stderr: "" };
    }
    throw new Error(`unexpected spawn ${cmd} ${args.join(" ")}`);
  };

  const result = await mod.runHostedParity({
    repoDir: process.cwd(),
    outDir: runOut,
    refDir: runRef,
    referenceFile: refFile,
    expectedSha256: payloadSha,
    components: ["j3radiogroup", "j3button"],
    scales: ["0.8", "1", "2"],
    states: null,
    stepSummaryPath: summaryPath,
    env: {
      PATH: process.env.PATH,
      V138_REFERENCE_DEPLOY_KEY: "should-never-inherit",
      V138_REFERENCE_TOKEN: "should-never-inherit-either",
      GH_TOKEN: "gh-read-token",
    },
    spawnSyncImpl: execStub,
  });

  assert.deepEqual(order, ["j3radiogroup", "j3button"], "components run serially in order and continue after failure");
  for (const seen of seenEnvs) {
    assert.equal(seen.env.V138_REFERENCE_DEPLOY_KEY, undefined, `${seen.script} must not inherit V138_REFERENCE_DEPLOY_KEY`);
    assert.equal(seen.env.V138_REFERENCE_TOKEN, undefined, `${seen.script} must not inherit V138_REFERENCE_TOKEN`);
  }
  assert.equal(seenEnvs.find(s => s.script === "parity.mjs").env.GH_TOKEN, undefined, "parity.mjs does not need GH_TOKEN");
  assert.equal(seenEnvs.find(s => s.script === "parity-allowances.mjs").env.GH_TOKEN, "gh-read-token", "parity-allowances.mjs receives GH_TOKEN");
  assert.equal(result.ok, false);
  assert.equal(result.exitCode, 1);
  const report = JSON.parse(readFileSync(path.join(runOut, "parity-report.json"), "utf8"));
  assert.equal(report.components[0].counts.notComparable, 1);
  assert.equal(report.components[0].counts.failed, 1);
  assert.equal(report.components[1].counts.rasterOnly, 1);
  assert.match(readFileSync(summaryPath, "utf8"), /j3radiogroup/);

  // a1.2: symlink planted inside outDir before upload is refused.
  symlinkSync(refFile, path.join(runOut, "sneaky-link"));
  assert.throws(() => mod.assertNoSymlinks(runOut), /symbolic link/i);
});
