#!/usr/bin/env node
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { repoRoot, sha256 } from "../lib/fs.mjs";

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
  verifyMainReachability({ ref: "HEAD", mainRef, dryRun, exec });

  return { release, tarballPath, releasePath, actualSha256 };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const checkNpm = args.includes("--check-npm-state");
  const dirIdx = args.indexOf("--dir");
  const pkgDir = dirIdx >= 0 ? path.resolve(args[dirIdx + 1]) : path.join(repoRoot, ".cache/packages");
  const tagIdx = args.indexOf("--tag");
  const tag = tagIdx >= 0 ? args[tagIdx + 1] : process.env.GITHUB_REF_NAME || null;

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

  const { release, tarballPath, releasePath, actualSha256 } = verifyReleasePack({ pkgDir, tag, dryRun });
  console.log(`Verified single pack: ${release.name}@${release.version} (${release.file})`);
  console.log(`  sha256:    ${actualSha256}`);
  console.log(`  integrity: ${release.integrity}`);
  console.log(`  bytes:     ${release.bytes}`);
  console.log(`  notices:   ${REQUIRED_NOTICES.join(", ")}`);
  if (dryRun) {
    const displayTag = tag || `v${release.version}`;
    const distTag = release.version.includes("-") ? " --tag next" : "";
    console.log(`DRY RUN (no publish, no GitHub release created):`);
    console.log(`  npm publish ${tarballPath} --provenance --access public${distTag}`);
    console.log(`  gh release create ${displayTag} ${tarballPath} ${releasePath} --verify-tag --generate-notes`);
  }
}
