#!/usr/bin/env node
// Packs the built site as one release file, and puts the packed sites of all releases together for GitHub Pages.
//   --pack      dist/ -> <dir>/site-<version>.tar.gz; the version is the packed package's (release.json)
//   --assemble  every <sites>/site-<version>.tar.gz -> <out>, with the newest release at the root (docs.sync)

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { assembleVersionedSite, compareVersionsDesc, exportVersionedSite, isValidVersion } from "../../site/lib/versions.mjs";

export const siteAsset = (version) => `site-${version}.tar.gz`;

/** The newest stable release; a prerelease only when there is no stable one. */
export function currentRelease(versions) {
  const newest = [...versions].sort(compareVersionsDesc);
  return newest.find((version) => !version.includes("-")) ?? newest[0];
}

/** The same input gives the same bytes, so a repeated release job accepts the file it uploaded before. */
export function packSite({ dist, dir }) {
  const { version } = JSON.parse(readFileSync(path.join(dir, "release.json"), "utf8"));
  if (!isValidVersion(version)) throw new Error(`release.json has no valid version: ${JSON.stringify(version)}`);
  const file = path.join(dir, siteAsset(version));
  execFileSync("tar", [
    "--sort=name", "--mtime=@0", "--owner=0", "--group=0", "--numeric-owner", "--mode=u=rwX,go=rX",
    "--use-compress-program=gzip -9n", "-cf", file, "-C", dist, ".",
  ]);
  return file;
}

export async function assembleSites({ sites, out }) {
  const scratch = mkdtempSync(path.join(os.tmpdir(), "j3w1-site-release-"));
  try {
    const releases = {};
    for (const name of readdirSync(sites).sort()) {
      const version = /^site-(.+)\.tar\.gz$/.exec(name)?.[1];
      if (version === undefined) continue;
      if (!isValidVersion(version)) throw new Error(`Not a release version: ${name}`);
      releases[version] = path.join(scratch, "releases", version);
      mkdirSync(releases[version], { recursive: true });
      execFileSync("tar", ["-xzf", path.join(sites, name), "-C", releases[version]]);
    }
    const versions = Object.keys(releases);
    if (!versions.length) throw new Error(`No site-<version>.tar.gz in ${sites}`);
    const currentVersion = currentRelease(versions);
    const storeDir = path.join(scratch, "store");
    await assembleVersionedSite({ releases, outDir: storeDir, currentVersion });
    await exportVersionedSite({ outDir: storeDir, exportDir: path.resolve(out) });
    return { currentVersion, versions: versions.sort(compareVersionsDesc) };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      pack: { type: "boolean" },
      assemble: { type: "boolean" },
      dist: { type: "string", default: "dist" },
      dir: { type: "string", default: ".cache/packages" },
      sites: { type: "string", default: ".cache/packages" },
      out: { type: "string", default: ".cache/site" },
    },
  });
  if (values.pack === values.assemble) throw new Error("Give exactly one of --pack and --assemble");
  if (values.pack) {
    console.log(`Packed ${packSite(values)}`);
  } else {
    const { currentVersion, versions } = await assembleSites(values);
    console.log(`Site ${values.out}: ${currentVersion} at the root; releases: ${versions.join(", ")}`);
  }
}
