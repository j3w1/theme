#!/usr/bin/env node
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { repoRoot, sha256 } from "../lib/fs.mjs";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const dirIdx = args.indexOf("--dir");
const pkgDir = dirIdx >= 0 ? path.resolve(args[dirIdx + 1]) : path.join(repoRoot, ".cache/packages");
const tagIdx = args.indexOf("--tag");
const tag = tagIdx >= 0 ? args[tagIdx + 1] : process.env.GITHUB_REF_NAME || null;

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

const requiredNotices = ["LICENSE.md", "THIRD-PARTY-NOTICES.md"];
assert.deepEqual(release.notices, requiredNotices, "release.json must list LICENSE.md and THIRD-PARTY-NOTICES.md");
for (const notice of requiredNotices) {
  const packed = execFileSync("tar", ["-xOf", tarballPath, `package/${notice}`]);
  assert.deepEqual(packed, readFileSync(path.join(repoRoot, "packages/ui", notice)), `Packed ${notice} differs from source`);
}

const skill = "skills/j3w1-ui/SKILL.md";
const packedSkill = execFileSync("tar", ["-xOf", tarballPath, `package/${skill}`]);
assert.deepEqual(packedSkill, readFileSync(path.join(repoRoot, skill)), `Packed ${skill} differs from source`);

if (tag) {
  const expectedTag = `v${release.version}`;
  if (!dryRun) {
    assert.equal(tag, expectedTag, `Tag ${tag} does not match packed package version ${release.version}`);
  }
}

console.log(`Verified single pack: ${release.name}@${release.version} (${release.file})`);
console.log(`  sha256:    ${actualSha256}`);
console.log(`  integrity: ${release.integrity}`);
console.log(`  bytes:     ${release.bytes}`);
console.log(`  notices:   ${requiredNotices.join(", ")}`);
if (dryRun) {
  const displayTag = tag || `v${release.version}`;
  console.log(`DRY RUN (no publish, no GitHub release created):`);
  console.log(`  npm publish ${tarballPath} --provenance --access public`);
  console.log(`  gh release create ${displayTag} ${tarballPath} ${releasePath} --verify-tag --generate-notes`);
}
