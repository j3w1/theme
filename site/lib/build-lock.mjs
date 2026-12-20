/* Cross-process build lock for VitePress builds.
   Locked VitePress 2.0.0-alpha.21 uses site/.vitepress/.temp for SSR bundles
   and removes it on exit regardless of --outDir/--cacheDir, so concurrent
   VitePress builds in the same checkout must be serialized. */

import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const DEFAULT_LOCK_DIR = path.join(rootDir, ".cache", "vitepress-build.lock");

const OWNER_FILE = "owner.json";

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
function isPidAlive(pid) {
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
 * Check whether an existing lock directory is stale (dead holder PID or older
 * than staleMs) and atomically reclaim it if so.
 *
 * @param {string} lockDir
 * @param {number} staleMs
 * @returns {Promise<boolean>}
 */
async function tryRecoverStaleLock(lockDir, staleMs) {
  let stat;
  try {
    stat = await fs.stat(lockDir);
  } catch (err) {
    if (/** @type {{ code?: string }} */ (err)?.code === "ENOENT") return true;
    return false;
  }

  const now = Date.now();
  let stale = false;

  try {
    const raw = await fs.readFile(path.join(lockDir, OWNER_FILE), "utf8");
    const owner = /** @type {{ pid?: unknown, createdAt?: unknown }} */ (JSON.parse(raw));
    const deadOwner = typeof owner.pid === "number" && !isPidAlive(owner.pid);
    const expiredOwner = typeof owner.createdAt === "number" && now - owner.createdAt >= staleMs;
    stale = deadOwner || expiredOwner;
  } catch {
    // Missing or unreadable owner.json: allow a short grace window for the
    // acquiring process to write owner.json before treating the dir as stale.
    const graceMs = Math.min(staleMs, 5_000);
    stale = now - stat.mtimeMs >= graceMs;
  }

  if (!stale) return false;

  const stalePath = `${lockDir}.stale-${process.pid}-${crypto.randomBytes(6).toString("hex")}`;
  try {
    await fs.rename(lockDir, stalePath);
  } catch (err) {
    const code = /** @type {{ code?: string }} */ (err)?.code;
    if (code === "ENOENT") return true;
    return false;
  }

  try {
    await fs.rm(stalePath, { recursive: true, force: true });
  } catch {
    // Best-effort cleanup of renamed stale lock directory.
  }
  return true;
}

/**
 * Run a VitePress build callback while holding an atomic cross-process
 * directory lock under .cache/vitepress-build.lock.
 *
 * @template T
 * @param {() => T | Promise<T>} fn
 * @param {{
 *   lockDir?: string,
 *   timeoutMs?: number,
 *   staleMs?: number,
 *   pollMs?: number,
 * }} [options={}]
 * @returns {Promise<T>}
 */
export async function withVitePressBuildLock(fn, options = {}) {
  const lockDir = options.lockDir ?? DEFAULT_LOCK_DIR;
  const timeoutMs = options.timeoutMs ?? 120_000;
  const staleMs = options.staleMs ?? 300_000;
  const pollMs = options.pollMs ?? 100;

  await fs.mkdir(path.dirname(lockDir), { recursive: true });

  const token = `${process.pid}-${crypto.randomBytes(8).toString("hex")}`;
  const ownerPath = path.join(lockDir, OWNER_FILE);
  const deadline = Date.now() + timeoutMs;

  while (true) {
    try {
      await fs.mkdir(lockDir);
      break;
    } catch (err) {
      const code = /** @type {{ code?: string }} */ (err)?.code;
      if (code !== "EEXIST") throw err;

      const recovered = await tryRecoverStaleLock(lockDir, staleMs);
      if (recovered) continue;

      if (Date.now() >= deadline) {
        throw new Error(`Timed out after ${timeoutMs}ms waiting for VitePress build lock: ${lockDir}`);
      }
      await sleep(pollMs);
    }
  }

  let wroteOwner = false;
  try {
    await fs.writeFile(
      ownerPath,
      JSON.stringify({ pid: process.pid, createdAt: Date.now(), token }),
      "utf8",
    );
    wroteOwner = true;
    return await fn();
  } finally {
    let ownsLock = !wroteOwner;
    if (wroteOwner) {
      try {
        const raw = await fs.readFile(ownerPath, "utf8");
        const owner = /** @type {{ token?: unknown }} */ (JSON.parse(raw));
        ownsLock = owner.token === token;
      } catch {
        ownsLock = false;
      }
    }
    if (ownsLock) {
      await fs.rm(lockDir, { recursive: true, force: true });
    }
  }
}
