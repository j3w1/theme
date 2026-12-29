#!/usr/bin/env node
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { repoRoot, sha256 } from "../lib/fs.mjs";
import { checkBuilt, checkSources, loadRetired, MAX_PACKAGE_BYTES, validateRetired } from "../lib/release-scan.mjs";

export const REQUIRED_NOTICES = ["LICENSE.md", "THIRD-PARTY-NOTICES.md"];
export const SKILL_PATH = "skills/j3w1-ui/SKILL.md";

/** Verify theme.json, packed package.json, release.json, and git tag share one version. */
export function verifyVersionAlignment({ releaseVersion, packedVersion, themeVersion, tag, dryRun }) {
  assert.equal(packedVersion, releaseVersion, `Packed package.json version (${packedVersion}) !== release.json (${releaseVersion})`);
  const mismatches = [];
  if (themeVersion !== releaseVersion) {
    mismatches.push(`theme.json version (${themeVersion}) !== @j3w1/ui version (${releaseVersion})`);
  }
  if (tag && tag !== `v${releaseVersion}`) {
    mismatches.push(`Tag (${tag}) !== v${releaseVersion}`);
  }
  if (mismatches.length) {
    if (dryRun) {
      console.log(`DRY RUN version notice (enforced on live publish): ${mismatches.join("; ")}`);
    } else {
      throw new Error(`One-version contract violated: ${mismatches.join("; ")}`);
    }
  }
}

/** Verify docs/release-notes/v<version>.md exists, is non-empty, and starts with "## What's new". */
export function verifyReleaseNotes({ version, root = repoRoot }) {
  assert.ok(version, "verifyReleaseNotes requires a version");
  const relPath = path.posix.join("docs/release-notes", `v${version}.md`);
  const notesPath = path.join(root, "docs/release-notes", `v${version}.md`);
  assert.ok(existsSync(notesPath), `Missing required release notes file: ${relPath}`);
  const text = readFileSync(notesPath, "utf8").trim();
  assert.ok(text.length > 0, `Release notes file is empty: ${relPath}`);
  assert.match(text, /^## What's new\b/, `Release notes file ${relPath} must start with "## What's new"`);
  return notesPath;
}

/** Verify the tagged commit is reachable from origin/main before live publication. */
export function verifyMainReachability({ ref = "HEAD", mainRef = "origin/main", dryRun, exec = execFileSync }) {
  try {
    exec("git", ["merge-base", "--is-ancestor", ref, mainRef], { cwd: repoRoot, stdio: "ignore" });
    return true;
  } catch {
    if (dryRun) {
      console.log(`DRY RUN branch notice (enforced on live publish): ${ref} is not reachable from ${mainRef}`);
      return false;
    }
    throw new Error(`Release commit (${ref}) is not reachable from ${mainRef}; only merged main commits may be published`);
  }
}

/** Check whether <name>@<version> is already on npm; returns "absent" or "matched", or throws on integrity mismatch. */
export function checkNpmPublicationState({ name, version, expectedIntegrity, exec = execFileSync }) {
  let raw;
  try {
    raw = exec("npm", ["view", `${name}@${version}`, "dist.integrity", "--json"], {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (err) {
    const combined = `${err.stdout ?? ""}\n${err.stderr ?? ""}\n${err.message ?? ""}`;
    if (/E404|404 Not Found|is not in this registry/i.test(combined)) {
      return "absent";
    }
    throw err;
  }
  if (!raw) return "absent";
  const publishedIntegrity = JSON.parse(raw);
  assert.equal(
    publishedIntegrity,
    expectedIntegrity,
    `npm already has ${name}@${version} with different integrity (${publishedIntegrity} !== ${expectedIntegrity})`,
  );
  return "matched";
}

/**
 * Idempotently reconcile an existing GitHub release on retry:
 * - For each expected asset, verify digest of any existing asset (from GitHub's
 *   `digest` field or by downloading the asset if absent). Skip matching assets,
 *   upload only missing assets (never `--clobber`), and fail closed on any digest
 *   mismatch.
 * - If the existing release is still a draft (`isDraft === true`), publish it
 *   (`gh release edit <tag> --draft=false`) only after every expected asset is
 *   verified or uploaded.
 */
export function syncGitHubRelease({ tag, assets, exec = execFileSync }) {
  assert.ok(tag, "syncGitHubRelease requires --tag");
  const viewRaw = exec("gh", ["release", "view", tag, "--json", "isDraft,assets"], {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const existing = JSON.parse(viewRaw);
  const remoteAssets = Array.isArray(existing.assets) ? existing.assets : [];
  const uploaded = [];
  const skipped = [];
  const missing = [];

  // Pass 1: verify every existing remote asset before uploading any missing asset (fail closed).
  for (const asset of assets) {
    const found = remoteAssets.find((item) => item.name === asset.name);
    if (!found) {
      missing.push(asset);
      continue;
    }
    const expectedHex = createHash("sha256").update(readFileSync(asset.path)).digest("hex");
    const expectedDigest = `sha256:${expectedHex}`;
    let actualDigest = typeof found.digest === "string" && found.digest ? found.digest : null;
    if (!actualDigest) {
      const downloaded = exec("gh", ["release", "download", tag, "-p", asset.name, "-O", "-"], {
        cwd: repoRoot,
        maxBuffer: 64 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      });
      actualDigest = `sha256:${createHash("sha256").update(downloaded).digest("hex")}`;
    }
    assert.equal(
      actualDigest,
      expectedDigest,
      `Existing GitHub release asset ${asset.name} on ${tag} has mismatched digest (${actualDigest} !== ${expectedDigest})`,
    );
    skipped.push(asset.name);
  }

  // Pass 2: upload only missing assets (no --clobber) after all existing assets verified.
  for (const asset of missing) {
    exec("gh", ["release", "upload", tag, asset.path], {
      cwd: repoRoot,
      stdio: "inherit",
    });
    uploaded.push(asset.name);
  }

  let publishedDraft = false;
  if (existing.isDraft === true) {
    exec("gh", ["release", "edit", tag, "--draft=false"], {
      cwd: repoRoot,
      stdio: "inherit",
    });
    publishedDraft = true;
  }

  return { uploaded, skipped, publishedDraft };
}

export function verifyReleasePack({ pkgDir, tag = null, dryRun = false, mainRef = "origin/main", exec = execFileSync }) {
  const releasePath = path.join(pkgDir, "release.json");
  assert.ok(existsSync(releasePath), `Missing release metadata: ${releasePath}`);
  const release = JSON.parse(readFileSync(releasePath, "utf8"));

  const tarballs = readdirSync(pkgDir).filter((name) => name.endsWith(".tgz")).sort();
  assert.deepEqual(tarballs, [release.file], `Expected exactly one packed tarball (${release.file}), found: ${tarballs.join(", ")}`);

  const tarballPath = path.join(pkgDir, release.file);
  const bytes = readFileSync(tarballPath);
  const actualSha256 = sha256(bytes);
  assert.equal(actualSha256, release.sha256, `Tarball sha256 mismatch: ${actualSha256} !== ${release.sha256}`);
  assert.equal(bytes.length, release.bytes, `Tarball byte length mismatch: ${bytes.length} !== ${release.bytes}`);

  assert.deepEqual(release.notices, REQUIRED_NOTICES, "release.json must list LICENSE.md and THIRD-PARTY-NOTICES.md");
  for (const notice of REQUIRED_NOTICES) {
    const packed = execFileSync("tar", ["-xOf", tarballPath, `package/${notice}`]);
    assert.deepEqual(packed, readFileSync(path.join(repoRoot, "packages/ui", notice)), `Packed ${notice} differs from source`);
  }

  const packedSkill = execFileSync("tar", ["-xOf", tarballPath, `package/${SKILL_PATH}`]);
  assert.deepEqual(packedSkill, readFileSync(path.join(repoRoot, SKILL_PATH)), `Packed ${SKILL_PATH} differs from source`);

  const packedPkg = JSON.parse(execFileSync("tar", ["-xOf", tarballPath, "package/package.json"]).toString("utf8"));
  const themeManifest = JSON.parse(readFileSync(path.join(repoRoot, "theme.json"), "utf8"));

  verifyVersionAlignment({
    releaseVersion: release.version,
    packedVersion: packedPkg.version,
    themeVersion: themeManifest.version,
    tag,
    dryRun,
  });
  verifyReleaseNotes({ version: release.version });
  verifyMainReachability({ ref: "HEAD", mainRef, dryRun, exec });

  return { release, tarballPath, releasePath, actualSha256 };
}

/**
 * Scan what the release publishes for retired values and private material (platform.release-scan).
 * The package fails on every run. exports/ and the ports are reported, and fail with `release`.
 */
export async function scanRelease({ tarballPath, release = false }) {
  const bytes = readFileSync(tarballPath).length;
  assert.ok(bytes <= MAX_PACKAGE_BYTES, `The package has ${bytes} bytes; the limit is ${MAX_PACKAGE_BYTES}`);
  const list = await loadRetired();
  assert.deepEqual(validateRetired(list), [], "scripts/lib/retired-values.json is not valid");
  const scratch = mkdtempSync(path.join(os.tmpdir(), "j3w1-release-scan-"));
  try {
    const out = path.join(scratch, "package");
    mkdirSync(out);
    execFileSync("tar", ["-xf", tarballPath, "-C", out, "--strip-components=1"]);
    const { scanned } = await checkBuilt("package", out, list);
    return [`package: ${scanned} files, no retired value outside the named exceptions`, ...(await checkSources(list, { release }))];
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/**
 * Parse and validate CLI arguments upfront before any file I/O or external command (gh/npm/git/tar).
 * Mode flags (--dry-run, --check-npm-state, --sync-github-release) are mutually exclusive; any pair
 * or triple, missing option value, or unknown argument fails closed with code "CLI_USAGE" (exit 2).
 */
export function parseCliArgs(argv, env = process.env) {
  let dryRun = false;
  let checkNpm = false;
  let syncGh = false;
  let pkgDir = path.join(repoRoot, ".cache/packages");
  let tag = env.GITHUB_REF_NAME || null;
  /* Only the release job names the tag, also in its own dry run. */
  let release = false;

  const usageError = (message) => Object.assign(new Error(message), { code: "CLI_USAGE" });

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--check-npm-state") {
      checkNpm = true;
    } else if (arg === "--sync-github-release") {
      syncGh = true;
    } else if (arg === "--dir") {
      const value = argv[i + 1];
      if (!value || value.startsWith("-")) throw usageError("--dir requires a directory path.");
      pkgDir = path.resolve(value);
      i += 1;
    } else if (arg === "--tag") {
      const value = argv[i + 1];
      if (!value || value.startsWith("-")) throw usageError("--tag requires a tag name.");
      tag = value;
      release = true;
      i += 1;
    } else {
      throw usageError(`Unknown argument: ${arg}`);
    }
  }

  const activeModes = [
    dryRun ? "--dry-run" : null,
    checkNpm ? "--check-npm-state" : null,
    syncGh ? "--sync-github-release" : null,
  ].filter(Boolean);
  if (activeModes.length > 1) {
    throw usageError(`Conflicting mode flags cannot be combined: ${activeModes.join(", ")}.`);
  }

  const mode = checkNpm ? "check-npm-state" : syncGh ? "sync-github-release" : dryRun ? "dry-run" : "verify";
  return { mode, dryRun, checkNpm, syncGh, pkgDir, tag, release };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let cli;
  try {
    cli = parseCliArgs(process.argv.slice(2), process.env);
  } catch (err) {
    if (err?.code === "CLI_USAGE") {
      console.error(err.message);
      process.exit(2);
    }
    throw err;
  }
  const { dryRun, checkNpm, syncGh, pkgDir, tag, release: isRelease } = cli;

  if (checkNpm) {
    const release = JSON.parse(readFileSync(path.join(pkgDir, "release.json"), "utf8"));
    const state = checkNpmPublicationState({
      name: release.name,
      version: release.version,
      expectedIntegrity: release.integrity,
    });
    console.log(state);
    process.exit(0);
  }

  if (syncGh) {
    const releasePath = path.join(pkgDir, "release.json");
    const release = JSON.parse(readFileSync(releasePath, "utf8"));
    const tarballPath = path.join(pkgDir, release.file);
    const result = syncGitHubRelease({
      tag,
      assets: [
        { name: release.file, path: tarballPath },
        { name: "release.json", path: releasePath },
        { name: `site-${release.version}.tar.gz`, path: path.join(pkgDir, `site-${release.version}.tar.gz`) },
      ],
    });
    console.log(
      `GitHub release ${tag} reconciled: skipped=[${result.skipped.join(", ")}] uploaded=[${result.uploaded.join(", ")}] publishedDraft=${result.publishedDraft}`,
    );
    process.exit(0);
  }

  const { release, tarballPath, releasePath, actualSha256 } = verifyReleasePack({ pkgDir, tag, dryRun });
  console.log(`Verified single pack: ${release.name}@${release.version} (${release.file})`);
  console.log(`  sha256:    ${actualSha256}`);
  console.log(`  integrity: ${release.integrity}`);
  console.log(`  bytes:     ${release.bytes}`);
  console.log(`  notices:   ${REQUIRED_NOTICES.join(", ")}`);
  for (const line of await scanRelease({ tarballPath, release: isRelease })) console.log(`  scan:      ${line}`);
  if (dryRun) {
    const displayTag = tag || `v${release.version}`;
    const distTag = release.version.includes("-") ? " --tag next" : "";
    console.log(`DRY RUN (no publish, no GitHub release created):`);
    console.log(`  npm publish ${tarballPath} --provenance --access public${distTag}`);
    console.log(`  gh release create ${displayTag} ${tarballPath} ${releasePath} ${path.join(pkgDir, `site-${release.version}.tar.gz`)} --verify-tag --notes-file .cache/release-notes.md --generate-notes`);
  }
}
