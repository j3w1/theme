/* Cross-process build lock for VitePress builds.
   Locked VitePress 2.0.0-alpha.21 uses site/.vitepress/.temp for SSR bundles
   and removes it on exit regardless of --outDir/--cacheDir, so concurrent
   VitePress builds in the same checkout must be serialized.

   Uses atomic directory publication (`rename(stageDir, lockDir)` where
   `stageDir` already contains `owner-<token>.json`). On POSIX, renaming onto a
   non-empty `lockDir` atomically fails with ENOTEMPTY/EEXIST. Dead-owner
   recovery only unlinks the dead owner's exact `owner-<deadToken>.json` entry
   and calls non-recursive `rmdir(lockDir)` so competing recoverers can never
   remove a replacement live holder's lock, and live PIDs are never evicted by
   age. */

import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const DEFAULT_LOCK_DIR = path.join(rootDir, ".cache", "vitepress-build.lock");

const OWNER_FILE_RE = /^owner-(.+)\.json$/;

/**
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * @param {unknown} pid
 * @returns {boolean}
 */
function defaultIsPidAlive(pid) {
  if (typeof pid !== "number" || !Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    const code = /** @type {{ code?: string }} */ (err)?.code;
    return code === "EPERM";
  }
}

/**
 * @param {string} raw
 * @returns {{ pid: number, token: string } | null}
 */
function parseOwnerRecord(raw) {
  try {
    const parsed = /** @type {{ pid?: unknown, token?: unknown }} */ (JSON.parse(raw));
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.pid === "number" &&
      Number.isInteger(parsed.pid) &&
      parsed.pid > 0 &&
      typeof parsed.token === "string" &&
      parsed.token.length > 0
    ) {
      return { pid: parsed.pid, token: parsed.token };
    }
  } catch {
    // Missing or unreadable metadata.
  }
  return null;
}

/**
 * Inspect an existing lock directory and remove only dead-owner metadata files
 * (never a live PID, regardless of age) plus empty directories via non-recursive
 * rmdir. Competing recoverers cannot disrupt a live replacement lock.
 *
 * @param {string} lockDir
 * @param {number} orphanGraceMs
 * @param {(pid: number) => boolean} isPidAlive
 * @returns {Promise<boolean>}
 */
async function tryRecoverDeadLock(lockDir, orphanGraceMs, isPidAlive) {
  let entries;
  try {
    entries = await fs.readdir(lockDir);
  } catch (err) {
    if (/** @type {{ code?: string }} */ (err)?.code === "ENOENT") return true;
    return false;
  }

  const ownerFiles = entries.filter((name) => name === "owner.json" || OWNER_FILE_RE.test(name));
  let removedAny = false;

  if (ownerFiles.length > 0) {
    for (const entryName of ownerFiles) {
      const entryPath = path.join(lockDir, entryName);
      let raw;
      try {
        raw = await fs.readFile(entryPath, "utf8");
      } catch {
        continue;
      }
      const owner = parseOwnerRecord(raw);
      if (owner) {
        // NEVER evict a lock whose recorded PID is still alive, regardless of age.
        if (!isPidAlive(owner.pid)) {
          await fs.unlink(entryPath).catch(() => {});
          removedAny = true;
        }
      } else {
        try {
          const stat = await fs.stat(entryPath);
          if (Date.now() - stat.mtimeMs >= orphanGraceMs) {
            await fs.unlink(entryPath).catch(() => {});
            removedAny = true;
          }
        } catch {
          // Entry already removed.
        }
      }
    }

    if (removedAny) {
      try {
        await fs.rmdir(lockDir);
        return true;
      } catch (err) {
        return /** @type {{ code?: string }} */ (err)?.code === "ENOENT";
      }
    }
    return false;
  }

  // Empty lockDir (or directory with no owner record): only non-recursive rmdir after grace period.
  if (entries.length === 0) {
    try {
      const stat = await fs.stat(lockDir);
      if (Date.now() - stat.mtimeMs >= orphanGraceMs) {
        try {
          await fs.rmdir(lockDir);
          return true;
        } catch (err) {
          return /** @type {{ code?: string }} */ (err)?.code === "ENOENT";
        }
      }
    } catch (err) {
      if (/** @type {{ code?: string }} */ (err)?.code === "ENOENT") return true;
    }
  }
  return false;
}

/**
 * Run a VitePress build callback while holding an ownership-safe atomic
 * cross-process directory lock under .cache/vitepress-build.lock.
 *
 * @template T
 * @param {() => T | Promise<T>} fn
 * @param {{
 *   lockDir?: string,
 *   timeoutMs?: number,
 *   staleMs?: number,
 *   pollMs?: number,
 *   isPidAlive?: (pid: number) => boolean,
 * }} [options={}]
 * @returns {Promise<T>}
 */
export async function withVitePressBuildLock(fn, options = {}) {
  const lockDir = options.lockDir ?? DEFAULT_LOCK_DIR;
  const timeoutMs = options.timeoutMs ?? 120_000;
  const orphanGraceMs = Math.min(options.staleMs ?? 5_000, 5_000);
  const pollMs = options.pollMs ?? 100;
  const isPidAlive = options.isPidAlive ?? defaultIsPidAlive;

  await fs.mkdir(path.dirname(lockDir), { recursive: true });

  const token = `${process.pid}-${crypto.randomBytes(8).toString("hex")}`;
  const ownerFileName = `owner-${token}.json`;
  const stageDir = `${lockDir}.stage-${token}`;

  await fs.mkdir(stageDir);
  try {
    await fs.writeFile(
      path.join(stageDir, ownerFileName),
      JSON.stringify({ pid: process.pid, createdAt: Date.now(), token }),
      "utf8",
    );
  } catch (err) {
    await fs.rm(stageDir, { recursive: true, force: true }).catch(() => {});
    throw err;
  }

  const deadline = Date.now() + timeoutMs;
  let acquired = false;
  try {
    while (true) {
      try {
        await fs.rename(stageDir, lockDir);
        acquired = true;
        break;
      } catch (err) {
        const code = /** @type {{ code?: string }} */ (err)?.code;
        if (code !== "EEXIST" && code !== "ENOTEMPTY" && code !== "EPERM" && code !== "EACCES") {
          throw err;
        }

        const recovered = await tryRecoverDeadLock(lockDir, orphanGraceMs, isPidAlive);

        const remaining = deadline - Date.now();
        if (remaining <= 0) {
          throw new Error(`Timed out after ${timeoutMs}ms waiting for VitePress build lock: ${lockDir}`);
        }
        if (recovered) continue;
        await sleep(Math.min(pollMs, remaining));
        if (Date.now() >= deadline) {
          throw new Error(`Timed out after ${timeoutMs}ms waiting for VitePress build lock: ${lockDir}`);
        }
      }
    }

    return await fn();
  } finally {
    if (acquired) {
      await fs.unlink(path.join(lockDir, ownerFileName)).catch(() => {});
      await fs.rmdir(lockDir).catch(() => {});
    } else {
      await fs.rm(stageDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
