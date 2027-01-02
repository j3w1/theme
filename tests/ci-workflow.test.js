import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { npmRefusal, plan, verifyGate } from "../scripts/ci/select.mjs";

const source = readFileSync(".github/workflows/ci.yml", "utf8");
const workflow = parseYaml(source);

test("ci.yml runs check -> pack -> clean-install-proof plus ui-browser on eligible pushes and PRs", () => {
  assert.ok("push" in workflow.on, "push trigger present");
  assert.deepEqual(workflow.on.push?.branches, ["main"]);
  assert.deepEqual(workflow.on.push?.tags, ["v*"]);
  assert.equal(workflow.on.push?.["branches-ignore"], undefined, "push trigger must not ignore branches");
  assert.equal(workflow.on.push?.["tags-ignore"], undefined, "push trigger must not ignore tags");
  assert.ok("pull_request" in workflow.on, "pull_request trigger present");
  assert.deepEqual(workflow.permissions, { contents: "read" });

  assert.ok(workflow.jobs.check, "check job present");
  assert.equal(workflow.jobs.pack.needs, undefined, "pack starts in parallel with check");
  assert.ok(
    workflow.jobs.pack.steps.some((s) => s.run?.includes("tests/density-default.test.js")),
    "pack verifies the density-default contract against built packages/ui/dist/tokens.css",
  );
  assert.ok(
    workflow.jobs.pack.steps.some((s) => s.run?.includes("tests/css-prefix.test.js")),
    "pack verifies the CSS prefix and layer contract against freshly built @j3w1/ui CSS",
  );
  assert.deepEqual(workflow.jobs["clean-install-proof"].needs, ["select", "pack"]);
  assert.equal(workflow.jobs["clean-install-proof"].if, "contains(fromJSON(needs.select.outputs.proofs), 'clean-install-proof')");
  assert.ok(
    workflow.jobs["clean-install-proof"].steps.some((s) => s.run?.includes("scripts/verify-clean-install.mjs")),
    "clean-install-proof runs verify-clean-install.mjs",
  );
  assert.ok(
    workflow.jobs["clean-install-proof"].steps.some((s) => s.uses === "./.github/actions/playwright"),
    "clean-install-proof installs Playwright Chromium for real browser mount",
  );

  assert.ok(workflow.jobs["ui-browser"], "ui-browser job present");
  assert.deepEqual(workflow.jobs["ui-browser"].needs, ["select"]);
  assert.equal(workflow.jobs["ui-browser"].if, "contains(fromJSON(needs.select.outputs.proofs), 'ui-browser')");
  assert.ok(
    workflow.jobs["ui-browser"].steps.some((s) => s.uses === "./.github/actions/playwright"),
    "ui-browser installs Playwright Chromium",
  );
  assert.ok(
    workflow.jobs["ui-browser"].steps.some((s) => s.run?.includes("scripts/ci/ui-shards.mjs")),
    "ui-browser runs the @j3w1/ui Vue axe/Playwright suite via duration-balanced shards",
  );
  assert.deepEqual(workflow.jobs["docs-browser"].needs, ["select", "pack"]);
  assert.equal(workflow.jobs["docs-browser"].if, "contains(fromJSON(needs.select.outputs.proofs), 'docs-browser')");
  assert.ok(
    workflow.jobs["docs-browser"].steps.some((s) => s.run?.includes("test:browser:ports")),
    "docs-browser runs the docs site's and the Windows port's browser specs",
  );
  // pack builds @j3w1/ui and the site once and shares them with linux-core and docs-browser.
  const packBuild = workflow.jobs.pack.steps.find((s) => s.run?.includes("pnpm --filter @j3w1/ui build"));
  assert.ok(packBuild && packBuild.run.includes("pnpm run site:build"), "pack builds @j3w1/ui and the docs site");
  assert.equal(packBuild.if, undefined, "pack always runs the build");
  for (const artifact of ["ui-dist", "site-dist"]) {
    assert.ok(workflow.jobs.pack.steps.some((s) => s.uses?.startsWith("actions/upload-artifact@") && s.with?.name === artifact), `pack uploads ${artifact}`);
  }
  for (const [job, command] of [["linux-core", "scripts/ci/shards.mjs"], ["docs-browser", "test:browser:ports"]]) {
    const { steps } = workflow.jobs[job];
    const runAt = steps.findIndex((s) => s.run?.includes(command));
    for (const artifact of ["ui-dist", "site-dist"]) {
      const dl = steps.findIndex((s) => s.uses?.startsWith("actions/download-artifact@") && s.with?.name === artifact);
      assert.ok(dl >= 0 && dl < runAt, `${job} downloads ${artifact} before running`);
      assert.equal(steps[dl].if, undefined, `${job} always downloads ${artifact}`);
    }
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

test("the Windows port jobs stay on the runner's disk and linux-windows-port is removed (D-106)", () => {
  assert.equal(workflow.jobs["linux-windows-port"], undefined, "duplicate linux-windows-port job is removed");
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
  assert.equal(release.environment, undefined, "the GitHub release must not wait for the npm environment");
  assert.deepEqual(release.permissions, { contents: "write", issues: "read" });
  const { npm } = workflow.jobs;
  assert.equal(npm.environment, "npm", "npm must run in the npm GitHub environment");
  assert.deepEqual(npm.permissions, { contents: "read", "id-token": "write" });

  const installStep = release.steps.find((s) => s.run === "pnpm install --frozen-lockfile --ignore-scripts");
  assert.ok(installStep, "release installs frozen lockfile with --ignore-scripts");
  const verifyStep = release.steps.find((s) => s.run?.includes("scripts/ci/release-dry-run.mjs"));
  assert.ok(verifyStep, "release verifies the single pack, digest, and notices before publishing");
  const publishStep = npm.steps.at(-1);
  assert.match(publishStep.run, /npm publish/, "npm publishes the verified tarball");
  assert.ok(!release.steps.some((s) => /npm publish "/.test(s.run ?? "")), "release itself never publishes to npm");
  assert.match(publishStep.run, /--provenance/, "npm publishes with npm provenance");
  assert.match(publishStep.run, /--access public/, "npm publishes publicly");

  const createStep = release.steps.find((s) => s.run?.includes("gh release create"));
  assert.ok(createStep, "release creates a GitHub release");
  assert.doesNotMatch(createStep.run, /--draft/, "CI must not create draft releases");

  const dryRunJob = workflow.jobs["release-dry-run"];
  assert.ok(dryRunJob, "release-dry-run job present");
  assert.deepEqual(dryRunJob.needs, ["select", "pack"]);
  assert.equal(dryRunJob.if, "contains(fromJSON(needs.select.outputs.proofs), 'release-dry-run')");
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
    if (name === "npm") continue; // Trusted publishing.
    if (name === "deploy") continue; // GitHub Pages takes a deployment only with an id token.
    assert.notEqual(job.permissions?.["id-token"], "write", `${name} must not grant id-token: write`);
  }
});

test("npm publishes only the GitHub release's own file, on a tag, and never holds up the release or the site", () => {
  const { npm, release, deploy, select } = workflow.jobs;
  assert.deepEqual(npm.needs, ["release", "release-gate"]);
  assert.equal(
    npm.if,
    "${{ !cancelled() && startsWith(github.ref, 'refs/tags/v') && vars.NPM_PUBLISH == 'enabled' && vars.NPM_PUBLISH_DRY_RUN != 'true' && needs.release-gate.result == 'success' && ((github.event_name == 'push' && needs.release.result == 'success') || (github.event_name == 'workflow_dispatch' && inputs.npm)) }}",
  );
  assert.ok(![...release.needs, ...deploy.needs].includes("npm"));

  const runs = npm.steps.map((s) => s.run ?? "");
  const take = runs.findIndex((run) => run.startsWith('gh release download "${GITHUB_REF_NAME}"'));
  const verify = runs.indexOf('node scripts/ci/release-dry-run.mjs --tag "${GITHUB_REF_NAME}"');
  assert.ok(take >= 0 && take < verify && verify < runs.length - 1, "take the released file, verify it, publish it");
  assert.ok(!npm.steps.some((s) => s.uses?.startsWith("actions/download-artifact@")), "never this run's own pack");
  assert.ok(npm.steps.every((s) => s.if === undefined && s["continue-on-error"] === undefined));

  const open = release.steps.at(-1);
  assert.equal(open.if, "${{ vars.NPM_PUBLISH_DRY_RUN != 'true' && vars.NPM_PUBLISH != 'enabled' }}");
  assert.match(open.run, /::warning title=Not on npm::/);
  assert.match(open.run, /GITHUB_STEP_SUMMARY/);
  assert.match(open.run, /gh workflow run ci\.yml --ref \$\{GITHUB_REF_NAME\} -f npm=true/);
  const create = release.steps.find((s) => s.run?.includes("gh release create")).run;
  assert.match(create, /docs\/release-notes\/\$\{GITHUB_REF_NAME\}\.md/);
  assert.match(create, /--notes-file \.cache\/release-notes\.md/);

  const request = select.steps.find((s) => s.run === "node scripts/ci/select.mjs --npm-request");
  assert.equal(request.env.NPM_REQUESTED, "${{ inputs.npm }}");
});

test("a request for npm fails when it could only be skipped", () => {
  const ready = { requested: true, ref: "refs/tags/v5.0.0", publish: true, dryRun: false };
  assert.equal(npmRefusal(ready), null);
  assert.equal(npmRefusal({ requested: false, ref: "refs/heads/main" }), null);
  assert.match(npmRefusal({ ...ready, ref: "refs/heads/main" }), /needs a release tag/);
  assert.match(npmRefusal({ ...ready, ref: "refs/tags/5.0.0" }), /needs a release tag/);
  assert.match(npmRefusal({ ...ready, publish: false }), /NPM_PUBLISH is not 'enabled'/);
  assert.match(npmRefusal({ ...ready, dryRun: true }), /DRY_RUN/);
  const request = (env) => spawnSync(process.execPath, ["scripts/ci/select.mjs", "--npm-request"], { encoding: "utf8", env: { ...process.env, ...env } });
  assert.equal(request({ NPM_REQUESTED: "", GITHUB_REF: "refs/heads/main" }).status, 0);
  const refused = request({ NPM_REQUESTED: "true", GITHUB_REF: "refs/heads/main", NPM_PUBLISH: "enabled" });
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr, /needs a release tag/);
  const dry = request({ NPM_REQUESTED: "true", GITHUB_REF: "refs/tags/v5.0.0", NPM_PUBLISH: "enabled", NPM_PUBLISH_DRY_RUN: "True" });
  assert.notEqual(dry.status, 0, "GitHub reads 'True' as 'true' and would skip the job");
  assert.match(dry.stderr, /NPM_PUBLISH_DRY_RUN is 'true'/);
});

test("ci.yml uses pnpm throughout and has no remaining npm ci or deleted site/smoke commands", () => {
  assert.doesNotMatch(source, /\bnpm ci\b/);
  assert.doesNotMatch(source, /\btest:smoke\b/);
  assert.doesNotMatch(source, /\btest:dist\b/);
  for (const name of ["check", "pack", "clean-install-proof", "ui-browser", "docs-browser", "windows-port", "windows-lockscreen", "windows-install", "windows-native", "dependabot-refresh", "release", "npm", "telegram"]) {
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
    full: "${{ steps.plan.outputs.full }}",
  });
  assert.equal(jobs.select.steps[0].with["fetch-depth"], 0);
  assert.deepEqual(jobs.select.steps.at(-1).env, {
    BASE: "${{ github.event.pull_request.base.sha || github.event.before }}",
    HEAD_SHA: "${{ github.event.pull_request.head.sha || github.sha }}",
  });
  assert.deepEqual(workflow.on, {
    push: { branches: ["main"], tags: ["v*"] },
    pull_request: null,
    schedule: [{ cron: "0 19 * * *" }],
    workflow_dispatch: {
      inputs: { npm: { description: "Publish the release of this tag to npm (run it on the tag)", type: "boolean", default: false } },
    },
  });
  assert.equal(workflow.concurrency["cancel-in-progress"], "${{ github.event_name == 'pull_request' }}");
  assert.match(workflow.concurrency.group, /github.event_name == 'pull_request' && github.ref .*github.run_id, github.run_attempt/);
  const registry = JSON.parse(readFileSync("scripts/ci/proofs.json", "utf8"));
  for (const name of registry.mandatory) assert.equal(jobs[name].if, undefined, name);
  const needsPack = new Set(["linux-core", "clean-install-proof", "release-dry-run", "docs-browser"]);
  for (const name of registry.routed) {
    assert.deepEqual(jobs[name].needs, needsPack.has(name) ? ["select", "pack"] : ["select"], name);
    assert.equal(jobs[name].if, `contains(fromJSON(needs.select.outputs.proofs), '${name}')`);
  }
  for (const name of gate.needs.filter(job => job.startsWith("linux-"))) {
    assert.deepEqual(jobs[name].needs, name === "linux-core" ? ["select", "pack"] : ["select"]);
    assert.equal(jobs[name].steps.at(-1).env.PORTS, "${{ needs.select.outputs.ports }}");
  }
  // Nothing deploys or releases from a fast main push: release, npm, and deploy all require a v* tag.
  for (const name of ["release", "npm", "deploy"]) {
    assert.match(jobs[name].if, /startsWith\(github\.ref, 'refs\/tags\/v'\)/, `${name} must only run on v* tags`);
  }
  // Scroll-memory retry override stays internal with 1500 ms production default (D-106).
  assert.match(readFileSync("packages/ui/src/primitives/memory.ts", "utf8"), /const RETRY = 1500;/);
  assert.doesNotMatch(readFileSync("packages/ui/src/index.ts", "utf8"), /__J3_SCROLL_RETRY_MS__/);
});

test("regeneration must match the checkout in check", () => {
  const commands = workflow.jobs.check.steps.map(step => step.run).join("\n");
  assert.match(commands, /pnpm run generate\nchanges=\$\(git status --porcelain --untracked-files=all\)[\s\S]*test -z "\$changes"/);
  assert.match(readFileSync("scripts/verify-clean-install.mjs", "utf8"), /^\s*skipLibCheck: false,/m);
});

test("dependency caches keep runtime and lockfile keys with no fallback restore-keys", () => {
  for (const [name, job] of Object.entries(workflow.jobs)) {
    if (!job.steps.some(step => step.uses?.startsWith("pnpm/action-setup@"))) continue;
    assert.equal(job.steps.find(step => step.uses?.startsWith("actions/setup-node@")).with["package-manager-cache"], false);
    const store = job.steps.find(step => step.id === "store");
    assert.match(store.run, /pnpm store path/);
    assert.match(store.run, /ImageOS.*node -v.*pnpm -v/);
    const cache = job.steps.find(step => step.uses?.startsWith("actions/cache@")).with;
    assert.equal(cache.path, "${{ steps.store.outputs.path }}");
    assert.equal(cache["restore-keys"], undefined);
    for (const key of ["runner.os", "runner.arch", "steps.store.outputs.runtime", "pnpm-lock.yaml", "package.json"]) {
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
  const ui = job.steps.filter((s) => s.run?.includes("scripts/ci/ui-shards.mjs"));
  assert.deepEqual(ui.map((s) => [s.run, s.if]), [["node scripts/ci/ui-shards.mjs ${{ matrix.shard }}/${{ strategy.job-total }}", undefined]]);
  // A matrix job reports success to the gate only when every shard succeeds, unless a failure is tolerated.
  assert.equal(job["continue-on-error"], undefined);
  assert.ok(job.steps.every((s) => s["continue-on-error"] === undefined));
  assert.ok(workflow.jobs["release-gate"].needs.includes("ui-browser"));
  const upload = job.steps.find((s) => s.uses?.startsWith("actions/upload-artifact@"));
  assert.ok(upload.with.name.includes("${{ matrix.shard }}"), "each shard uploads its own failure artifact");
});

test("docs-browser runs browser on PRs and lighthouse+browser in parallel on tags/nightly/manual, in ui-browser's environment, and the gate needs it", () => {
  const [job, ui] = [workflow.jobs["docs-browser"], workflow.jobs["ui-browser"]];
  assert.equal(job["timeout-minutes"], 15);
  assert.equal(job.if, "contains(fromJSON(needs.select.outputs.proofs), 'docs-browser')");
  assert.deepEqual(job.strategy, {
    "fail-fast": false,
    matrix: { suite: "${{ fromJSON(github.event_name == 'pull_request' && '[\"browser\"]' || '[\"lighthouse\",\"browser\"]') }}" },
  });
  assert.deepEqual([job["runs-on"], job.container, job.env], [ui["runs-on"], ui.container, ui.env]);
  const runs = Object.entries(workflow.jobs).flatMap(([name, { steps }]) =>
    steps.filter((s) => s.run?.includes("test:browser:ports")).map((s) => [name, s.run, s.if]));
  assert.deepEqual(runs, [["docs-browser", "pnpm run test:browser:ports", "matrix.suite == 'browser'"]]);
  // The same steps before the checks: checkout, tools, browser and fonts.
  const setup = ({ steps }, matcher) => steps.slice(0, steps.findIndex(matcher));
  assert.deepEqual(
    setup(job, (s) => s.uses?.startsWith("actions/download-artifact@") && s.with?.name === "ui-dist"),
    setup(ui, (s) => s.run?.includes("scripts/ci/ui-shards.mjs")),
  );
  assert.equal(job["continue-on-error"], undefined);
  assert.ok(job.steps.every((s) => s["continue-on-error"] === undefined));
  assert.ok(workflow.jobs["release-gate"].needs.includes("docs-browser"));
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

for (const job of ["check", "pack", "linux-core", "ui-browser", "docs-browser"]) for (const result of ["failure", "cancelled", "skipped", undefined]) {
  test(`release-gate refuses ${job} when it reports ${result ?? "no result"}`, () => {
    const p = plan({ registry: JSON.parse(readFileSync("scripts/ci/proofs.json", "utf8")), event: "pull_request", paths: ["packages/ui/src/index.ts"] });
    const needs = Object.fromEntries(workflow.jobs["release-gate"].needs.map((name) => [name, { result: p.proofs.includes(name) ? "success" : "skipped" }]));
    needs.select.outputs = { ports: JSON.stringify(p.ports), proofs: JSON.stringify(p.proofs), windows: JSON.stringify(p.windows) };
    verifyGate(needs, "pull_request");
    if (result) needs[job].result = result;
    else delete needs[job];
    assert.throws(() => verifyGate(needs, "pull_request"), new RegExp(`${job} expected success|missing job results`));
  });
}

test("release-gate fails when pack fails and its downstream jobs are skipped", () => {
  const p = plan({ registry: JSON.parse(readFileSync("scripts/ci/proofs.json", "utf8")), event: "pull_request", paths: ["packages/ui/src/index.ts"] });
  const needs = Object.fromEntries(workflow.jobs["release-gate"].needs.map((name) => [name, { result: p.proofs.includes(name) ? "success" : "skipped" }]));
  needs.select.outputs = { ports: JSON.stringify(p.ports), proofs: JSON.stringify(p.proofs), windows: JSON.stringify(p.windows) };
  needs.pack.result = "failure";
  for (const downstream of ["clean-install-proof", "linux-core", "docs-browser"]) {
    needs[downstream].result = "skipped";
  }
  assert.throws(() => verifyGate(needs, "pull_request"), /expected success/);
});

test("hosted UI browser checks keep the renderer image and its recorded identity fixed", () => {
  const job = workflow.jobs["ui-browser"];
  const version = JSON.parse(readFileSync("package.json", "utf8")).devDependencies["@playwright/test"];
  assert.equal(job.container.image.split(":")[1], `v${version}-noble@sha256`);
  assert.match(job.container.image.split(":")[2], /^[a-f0-9]{64}$/);
  assert.equal(job.env.VISUAL_RUNNER_IMAGE, job.container.image);
  assert.equal(job.steps.find(step => step.uses === "./.github/actions/playwright").with["system-deps"], "false");
});

test("ui-browser font install limits the download to 3 minutes and tries exactly once more (#843)", () => {
  const job = workflow.jobs["ui-browser"];
  const browser = job.steps.find((s) => s.run?.includes("fonts-noto-cjk")).run.split("\n").filter((line) => /apt-get|fetch_font/.test(line));
  // Nothing else may use the network, and the install runs after the download without a limit that could stop it halfway.
  assert.equal(browser.length, 3);
  const [fetch, attempts, install] = browser;
  assert.match(fetch, /^fetch_font\(\) \{ timeout -k 10 180 bash -c '[^']*--download-only fonts-noto-cjk'; \}$/);
  // The download runs only when the cached package is missing or differs from Ubuntu's checksum, and its package is what the cache keeps.
  assert.match(attempts, /^sha256sum -c --status <<< '[a-f0-9]{64}  \.cache\/fonts-noto-cjk\.deb' \|\| \{ mkdir -p \.cache; fetch_font \|\| \{ .*; fetch_font; \}; cp \/var\/cache\/apt\/archives\/fonts-noto-cjk_\*\.deb \.cache\/fonts-noto-cjk\.deb; \}$/);
  assert.equal(attempts.match(/\bfetch_font\b/g).length, 2, "one try and one retry");
  assert.equal(install, "DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends ./.cache/fonts-noto-cjk.deb");
  const cache = job.steps.findIndex((s) => s.with?.path === ".cache/fonts-noto-cjk.deb");
  assert.match(job.steps[cache]?.uses ?? "", /^actions\/cache@/);
  assert.deepEqual(job.steps[cache].with, { path: ".cache/fonts-noto-cjk.deb", key: "fonts-noto-cjk-20230817-repack1-3" });
  assert.ok(cache < job.steps.findIndex((s) => s.run?.includes("fonts-noto-cjk")), "restored before the install");
});

test("ui-browser copies the Noto font rule under a name fontconfig loads, before it installs the font", () => {
  const { proofs } = JSON.parse(readFileSync("scripts/ci/proofs.json", "utf8"));
  const step = workflow.jobs["ui-browser"].steps.find((s) => s.run?.includes("fonts-noto-cjk")).run;
  for (const command of [step, proofs["ui-browser"], proofs["docs-browser"]]) {
    const copy = command.match(/cp (scripts\/ci\/(\S+)) \/etc\/fonts\/conf\.d\//);
    assert.ok(copy, "the rule is copied into conf.d");
    assert.match(copy[2], /^\d.*\.conf$/, "fontconfig skips conf.d names that do not start with a digit");
    assert.match(readFileSync(copy[1], "utf8"), /<match target="scan">/);
    assert.ok(copy.index < command.indexOf("apt-get install"), "copied before the install builds the font cache");
  }
});
