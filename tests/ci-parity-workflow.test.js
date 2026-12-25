import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { scratchDirSync } from "./helpers/scratch.mjs";
import { plan } from "../scripts/ci/select.mjs";

const PARITY_WORKFLOW = ".github/workflows/parity.yml";
const PARITY_SCRIPT = "scripts/ci/hosted-parity.mjs";
const TINY_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

test("parity.yml is workflow_dispatch-only, pinned to ui-browser's Playwright image, uses deploy-key sparse checkout, stages upload dir, and never gates release-gate", () => {
  assert.ok(existsSync(PARITY_WORKFLOW), `${PARITY_WORKFLOW} must exist`);
  const raw = readFileSync(PARITY_WORKFLOW, "utf8");
  const workflow = parseYaml(raw);
  const ciWorkflow = parseYaml(readFileSync(".github/workflows/ci.yml", "utf8"));

  assert.deepEqual(Object.keys(workflow.on), ["workflow_dispatch"]);
  const inputs = workflow.on.workflow_dispatch?.inputs ?? {};
  assert.deepEqual(Object.keys(inputs).sort(), ["components", "pages", "ref", "scales"]);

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
  assert.ok(
    job.steps.some(s => typeof s.run === "string" && s.run.includes("fonts-noto-cjk") && s.run.includes("fc-cache")),
    "ui-parity must install fonts-noto-cjk so v1.38's local() J3 CJK face resolves in the Playwright container",
  );

  const runStep = job.steps.find(s => s.id === "parity");
  assert.ok(runStep, "parity runner step present");
  assert.equal(runStep.env?.V138_REFERENCE_DEPLOY_KEY, undefined, "deploy key must never enter parity runner env");
  assert.equal(runStep.env?.PARITY_OUT, "${{ runner.temp }}/j3w1-parity-out");
  assert.equal(runStep.env?.PARITY_UPLOAD_DIR, "${{ runner.temp }}/j3w1-parity-upload");
  assert.equal(runStep.env?.PARITY_REF_DIR, "${{ runner.temp }}/j3w1-parity-ref");

  const uploadStep = job.steps.find(s => s.uses?.startsWith("actions/upload-artifact@"));
  assert.ok(uploadStep, "upload-artifact step present");
  assert.match(String(uploadStep.if), /always\(\)/);
  assert.equal(uploadStep.with?.path, "${{ runner.temp }}/j3w1-parity-upload/");
  assert.notEqual(uploadStep.with?.path, "${{ runner.temp }}/j3w1-parity-ref/");
  assert.notEqual(uploadStep.with?.path, "${{ runner.temp }}/j3w1-parity-out/");
});

test("parity.yml builds the docs site only for a page compare, and hosted-parity.mjs runs each named page once", async t => {
  const { steps } = parseYaml(readFileSync(PARITY_WORKFLOW, "utf8")).jobs["ui-parity"];
  const build = steps.findIndex(s => s.run === "pnpm run site:build");
  assert.equal(steps[build]?.if, "inputs.pages != ''");
  assert.ok(build > steps.findIndex(s => s.run === "pnpm --filter @j3w1/ui build"));
  assert.ok(build < steps.findIndex(s => s.id === "parity"));
  assert.equal(steps.find(s => s.id === "parity").env.PARITY_PAGES, "${{ inputs.pages }}");

  const mod = await import("../scripts/ci/hosted-parity.mjs");
  assert.deepEqual(mod.parsePages(" introduction, j3badge introduction "), ["introduction", "j3badge"]);
  assert.deepEqual(mod.parsePages(""), []);
  for (const empty of [" ", ", ,"]) assert.throws(() => mod.parsePages(empty), /names no page/);
  for (const bad of ["../x", "--json", "/introduction/", "J3Badge"]) assert.throws(() => mod.parsePages(bad), /not kebab-case/);

  const tmp = scratchDirSync(t, "hosted-pages-");
  const repoDir = path.join(tmp, "repo");
  const dirs = { repoDir, outDir: path.join(tmp, "out"), uploadDir: path.join(tmp, "upload"), refDir: path.join(tmp, "ref") };
  mkdirSync(path.join(repoDir, "scripts/tooling"), { recursive: true });
  mkdirSync(path.join(repoDir, mod.PAGE_ALLOW_DIR), { recursive: true });
  writeFileSync(path.join(repoDir, "scripts/tooling/page-check.mjs"), "");
  writeFileSync(path.join(repoDir, mod.PAGE_ALLOW_DIR, "j3badge.json"), "[]");
  mkdirSync(path.join(repoDir, mod.PAGE_LEAK_DIR), { recursive: true });
  const leakFile = path.join(repoDir, mod.PAGE_LEAK_DIR, "j3badge.json");
  writeFileSync(leakFile, JSON.stringify({ state: "ok", selector: "#example .badge" }));
  const source = path.join(tmp, "source.html");
  writeFileSync(source, "<!doctype html><html></html>");
  const expectedSha256 = createHash("sha256").update(readFileSync(source)).digest("hex");
  const referenceFile = mod.stageReference({ ...dirs, sourceFile: source, expectedSha256 });

  const calls = [];
  const run = (outcomes) => mod.runHostedPages({
    ...dirs, referenceFile, expectedSha256, pages: Object.keys(outcomes),
    stepSummaryPath: path.join(tmp, "summary.md"), githubOutputPath: path.join(tmp, "output.txt"),
    env: { PATH: process.env.PATH, PARITY_PAGES: "x", V138_REFERENCE_DEPLOY_KEY: "x", GH_TOKEN: "x" },
    spawnSyncImpl: (cmd, args, opts) => {
      const value = flag => args[args.indexOf(flag) + 1];
      const page = value("--route");
      const specimen = args.includes("--state") ? [value("--state"), value("--selector")] : null;
      calls.push({ page, mode: value("--mode"), allow: args.includes("--allow"), frame: args.includes("--frame") ? value("--frame") : null, specimen, env: opts.env });
      const { status, summary } = outcomes[page];
      const capture = path.join(value("--out"), "page/w1440-dpr1-s1");
      mkdirSync(capture, { recursive: true });
      for (const name of ["v138.png", "site.png", "diff.png"]) writeFileSync(path.join(capture, name), TINY_PNG);
      if (summary) writeFileSync(path.join(value("--out"), "summary.json"), JSON.stringify(summary));
      return { status };
    },
  });

  const result = run({
    introduction: { status: 0, summary: { ok: true, captures: [{ pass: true }], leakCheck: null } },
    j3badge: { status: 1, summary: { ok: false, captures: [{ pass: true }, { pass: false }], leakCheck: { ok: true, gateEligible: true } } },
    j3unknown: { status: 2, summary: null },
  });
  assert.deepEqual(calls.map(({ page, mode, allow }) => [page, mode, allow]), [
    ["introduction", "both", false], ["j3badge", "both", true], ["j3unknown", "both", false],
  ]);
  assert.deepEqual(calls.map(({ specimen }) => specimen), [null, ["ok", "#example .badge"], null]);
  for (const { env } of calls) assert.deepEqual(Object.keys(env), ["PATH"]);
  assert.equal(result.exitCode, 1);
  assert.deepEqual(result.report.pages.map(({ page, pass, counts, leak }) => [page, pass, counts.passed, counts.total, leak]), [
    ["introduction", true, 1, 1, "not run"], ["j3badge", false, 1, 2, "pass"], ["j3unknown", false, 0, 0, "not run"],
  ]);
  assert.ok(result.uploadedFiles.includes("j3badge/page/w1440-dpr1-s1/diff.png"));
  assert.equal(readFileSync(path.join(tmp, "output.txt"), "utf8"), "has_artifacts=true\n");
  assert.ok(!result.uploadedFiles.some(file => /v138\.png|site\.png/.test(file)));

  // The frame file, once it exists, goes to every page.
  assert.ok(calls.every(({ frame }) => frame === null));
  const frameFile = path.join(repoDir, mod.PAGE_FRAME_FILE);
  writeFileSync(frameFile, "[]");
  calls.length = 0;
  dirs.outDir = path.join(tmp, "out-frame");
  dirs.uploadDir = path.join(tmp, "upload-frame");
  run({ introduction: { status: 0, summary: null }, j3badge: { status: 0, summary: null } });
  assert.deepEqual(calls.map(({ frame }) => frame), [frameFile, frameFile]);

  // Exit 0 alone is never a pass.
  const captures = [{ pass: true }];
  const cases = {
    good: [{ ok: true, captures, leakCheck: { ok: true, gateEligible: true } }, true, "pass"],
    outside: [{ ok: true, captures, leakCheck: { ok: true, gateEligible: false } }, false, "not eligible"],
    leaking: [{ ok: true, captures, leakCheck: { ok: false, gateEligible: true } }, false, "FAIL"],
    differs: [{ ok: false, captures, leakCheck: null }, false, "not run"],
    unseen: [{ ok: true, captures: [], leakCheck: null }, false, "not run"],
    silent: [null, false, "not run"],
  };
  for (const [page, [summary, pass, leak]] of Object.entries(cases)) {
    dirs.outDir = path.join(tmp, `out-${page}`);
    dirs.uploadDir = path.join(tmp, `upload-${page}`);
    const { exitCode, report } = run({ [page]: { status: 0, summary } });
    assert.deepEqual([exitCode, report.pages[0].pass, report.pages[0].leak], [pass ? 0 : 1, pass, leak], page);
  }

  for (const bad of [{ state: "ok" }, { state: "ok", selector: " " }, { state: "ok", selector: "#x", note: "x" }]) {
    writeFileSync(leakFile, JSON.stringify(bad));
    dirs.outDir = path.join(tmp, "out-specimen");
    assert.throws(() => run({ j3badge: { status: 0, summary: null } }), /exactly a state and a selector/);
  }

  const both = spawnSync(process.execPath, [PARITY_SCRIPT], {
    encoding: "utf8",
    env: {
      PATH: process.env.PATH, PARITY_PAGES: "introduction", PARITY_COMPONENTS: "j3button",
      PARITY_OUT: dirs.outDir, PARITY_UPLOAD_DIR: dirs.uploadDir, PARITY_REF_DIR: dirs.refDir,
    },
  });
  assert.equal(both.status, 1);
  assert.match(both.stderr, /either inputs\.pages or inputs\.components, not both/);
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

test("hosted-parity.mjs resolves shared fixtures, strips GITHUB_OUTPUT/secrets, and allowlists staged upload artifacts (a1.1-a2.2)", async t => {
  assert.ok(existsSync(PARITY_SCRIPT), `${PARITY_SCRIPT} must exist`);
  const mod = await import(`../${PARITY_SCRIPT}`);

  // Component parsing and shared-fixture resolution (a2.1).
  assert.deepEqual(mod.parseComponents("j3radiogroup, j3button j3radiogroup"), ["j3radiogroup", "j3button"]);
  assert.throws(() => mod.parseComponents("../escape"), /kebab-case/);
  assert.throws(() => mod.parseComponents("j3nonexistent-component"), /no parity description/i);

  const labelComponents = mod.resolveChangedComponents(["packages/ui/tests/browser/parity-labels.ts"]);
  assert.ok(labelComponents.includes("j3avatar"), "parity-labels.ts maps to j3avatar");
  assert.ok(labelComponents.includes("j3badge"), "parity-labels.ts maps to j3badge");
  assert.ok(labelComponents.includes("j3chip"), "parity-labels.ts maps to j3chip");
  const actionComponents = mod.resolveChangedComponents(["packages/ui/tests/browser/parity-actions.ts"]);
  assert.deepEqual(actionComponents, ["j3buttongroup", "j3togglebutton"]);
  assert.deepEqual(
    mod.resolveChangedComponents([
      "packages/ui/tests/parity/j3radiogroup.mjs",
      "packages/ui/src/components/J3Button.vue",
      "packages/ui/src/styles/components/j3checkbox.css",
      "docs/ci.md",
    ]),
    ["j3button", "j3checkbox", "j3radiogroup"],
  );

  // Scales validation.
  assert.deepEqual(mod.parseScales("0.8, 1, 2"), ["0.8", "1", "2"]);
  assert.deepEqual(mod.parseScales("0.8,1,1.15,1.3,2"), ["0.8", "1", "1.15", "1.3", "2"]);
  assert.throws(() => mod.parseScales("3"), /scale/i);

  // Directory isolation: refDir, outDir, and uploadDir must be outside repo and pairwise disjoint.
  const tmp = scratchDirSync(t, "hosted-parity-");
  const outDir = path.join(tmp, "out");
  const uploadDir = path.join(tmp, "upload");
  const refDir = path.join(tmp, "ref");
  mod.assertSafeDirs({ repoDir: process.cwd(), outDir, refDir, uploadDir });
  assert.throws(() => mod.assertSafeDirs({ repoDir: process.cwd(), outDir, refDir: path.join(outDir, "ref"), uploadDir }), /disjoint/i);
  assert.throws(() => mod.assertSafeDirs({ repoDir: process.cwd(), outDir, refDir, uploadDir: path.join(outDir, "up") }), /disjoint/i);
  assert.throws(() => mod.assertSafeDirs({ repoDir: process.cwd(), outDir: path.join(process.cwd(), "tmp-out"), refDir, uploadDir }), /repository/i);

  // Staging SHA-256 verification and symlink / O_EXCL refusal (a1.2).
  const srcDir = path.join(tmp, "src");
  mkdirSync(srcDir, { recursive: true });
  const payload = Buffer.from("<!doctype html><title>fixture</title>\n");
  const payloadSha = createHash("sha256").update(payload).digest("hex");
  const srcFile = path.join(srcDir, "docs-site-v1.38.html");
  writeFileSync(srcFile, payload);

  assert.throws(
    () => mod.stageReference({ sourceFile: srcFile, refDir, outDir, uploadDir, expectedSha256: "0".repeat(64) }),
    /SHA-256/i,
  );
  assert.equal(existsSync(path.join(refDir, "docs-site-v1.38.html")), false, "mismatched bytes must never be written");

  const evilRefDir = path.join(tmp, "evil-ref");
  mkdirSync(evilRefDir, { recursive: true });
  mkdirSync(outDir, { recursive: true });
  symlinkSync(path.join(outDir, "leaked.html"), path.join(evilRefDir, "docs-site-v1.38.html"));
  assert.throws(
    () => mod.stageReference({ sourceFile: srcFile, refDir: evilRefDir, outDir, uploadDir, expectedSha256: payloadSha }),
    /EEXIST|ELOOP/,
  );
  assert.equal(existsSync(path.join(outDir, "leaked.html")), false, "must not write through symlink into outDir");

  const staged = mod.stageReference({ sourceFile: srcFile, refDir, outDir, uploadDir, expectedSha256: payloadSha });
  assert.equal(staged, path.join(refDir, "docs-site-v1.38.html"));
  assert.deepEqual(readFileSync(staged), payload);

  // a1.3: not-comparable captures carry pass: false in real parity.mjs output and must classify as notComparable.
  assert.deepEqual(
    mod.summarizeCaptures({
      captures: [
        { status: "pass", pass: true },
        { status: "raster-only", pass: true },
        { status: "not comparable (crop exceeds viewport)", pass: false },
        { status: "FAIL", pass: false },
      ],
    }),
    { total: 4, passed: 1, rasterOnly: 1, failed: 1, notComparable: 1, other: 0 },
  );

  // a1.4: allowances evaluation distinguishes intentional OPEN triggers from closed-trigger missing SHA or silent exit 1.
  assert.equal(
    mod.evaluateAllowancesReport(1, {
      schemaErrors: [],
      commentOnlyErrors: [],
      evidenceErrors: [],
      openTriggers: [{ issue: 337, state: "OPEN" }],
      problems: ["Temporary allowance j3button-b2 (A18) waits on issue #337 (OPEN) (144 pins also missing v138Sha256 pending #337)"],
    }).ok,
    true,
  );
  assert.equal(
    mod.evaluateAllowancesReport(1, {
      schemaErrors: [],
      commentOnlyErrors: [],
      evidenceErrors: [],
      openTriggers: [],
      problems: ["Allowance j3button-b2 (A18) still has 144 pins missing v138Sha256 even though trigger issue #337 is CLOSED"],
    }).ok,
    false,
  );
  assert.equal(
    mod.evaluateAllowancesReport(1, { schemaErrors: [], commentOnlyErrors: [], evidenceErrors: [], openTriggers: [], problems: [] }).ok,
    false,
  );

  // a1.1 + a2.2: child env strips secrets, PARITY_*, and GITHUB_OUTPUT/ENV/PATH/STATE/STEP_SUMMARY;
  // upload staging copies ONLY allowlisted summary/diff/allowance files (never v138.png, kit.png, or HTML).
  const runTmp = scratchDirSync(t, "hosted-parity-run-");
  const runOut = path.join(runTmp, "out");
  const runUpload = path.join(runTmp, "upload");
  const runRef = path.join(runTmp, "ref");
  const refFile = mod.stageReference({ sourceFile: srcFile, refDir: runRef, outDir: runOut, uploadDir: runUpload, expectedSha256: payloadSha });
  const summaryPath = path.join(runTmp, "step-summary.md");
  const outputPath = path.join(runTmp, "github-output.txt");
  const order = [];
  const seenEnvs = [];
  const execStub = (cmd, args, opts) => {
    const script = path.basename(args[0]);
    seenEnvs.push({ script, env: opts?.env ?? {} });
    if (script === "parity.mjs") {
      const comp = args[args.indexOf("--component") + 1];
      const compOut = args[args.indexOf("--out") + 1];
      order.push(comp);
      const capDir = path.join(compOut, "error", "w1440-dpr1-s1");
      mkdirSync(capDir, { recursive: true });
      const fail = comp === "j3radiogroup";
      writeFileSync(path.join(compOut, "summary.json"), JSON.stringify({
        component: comp,
        pass: !fail,
        captures: fail
          ? [{ status: "pass", pass: true }, { status: "not comparable (crop exceeds viewport)", pass: false }, { status: "FAIL", pass: false }]
          : [{ status: "pass", pass: true }, { status: "raster-only", pass: true }],
      }));
      writeFileSync(path.join(compOut, "summary.md"), `# ${comp}\n`);
      writeFileSync(path.join(capDir, "values.json"), JSON.stringify({ state: "error", values: { root: { color: "rgb(240, 113, 120)" } } }));
      writeFileSync(path.join(capDir, "diff.png"), TINY_PNG);
      writeFileSync(path.join(capDir, "v138.png"), TINY_PNG);
      writeFileSync(path.join(capDir, "kit.png"), TINY_PNG);
      writeFileSync(path.join(compOut, "stray-copy.html"), payload);
      return { status: fail ? 1 : 0, stdout: "", stderr: "" };
    }
    if (script === "parity-allowances.mjs") {
      assert.ok(args.includes("--no-write"));
      assert.ok(args.includes("--json"));
      return { status: 0, stdout: JSON.stringify({ pass: true, entries: [], schemaErrors: [], commentOnlyErrors: [], evidenceErrors: [], openTriggers: [], problems: [] }), stderr: "" };
    }
    throw new Error(`unexpected spawn ${cmd} ${args.join(" ")}`);
  };

  const result = await mod.runHostedParity({
    repoDir: process.cwd(),
    outDir: runOut,
    uploadDir: runUpload,
    refDir: runRef,
    referenceFile: refFile,
    expectedSha256: payloadSha,
    components: ["j3radiogroup", "j3button"],
    scales: ["0.8", "1", "2"],
    stepSummaryPath: summaryPath,
    githubOutputPath: outputPath,
    env: {
      PATH: process.env.PATH,
      V138_REFERENCE_DEPLOY_KEY: "should-never-inherit",
      PARITY_UPLOAD_DIR: runUpload,
      GITHUB_OUTPUT: outputPath,
      GITHUB_ENV: "/tmp/env",
      GITHUB_STEP_SUMMARY: summaryPath,
      GH_TOKEN: "gh-read-token",
    },
    spawnSyncImpl: execStub,
  });

  assert.deepEqual(order, ["j3radiogroup", "j3button"]);
  for (const seen of seenEnvs) {
    assert.equal(seen.env.V138_REFERENCE_DEPLOY_KEY, undefined);
    assert.equal(seen.env.PARITY_UPLOAD_DIR, undefined);
    assert.equal(seen.env.GITHUB_OUTPUT, undefined, `${seen.script} must not inherit GITHUB_OUTPUT (a2.2)`);
    assert.equal(seen.env.GITHUB_ENV, undefined);
    assert.equal(seen.env.GITHUB_STEP_SUMMARY, undefined);
  }
  assert.equal(seenEnvs.find(s => s.script === "parity.mjs").env.GH_TOKEN, undefined);
  assert.equal(seenEnvs.find(s => s.script === "parity-allowances.mjs").env.GH_TOKEN, "gh-read-token");
  assert.equal(result.ok, false);
  assert.equal(result.exitCode, 1);
  assert.equal(readFileSync(outputPath, "utf8").trim(), "has_artifacts=true");

  // Only allowlisted summary/per-capture values.json/diff.png/allowance artifacts entered uploadDir; raw v138.png, kit.png, and stray HTML were excluded.
  assert.ok(result.uploadedFiles.includes("j3radiogroup/error/w1440-dpr1-s1/diff.png"));
  assert.ok(result.uploadedFiles.includes("j3radiogroup/error/w1440-dpr1-s1/values.json"), "per-capture values.json must be uploaded (a3.1)");
  assert.ok(result.uploadedFiles.includes("j3radiogroup/summary.json"));
  assert.ok(result.uploadedFiles.includes("allowances.json"));
  assert.ok(result.uploadedFiles.includes("parity-report.json"));
  assert.equal(existsSync(path.join(runUpload, "j3radiogroup/error/w1440-dpr1-s1/v138.png")), false);
  assert.equal(existsSync(path.join(runUpload, "j3radiogroup/error/w1440-dpr1-s1/kit.png")), false);
  assert.equal(existsSync(path.join(runUpload, "j3radiogroup/stray-copy.html")), false);

  // a2.2: disguising reference HTML under an allowlisted name (diff.png or summary.md) is rejected.
  const attackTmp = scratchDirSync(t, "hosted-parity-attack-");
  const badOut = path.join(attackTmp, "out");
  const badUpload = path.join(attackTmp, "upload");
  mkdirSync(path.join(badOut, "j3radiogroup/error/w1440-dpr1-s1"), { recursive: true });
  writeFileSync(path.join(badOut, "j3radiogroup/error/w1440-dpr1-s1/diff.png"), payload);
  assert.throws(
    () => mod.stageUploadArtifacts({ outDir: badOut, uploadDir: badUpload, components: ["j3radiogroup"], referenceSha256: payloadSha }),
    /SHA-256|PNG/i,
  );
  const badMdOut = path.join(attackTmp, "out-md");
  const badMdUpload = path.join(attackTmp, "upload-md");
  mkdirSync(path.join(badMdOut, "j3radiogroup"), { recursive: true });
  writeFileSync(path.join(badMdOut, "j3radiogroup/summary.md"), "<!doctype html><html>leaked</html>");
  assert.throws(
    () => mod.stageUploadArtifacts({ outDir: badMdOut, uploadDir: badMdUpload, components: ["j3radiogroup"], referenceSha256: payloadSha }),
    /HTML markup/i,
  );
});

test("hosted-parity.mjs captures >1.5 MiB parity-allowances JSON from a real subprocess without hitting Node's 1 MiB maxBuffer", async t => {
  const mod = await import(`../${PARITY_SCRIPT}`);
  const tmp = scratchDirSync(t, "hosted-parity-large-json-");
  const fakeRepo = path.join(tmp, "repo");
  const toolingDir = path.join(fakeRepo, "scripts", "tooling");
  mkdirSync(toolingDir, { recursive: true });

  writeFileSync(
    path.join(toolingDir, "parity.mjs"),
    `import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
const args = process.argv.slice(2);
const outDir = args[args.indexOf("--out") + 1];
const comp = args[args.indexOf("--component") + 1];
mkdirSync(outDir, { recursive: true });
writeFileSync(path.join(outDir, "summary.json"), JSON.stringify({ component: comp, pass: true, captures: [{ status: "pass", pass: true }] }));
writeFileSync(path.join(outDir, "summary.md"), "# " + comp + "\\n");
`,
  );

  // Emit >1.5 MiB of valid JSON on stdout to exceed Node's default 1 MiB spawnSync/execFileSync maxBuffer.
  writeFileSync(
    path.join(toolingDir, "parity-allowances.mjs"),
    `import { writeFileSync } from "node:fs";
const pad = "a".repeat(1024);
const entries = Array.from({ length: 1600 }, (_, i) => ({ id: "entry-" + i, note: pad }));
const body = JSON.stringify({
  pass: true,
  entries,
  schemaErrors: [],
  commentOnlyErrors: [],
  evidenceErrors: [],
  openTriggers: [],
  problems: [],
});
writeFileSync(1, body + "\\n");
`,
  );

  const srcDir = path.join(tmp, "src");
  mkdirSync(srcDir, { recursive: true });
  const payload = Buffer.from("<!doctype html><title>fixture</title>\n");
  const payloadSha = createHash("sha256").update(payload).digest("hex");
  const srcFile = path.join(srcDir, "docs-site-v1.38.html");
  writeFileSync(srcFile, payload);

  const outDir = path.join(tmp, "out");
  const uploadDir = path.join(tmp, "upload");
  const refDir = path.join(tmp, "ref");
  const refFile = mod.stageReference({ sourceFile: srcFile, refDir, outDir, uploadDir, repoDir: fakeRepo, expectedSha256: payloadSha });

  const result = await mod.runHostedParity({
    repoDir: fakeRepo,
    outDir,
    uploadDir,
    refDir,
    referenceFile: refFile,
    expectedSha256: payloadSha,
    components: ["j3button"],
    scales: ["1"],
    env: { PATH: process.env.PATH },
  });

  assert.equal(result.ok, true);
  assert.equal(result.exitCode, 0);
  assert.equal(result.report.allowances.ok, true);
  assert.equal(result.report.allowances.schemaErrors, 0);
  assert.equal(existsSync(path.join(outDir, ".allowances-stdout.json")), false, "temporary stdout capture file must be removed");
  assert.equal(existsSync(path.join(uploadDir, ".allowances-stdout.json")), false, "temporary stdout capture file must not enter uploadDir");
  const uploadedAllowances = path.join(uploadDir, "allowances.json");
  assert.ok(statSync(uploadedAllowances).size > 1_500_000, "uploaded allowances.json must retain full >1.5 MiB report");
  const parsed = JSON.parse(readFileSync(uploadedAllowances, "utf8"));
  assert.equal(parsed.entries.length, 1600);
});
