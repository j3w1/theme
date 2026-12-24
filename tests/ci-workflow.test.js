import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { plan, verifyGate } from "../scripts/ci/select.mjs";

const source = readFileSync(".github/workflows/ci.yml", "utf8");
const workflow = parseYaml(source);

test("ci.yml runs check -> pack -> clean-install-proof plus ui-browser on eligible pushes and PRs", () => {
  assert.ok("push" in workflow.on, "push trigger present");
  assert.deepEqual(workflow.on.push?.branches, ["main", "v5"]);
  assert.deepEqual(workflow.on.push?.tags, ["v*"]);
  assert.equal(workflow.on.push?.["branches-ignore"], undefined, "push trigger must not ignore branches");
  assert.equal(workflow.on.push?.["tags-ignore"], undefined, "push trigger must not ignore tags");
  assert.ok("pull_request" in workflow.on, "pull_request trigger present");
  assert.deepEqual(workflow.permissions, { contents: "read" });

  assert.ok(workflow.jobs.check, "check job present");
  assert.deepEqual(workflow.jobs.pack.needs, ["check"]);
  assert.ok(
    workflow.jobs.pack.steps.some((s) => s.run?.includes("tests/density-default.test.js")),
    "pack verifies the density-default contract against built packages/ui/dist/tokens.css",
  );
  assert.ok(
    workflow.jobs.pack.steps.some((s) => s.run?.includes("tests/css-prefix.test.js")),
    "pack verifies the CSS prefix and layer contract against freshly built @j3w1/ui CSS",
  );
  assert.deepEqual(workflow.jobs["clean-install-proof"].needs, ["pack"]);
  assert.ok(
    workflow.jobs["clean-install-proof"].steps.some((s) => s.run?.includes("scripts/verify-clean-install.mjs")),
    "clean-install-proof runs verify-clean-install.mjs",
  );
  assert.ok(
    workflow.jobs["clean-install-proof"].steps.some((s) => s.uses === "./.github/actions/playwright"),
    "clean-install-proof installs Playwright Chromium for real browser mount",
  );

  assert.ok(workflow.jobs["ui-browser"], "ui-browser job present");
  assert.deepEqual(workflow.jobs["ui-browser"].needs, ["check"]);
  assert.ok(
    workflow.jobs["ui-browser"].steps.some((s) => s.uses === "./.github/actions/playwright"),
    "ui-browser installs Playwright Chromium",
  );
  assert.ok(
    workflow.jobs["ui-browser"].steps.some((s) => s.run?.includes("test:browser:ui")),
    "ui-browser runs the @j3w1/ui Vue axe/Playwright suite",
  );
  assert.ok(
    workflow.jobs["ui-browser"].steps.some((s) => s.run?.includes("test:browser:ports")),
    "ui-browser runs the site-independent Windows port browser specs",
  );
  // The site imports @j3w1/ui, so a job that builds the site needs the package built first.
  for (const [job, command] of [["linux-core", "scripts/ci/shards.mjs"], ["ui-browser", "test:browser:ports"]]) {
    const { steps } = workflow.jobs[job];
    const built = steps.findIndex((s) => s.run === "pnpm --filter @j3w1/ui build");
    assert.ok(built >= 0 && built < steps.findIndex((s) => s.run?.includes(command)), `${job} builds @j3w1/ui first`);
    assert.equal(steps[built].if, undefined, `${job} always runs that build`);
  }
});

test("ci.yml keeps all required port and ops jobs listed and wired into release-gate", () => {
  const requiredPortJobs = [
    "windows-port",
    "windows-lockscreen",
    "windows-install",
    "windows-native",
    "telegram-gate",
    "telegram",
    "dependabot-refresh",
  ];
  for (const name of requiredPortJobs) {
    assert.ok(workflow.jobs[name], `missing kept job: ${name}`);
  }
  assert.ok(
    workflow.jobs["windows-native"].steps.some((s) => s.run?.includes("scripts/ci/prepare-windows-compiler.ps1")),
    "windows-native uses prepare-windows-compiler.ps1",
  );
  assert.ok(
    workflow.jobs["telegram-gate"].steps.some((s) => s.run?.includes("scripts/ci/deployed.mjs")),
    "telegram-gate uses deployed.mjs",
  );

  const gateNeeds = workflow.jobs["release-gate"].needs;
  for (const job of ["check", "pack", "clean-install-proof", "release-dry-run", "ui-browser", "windows-port", "windows-lockscreen", "windows-install", "windows-native"]) {
    assert.ok(gateNeeds.includes(job), `release-gate must require ${job}`);
  }
  assert.ok(!gateNeeds.includes("dependabot-refresh"), "dependabot-refresh must never gate release-gate");
});

test("only linux-windows-port puts its scratch directories in memory; the Windows port jobs stay on the runner's disk", () => {
  const withTmpdir = Object.entries(workflow.jobs).filter(([, job]) => job.env?.TMPDIR || job.steps?.some((s) => s.env?.TMPDIR));
  assert.deepEqual(withTmpdir.map(([name]) => name), ["linux-windows-port"]);
  assert.deepEqual(workflow.jobs["linux-windows-port"].env, { TMPDIR: "/dev/shm" });
  for (const name of ["windows-port", "windows-lockscreen"]) {
    const step = workflow.jobs[name].steps.find((s) => s.run?.includes("tests/windows-port.test.js"));
    assert.deepEqual(step.env, { TEMP: "${{ runner.temp }}", TMP: "${{ runner.temp }}" });
  }
});

test("release runs only on v* tag pushes after proof and gate pass, with no draft releases and no write perms on PRs", () => {
  const release = workflow.jobs.release;
  assert.ok(release, "release job present");
  assert.ok(release.needs.includes("clean-install-proof"), "release depends on clean-install-proof");
  assert.ok(release.needs.includes("release-gate"), "release depends on release-gate");
  assert.match(release.if, /github\.event_name == 'push'/);
  assert.match(release.if, /startsWith\(github\.ref, 'refs\/tags\/v'\)/);
  assert.equal(release.environment, "npm", "release must run in the npm GitHub environment");
  assert.deepEqual(release.permissions, { contents: "write", "id-token": "write", issues: "read" });

  const installStep = release.steps.find((s) => s.run === "pnpm install --frozen-lockfile --ignore-scripts");
  assert.ok(installStep, "release installs frozen lockfile with --ignore-scripts");
  const allowancesStepIndex = release.steps.findIndex((s) => s.run === "pnpm run ui:parity:allowances --no-write");
  assert.ok(allowancesStepIndex >= 0, "release runs the A61.1 parity allowances gate before publishing");
  assert.equal(release.steps[allowancesStepIndex].if, undefined, "parity allowances gate must not be conditionally skipped");
  assert.equal(release.steps[allowancesStepIndex]["continue-on-error"], undefined, "parity allowances gate must fail closed");
  assert.equal(
    release.steps[allowancesStepIndex].env?.GH_TOKEN,
    "${{ github.token }}",
    "release passes GH_TOKEN to ui:parity:allowances to verify temporary trigger issue states",
  );
  const verifyStep = release.steps.find((s) => s.run?.includes("scripts/ci/release-dry-run.mjs"));
  assert.ok(verifyStep, "release verifies the single pack, digest, and notices before publishing");
  const publishStepIndex = release.steps.findIndex((s) => s.run?.includes("npm publish"));
  const publishStep = release.steps[publishStepIndex];
  assert.ok(publishStep, "release publishes the verified tarball to npm");
  assert.ok(allowancesStepIndex < publishStepIndex, "parity allowances gate must run before npm publish");
  assert.match(publishStep.run, /--provenance/, "release publishes with npm provenance");
  assert.match(publishStep.run, /--access public/, "release publishes publicly");

  const createStep = release.steps.find((s) => s.run?.includes("gh release create"));
  assert.ok(createStep, "release creates a GitHub release");
  assert.doesNotMatch(createStep.run, /--draft/, "CI must not create draft releases");

  const dryRunJob = workflow.jobs["release-dry-run"];
  assert.ok(dryRunJob, "release-dry-run job present");
  assert.deepEqual(dryRunJob.needs, ["pack"]);
  assert.deepEqual(dryRunJob.permissions, { contents: "read" });
  assert.equal(dryRunJob.environment, undefined, "release-dry-run must not use an environment");
  const dryRunText = JSON.stringify(dryRunJob);
  assert.doesNotMatch(dryRunText, /secrets\./, "release-dry-run must not reference secrets");
  assert.doesNotMatch(dryRunText, /npm publish|gh release create|gh release upload/, "release-dry-run must never publish or upload");
  assert.ok(
    dryRunJob.steps.some((s) => s.run?.includes("scripts/ci/release-dry-run.mjs --dry-run")),
    "release-dry-run runs release-dry-run.mjs --dry-run",
  );

  for (const [name, job] of Object.entries(workflow.jobs)) {
    if (name === "release") continue;
    assert.notEqual(job.permissions?.contents, "write", `${name} must not grant contents: write`);
    if (name === "deploy") continue; // GitHub Pages takes a deployment only with an id token.
    assert.notEqual(job.permissions?.["id-token"], "write", `${name} must not grant id-token: write`);
  }
});

test("ci.yml uses pnpm throughout and has no remaining npm ci or deleted site/smoke commands", () => {
  assert.doesNotMatch(source, /\bnpm ci\b/);
  assert.doesNotMatch(source, /\btest:smoke\b/);
  assert.doesNotMatch(source, /\btest:dist\b/);
  for (const name of ["check", "pack", "clean-install-proof", "ui-browser", "windows-port", "windows-lockscreen", "windows-install", "windows-native", "dependabot-refresh", "release", "telegram"]) {
    const job = workflow.jobs[name];
    assert.ok(job.steps.some((s) => s.uses?.startsWith("pnpm/action-setup@")), `${name} sets up pnpm`);
    assert.ok(job.steps.some((s) => s.run?.startsWith("pnpm install --frozen-lockfile")), `${name} installs with frozen pnpm lockfile`);
  }
});

test("the workflow routes each optional job through select and reports one unconditional gate", () => {
  const { jobs } = workflow;
  const gate = jobs["release-gate"];
  assert.equal(gate.if, "always()");
  assert.equal(gate.strategy, undefined);
  assert.equal(gate.steps.at(-1).run, "node scripts/ci/select.mjs --gate");
  assert.equal(gate.steps.at(-1).env.NEEDS, "${{ toJSON(needs) }}");
  assert.deepEqual(jobs.select.outputs, {
    ports: "${{ steps.plan.outputs.ports }}",
    proofs: "${{ steps.plan.outputs.proofs }}",
    windows: "${{ steps.plan.outputs.windows }}",
  });
  assert.equal(jobs.select.steps[0].with["fetch-depth"], 0);
  assert.deepEqual(jobs.select.steps.at(-1).env, {
    BASE: "${{ github.event.pull_request.base.sha || github.event.before }}",
    HEAD_SHA: "${{ github.event.pull_request.head.sha || github.sha }}",
  });
  assert.deepEqual(workflow.on, {
    push: { branches: ["main", "v5"], tags: ["v*"] },
    pull_request: null,
    workflow_dispatch: null,
  });
  assert.equal(workflow.concurrency["cancel-in-progress"], "${{ github.event_name == 'pull_request' }}");
  assert.match(workflow.concurrency.group, /github.event_name == 'pull_request' && github.ref .*github.run_id, github.run_attempt/);
  const registry = JSON.parse(readFileSync("scripts/ci/proofs.json", "utf8"));
  for (const name of registry.mandatory) assert.equal(jobs[name].if, undefined, name);
  for (const name of registry.routed) {
    assert.deepEqual(jobs[name].needs, ["select", "check"]);
    assert.equal(jobs[name].if, `contains(fromJSON(needs.select.outputs.proofs), '${name}')`);
  }
  for (const name of gate.needs.filter(job => job.startsWith("linux-"))) {
    assert.deepEqual(jobs[name].needs, ["select", "check"]);
    assert.equal(jobs[name].steps.at(-1).env.PORTS, "${{ needs.select.outputs.ports }}");
  }
});

test("regeneration must match the checkout before validation and digest checks", () => {
  const commands = workflow.jobs.check.steps.map(step => step.run).join("\n");
  assert.match(commands, /pnpm run generate\nchanges=\$\(git status --porcelain --untracked-files=all\)[\s\S]*test -z "\$changes"[\s\S]*pnpm run validate[\s\S]*pnpm run check/);
  assert.match(readFileSync("scripts/verify-clean-install.mjs", "utf8"), /^\s*skipLibCheck: false,/m);
});

test("dependency caches have exact per-job and trust-boundary keys", () => {
  for (const [name, job] of Object.entries(workflow.jobs)) {
    if (!job.steps.some(step => step.uses?.startsWith("pnpm/action-setup@"))) continue;
    assert.equal(job.steps.find(step => step.uses?.startsWith("actions/setup-node@")).with["package-manager-cache"], false);
    const store = job.steps.find(step => step.id === "store");
    assert.match(store.run, /pnpm store path/);
    assert.match(store.run, /ImageOS.*node -v.*pnpm -v/);
    const cache = job.steps.find(step => step.uses?.startsWith("actions/cache@")).with;
    assert.equal(cache.path, "${{ steps.store.outputs.path }}");
    assert.equal(cache["restore-keys"], undefined);
    for (const key of ["runner.os", "runner.arch", "steps.store.outputs.runtime", "github.event_name", "github.ref_type", "github.job", "pnpm-lock.yaml", "package.json"]) {
      assert.ok(cache.key.includes(key), name + " missing " + key);
    }
  }
});

test("only the cumulative pull request run publishes the required check name", () => {
  assert.equal(
    workflow.jobs["release-gate"].name,
    "${{ github.event_name == 'pull_request' && 'release-gate' || 'release-gate (non-PR)' }}",
  );
});

test("ui-browser runs every Playwright shard as its own job and the gate needs them all", () => {
  const job = workflow.jobs["ui-browser"];
  const shards = job.strategy.matrix.shard;
  assert.ok(shards.length > 1);
  // Shards are 1..N and N is the number of matrix jobs, so no part of the suite can go missing.
  assert.deepEqual(job.strategy, { "fail-fast": false, matrix: { shard: shards.map((_, i) => i + 1) } });
  assert.equal(job["timeout-minutes"], 15);
  const ui = job.steps.filter((s) => s.run?.includes("test:browser:ui"));
  assert.deepEqual(ui.map((s) => [s.run, s.if]), [["pnpm run test:browser:ui --shard=${{ matrix.shard }}/${{ strategy.job-total }}", undefined]]);
  const ports = job.steps.filter((s) => s.run?.includes("test:browser:ports"));
  assert.deepEqual(ports.map((s) => [s.run, s.if]), [["pnpm run test:browser:ports", "matrix.shard == 1"]]);
  // A matrix job reports success to the gate only when every shard succeeds, unless a failure is tolerated.
  assert.equal(job["continue-on-error"], undefined);
  assert.ok(job.steps.every((s) => s["continue-on-error"] === undefined));
  assert.ok(workflow.jobs["release-gate"].needs.includes("ui-browser"));
  const upload = job.steps.find((s) => s.uses?.startsWith("actions/upload-artifact@"));
  assert.ok(upload.with.name.includes("${{ matrix.shard }}"), "each shard uploads its own failure artifact");
});

test("linux-core runs both halves as their own jobs and the gate needs them", () => {
  const job = workflow.jobs["linux-core"];
  assert.deepEqual(job.strategy, { "fail-fast": false, matrix: { shard: [1, 2] } });
  assert.equal(job["timeout-minutes"], 15);
  const runs = job.steps.filter((s) => s.run?.includes("scripts/ci/shards.mjs"));
  assert.deepEqual(runs.map((s) => [s.run, s.if]), [['node scripts/ci/shards.mjs "$GITHUB_JOB" ${{ matrix.shard }}/${{ strategy.job-total }}', undefined]]);
  assert.equal(job["continue-on-error"], undefined);
  assert.ok(job.steps.every((s) => s["continue-on-error"] === undefined));
  assert.ok(workflow.jobs["release-gate"].needs.includes("linux-core"));
});

for (const result of ["failure", "cancelled", "skipped", undefined]) {
  test(`release-gate refuses ui-browser when its shards report ${result ?? "no result"}`, () => {
    const p = plan({ registry: JSON.parse(readFileSync("scripts/ci/proofs.json", "utf8")), event: "pull_request", paths: ["docs/ci.md"] });
    const needs = Object.fromEntries(workflow.jobs["release-gate"].needs.map((name) => [name, { result: p.proofs.includes(name) ? "success" : "skipped" }]));
    needs.select.outputs = { ports: JSON.stringify(p.ports), proofs: JSON.stringify(p.proofs), windows: JSON.stringify(p.windows) };
    verifyGate(needs, "pull_request");
    if (result) needs["ui-browser"].result = result;
    else delete needs["ui-browser"];
    assert.throws(() => verifyGate(needs, "pull_request"), /ui-browser expected success|missing job results/);
  });
}

test("hosted UI browser checks keep the renderer image and its recorded identity fixed", () => {
  const job = workflow.jobs["ui-browser"];
  const version = JSON.parse(readFileSync("package.json", "utf8")).devDependencies["@playwright/test"];
  assert.equal(job.container.image.split(":")[1], `v${version}-noble@sha256`);
  assert.match(job.container.image.split(":")[2], /^[a-f0-9]{64}$/);
  assert.equal(job.env.VISUAL_RUNNER_IMAGE, job.container.image);
  assert.equal(job.steps.find(step => step.uses === "./.github/actions/playwright").with["system-deps"], "false");
});

test("both font installs limit the download to 3 minutes and try exactly once more (#843)", () => {
  const parity = parseYaml(readFileSync(".github/workflows/parity.yml", "utf8"));
  const [browser, compare] = [workflow.jobs["ui-browser"], parity.jobs["ui-parity"]].map((job) =>
    job.steps.find((s) => s.run?.includes("fonts-noto-cjk")).run.split("\n").map((line) => line.trim()).filter((line) => /apt-get|fetch_font|noto-cjk\//.test(line)));
  assert.deepEqual(browser, compare, "both workflows use the same lines");
  // Nothing else may use the network, and the install runs after the download without a limit that could stop it halfway.
  assert.equal(browser.length, 5);
  const [fetch, missing, attempts, keep, install] = browser;
  assert.match(fetch, /^fetch_font\(\) \{ timeout -k 10 180 bash -c '[^']*--download-only fonts-noto-cjk'; \}$/);
  assert.match(attempts, /^fetch_font \|\| \{ .*; fetch_font; \}$/);
  assert.equal(attempts.match(/\bfetch_font\b/g).length, 2, "one try and one retry");
  assert.equal(install, "DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends ./.cache/fonts-noto-cjk/*.deb");
  // The download runs only when the cache holds no package, and its package is what the cache keeps.
  assert.equal(missing, "if ! compgen -G '.cache/fonts-noto-cjk/*.deb' > /dev/null; then");
  assert.equal(keep, "mkdir -p .cache/fonts-noto-cjk && cp /var/cache/apt/archives/fonts-noto-cjk_*.deb .cache/fonts-noto-cjk/");
  for (const job of [workflow.jobs["ui-browser"], parity.jobs["ui-parity"]]) {
    const cache = job.steps.findIndex((s) => s.with?.path === ".cache/fonts-noto-cjk");
    assert.match(job.steps[cache]?.uses ?? "", /^actions\/cache@/);
    assert.deepEqual(job.steps[cache].with, { path: ".cache/fonts-noto-cjk", key: "fonts-noto-cjk-noble-1" });
    assert.ok(cache < job.steps.findIndex((s) => s.run?.includes("fonts-noto-cjk")), "restored before the install");
  }
});

test("ui-browser copies the Noto font rule under a name fontconfig loads, before it installs the font", () => {
  const { proofs } = JSON.parse(readFileSync("scripts/ci/proofs.json", "utf8"));
  const step = workflow.jobs["ui-browser"].steps.find((s) => s.run?.includes("fonts-noto-cjk")).run;
  for (const command of [step, proofs["ui-browser"]]) {
    const copy = command.match(/cp (scripts\/ci\/(\S+)) \/etc\/fonts\/conf\.d\//);
    assert.ok(copy, "the rule is copied into conf.d");
    assert.match(copy[2], /^\d.*\.conf$/, "fontconfig skips conf.d names that do not start with a digit");
    assert.match(readFileSync(copy[1], "utf8"), /<match target="scan">/);
    assert.ok(copy.index < command.indexOf("apt-get install"), "copied before the install builds the font cache");
  }
});
