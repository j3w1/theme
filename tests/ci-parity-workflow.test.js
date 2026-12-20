import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { scratchDirSync } from "./helpers/scratch.mjs";
import { plan } from "../scripts/ci/select.mjs";

const PARITY_WORKFLOW = ".github/workflows/parity.yml";
const PARITY_SCRIPT = "scripts/ci/hosted-parity.mjs";
const REFERENCE_SHA256 = "84219155f71cec216df92aa094a9cbcc12388e34c9db8add71e6c23786dbdb10";

test("parity.yml is workflow_dispatch-only, pinned to ui-browser's Playwright image, read-only, and never gates release-gate", () => {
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

  // Dependency setup matches ci.yml trust boundary.
  assert.ok(job.steps.some(s => s.uses?.startsWith("pnpm/action-setup@")));
  assert.equal(job.steps.find(s => s.uses?.startsWith("actions/setup-node@"))?.with?.["package-manager-cache"], false);
  assert.ok(job.steps.some(s => s.run === "pnpm install --frozen-lockfile"));
  const pwStep = job.steps.find(s => s.uses === "./.github/actions/playwright");
  assert.equal(pwStep?.with?.browsers, "chromium");
  assert.equal(pwStep?.with?.["system-deps"], "false");

  const runStep = job.steps.find(s => s.id === "parity");
  assert.ok(runStep, "parity runner step present");
  assert.equal(runStep.env?.V138_REFERENCE_URL, "${{ vars.V138_REFERENCE_URL }}");
  assert.equal(runStep.env?.V138_REFERENCE_TOKEN, "${{ secrets.V138_REFERENCE_TOKEN }}");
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

test("docs/ci.md and AGENTS.md document hosted parity workflow_dispatch and gh run download", () => {
  const ciDoc = readFileSync("docs/ci.md", "utf8");
  const agentsDoc = readFileSync("AGENTS.md", "utf8");
  for (const [label, text] of [["docs/ci.md", ciDoc], ["AGENTS.md", agentsDoc]]) {
    assert.ok(text.includes(".github/workflows/parity.yml") || text.includes("parity.yml"), `${label} names parity.yml`);
    assert.ok(text.includes("gh run download"), `${label} documents gh run download`);
    assert.ok(text.includes("V138_REFERENCE_URL") || label === "AGENTS.md", `${label} documents V138_REFERENCE_URL`);
  }
});

test("hosted-parity.mjs validates inputs, enforces secret/HTTPS/redirect/SHA-256 guards, and runs components serially", async t => {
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

  // Secret/URL/redirect/SHA-256 guards.
  await assert.rejects(
    () => mod.fetchReference({ url: "", token: "tok", refDir, expectedSha256: REFERENCE_SHA256 }),
    /V138_REFERENCE_URL/,
  );
  await assert.rejects(
    () => mod.fetchReference({ url: "https://example.invalid/v138.html", token: "", refDir, expectedSha256: REFERENCE_SHA256 }),
    /V138_REFERENCE_TOKEN/,
  );
  await assert.rejects(
    () => mod.fetchReference({ url: "http://example.invalid/v138.html", token: "secret-should-not-leak", refDir, expectedSha256: REFERENCE_SHA256 }),
    err => /https:/i.test(err.message) && !err.message.includes("secret-should-not-leak"),
  );

  // Cross-origin redirect strips Authorization; SHA mismatch writes nothing; SHA match writes file.
  const payload = Buffer.from("<!doctype html><title>fixture</title>\n");
  const payloadSha = createHash("sha256").update(payload).digest("hex");
  const seenHeaders = [];
  const mockFetch = async (url, init) => {
    seenHeaders.push({ url, auth: init?.headers?.Authorization ?? null });
    if (url === "https://api.github.com/repos/org/priv/releases/assets/1") {
      return { status: 302, ok: false, headers: new Headers({ location: "https://objects.githubusercontent.com/signed" }) };
    }
    if (url === "https://objects.githubusercontent.com/signed") {
      return { status: 200, ok: true, arrayBuffer: async () => payload.buffer.slice(payload.byteOffset, payload.byteOffset + payload.byteLength) };
    }
    throw new Error(`unexpected url ${url}`);
  };
  await assert.rejects(
    () => mod.fetchReference({
      url: "https://api.github.com/repos/org/priv/releases/assets/1",
      token: "ghp_secret_value",
      refDir,
      expectedSha256: "0".repeat(64),
      fetchImpl: mockFetch,
    }),
    err => /SHA-256/i.test(err.message) && !err.message.includes("ghp_secret_value"),
  );
  assert.equal(existsSync(path.join(refDir, "docs-site-v1.38.html")), false, "mismatched bytes must never be written");
  assert.equal(seenHeaders[0].auth, "Bearer ghp_secret_value");
  assert.equal(seenHeaders[1].auth, null, "cross-origin redirect must strip Authorization header");

  const written = await mod.fetchReference({
    url: "https://api.github.com/repos/org/priv/releases/assets/1",
    token: "ghp_secret_value",
    refDir,
    expectedSha256: payloadSha,
    fetchImpl: mockFetch,
  });
  assert.equal(written, path.join(refDir, "docs-site-v1.38.html"));
  assert.deepEqual(readFileSync(written), payload);

  // Serial execution, artifact generation, allowance report capture, and non-zero exit on parity failure.
  const runTmp = scratchDirSync(t, "hosted-parity-run-");
  const runOut = path.join(runTmp, "out");
  const runRef = path.join(runTmp, "ref");
  mkdirSync(runRef, { recursive: true });
  const refFile = path.join(runRef, "docs-site-v1.38.html");
  writeFileSync(refFile, payload);
  const summaryPath = path.join(runTmp, "step-summary.md");
  const order = [];
  const execStub = (cmd, args) => {
    const script = path.basename(args[0]);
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
          ? [{ status: "pass" }, { status: "FAIL" }]
          : [{ status: "pass" }, { status: "raster-only" }],
      }));
      return { status: fail ? 1 : 0, stdout: "", stderr: "" };
    }
    if (script === "parity-allowances.mjs") {
      assert.ok(args.includes("--no-write"), "allowance check must pass --no-write so checkout stays clean");
      assert.ok(args.includes("--json"), "allowance check must pass --json");
      return { status: 0, stdout: JSON.stringify({ pass: true, entries: [], schemaErrors: [], commentOnlyErrors: [], evidenceErrors: [], openTriggers: [] }), stderr: "" };
    }
    throw new Error(`unexpected spawn ${cmd} ${args.join(" ")}`);
  };

  const result = await mod.runHostedParity({
    repoDir: process.cwd(),
    outDir: runOut,
    refDir: runRef,
    referenceFile: refFile,
    components: ["j3radiogroup", "j3button"],
    scales: ["0.8", "1", "2"],
    states: null,
    stepSummaryPath: summaryPath,
    spawnSyncImpl: execStub,
  });

  assert.deepEqual(order, ["j3radiogroup", "j3button"], "components run serially in order and continue after failure");
  assert.equal(result.ok, false);
  assert.equal(result.exitCode, 1);
  assert.equal(existsSync(path.join(runOut, "docs-site-v1.38.html")), false, "reference HTML must never enter artifact dir");
  const report = JSON.parse(readFileSync(path.join(runOut, "parity-report.json"), "utf8"));
  assert.equal(report.components.length, 2);
  assert.equal(report.components[0].counts.failed, 1);
  assert.equal(report.components[1].counts.rasterOnly, 1);
  assert.ok(existsSync(path.join(runOut, "allowances.json")), "allowance report saved in artifact dir");
  assert.match(readFileSync(summaryPath, "utf8"), /j3radiogroup/);
});
