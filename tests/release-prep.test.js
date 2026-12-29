import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import {
  checkNpmPublicationState,
  syncGitHubRelease,
  verifyMainReachability,
  verifyReleaseNotes,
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
    "portions adapted from JsBarcode",
    "Copyright (c) 2016 Johan Lindell",
    "Permission is hereby granted, free of charge",
    "Vue",
    "Shiki",
    "pdfjs-dist",
    "Apache License 2.0",
    "Android",
    "Creative Commons Attribution 3.0",
    "Product names, logos and brands are property of",
  ]) {
    assert.ok(notices.includes(required), `THIRD-PARTY-NOTICES.md missing required attribution: ${required}`);
  }
});

test("release docs document SemVer boundaries, synchronized theme.json bump, and A37 npm distribution starting at 5.0.0", () => {
  const doc = readFileSync("docs/release.md", "utf8");
  for (const phrase of [
    "Vue component API",
    "Design tokens",
    "CLI",
    "trusted publishing",
    "id-token: write",
    "NPM_BOOTSTRAP_TOKEN",
    "theme.json",
    "node scripts/ci/release-dry-run.mjs --dry-run",
    "#368",
  ]) {
    assert.ok(doc.includes(phrase), `docs/release.md missing: ${phrase}`);
  }
  const consume = readFileSync("agents/consume.md", "utf8");
  assert.doesNotMatch(consume, /Until npm publication/i);
  assert.match(consume, /5\.0\.0.*@j3w1\/ui@<version>/s);
  const readme = readFileSync("README.md", "utf8");
  assert.doesNotMatch(readme, /npm publication is still an owner action/i);
  assert.match(readme, /Starting with `5\.0\.0`/);
});

test("npm job binds registry-url for bootstrap token auth and handles idempotent retry", () => {
  const workflow = parseYaml(readFileSync(".github/workflows/ci.yml", "utf8"));
  const { release, npm } = workflow.jobs;
  const setupNode = npm.steps.find((s) => s.uses?.startsWith("actions/setup-node@"));
  assert.ok(setupNode, "npm job sets up Node");
  assert.equal(setupNode.with["registry-url"], "https://registry.npmjs.org");
  const publishStep = npm.steps.find((s) => s.run?.includes("npm publish"));
  assert.match(publishStep.run, /--check-npm-state/);
  const ghStep = release.steps.find((s) => s.run?.includes("gh release create"));
  assert.match(ghStep.run, /gh release view/);
  assert.match(ghStep.run, /--sync-github-release/);
  assert.doesNotMatch(ghStep.run, /--clobber/, "GitHub retry must never unconditionally --clobber published assets");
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

test("verifyReleaseNotes requires docs/release-notes/v<version>.md starting with ## What's new", async () => {
  const { mkdirSync } = await import("node:fs");
  const theme = JSON.parse(readFileSync("theme.json", "utf8"));
  assert.doesNotThrow(() => verifyReleaseNotes({ version: theme.version }));

  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-release-notes-"));
  try {
    assert.throws(
      () => verifyReleaseNotes({ version: "9.9.9", root: tmpDir }),
      /Missing required release notes file: docs\/release-notes\/v9\.9\.9\.md/,
    );

    const notesDir = path.join(tmpDir, "docs", "release-notes");
    mkdirSync(notesDir, { recursive: true });
    const notesPath = path.join(notesDir, "v9.9.9.md");

    writeFileSync(notesPath, "   \n");
    assert.throws(
      () => verifyReleaseNotes({ version: "9.9.9", root: tmpDir }),
      /Release notes file is empty/,
    );

    writeFileSync(notesPath, "## Summary\n\nMissing required heading.\n");
    assert.throws(
      () => verifyReleaseNotes({ version: "9.9.9", root: tmpDir }),
      /must start with "## What's new"/,
    );

    writeFileSync(notesPath, "## What's new\n\nPlain words about changes, trade-offs, and how to update.\n");
    assert.equal(verifyReleaseNotes({ version: "9.9.9", root: tmpDir }), notesPath);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("release docs and workflow require release notes and Orca description review", () => {
  const doc = readFileSync("docs/release.md", "utf8");
  assert.match(doc, /docs\/release-notes\/v<version>\.md.*required/i);
  assert.ok(doc.includes("## What's new"));
  assert.match(doc, /Orca plugin description.*same release change/i);

  const workflow = parseYaml(readFileSync(".github/workflows/ci.yml", "utf8"));
  const ghStep = workflow.jobs.release.steps.find((s) => s.run?.includes("gh release create"));
  assert.match(ghStep.run, /test -s "\$own"/);
  assert.doesNotMatch(ghStep.run, /if \[ -f "\$own" \]/);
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

test("syncGitHubRelease verifies existing asset digests, uploads only missing assets without --clobber, publishes drafts, and fails on mismatch", () => {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-gh-sync-"));
  try {
    const tgzPath = path.join(tmpDir, "j3w1-ui-5.0.0.tgz");
    const jsonPath = path.join(tmpDir, "release.json");
    writeFileSync(tgzPath, "tarball-bytes");
    writeFileSync(jsonPath, '{"version":"5.0.0"}\n');
    const tgzSha = `sha256:${createHash("sha256").update("tarball-bytes").digest("hex")}`;
    const jsonSha = `sha256:${createHash("sha256").update('{"version":"5.0.0"}\n').digest("hex")}`;
    const assets = [
      { name: "j3w1-ui-5.0.0.tgz", path: tgzPath },
      { name: "release.json", path: jsonPath },
    ];

    // Case 1: draft release with 1 matching asset and 1 missing -> skips matching, uploads missing without --clobber, publishes draft.
    const calls1 = [];
    const res1 = syncGitHubRelease({
      tag: "v5.0.0",
      assets,
      exec: (cmd, args) => {
        calls1.push([cmd, ...args]);
        if (args[0] === "release" && args[1] === "view") {
          return JSON.stringify({ isDraft: true, assets: [{ name: "j3w1-ui-5.0.0.tgz", digest: tgzSha }] });
        }
        return "";
      },
    });
    assert.deepEqual(res1, { uploaded: ["release.json"], skipped: ["j3w1-ui-5.0.0.tgz"], publishedDraft: true });
    assert.deepEqual(calls1, [
      ["gh", "release", "view", "v5.0.0", "--json", "isDraft,assets"],
      ["gh", "release", "upload", "v5.0.0", jsonPath],
      ["gh", "release", "edit", "v5.0.0", "--draft=false"],
    ]);

    // Case 2: published release with both matching assets -> no upload, no edit.
    const calls2 = [];
    const res2 = syncGitHubRelease({
      tag: "v5.0.0",
      assets,
      exec: (cmd, args) => {
        calls2.push([cmd, ...args]);
        if (args[0] === "release" && args[1] === "view") {
          return JSON.stringify({
            isDraft: false,
            assets: [
              { name: "j3w1-ui-5.0.0.tgz", digest: tgzSha },
              { name: "release.json", digest: jsonSha },
            ],
          });
        }
        return "";
      },
    });
    assert.deepEqual(res2, { uploaded: [], skipped: ["j3w1-ui-5.0.0.tgz", "release.json"], publishedDraft: false });
    assert.equal(calls2.length, 1);

    // Case 3: digest mismatch on existing asset -> fails closed, no upload, no edit.
    const calls3 = [];
    assert.throws(
      () => syncGitHubRelease({
        tag: "v5.0.0",
        assets,
        exec: (cmd, args) => {
          calls3.push([cmd, ...args]);
          if (args[0] === "release" && args[1] === "view") {
            return JSON.stringify({ isDraft: true, assets: [{ name: "j3w1-ui-5.0.0.tgz", digest: "sha256:0000" }] });
          }
          return "";
        },
      }),
      /mismatched digest/,
    );
    assert.equal(calls3.length, 1);

    // Case 4 (a3.1): first asset missing, second asset exists with mismatched digest -> zero uploads, fails closed.
    const calls4 = [];
    assert.throws(
      () => syncGitHubRelease({
        tag: "v5.0.0",
        assets,
        exec: (cmd, args) => {
          calls4.push([cmd, ...args]);
          if (args[0] === "release" && args[1] === "view") {
            return JSON.stringify({ isDraft: false, assets: [{ name: "release.json", digest: "sha256:bad0" }] });
          }
          return "";
        },
      }),
      /mismatched digest/,
    );
    assert.equal(calls4.length, 1, "Must verify all existing assets before uploading any missing asset");
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("release-dry-run CLI rejects every conflicting mode combination and bad argument with exit 2 before any external call (a4.1, a4.2)", async () => {
  const { spawnSync } = await import("node:child_process");
  const { chmodSync, existsSync, mkdirSync } = await import("node:fs");
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-cli-flags-"));
  const binDir = path.join(tmpDir, "bin");
  const logFile = path.join(tmpDir, "external-calls.log");
  try {
    mkdirSync(binDir, { recursive: true });
    for (const cmd of ["gh", "npm", "git", "tar"]) {
      const shim = path.join(binDir, cmd);
      writeFileSync(shim, `#!/bin/sh\necho "${cmd} $*" >> "${logFile}"\nexit 99\n`);
      chmodSync(shim, 0o755);
    }
    const env = { ...process.env, PATH: `${binDir}:${process.env.PATH || ""}` };
    const cases = [
      {
        label: "--sync-github-release + --dry-run",
        args: ["--sync-github-release", "--dry-run", "--tag", "v5.0.0"],
        pattern: /Conflicting mode flags cannot be combined: --dry-run, --sync-github-release/,
      },
      {
        label: "--check-npm-state + --dry-run",
        args: ["--check-npm-state", "--dry-run"],
        pattern: /Conflicting mode flags cannot be combined: --dry-run, --check-npm-state/,
      },
      {
        label: "--check-npm-state + --sync-github-release",
        args: ["--check-npm-state", "--sync-github-release", "--tag", "v5.0.0"],
        pattern: /Conflicting mode flags cannot be combined: --check-npm-state, --sync-github-release/,
      },
      {
        label: "--check-npm-state + --sync-github-release + --dry-run",
        args: ["--check-npm-state", "--sync-github-release", "--dry-run", "--tag", "v5.0.0"],
        pattern: /Conflicting mode flags cannot be combined: --dry-run, --check-npm-state, --sync-github-release/,
      },
      {
        label: "--dir without value",
        args: ["--dir"],
        pattern: /--dir requires a directory path/,
      },
      {
        label: "--tag without value",
        args: ["--tag", "--dry-run"],
        pattern: /--tag requires a tag name/,
      },
      {
        label: "unknown flag",
        args: ["--unknown-flag"],
        pattern: /Unknown argument: --unknown-flag/,
      },
    ];
    for (const { label, args, pattern } of cases) {
      const res = spawnSync(
        process.execPath,
        ["scripts/ci/release-dry-run.mjs", ...args],
        { encoding: "utf8", env },
      );
      assert.equal(res.status, 2, `${label}: expected exact exit code 2, got ${res.status} (stderr=${res.stderr})`);
      assert.match(res.stderr, pattern, `${label}: unexpected stderr`);
      assert.equal(existsSync(logFile), false, `${label}: external command was invoked before flag validation`);
    }
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});
