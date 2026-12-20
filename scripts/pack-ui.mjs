import { execFileSync } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { repoRoot, sha256, stableJson } from "./lib/fs.mjs";
import { execPnpmSync, packedPackage } from "./tooling/npm.mjs";

const directory = path.join(repoRoot, ".cache/packages");
await fs.mkdir(directory, { recursive: true });
// A rejected repack must leave the last verified archive and digest intact.
const staging = await fs.mkdtemp(path.join(directory, ".pack-"));
try {
  const raw = execPnpmSync(
    ["--filter", "@j3w1/ui", "pack", "--pack-destination", staging, "--json"],
    { cwd: repoRoot, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  const result = packedPackage(raw, "@j3w1/ui");
  const tarballPath = path.isAbsolute(result.filename) ? result.filename : path.join(staging, result.filename);
  const tarballName = path.basename(tarballPath);
  const skill = "skills/j3w1-ui/SKILL.md";
  const packedSkill = execFileSync("tar", ["-xOf", tarballPath, `package/${skill}`]);
  if (!packedSkill.equals(await fs.readFile(path.join(repoRoot, skill)))) {
    throw new Error(`Packed ${skill} differs from the generated skill`);
  }
  console.log(`Verified ${skill} in ${tarballName}`);
  const notices = ["LICENSE.md", "THIRD-PARTY-NOTICES.md"];
  for (const notice of notices) {
    const packedNotice = execFileSync("tar", ["-xOf", tarballPath, `package/${notice}`]);
    if (!packedNotice.equals(await fs.readFile(path.join(repoRoot, "packages/ui", notice)))) {
      throw new Error(`Packed ${notice} differs from packages/ui/${notice}`);
    }
  }
  console.log(`Verified notices (${notices.join(", ")}) in ${tarballName}`);
  const packedPkg = JSON.parse(execFileSync("tar", ["-xOf", tarballPath, "package/package.json"], { encoding: "utf8" }));
  if (packedPkg.bin?.["j3w1-ui"] !== "./cli/j3w1-ui.mjs") {
    throw new Error(`Packed package.json missing bin["j3w1-ui"] === "./cli/j3w1-ui.mjs"`);
  }
  const cliEntries = ["cli/j3w1-ui.mjs", "cli/init.mjs", "cli/check.mjs", "cli/metadata.mjs", "cli/metadata.generated.json"];
  for (const entry of cliEntries) {
    const packed = execFileSync("tar", ["-xOf", tarballPath, `package/${entry}`]);
    if (!packed.equals(await fs.readFile(path.join(repoRoot, "packages/ui", entry)))) {
      throw new Error(`Packed ${entry} differs from packages/ui/${entry}`);
    }
  }
  console.log(`Verified bin j3w1-ui (${cliEntries.length} CLI files) in ${tarballName}`);
  const bytes = await fs.readFile(tarballPath);
  await fs.writeFile(
    path.join(staging, "release.json"),
    stableJson({
      name: result.name,
      version: result.version,
      file: tarballName,
      integrity: result.integrity ?? null,
      sha256: sha256(bytes),
      bytes: bytes.length,
      notices,
      publication: "npm trusted publishing (OIDC provenance) and GitHub release on v* tags",
    }),
  );
  await fs.rename(tarballPath, path.join(directory, tarballName));
  await fs.rename(path.join(staging, "release.json"), path.join(directory, "release.json"));
  console.log(`Prepared ${tarballName}: ${bytes.length} bytes`);
} finally {
  await fs.rm(staging, { recursive: true, force: true });
}
