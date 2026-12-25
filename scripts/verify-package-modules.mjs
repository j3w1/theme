#!/usr/bin/env node
// Runs after pack-ui.mjs, on the archive it prepared: checks the packed module graph of @j3w1/ui (#556, A173).
import { execFileSync } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { repoRoot } from "./lib/fs.mjs";
import { CORE_GZIP_LIMIT_BYTES, assertSizeLimit, verifyPackageModules } from "./lib/package-modules.mjs";

const directory = path.join(repoRoot, ".cache/packages");
const { file: archive } = JSON.parse(await fs.readFile(path.join(directory, "release.json"), "utf8"));
const unpacked = await fs.mkdtemp(path.join(directory, ".modules-"));
try {
  execFileSync("tar", ["-xf", path.join(directory, archive), "-C", unpacked, "package/dist"]);
  const dist = path.join(unpacked, "package/dist");
  const modules = new Map();
  for (const file of await fs.readdir(dist, { recursive: true })) {
    if (file.endsWith(".js")) modules.set(file.split(path.sep).join("/"), await fs.readFile(path.join(dist, file), "utf8"));
  }
  const components = (await fs.readdir(path.join(repoRoot, "packages/ui/src/components")))
    .filter((file) => /^J3\w+\.vue$/.test(file))
    .map((file) => file.slice(0, -4));
  const graph = verifyPackageModules(modules, components);
  console.log(`Verified ${graph.modules} modules in ${archive} (${components.length} components; whole core entry ${graph.coreModules} modules, ${graph.coreGzipBytes} B of ${CORE_GZIP_LIMIT_BYTES} B gzip summed per module)`);
  assertSizeLimit("The whole core entry", graph.coreGzipBytes, CORE_GZIP_LIMIT_BYTES);
} finally {
  await fs.rm(unpacked, { recursive: true, force: true });
}
