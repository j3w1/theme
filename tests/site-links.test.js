import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import { parse } from "parse5";
import { readJson, readText, repoRoot } from "../scripts/lib/fs.mjs";
import { plan as ciPlan } from "../scripts/ci/select.mjs";
import { attribute, walkMarkup } from "../scripts/lib/markup.mjs";
import { cleanupSharedSiteDist, getSharedSiteDist } from "./helpers/site-dist.mjs";

const LITERAL_COLOR_RE = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;

after(() => cleanupSharedSiteDist());

function runAsyncCommand(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { ...options, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr?.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", reject);
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
}

const textOf = (node) =>
  node.nodeName === "#text"
    ? node.value
    : (node.childNodes ?? []).map(textOf).join("");

test("CI selector keeps tests/browser/site-links.spec.js on core without widening to ports", async () => {
  const registry = await readJson("scripts/ci/proofs.json");
  const selected = ciPlan({
    registry,
    event: "pull_request",
    paths: ["tests/browser/site-links.spec.js"],
  });
  assert.deepEqual(selected.ports, []);
  assert.equal(selected.windows, false);
});

test("withVitePressBuildLock serializes concurrent callers, recovers stale locks, and runs parallel VitePress builds cleanly", async (t) => {
  const { withVitePressBuildLock } = await import("../site/lib/build-lock.mjs");
  const scratch = await fs.mkdtemp(path.join(tmpdir(), "vp-lock-test-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  // 1. Concurrent async callers never overlap inside the critical section
  const lockDir = path.join(scratch, "serial.lock");
  let active = 0;
  let maxActive = 0;
  const order = [];
  await Promise.all([
    withVitePressBuildLock(
      async () => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        order.push("a:start");
        await new Promise((r) => setTimeout(r, 80));
        order.push("a:end");
        active -= 1;
      },
      { lockDir, pollMs: 15, timeoutMs: 5000 },
    ),
    withVitePressBuildLock(
      async () => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        order.push("b:start");
        await new Promise((r) => setTimeout(r, 40));
        order.push("b:end");
        active -= 1;
      },
      { lockDir, pollMs: 15, timeoutMs: 5000 },
    ),
  ]);
  assert.equal(maxActive, 1, "lock must prevent overlapping critical sections");
  assert.equal(order.length, 4);
  await assert.rejects(fs.access(lockDir), "lock dir must be removed after completion");

  // 2. Lock is released even when the wrapped function throws
  await assert.rejects(
    withVitePressBuildLock(
      async () => {
        throw new Error("boom");
      },
      { lockDir, pollMs: 15, timeoutMs: 5000 },
    ),
    /boom/,
  );
  await assert.rejects(fs.access(lockDir), "lock dir must be removed when callback throws");

  // 3. Stale lock owned by a dead PID is recovered automatically
  const deadChild = spawnSync(process.execPath, ["-e", ""], { encoding: "utf8" });
  assert.ok(deadChild.pid > 0, "expected a exited child PID");
  const deadLockDir = path.join(scratch, "dead-pid.lock");
  await fs.mkdir(deadLockDir, { recursive: true });
  await fs.writeFile(
    path.join(deadLockDir, "owner.json"),
    JSON.stringify({ pid: deadChild.pid, createdAt: Date.now(), token: "stale-dead" }),
    "utf8",
  );
  let recoveredDead = false;
  await withVitePressBuildLock(
    async () => {
      recoveredDead = true;
    },
    { lockDir: deadLockDir, pollMs: 15, timeoutMs: 5000, staleMs: 60_000 },
  );
  assert.equal(recoveredDead, true, "stale lock from dead PID must be recovered");
  await assert.rejects(fs.access(deadLockDir));

  // 4. Aged lock held by a LIVE PID past staleMs must NOT be evicted (a4.1)
  const liveAgedLockDir = path.join(scratch, "live-aged.lock");
  await fs.mkdir(liveAgedLockDir, { recursive: true });
  await fs.writeFile(
    path.join(liveAgedLockDir, "owner-live-token.json"),
    JSON.stringify({ pid: process.pid, createdAt: Date.now() - 600_000, token: "live-token" }),
    "utf8",
  );
  await assert.rejects(
    withVitePressBuildLock(
      async () => {},
      { lockDir: liveAgedLockDir, pollMs: 15, timeoutMs: 120, staleMs: 30 },
    ),
    /Timed out/,
    "live PID lock past staleMs must never be evicted",
  );
  await fs.access(path.join(liveAgedLockDir, "owner-live-token.json"));

  // 4b. Competing stale recoverers on a dead-PID lock keep strict mutual exclusion (a4.1)
  const raceDeadLockDir = path.join(scratch, "race-dead.lock");
  await fs.mkdir(raceDeadLockDir, { recursive: true });
  await fs.writeFile(
    path.join(raceDeadLockDir, "owner-dead-race.json"),
    JSON.stringify({ pid: deadChild.pid, createdAt: Date.now() - 600_000, token: "dead-race" }),
    "utf8",
  );
  let raceActive = 0;
  let raceMaxActive = 0;
  const runRecoverer = () =>
    withVitePressBuildLock(
      async () => {
        raceActive += 1;
        raceMaxActive = Math.max(raceMaxActive, raceActive);
        await new Promise((r) => setTimeout(r, 45));
        raceActive -= 1;
      },
      { lockDir: raceDeadLockDir, pollMs: 10, timeoutMs: 5000, staleMs: 30 },
    );
  await Promise.all([runRecoverer(), runRecoverer(), runRecoverer(), runRecoverer()]);
  assert.equal(raceMaxActive, 1, "competing stale recoverers must never overlap inside the lock");
  await assert.rejects(fs.access(raceDeadLockDir));

  // 4c. Empty orphaned lock dir past staleMs grace period is recovered automatically
  const agedLockDir = path.join(scratch, "aged.lock");
  await fs.mkdir(agedLockDir, { recursive: true });
  await new Promise((r) => setTimeout(r, 60));
  let recoveredAged = false;
  await withVitePressBuildLock(
    async () => {
      recoveredAged = true;
    },
    { lockDir: agedLockDir, pollMs: 15, timeoutMs: 5000, staleMs: 30 },
  );
  assert.equal(recoveredAged, true, "aged empty lock dir must be recovered");
  await assert.rejects(fs.access(agedLockDir));

  // 4d. Unexpected non-empty entry in lockDir where rmdir fails must respect timeoutMs deadline (a5.2)
  const blockedLockDir = path.join(scratch, "blocked-unexpected.lock");
  await fs.mkdir(blockedLockDir, { recursive: true });
  await fs.writeFile(path.join(blockedLockDir, "unexpected-marker.txt"), "keep", "utf8");
  const blockedStart = Date.now();
  await assert.rejects(
    withVitePressBuildLock(
      async () => {},
      { lockDir: blockedLockDir, pollMs: 15, timeoutMs: 60, staleMs: 10 },
    ),
    /Timed out/,
    "failed rmdir on unexpected lockDir entry must still respect timeoutMs deadline",
  );
  assert.ok(Date.now() - blockedStart < 1000, "deadline timeout must return promptly");

  // 4e. Waiter whose pollMs exceeds timeoutMs must cap sleep and never enter callback after deadline (a6.1)
  const capLockDir = path.join(scratch, "deadline-cap.lock");
  let waiterEntered = false;
  let releaseHolder;
  const holderReady = new Promise((resolve) => {
    releaseHolder = resolve;
  });
  const holderPromise = withVitePressBuildLock(
    async () => {
      releaseHolder();
      await new Promise((r) => setTimeout(r, 120));
    },
    { lockDir: capLockDir, pollMs: 10, timeoutMs: 5000 },
  );
  await holderReady;
  const capStart = Date.now();
  await assert.rejects(
    withVitePressBuildLock(
      async () => {
        waiterEntered = true;
      },
      { lockDir: capLockDir, pollMs: 400, timeoutMs: 50 },
    ),
    /Timed out/,
    "waiter with pollMs > timeoutMs must time out instead of entering callback after holder releases past deadline",
  );
  const capElapsed = Date.now() - capStart;
  await holderPromise;
  assert.equal(waiterEntered, false, "timed-out waiter must never execute callback");
  assert.ok(capElapsed < 250, `sleep must be capped at remaining timeout budget, elapsed=${capElapsed}ms`);

  // 5. Two parallel real VitePress builds serialized by withVitePressBuildLock both succeed cleanly
  const outA = path.join(scratch, "dist-a");
  const cacheA = path.join(scratch, "cache-a");
  const outB = path.join(scratch, "dist-b");
  const cacheB = path.join(scratch, "cache-b");
  const [resA, resB] = await Promise.all([
    withVitePressBuildLock(() =>
      runAsyncCommand("pnpm", ["exec", "vitepress", "build", "site", "--outDir", outA, "--cacheDir", cacheA], {
        cwd: repoRoot,
      }),
    ),
    withVitePressBuildLock(() =>
      runAsyncCommand("pnpm", ["exec", "vitepress", "build", "site", "--outDir", outB, "--cacheDir", cacheB], {
        cwd: repoRoot,
      }),
    ),
  ]);
  assert.equal(resA.status, 0, `parallel build A failed:\n${resA.stdout}\n${resA.stderr}`);
  assert.equal(resB.status, 0, `parallel build B failed:\n${resB.stdout}\n${resB.stderr}`);
});

test("built site emits real prerendered 404.html under dist/", async () => {
  const outDir = await getSharedSiteDist();

  // Verify real prerendered dist/404.html
  const notFoundHtml = await fs.readFile(path.join(outDir, "404.html"), "utf8");
  assert.match(notFoundHtml, /^<!doctype html>/i, "dist/404.html: missing doctype");
  assert.doesNotMatch(notFoundHtml, /\/_astro\//, "dist/404.html: leftover _astro reference");

  const notFoundDoc = parse(notFoundHtml);
  let nfMainFound = false;
  let nfH1 = "";
  const nfLinks = new Set();
  const nfBadPaths = [];

  walkMarkup(notFoundDoc, (node) => {
    if (node.tagName === "main" && attribute(node, "id") === "main") nfMainFound = true;
    if (node.tagName === "h1" && !nfH1) nfH1 = textOf(node).trim();
    if (node.tagName === "a") {
      const href = attribute(node, "href");
      if (href) nfLinks.add(href);
    }
    for (const attrName of ["href", "src"]) {
      const val = attribute(node, attrName);
      if (val && val.startsWith("/") && !val.startsWith("//") && !val.startsWith("/theme/")) {
        nfBadPaths.push(`${attrName}=${val}`);
      }
    }
  });

  assert.equal(nfMainFound, true, 'dist/404.html: missing <main id="main">');
  assert.equal(nfH1, "Page not found", "dist/404.html: <h1> must be 'Page not found'");
  for (const expectedLink of ["/theme/", "/theme/introduction/", "/theme/components/", "/theme/tokens/"]) {
    assert.ok(nfLinks.has(expectedLink), `dist/404.html: missing recovery link ${expectedLink}`);
  }
  assert.deepEqual(nfBadPaths, [], "dist/404.html: root-absolute links outside /theme/");

  // Layout.vue must remain token-styled (no literal colours, no 81.25%)
  const layoutText = await readText("site/.vitepress/theme/Layout.vue");
  for (const text of [layoutText, await readText("packages/ui/src/docs/VitePressLayout.vue")]) {
    assert.doesNotMatch(text, LITERAL_COLOR_RE, "Layout.vue must not contain literal colours");
    assert.doesNotMatch(text, /81\.25%/, "Layout.vue must not set 81.25% root font-size");
  }
});
