import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse as parseYaml } from "yaml";

const source = readFileSync(".github/workflows/ci.yml", "utf8");
const workflow = parseYaml(source);

test("ci.yml runs check -> pack -> clean-install-proof plus ui-browser on every branch/tag push and PR", () => {
  assert.ok("push" in workflow.on, "push trigger present");
  assert.equal(workflow.on.push?.branches, undefined, "push trigger must cover all branches, not only a subset");
  assert.equal(workflow.on.push?.tags, undefined, "push trigger must cover all tags as well as branches");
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
  for (const job of ["check", "pack", "clean-install-proof", "ui-browser", "windows-port", "windows-lockscreen", "windows-install", "windows-native"]) {
    assert.ok(gateNeeds.includes(job), `release-gate must require ${job}`);
  }
  assert.ok(!gateNeeds.includes("dependabot-refresh"), "dependabot-refresh must never gate release-gate");
});

test("release runs only on v* tag pushes after proof and gate pass, with no draft releases and no write perms on PRs", () => {
  const release = workflow.jobs.release;
  assert.ok(release, "release job present");
  assert.ok(release.needs.includes("clean-install-proof"), "release depends on clean-install-proof");
  assert.ok(release.needs.includes("release-gate"), "release depends on release-gate");
  assert.match(release.if, /github\.event_name == 'push'/);
  assert.match(release.if, /startsWith\(github\.ref, 'refs\/tags\/v'\)/);
  assert.deepEqual(release.permissions, { contents: "write" });

  const createStep = release.steps.find((s) => s.run?.includes("gh release create"));
  assert.ok(createStep, "release creates a GitHub release");
  assert.doesNotMatch(createStep.run, /--draft/, "CI must not create draft releases");

  for (const [name, job] of Object.entries(workflow.jobs)) {
    if (name === "release") continue;
    assert.notEqual(job.permissions?.contents, "write", `${name} must not grant contents: write`);
  }
});

test("ci.yml uses pnpm throughout and has no remaining npm ci or deleted site/smoke commands", () => {
  assert.doesNotMatch(source, /\bnpm ci\b/);
  assert.doesNotMatch(source, /\btest:smoke\b/);
  assert.doesNotMatch(source, /\btest:dist\b/);
  for (const name of ["check", "pack", "clean-install-proof", "ui-browser", "windows-port", "windows-lockscreen", "windows-install", "windows-native", "dependabot-refresh", "telegram"]) {
    const job = workflow.jobs[name];
    assert.ok(job.steps.some((s) => s.uses?.startsWith("pnpm/action-setup@")), `${name} sets up pnpm`);
    assert.ok(job.steps.some((s) => s.run?.startsWith("pnpm install --frozen-lockfile")), `${name} installs with frozen pnpm lockfile`);
  }
});
