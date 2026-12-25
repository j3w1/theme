/* Shared built VitePress site helper for read-only tests.
   In CI (`linux-core`), `.github/workflows/ci.yml` builds the site once per
   shard and exports `J3W1_SITE_DIST`. When set, this helper verifies the
   prebuilt directory (fail-closed) and never mutates or deletes it.
   In standalone `node --test` / `pnpm test` runs, it memoizes a single
   isolated VitePress build per process under `.cache/site-dist-test-*`
   serialized by `withVitePressBuildLock` and cleans it up on teardown. */

import { spawnSync } from "node:child_process";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { repoRoot } from "../../scripts/lib/fs.mjs";
import { withVitePressBuildLock } from "../../site/lib/build-lock.mjs";

const REQUIRED_FILES = ["index.html", "404.html"];

/** @type {Promise<string> | null} */
let buildPromise = null;
/** @type {string | null} */
let ownedTempRoot = null;
let exitHookRegistered = false;

function registerExitCleanup() {
  if (exitHookRegistered) return;
  exitHookRegistered = true;
  process.once("exit", () => {
    if (!ownedTempRoot) return;
    try {
      fsSync.rmSync(ownedTempRoot, { recursive: true, force: true });
    } catch {
      // Best-effort fallback cleanup on process exit.
    }
    ownedTempRoot = null;
  });
}

async function assertBuiltSite(dir, sourceLabel) {
  for (const rel of REQUIRED_FILES) {
    try {
      await fs.access(path.join(dir, rel));
    } catch (err) {
      throw new Error(
        `${sourceLabel} (${dir}) is missing required built site file ${rel}: ${err?.message ?? err}`,
      );
    }
  }
}

/**
 * Return the path to a read-only built VitePress site directory.
 * Callers MUST NOT mutate files inside the returned directory; copy first if
 * testing negative mutations.
 *
 * @returns {Promise<string>}
 */
export async function getSharedSiteDist() {
  const envDist = process.env.J3W1_SITE_DIST?.trim();
  if (envDist) {
    const resolved = path.resolve(envDist);
    await assertBuiltSite(resolved, "J3W1_SITE_DIST");
    return resolved;
  }

  if (!buildPromise) {
    buildPromise = (async () => {
      const cacheRoot = path.join(repoRoot, ".cache");
      await fs.mkdir(cacheRoot, { recursive: true });
      const tempRoot = await fs.mkdtemp(path.join(cacheRoot, "site-dist-test-"));
      ownedTempRoot = tempRoot;
      registerExitCleanup();

      const distDir = path.join(tempRoot, "dist");
      const cacheDir = path.join(tempRoot, "cache");
      try {
        await withVitePressBuildLock(() => {
          const res = spawnSync(
            "pnpm",
            ["exec", "vitepress", "build", "site", "--outDir", distDir, "--cacheDir", cacheDir],
            {
              cwd: repoRoot,
              encoding: "utf8",
            },
          );
          if (res.error) throw res.error;
          if (res.status !== 0) {
            throw new Error(
              `Shared VitePress site build failed (exit ${res.status}):\n${res.stdout ?? ""}\n${res.stderr ?? ""}`,
            );
          }
        });
        await assertBuiltSite(distDir, "Shared VitePress site build");
        return distDir;
      } catch (err) {
        await fs.rm(tempRoot, { recursive: true, force: true }).catch(() => {});
        if (ownedTempRoot === tempRoot) ownedTempRoot = null;
        buildPromise = null;
        throw err;
      }
    })();
  }

  return buildPromise;
}

/**
 * Clean up the temporary site build created by this helper, if any.
 * Strictly a no-op when `J3W1_SITE_DIST` was provided externally.
 *
 * @returns {Promise<void>}
 */
export async function cleanupSharedSiteDist() {
  if (!ownedTempRoot) {
    buildPromise = null;
    return;
  }
  const rootToRemove = ownedTempRoot;
  ownedTempRoot = null;
  buildPromise = null;
  await fs.rm(rootToRemove, { recursive: true, force: true });
}
