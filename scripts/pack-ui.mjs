import { promises as fs } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { repoRoot, sha256, stableJson } from "./lib/fs.mjs";
import { packedPackage } from "./tooling/npm.mjs";

const directory = path.join(repoRoot, ".cache/packages");
await fs.mkdir(directory, { recursive: true });
const pnpmCmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const raw = execFileSync(
  pnpmCmd,
  ["--filter", "@j3w1/ui", "pack", "--pack-destination", directory, "--json"],
  { cwd: repoRoot, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
);
const result = packedPackage(raw, "@j3w1/ui");
const tarballPath = path.isAbsolute(result.filename) ? result.filename : path.join(directory, result.filename);
const tarballName = path.basename(tarballPath);
const bytes = await fs.readFile(tarballPath);
await fs.writeFile(
  path.join(directory, "release.json"),
  stableJson({
    name: result.name,
    version: result.version,
    file: tarballName,
    integrity: result.integrity ?? null,
    sha256: sha256(bytes),
    bytes: bytes.length,
    publication: "Owner release action on v* tags; this artifact does not assert registry publication",
  }),
);
console.log(`Prepared ${tarballName}: ${bytes.length} bytes`);
