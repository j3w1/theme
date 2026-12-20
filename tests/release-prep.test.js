import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import {
  checkNpmPublicationState,
  verifyMainReachability,
  verifyVersionAlignment,
} from "../scripts/ci/release-dry-run.mjs";

test("changesets config is configured for public @j3w1/ui releases on main", () => {
  const cfg = JSON.parse(readFileSync(".changeset/config.json", "utf8"));
  assert.equal(cfg.access, "public");
  assert.equal(cfg.baseBranch, "main");
  assert.equal(cfg.commit, false);
  assert.ok(Array.isArray(cfg.ignore) && cfg.ignore.includes("j3w1-theme"));
});

test("packages/ui ships LICENSE.md and THIRD-PARTY-NOTICES.md covering all required attributions", () => {
  const pkg = JSON.parse(readFileSync("packages/ui/package.json", "utf8"));
  assert.ok(pkg.files.includes("LICENSE.md"), "LICENSE.md must be in packages/ui files allowlist");
  assert.ok(pkg.files.includes("THIRD-PARTY-NOTICES.md"), "THIRD-PARTY-NOTICES.md must be in packages/ui files allowlist");

  const notices = readFileSync("packages/ui/THIRD-PARTY-NOTICES.md", "utf8");
  for (const required of [
    "Inter",
    "SIL Open Font License 1.1",
    "Hack Nerd Font",
    "JsBarcode",
    "Shiki",
    "pdfjs-dist",
    "Apache License 2.0",
    "Android",
    "Creative Commons Attribution 3.0",
  ]) {
    assert.ok(notices.includes(required), `THIRD-PARTY-NOTICES.md missing required attribution: ${required}`);
  }
});

test("release docs document SemVer boundaries, synchronized theme.json bump, and A37 npm distribution starting at 5.0.0", () => {
  const doc = readFileSync("docs/release.md", "utf8");
  for (const phrase of ["Vue component API", "Design tokens", "CLI", "trusted publishing", "id-token: write", "NPM_BOOTSTRAP_TOKEN", "theme.json"]) {
    assert.ok(doc.includes(phrase), `docs/release.md missing: ${phrase}`);
  }
  const consume = readFileSync("agents/consume.md", "utf8");
  assert.doesNotMatch(consume, /Until npm publication/i);
  assert.match(consume, /5\.0\.0.*@j3w1\/ui@<version>/s);
  const readme = readFileSync("README.md", "utf8");
  assert.doesNotMatch(readme, /npm publication is still an owner action/i);
  assert.match(readme, /Starting with `5\.0\.0`/);
});

test("release job binds registry-url for bootstrap token auth and handles idempotent retry", () => {
  const workflow = parseYaml(readFileSync(".github/workflows/ci.yml", "utf8"));
  const release = workflow.jobs.release;
  const setupNode = release.steps.find((s) => s.uses?.startsWith("actions/setup-node@"));
  assert.ok(setupNode, "release job sets up Node");
  assert.equal(setupNode.with["registry-url"], "https://registry.npmjs.org");
  const publishStep = release.steps.find((s) => s.run?.includes("npm publish"));
  assert.match(publishStep.run, /--check-npm-state/);
  const ghStep = release.steps.find((s) => s.run?.includes("gh release create"));
  assert.match(ghStep.run, /gh release view/);
  assert.match(ghStep.run, /gh release upload/);
});

test("verifyVersionAlignment enforces one-version contract in live mode and allows dry-run mismatches", () => {
  assert.doesNotThrow(() => verifyVersionAlignment({
    releaseVersion: "5.0.0", packedVersion: "5.0.0", themeVersion: "5.0.0", tag: "v5.0.0", dryRun: false,
  }));
  assert.throws(
    () => verifyVersionAlignment({
      releaseVersion: "5.0.0-alpha.0", packedVersion: "5.0.0-alpha.0", themeVersion: "4.0.0", tag: "v5.0.0-alpha.0", dryRun: false,
    }),
    /One-version contract violated/,
  );
  assert.throws(
    () => verifyVersionAlignment({
      releaseVersion: "5.0.0", packedVersion: "5.0.0", themeVersion: "5.0.0", tag: "v5.0.1", dryRun: false,
    }),
    /One-version contract violated/,
  );
  assert.doesNotThrow(() => verifyVersionAlignment({
    releaseVersion: "5.0.0-alpha.0", packedVersion: "5.0.0-alpha.0", themeVersion: "4.0.0", tag: "v5.0.0-alpha.0", dryRun: true,
  }));
});

test("verifyMainReachability rejects unmerged commits in live mode and reports cleanly in dry-run", () => {
  const okExec = () => "";
  const failExec = () => { throw new Error("not ancestor"); };
  assert.equal(verifyMainReachability({ dryRun: false, exec: okExec }), true);
  assert.throws(() => verifyMainReachability({ dryRun: false, exec: failExec }), /not reachable from origin\/main/);
  assert.equal(verifyMainReachability({ dryRun: true, exec: failExec }), false);
});

test("checkNpmPublicationState distinguishes absent, matching integrity, and mismatched integrity", () => {
  const notFound = () => {
    const err = new Error("npm error code E404");
    err.stderr = "npm error 404 Not Found - GET https://registry.npmjs.org/@j3w1%2fui";
    throw err;
  };
  assert.equal(
    checkNpmPublicationState({ name: "@j3w1/ui", version: "5.0.0", expectedIntegrity: "sha512-abc", exec: notFound }),
    "absent",
  );
  assert.equal(
    checkNpmPublicationState({ name: "@j3w1/ui", version: "5.0.0", expectedIntegrity: "sha512-abc", exec: () => '"sha512-abc"\n' }),
    "matched",
  );
  assert.throws(
    () => checkNpmPublicationState({ name: "@j3w1/ui", version: "5.0.0", expectedIntegrity: "sha512-abc", exec: () => '"sha512-other"\n' }),
    /different integrity/,
  );
});
