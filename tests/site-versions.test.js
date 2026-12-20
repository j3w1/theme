import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { parse } from "parse5";
import { repoRoot } from "../scripts/lib/fs.mjs";
import { attribute, walkMarkup } from "../scripts/lib/markup.mjs";
import { buildRouteTable } from "../site/lib/routes.mjs";

const LITERAL_COLOR_RE = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;

async function writeRouteHtml(releaseDir, outputHtml, { title, version, routePath }) {
  const fullPath = path.join(releaseDir, outputHtml);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  const html = [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    `<title>${title} (${version})</title>`,
    "</head>",
    "<body>",
    `<main id="main" data-version="${version}" data-route="${routePath}">`,
    `<h1>${title}</h1>`,
    `<p>Release ${version} route ${routePath}</p>`,
    "</main>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
  await fs.writeFile(fullPath, html, "utf8");
}

async function createSimulatedRelease(releaseDir, version, routes) {
  await fs.mkdir(path.join(releaseDir, "assets"), { recursive: true });
  await fs.writeFile(
    path.join(releaseDir, "assets", `theme-${version}.css`),
    ":root { color: var(--color-text-default); }\n",
    "utf8",
  );
  await fs.writeFile(path.join(releaseDir, "favicon.svg"), '<svg xmlns="http://www.w3.org/2000/svg"></svg>\n', "utf8");
  for (const route of routes) {
    await writeRouteHtml(releaseDir, route.outputHtml, {
      title: route.title,
      version,
      routePath: route.path,
    });
  }
}

async function pathExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

test("SemVer validation rejects traversal/invalid versions and sorts versions descending", async () => {
  const { isValidVersion, assertValidVersion, compareVersionsDesc } = await import("../site/lib/versions.mjs");

  for (const valid of ["5.0.0", "5.1.0", "10.2.3", "5.0.0-alpha.0", "5.0.0-rc.1", "0.1.0"]) {
    assert.equal(isValidVersion(valid), true, `expected valid version: ${valid}`);
    assert.doesNotThrow(() => assertValidVersion(valid));
  }

  for (const invalid of [
    "",
    " ",
    "v5.0.0",
    "5.0",
    "5.0.0.1",
    "05.0.0",
    "5.0.0-01",
    "5.0.0-",
    "5.0.0+build.1",
    "../5.0.0",
    "5.0.0/../../etc",
    "5.0.0\\evil",
    "..",
    ".",
    "latest",
    null,
    undefined,
    500,
  ]) {
    assert.equal(isValidVersion(invalid), false, `expected invalid version: ${String(invalid)}`);
    assert.throws(() => assertValidVersion(invalid), /Invalid version/i);
  }

  const sorted = ["5.0.0-alpha.0", "5.1.0", "5.0.0", "5.0.0-rc.1", "5.10.0", "5.2.0", "5.0.0-alpha.1"].sort(
    compareVersionsDesc,
  );
  assert.deepEqual(sorted, [
    "5.10.0",
    "5.2.0",
    "5.1.0",
    "5.0.0",
    "5.0.0-rc.1",
    "5.0.0-alpha.1",
    "5.0.0-alpha.0",
  ]);
});

test("two-release lifecycle: assemble 5.0.0, promote 5.1.0, missing-page fallback, and rollback to 5.0.0", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion, resolveVersionSwitchTarget, readVersionsManifest } =
    await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-lifecycle-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const releasesDir = path.join(scratch, "releases");
  const outDir = path.join(scratch, "site");
  const outDirReplay = path.join(scratch, "site-replay");

  const canonical = await buildRouteTable();
  assert.ok(canonical.routes.length > 10, "expected real canonical route table");

  const legacyRoute = {
    path: "/legacy-guide/",
    outputHtml: "legacy-guide/index.html",
    title: "Legacy guide",
  };
  const futureComponentRoute = {
    path: "/components/j3future/",
    outputHtml: "components/j3future/index.html",
    title: "J3Future",
  };

  const routes500 = [...canonical.routes, legacyRoute];
  const routes510 = [...canonical.routes, futureComponentRoute];

  const dir500 = path.join(releasesDir, "5.0.0");
  await createSimulatedRelease(dir500, "5.0.0", routes500);

  // Phase 1: Assemble with current = 5.0.0
  const manifest1 = await assembleVersionedSite({
    releasesDir,
    outDir,
    currentVersion: "5.0.0",
  });

  assert.equal(manifest1.schemaVersion, 1);
  assert.equal(manifest1.current, "5.0.0");
  assert.equal(manifest1.base, "/theme/");
  assert.deepEqual(manifest1.versions, [
    {
      version: "5.0.0",
      path: "/theme/v/5.0.0/",
      url: "https://j3w1.github.io/theme/v/5.0.0/",
      routesCount: routes500.length,
      isCurrent: true,
    },
  ]);

  assert.match(await fs.readFile(path.join(outDir, "index.html"), "utf8"), /data-version="5\.0\.0"/);
  assert.match(
    await fs.readFile(path.join(outDir, "components/j3button/index.html"), "utf8"),
    /data-version="5\.0\.0"/,
  );
  assert.equal(await pathExists(path.join(outDir, "legacy-guide/index.html")), true);
  assert.equal(await pathExists(path.join(outDir, "v/5.0.0/legacy-guide/index.html")), true);

  const routesManifest500 = JSON.parse(await fs.readFile(path.join(outDir, "v/5.0.0/routes.json"), "utf8"));
  assert.equal(routesManifest500.schemaVersion, 1);
  assert.equal(routesManifest500.version, "5.0.0");
  assert.equal(routesManifest500.routesCount, routes500.length);
  assert.ok(routesManifest500.routes.some((r) => r.path === "/components/j3button/"));
  assert.ok(routesManifest500.routes.some((r) => r.path === "/legacy-guide/"));
  assert.ok(!routesManifest500.routes.some((r) => r.path === "/missing-page/"));

  // Verify static fallback notice page for 5.0.0 (token-only, zero literal colours, accessible)
  const missingHtml500 = await fs.readFile(path.join(outDir, "v/5.0.0/missing-page/index.html"), "utf8");
  assert.match(missingHtml500, /^<!doctype html>/i);
  assert.doesNotMatch(missingHtml500, LITERAL_COLOR_RE, "missing-page HTML must contain zero literal colours");
  assert.doesNotMatch(missingHtml500, /81\.25%/, "missing-page HTML must not set 81.25% root font-size");
  {
    const doc = parse(missingHtml500);
    let hasMain = false;
    let hasVersionHomeLink = false;
    let hasComponentsSectionLink = false;
    const badLinks = [];
    walkMarkup(doc, (node) => {
      if (node.tagName === "main" && attribute(node, "id") === "main") hasMain = true;
      for (const attr of ["href", "src"]) {
        const val = attribute(node, attr);
        if (!val) continue;
        if (val === "/theme/v/5.0.0/") hasVersionHomeLink = true;
        if (val === "/theme/v/5.0.0/components/") hasComponentsSectionLink = true;
        if (val.startsWith("/") && !val.startsWith("//") && !val.startsWith("/theme/")) {
          badLinks.push(`${attr}=${val}`);
        }
      }
    });
    assert.ok(hasMain, "missing-page HTML must include <main id=\"main\">");
    assert.ok(hasVersionHomeLink, "missing-page HTML must link to target version home");
    assert.ok(hasComponentsSectionLink, "missing-page HTML must link to existing target version sections");
    assert.deepEqual(badLinks, [], "missing-page HTML must not emit root-absolute links outside /theme/");
  }

  // Phase 2: Publish 5.1.0 (adds /components/j3future/, removes /legacy-guide/) and promote to current
  const dir510 = path.join(releasesDir, "5.1.0");
  await createSimulatedRelease(dir510, "5.1.0", routes510);

  const manifest2 = await assembleVersionedSite({
    releasesDir,
    outDir,
    currentVersion: "5.1.0",
  });

  assert.equal(manifest2.current, "5.1.0");
  assert.deepEqual(
    manifest2.versions.map((v) => ({ version: v.version, isCurrent: v.isCurrent, routesCount: v.routesCount })),
    [
      { version: "5.1.0", isCurrent: true, routesCount: routes510.length },
      { version: "5.0.0", isCurrent: false, routesCount: routes500.length },
    ],
  );

  // Current root now serves 5.1.0 (has /components/j3future/, no /legacy-guide/)
  assert.match(await fs.readFile(path.join(outDir, "index.html"), "utf8"), /data-version="5\.1\.0"/);
  assert.match(
    await fs.readFile(path.join(outDir, "components/j3future/index.html"), "utf8"),
    /data-version="5\.1\.0"/,
  );
  assert.equal(await pathExists(path.join(outDir, "legacy-guide/index.html")), false);
  // v/5.0.0/ remains completely intact
  assert.match(await fs.readFile(path.join(outDir, "v/5.0.0/index.html"), "utf8"), /data-version="5\.0\.0"/);
  assert.equal(await pathExists(path.join(outDir, "v/5.0.0/legacy-guide/index.html")), true);

  // Version switch resolution while current = 5.1.0
  const routesManifest510 = JSON.parse(await fs.readFile(path.join(outDir, "v/5.1.0/routes.json"), "utf8"));
  const exactSwitch = resolveVersionSwitchTarget({
    fromRoute: "/components/j3button/",
    targetVersion: "5.0.0",
    targetRoutes: routesManifest500,
    currentVersion: "5.1.0",
  });
  assert.deepEqual(exactSwitch, {
    found: true,
    fallbackKind: "exact",
    fromRoute: "/components/j3button/",
    targetVersion: "5.0.0",
    isCurrentTarget: false,
    resolvedRoute: "/components/j3button/",
    targetUrl: "/theme/v/5.0.0/components/j3button/",
    fallbackUrl: "/theme/v/5.0.0/components/j3button/",
    noticeUrl: null,
  });

  const missingComponentSwitch = resolveVersionSwitchTarget({
    fromRoute: "/theme/v/5.1.0/components/j3future/",
    targetVersion: "5.0.0",
    targetRoutes: routesManifest500,
    currentVersion: "5.1.0",
  });
  assert.deepEqual(missingComponentSwitch, {
    found: false,
    fallbackKind: "parent-section",
    fromRoute: "/components/j3future/",
    targetVersion: "5.0.0",
    isCurrentTarget: false,
    resolvedRoute: "/components/",
    targetUrl: "/theme/v/5.0.0/components/",
    fallbackUrl: "/theme/v/5.0.0/components/",
    noticeUrl: "/theme/v/5.0.0/missing-page/?from=%2Fcomponents%2Fj3future%2F&target=5.0.0",
  });

  const missingTopLevelSwitchToCurrent = resolveVersionSwitchTarget({
    fromRoute: "/legacy-guide/",
    targetVersion: "5.1.0",
    targetRoutes: routesManifest510,
    currentVersion: "5.1.0",
  });
  assert.deepEqual(missingTopLevelSwitchToCurrent, {
    found: false,
    fallbackKind: "version-root",
    fromRoute: "/legacy-guide/",
    targetVersion: "5.1.0",
    isCurrentTarget: true,
    resolvedRoute: "/",
    targetUrl: "/theme/",
    fallbackUrl: "/theme/",
    noticeUrl: "/theme/missing-page/?from=%2Flegacy-guide%2F&target=5.1.0",
  });

  // Phase 3: Roll back to current = 5.0.0 via switchCurrentVersion
  const manifestRollback = await switchCurrentVersion({
    outDir,
    targetVersion: "5.0.0",
  });

  assert.equal(manifestRollback.current, "5.0.0");
  assert.deepEqual(
    manifestRollback.versions.map((v) => ({ version: v.version, isCurrent: v.isCurrent })),
    [
      { version: "5.1.0", isCurrent: false },
      { version: "5.0.0", isCurrent: true },
    ],
  );

  // Current root now serves 5.0.0; 5.1.0-only route is removed from current root; 5.0.0 legacy route is restored
  assert.match(await fs.readFile(path.join(outDir, "index.html"), "utf8"), /data-version="5\.0\.0"/);
  assert.equal(
    await pathExists(path.join(outDir, "components/j3future/index.html")),
    false,
    "rolled-back 5.1.0-only route must be removed from current root",
  );
  assert.equal(
    await pathExists(path.join(outDir, "legacy-guide/index.html")),
    true,
    "5.0.0 route must be restored at current root",
  );

  // Both versioned snapshots stay intact and reachable
  assert.match(
    await fs.readFile(path.join(outDir, "v/5.1.0/components/j3future/index.html"), "utf8"),
    /data-version="5\.1\.0"/,
  );
  assert.match(
    await fs.readFile(path.join(outDir, "v/5.0.0/legacy-guide/index.html"), "utf8"),
    /data-version="5\.0\.0"/,
  );

  // Phase 3b: Re-promote to 5.1.0 and roll back via assembleVersionedSite({ currentVersion: "5.0.0" })
  await switchCurrentVersion({ outDir, targetVersion: "5.1.0" });
  assert.equal(await pathExists(path.join(outDir, "components/j3future/index.html")), true);
  const manifestReassembleRollback = await assembleVersionedSite({
    releasesDir,
    outDir,
    currentVersion: "5.0.0",
  });
  assert.deepEqual(manifestReassembleRollback, manifestRollback);
  assert.equal(await pathExists(path.join(outDir, "components/j3future/index.html")), false);
  assert.equal(await pathExists(path.join(outDir, "v/5.1.0/components/j3future/index.html")), true);

  // Missing-page fallback when switching from 5.1.0 /components/j3future/ to current 5.0.0
  const fallbackToCurrentAfterRollback = resolveVersionSwitchTarget({
    fromRoute: "/components/j3future/",
    targetVersion: "5.0.0",
    targetRoutes: routesManifest500,
    currentVersion: "5.0.0",
  });
  assert.equal(fallbackToCurrentAfterRollback.found, false);
  assert.equal(fallbackToCurrentAfterRollback.fallbackKind, "parent-section");
  assert.equal(fallbackToCurrentAfterRollback.targetUrl, "/theme/components/");
  assert.equal(
    fallbackToCurrentAfterRollback.noticeUrl,
    "/theme/missing-page/?from=%2Fcomponents%2Fj3future%2F&target=5.0.0",
  );

  // Deterministic bytes check: fresh assembly with both releases and current=5.0.0 matches rollback byte-for-byte
  await assembleVersionedSite({
    releasesDir,
    outDir: outDirReplay,
    currentVersion: "5.0.0",
  });

  const versionsBytesA = await fs.readFile(path.join(outDir, "versions.json"), "utf8");
  const versionsBytesB = await fs.readFile(path.join(outDirReplay, "versions.json"), "utf8");
  assert.equal(versionsBytesA, versionsBytesB, "versions.json must be byte-deterministic across rollback and fresh assembly");
  assert.deepEqual(await readVersionsManifest(outDir), manifestRollback);

  assert.equal(
    await fs.readFile(path.join(outDir, "v/5.0.0/routes.json"), "utf8"),
    await fs.readFile(path.join(outDirReplay, "v/5.0.0/routes.json"), "utf8"),
    "routes.json must be byte-deterministic",
  );
  assert.equal(
    await fs.readFile(path.join(outDir, "v/5.0.0/missing-page/index.html"), "utf8"),
    await fs.readFile(path.join(outDirReplay, "v/5.0.0/missing-page/index.html"), "utf8"),
    "missing-page/index.html must be byte-deterministic",
  );

  // Zero timestamps and zero commit hashes
  const headShort = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).stdout.trim();
  for (const text of [
    versionsBytesA,
    await fs.readFile(path.join(outDir, "v/5.0.0/routes.json"), "utf8"),
    await fs.readFile(path.join(outDir, "v/5.0.0/missing-page/index.html"), "utf8"),
  ]) {
    assert.doesNotMatch(text, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/, "generated output must not embed timestamps");
    assert.doesNotMatch(text, /\b[0-9a-f]{40}\b/i, "generated output must not embed commit hashes");
    if (headShort) {
      assert.equal(text.includes(headShort), false, "generated output must not embed current short HEAD SHA");
    }
  }
});

test("fail-closed rejection of invalid/traversal versions and unknown targets before mutating disk", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion, resolveVersionSwitchTarget } =
    await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-failclosed-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const validRelease = path.join(scratch, "valid-5.0.0");
  await createSimulatedRelease(validRelease, "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);

  // 1. Traversal / invalid version key in releases map must reject before creating outDir
  const untouchedOut = path.join(scratch, "untouched-out");
  await assert.rejects(
    assembleVersionedSite({
      releases: { "../escape": validRelease },
      outDir: untouchedOut,
      currentVersion: "../escape",
    }),
    /Invalid version/i,
  );
  assert.equal(await pathExists(untouchedOut), false, "failed assembly must not create outDir");

  // 2. Unknown currentVersion must reject before creating outDir
  await assert.rejects(
    assembleVersionedSite({
      releases: { "5.0.0": validRelease },
      outDir: untouchedOut,
      currentVersion: "5.9.9",
    }),
    /Unknown current version/i,
  );
  assert.equal(await pathExists(untouchedOut), false, "unknown currentVersion must not mutate disk");

  // 3. Invalid directory name inside releasesDir must fail closed
  const badReleasesDir = path.join(scratch, "bad-releases");
  await createSimulatedRelease(path.join(badReleasesDir, "5.0.0"), "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);
  await createSimulatedRelease(path.join(badReleasesDir, "v5.1.0"), "5.1.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);
  await assert.rejects(
    assembleVersionedSite({
      releasesDir: badReleasesDir,
      outDir: untouchedOut,
      currentVersion: "5.0.0",
    }),
    /Invalid version/i,
  );
  assert.equal(await pathExists(untouchedOut), false, "invalid entry in releasesDir must not mutate disk");

  // 4. switchCurrentVersion rejects traversal / unknown version without mutating assembled site
  const liveOut = path.join(scratch, "live-out");
  await assembleVersionedSite({
    releases: { "5.0.0": validRelease },
    outDir: liveOut,
    currentVersion: "5.0.0",
  });
  const beforeVersions = await fs.readFile(path.join(liveOut, "versions.json"), "utf8");

  await assert.rejects(
    switchCurrentVersion({ outDir: liveOut, targetVersion: "../5.0.0" }),
    /Invalid version/i,
  );
  await assert.rejects(
    switchCurrentVersion({ outDir: liveOut, targetVersion: "9.9.9" }),
    /Unknown target version/i,
  );
  assert.equal(await fs.readFile(path.join(liveOut, "versions.json"), "utf8"), beforeVersions);

  // 5. resolveVersionSwitchTarget rejects invalid versions and traversal routes
  assert.throws(
    () => resolveVersionSwitchTarget({ fromRoute: "/", targetVersion: "../5.0.0", targetRoutes: ["/"] }),
    /Invalid version/i,
  );
  assert.throws(
    () =>
      resolveVersionSwitchTarget({
        fromRoute: "/components/../../etc/passwd",
        targetVersion: "5.0.0",
        targetRoutes: ["/"],
      }),
    /Invalid route/i,
  );
});

test("CLI scripts/site-versions.mjs validates arguments strictly and supports assemble, promote, and rollback", async (t) => {
  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-cli-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const scriptPath = path.join(repoRoot, "scripts/site-versions.mjs");
  const badCwd = path.join(scratch, "bad-cwd");
  await fs.mkdir(badCwd, { recursive: true });

  for (const badArgs of [
    [],
    ["--out", "--json"],
    ["--out", "dist", "--current", "--json"],
    ["--releases-dir", "--out", "dist", "--current", "5.0.0"],
    ["--out", "dist", "--current", "5.0.0", "--unknown"],
    ["--out", "a", "--out", "b", "--current", "5.0.0"],
    ["--out", "dist", "--current", "5.0.0", "--current", "5.1.0"],
    ["--out", "dist", "--current", "5.0.0", "--json", "--json"],
    ["--out", "dist", "--current", "../5.0.0"],
    ["--out", "dist", "--current", "5.0.0", "positional"],
  ]) {
    const res = spawnSync(process.execPath, [scriptPath, ...badArgs], {
      cwd: badCwd,
      encoding: "utf8",
    });
    assert.notEqual(res.status, 0, `expected non-zero exit for args: ${badArgs.join(" ")}`);
  }
  assert.deepEqual(await fs.readdir(badCwd), [], "malformed CLI invocations must not write any files");

  const releasesDir = path.join(scratch, "releases");
  const outDir = path.join(scratch, "published");
  await createSimulatedRelease(path.join(releasesDir, "5.0.0"), "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
    { path: "/components/", outputHtml: "components/index.html", title: "Components" },
    { path: "/legacy/", outputHtml: "legacy/index.html", title: "Legacy" },
  ]);
  await createSimulatedRelease(path.join(releasesDir, "5.1.0"), "5.1.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
    { path: "/components/", outputHtml: "components/index.html", title: "Components" },
    { path: "/components/j3future/", outputHtml: "components/j3future/index.html", title: "J3Future" },
  ]);

  const assemble510 = spawnSync(
    process.execPath,
    [scriptPath, "--releases-dir", releasesDir, "--out", outDir, "--current", "5.1.0", "--json"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.equal(assemble510.status, 0, assemble510.stderr);
  assert.equal(await fs.readFile(path.join(outDir, "versions.json"), "utf8"), assemble510.stdout);
  assert.equal(await pathExists(path.join(outDir, "components/j3future/index.html")), true);

  // Roll back via CLI without --releases-dir (operates on existing --out snapshots)
  const rollback500 = spawnSync(
    process.execPath,
    [scriptPath, "--out", outDir, "--current", "5.0.0", "--json"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.equal(rollback500.status, 0, rollback500.stderr);
  assert.equal(await fs.readFile(path.join(outDir, "versions.json"), "utf8"), rollback500.stdout);
  const parsed = JSON.parse(rollback500.stdout);
  assert.equal(parsed.current, "5.0.0");
  assert.equal(await pathExists(path.join(outDir, "components/j3future/index.html")), false);
  assert.equal(await pathExists(path.join(outDir, "v/5.1.0/components/j3future/index.html")), true);
  assert.equal(await pathExists(path.join(outDir, "legacy/index.html")), true);

  // Human-readable output mode (without --json)
  const humanSummary = spawnSync(
    process.execPath,
    [scriptPath, "--out", outDir, "--current", "5.0.0"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.equal(humanSummary.status, 0, humanSummary.stderr);
  assert.match(humanSummary.stdout, /current: 5\.0\.0/);
  assert.match(humanSummary.stdout, /\* 5\.0\.0 -> \/theme\/v\/5\.0\.0\//);
  assert.doesNotMatch(humanSummary.stdout, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/);
});

test("scripts/ci/select.mjs classifies site versions library, CLI, and tests as core paths", async () => {
  const { plan } = await import("../scripts/ci/select.mjs");
  const registry = JSON.parse(await fs.readFile(path.join(repoRoot, "scripts/ci/proofs.json"), "utf8"));
  const result = plan({
    registry,
    event: "pull_request",
    paths: ["site/lib/versions.mjs", "scripts/site-versions.mjs", "tests/site-versions.test.js"],
  });
  assert.deepEqual(result.ports, [], "versioned site core paths must not widen to port shards");
  assert.equal(result.windows, false);
});

async function copyTree(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyTree(srcPath, destPath);
    } else if (entry.isFile()) {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function assertMountUrlsResolve(htmlPath, mountRootDir, expectedPrefix) {
  const html = await fs.readFile(htmlPath, "utf8");
  const doc = parse(html);
  const checkedAssets = [];
  const checkedNavs = [];
  const badUrls = [];

  walkMarkup(doc, (node) => {
    for (const attr of ["href", "src"]) {
      const val = attribute(node, attr);
      if (!val || val.startsWith("#") || val.startsWith("http://") || val.startsWith("https://")) continue;
      if (!val.startsWith("/")) continue;
      if (!val.startsWith(expectedPrefix)) {
        badUrls.push(`<${node.tagName} ${attr}=${val}>`);
        continue;
      }
      const rel = val.slice(expectedPrefix.length).split(/[?#]/, 1)[0];
      if (node.tagName === "link" || node.tagName === "script") {
        checkedAssets.push(rel);
      } else if (node.tagName === "a") {
        checkedNavs.push(rel);
      }
    }
  });

  assert.deepEqual(badUrls, [], `${htmlPath}: found URLs outside ${expectedPrefix}: ${badUrls.join(", ")}`);
  assert.ok(checkedAssets.length > 0, `${htmlPath}: expected CSS/JS asset references`);
  assert.ok(checkedNavs.length > 0, `${htmlPath}: expected navigation <a> links`);

  for (const rel of checkedAssets) {
    assert.equal(
      await pathExists(path.join(mountRootDir, rel)),
      true,
      `${htmlPath}: asset ${expectedPrefix}${rel} missing at ${path.join(mountRootDir, rel)}`,
    );
  }
  for (const rel of checkedNavs) {
    const targetFile = rel === "" || rel.endsWith("/") ? path.join(mountRootDir, rel, "index.html") : path.join(mountRootDir, rel);
    assert.equal(
      await pathExists(targetFile),
      true,
      `${htmlPath}: nav link ${expectedPrefix}${rel} missing at ${targetFile}`,
    );
  }
}

test("a2.1: real VitePress build keeps asset and nav URLs mount-correct in v/<version>/ after promotion and rollback", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a2-1-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const vpOut = path.join(scratch, "vp-dist");
  const vpCache = path.join(scratch, "vp-cache");
  const build = spawnSync("pnpm", ["exec", "vitepress", "build", "site", "--outDir", vpOut, "--cacheDir", vpCache], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.equal(build.status, 0, `vitepress build failed:\n${build.stdout}\n${build.stderr}`);

  const releasesDir = path.join(scratch, "releases");
  const dir500 = path.join(releasesDir, "5.0.0");
  const dir510 = path.join(releasesDir, "5.1.0");
  await copyTree(vpOut, dir500);
  await copyTree(vpOut, dir510);

  // Give 5.1.0 a distinct hashed stylesheet filename so root /theme/assets/ no longer has 5.0.0's stylesheet after promotion.
  const assets510 = await fs.readdir(path.join(dir510, "assets"));
  const origCss = assets510.find((f) => /^style\..+\.css$/.test(f));
  assert.ok(origCss, "expected VitePress style.*.css asset");
  const nextCss = "style.v510only.css";
  await fs.rename(path.join(dir510, "assets", origCss), path.join(dir510, "assets", nextCss));
  for (const relHtml of ["index.html", "components/j3button/index.html", "404.html"]) {
    const p = path.join(dir510, relHtml);
    const text = await fs.readFile(p, "utf8");
    await fs.writeFile(p, text.replaceAll(origCss, nextCss), "utf8");
  }

  const outDir = path.join(scratch, "site");

  // Assemble 5.0.0 first
  await assembleVersionedSite({ releases: { "5.0.0": dir500 }, outDir, currentVersion: "5.0.0" });
  await assertMountUrlsResolve(path.join(outDir, "index.html"), outDir, "/theme/");
  await assertMountUrlsResolve(path.join(outDir, "components/j3button/index.html"), outDir, "/theme/");
  await assertMountUrlsResolve(path.join(outDir, "v/5.0.0/index.html"), path.join(outDir, "v/5.0.0"), "/theme/v/5.0.0/");
  await assertMountUrlsResolve(
    path.join(outDir, "v/5.0.0/components/j3button/index.html"),
    path.join(outDir, "v/5.0.0"),
    "/theme/v/5.0.0/",
  );

  // Check VitePress metadata JS base and compiled page chunk links in archived 5.0.0 snapshot
  const chunks500 = await fs.readdir(path.join(outDir, "v/5.0.0/assets/chunks"));
  const metaFile500 = chunks500.find((f) => f.startsWith("metadata."));
  assert.ok(metaFile500, "expected VitePress metadata chunk in v/5.0.0");
  const metaText500 = await fs.readFile(path.join(outDir, "v/5.0.0/assets/chunks", metaFile500), "utf8");
  assert.match(metaText500, /\\"base\\":\\"\/theme\/v\/5\.0\.0\/\\"/);

  const assets500 = await fs.readdir(path.join(outDir, "v/5.0.0/assets"));
  const indexChunk500 = assets500.find((f) => /^index\.md\..+\.js$/.test(f) && !f.endsWith(".lean.js"));
  assert.ok(indexChunk500, "expected VitePress index.md JS chunk in v/5.0.0");
  const indexChunkText500 = await fs.readFile(path.join(outDir, "v/5.0.0/assets", indexChunk500), "utf8");
  assert.match(indexChunkText500, /href="\/theme\/v\/5\.0\.0\/introduction\/"/);

  // Promote 5.1.0 to current alias
  await assembleVersionedSite({ releasesDir, outDir, currentVersion: "5.1.0" });

  // Root alias now serves 5.1.0's stylesheet, NOT 5.0.0's
  assert.equal(await pathExists(path.join(outDir, "assets", origCss)), false);
  assert.equal(await pathExists(path.join(outDir, "assets", nextCss)), true);
  await assertMountUrlsResolve(path.join(outDir, "index.html"), outDir, "/theme/");
  await assertMountUrlsResolve(path.join(outDir, "components/j3button/index.html"), outDir, "/theme/");

  // Archived 5.0.0 MUST still resolve every CSS/JS/nav link inside /theme/v/5.0.0/
  await assertMountUrlsResolve(path.join(outDir, "v/5.0.0/index.html"), path.join(outDir, "v/5.0.0"), "/theme/v/5.0.0/");
  await assertMountUrlsResolve(
    path.join(outDir, "v/5.0.0/components/j3button/index.html"),
    path.join(outDir, "v/5.0.0"),
    "/theme/v/5.0.0/",
  );
  await assertMountUrlsResolve(path.join(outDir, "v/5.1.0/index.html"), path.join(outDir, "v/5.1.0"), "/theme/v/5.1.0/");

  // Roll back to 5.0.0 via switchCurrentVersion
  await switchCurrentVersion({ outDir, targetVersion: "5.0.0" });

  // Root alias must be restored to /theme/ with 5.0.0's stylesheet and /theme/ metadata base
  assert.equal(await pathExists(path.join(outDir, "assets", origCss)), true);
  assert.equal(await pathExists(path.join(outDir, "assets", nextCss)), false);
  await assertMountUrlsResolve(path.join(outDir, "index.html"), outDir, "/theme/");
  await assertMountUrlsResolve(path.join(outDir, "components/j3button/index.html"), outDir, "/theme/");
  const rootMetaText = await fs.readFile(path.join(outDir, "assets/chunks", metaFile500), "utf8");
  assert.match(rootMetaText, /\\"base\\":\\"\/theme\/\\"/);
  const rootIndexChunkText = await fs.readFile(path.join(outDir, "assets", indexChunk500), "utf8");
  assert.match(rootIndexChunkText, /href="\/theme\/introduction\/"/);

  // Both archived snapshots stay mount-correct
  await assertMountUrlsResolve(path.join(outDir, "v/5.0.0/index.html"), path.join(outDir, "v/5.0.0"), "/theme/v/5.0.0/");
  await assertMountUrlsResolve(path.join(outDir, "v/5.1.0/index.html"), path.join(outDir, "v/5.1.0"), "/theme/v/5.1.0/");
});

test("a2.2: staged publication fails closed when versions.json is a directory and serializes concurrent writes", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a2-2-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const releasesDir = path.join(scratch, "releases");
  await createSimulatedRelease(path.join(releasesDir, "5.0.0"), "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);
  await createSimulatedRelease(path.join(releasesDir, "5.1.0"), "5.1.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);

  const outDir = path.join(scratch, "site");
  await assembleVersionedSite({ releasesDir, outDir, currentVersion: "5.0.0" });
  const originalIndex = await fs.readFile(path.join(outDir, "index.html"), "utf8");
  assert.match(originalIndex, /data-version="5\.0\.0"/);

  // Replace versions.json with a directory: switch/assemble MUST fail BEFORE mutating index.html
  await fs.rm(path.join(outDir, "versions.json"));
  await fs.mkdir(path.join(outDir, "versions.json"));

  await assert.rejects(
    switchCurrentVersion({ outDir, targetVersion: "5.1.0" }),
    /regular file|versions\.json/i,
  );
  assert.equal(
    await fs.readFile(path.join(outDir, "index.html"), "utf8"),
    originalIndex,
    "failed switch when versions.json is a directory must not mutate existing alias",
  );

  await assert.rejects(
    assembleVersionedSite({ releasesDir, outDir, currentVersion: "5.1.0" }),
    /regular file|versions\.json/i,
  );
  assert.equal(
    await fs.readFile(path.join(outDir, "index.html"), "utf8"),
    originalIndex,
    "failed assemble when versions.json is a directory must not mutate existing alias",
  );

  // Concurrent writes on a healthy site must serialize cleanly with consistent state and no leftover temp artifacts
  const concurrentOut = path.join(scratch, "concurrent-site");
  await assembleVersionedSite({ releasesDir, outDir: concurrentOut, currentVersion: "5.0.0" });
  await Promise.all([
    switchCurrentVersion({ outDir: concurrentOut, targetVersion: "5.1.0" }),
    switchCurrentVersion({ outDir: concurrentOut, targetVersion: "5.0.0" }),
    switchCurrentVersion({ outDir: concurrentOut, targetVersion: "5.1.0" }),
  ]);
  const finalManifest = JSON.parse(await fs.readFile(path.join(concurrentOut, "versions.json"), "utf8"));
  const finalIndex = await fs.readFile(path.join(concurrentOut, "index.html"), "utf8");
  assert.match(finalIndex, new RegExp(`data-version="${finalManifest.current.replaceAll(".", "\\.")}"`));
  const parentEntries = await fs.readdir(scratch);
  assert.deepEqual(
    parentEntries.filter((name) => name.includes(".stage-") || name.includes(".backup-") || name.endsWith(".lock")),
    [],
    "no staging, backup, or lock files may be left behind",
  );
});

test("a2.3: assembly fails closed on non-empty unmanaged destination and never deletes unmanaged sentinel", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a2-3-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const release500 = path.join(scratch, "5.0.0");
  await createSimulatedRelease(release500, "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);

  const unmanagedOut = path.join(scratch, "unmanaged");
  await fs.mkdir(unmanagedOut, { recursive: true });
  const sentinelPath = path.join(unmanagedOut, "sentinel.txt");
  await fs.writeFile(sentinelPath, "keep-me\n", "utf8");

  await assert.rejects(
    assembleVersionedSite({
      releases: { "5.0.0": release500 },
      outDir: unmanagedOut,
      currentVersion: "5.0.0",
    }),
    /unmanaged|versions\.json/i,
  );
  assert.equal(await fs.readFile(sentinelPath, "utf8"), "keep-me\n");
  assert.deepEqual(await fs.readdir(unmanagedOut), ["sentinel.txt"]);

  // Also reject unmanaged file added into an already-managed site
  const managedOut = path.join(scratch, "managed");
  await assembleVersionedSite({
    releases: { "5.0.0": release500 },
    outDir: managedOut,
    currentVersion: "5.0.0",
  });
  const extraSentinel = path.join(managedOut, "unmanaged-note.txt");
  await fs.writeFile(extraSentinel, "do-not-remove\n", "utf8");
  await assert.rejects(
    switchCurrentVersion({ outDir: managedOut, targetVersion: "5.0.0" }),
    /unmanaged/i,
  );
  assert.equal(await fs.readFile(extraSentinel, "utf8"), "do-not-remove\n");
});

test("a2.4: symlinked versions.json pointing outside outDir is rejected fail-closed without writing through", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion, readVersionsManifest } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a2-4-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const release500 = path.join(scratch, "5.0.0");
  await createSimulatedRelease(release500, "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);

  const outsideFile = path.join(scratch, "outside-target.json");
  await fs.writeFile(outsideFile, "OUTSIDE_UNTOUCHED\n", "utf8");

  // Case 1: uninitialized outDir containing symlinked versions.json
  const freshOut = path.join(scratch, "fresh-symlink-out");
  await fs.mkdir(freshOut, { recursive: true });
  await fs.symlink(outsideFile, path.join(freshOut, "versions.json"));
  await assert.rejects(
    assembleVersionedSite({
      releases: { "5.0.0": release500 },
      outDir: freshOut,
      currentVersion: "5.0.0",
    }),
    /symlink/i,
  );
  assert.equal(await fs.readFile(outsideFile, "utf8"), "OUTSIDE_UNTOUCHED\n");

  // Case 2: assembled site whose versions.json is replaced with a symlink
  const managedOut = path.join(scratch, "managed-symlink-out");
  await assembleVersionedSite({
    releases: { "5.0.0": release500 },
    outDir: managedOut,
    currentVersion: "5.0.0",
  });
  await fs.rm(path.join(managedOut, "versions.json"));
  await fs.symlink(outsideFile, path.join(managedOut, "versions.json"));

  await assert.rejects(readVersionsManifest(managedOut), /symlink/i);
  await assert.rejects(
    switchCurrentVersion({ outDir: managedOut, targetVersion: "5.0.0" }),
    /symlink/i,
  );
  await assert.rejects(
    assembleVersionedSite({
      releases: { "5.0.0": release500 },
      outDir: managedOut,
      currentVersion: "5.0.0",
    }),
    /symlink/i,
  );
  assert.equal(await fs.readFile(outsideFile, "utf8"), "OUTSIDE_UNTOUCHED\n");
});

test("a2.5: existing published snapshots under v/<version>/ are strictly immutable and cannot be overwritten", async (t) => {
  const { assembleVersionedSite } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a2-5-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const release500 = path.join(scratch, "5.0.0");
  await createSimulatedRelease(release500, "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Original Home" },
  ]);

  const outDir = path.join(scratch, "site");
  await assembleVersionedSite({
    releases: { "5.0.0": release500 },
    outDir,
    currentVersion: "5.0.0",
  });

  const publishedIndexPath = path.join(outDir, "v/5.0.0/index.html");
  const originalSnapshotBytes = await fs.readFile(publishedIndexPath, "utf8");

  const mutated500 = path.join(scratch, "5.0.0-mutated");
  await createSimulatedRelease(mutated500, "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Mutated Home" },
  ]);

  await assert.rejects(
    assembleVersionedSite({
      releases: { "5.0.0": mutated500 },
      outDir,
      currentVersion: "5.0.0",
    }),
    /immutable|already-published|overwrite/i,
  );
  assert.equal(await fs.readFile(publishedIndexPath, "utf8"), originalSnapshotBytes);

  await assert.rejects(
    assembleVersionedSite({
      releases: { "5.0.0": mutated500 },
      outDir,
      currentVersion: "5.0.0",
      overwriteExisting: true,
    }),
    /immutable|overwriteExisting|overwrite/i,
  );
  assert.equal(await fs.readFile(publishedIndexPath, "utf8"), originalSnapshotBytes);
});

test("a2.6: route discovery and resolver reject percent-encoded dot segments such as %2e%2e", async (t) => {
  const { discoverReleaseRoutes, assembleVersionedSite, normalizeRoutePath, resolveVersionSwitchTarget } =
    await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a2-6-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const badRelease = path.join(scratch, "release-pct");
  await createSimulatedRelease(badRelease, "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);
  await writeRouteHtml(badRelease, "%2e%2e/index.html", {
    title: "Escaped",
    version: "5.0.0",
    routePath: "/%2e%2e/",
  });

  await assert.rejects(discoverReleaseRoutes(badRelease, { version: "5.0.0" }), /Invalid route/i);

  const untouchedOut = path.join(scratch, "out");
  await assert.rejects(
    assembleVersionedSite({
      releases: { "5.0.0": badRelease },
      outDir: untouchedOut,
      currentVersion: "5.0.0",
    }),
    /Invalid route/i,
  );
  assert.equal(await pathExists(untouchedOut), false);

  for (const badRoute of [
    "/%2e%2e/",
    "/%2e/",
    "/%2E%2E/secret/",
    "/components/%2e%2e/escape/",
    "/%252e%252e/",
    "/foo%2fbar/",
    "/foo%5cbar/",
    "/foo%00bar/",
    "/%ZZ/",
  ]) {
    assert.throws(() => normalizeRoutePath(badRoute), /Invalid route/i, `expected rejection for ${badRoute}`);
    assert.throws(
      () => resolveVersionSwitchTarget({ fromRoute: badRoute, targetVersion: "5.0.0", targetRoutes: ["/"] }),
      /Invalid route/i,
      `expected resolver rejection for ${badRoute}`,
    );
  }
});

test("a2.7: base mismatch on an existing deployment fails closed before touching disk", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a2-7-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const releasesDir = path.join(scratch, "releases");
  await createSimulatedRelease(path.join(releasesDir, "5.0.0"), "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);
  await createSimulatedRelease(path.join(releasesDir, "5.1.0"), "5.1.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);

  const outDir = path.join(scratch, "preview-site");
  await assembleVersionedSite({
    releasesDir,
    outDir,
    currentVersion: "5.1.0",
    base: "/preview/",
  });

  const beforeManifest = await fs.readFile(path.join(outDir, "versions.json"), "utf8");
  const beforeIndex = await fs.readFile(path.join(outDir, "index.html"), "utf8");

  await assert.rejects(
    switchCurrentVersion({ outDir, targetVersion: "5.0.0", base: "/theme/" }),
    /base mismatch/i,
  );
  await assert.rejects(
    assembleVersionedSite({ releasesDir, outDir, currentVersion: "5.0.0", base: "/theme/" }),
    /base mismatch/i,
  );

  assert.equal(await fs.readFile(path.join(outDir, "versions.json"), "utf8"), beforeManifest);
  assert.equal(await fs.readFile(path.join(outDir, "index.html"), "utf8"), beforeIndex);

  // Switching without changing base succeeds and preserves /preview/
  const switched = await switchCurrentVersion({ outDir, targetVersion: "5.0.0" });
  assert.equal(switched.base, "/preview/");
  assert.equal(switched.current, "5.0.0");
});

test("a2.8: missing-page/index.html links mount-local tokens.css, has main tabindex=-1, and uses 1px solid focus ring", async (t) => {
  const { assembleVersionedSite } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a2-8-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const release500 = path.join(scratch, "5.0.0");
  await createSimulatedRelease(release500, "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
    { path: "/components/", outputHtml: "components/index.html", title: "Components" },
  ]);

  const outDir = path.join(scratch, "site");
  await assembleVersionedSite({
    releases: { "5.0.0": release500 },
    outDir,
    currentVersion: "5.0.0",
  });

  const expectedTokensCss = await fs.readFile(path.join(repoRoot, "exports/tokens.css"), "utf8");

  for (const checkCase of [
    {
      htmlPath: path.join(outDir, "v/5.0.0/missing-page/index.html"),
      expectedHref: "/theme/v/5.0.0/tokens.css",
      cssDiskPath: path.join(outDir, "v/5.0.0/tokens.css"),
    },
    {
      htmlPath: path.join(outDir, "missing-page/index.html"),
      expectedHref: "/theme/tokens.css",
      cssDiskPath: path.join(outDir, "tokens.css"),
    },
  ]) {
    const html = await fs.readFile(checkCase.htmlPath, "utf8");
    assert.doesNotMatch(html, LITERAL_COLOR_RE);
    assert.doesNotMatch(html, /81\.25%/);
    assert.doesNotMatch(html, /\bdashed\b/i, `${checkCase.htmlPath}: focus outline must be solid, never dashed`);
    assert.match(html, /outline:\s*1px\s+solid\s+var\(--color-interaction-focus-ring\)/);

    const doc = parse(html);
    let mainTabindex = null;
    let stylesheetHref = null;
    walkMarkup(doc, (node) => {
      if (node.tagName === "main" && attribute(node, "id") === "main") {
        mainTabindex = attribute(node, "tabindex");
      }
      if (node.tagName === "link" && attribute(node, "rel") === "stylesheet") {
        stylesheetHref = attribute(node, "href");
      }
    });

    assert.equal(mainTabindex, "-1", `${checkCase.htmlPath}: <main id="main"> must carry tabindex="-1"`);
    assert.equal(stylesheetHref, checkCase.expectedHref, `${checkCase.htmlPath}: must link mount-local tokens.css`);
    assert.equal(await fs.readFile(checkCase.cssDiskPath, "utf8"), expectedTokensCss);
  }
});

test("a2.9: resolver and rendered missing-page inline script agree on /release..notes/removed/ and reject dot segments", async () => {
  const { resolveVersionSwitchTarget, renderMissingPageHtml } = await import("../site/lib/versions.mjs");

  const routes = ["/", "/release..notes/"];
  const resolved = resolveVersionSwitchTarget({
    fromRoute: "/release..notes/removed/",
    targetVersion: "5.0.0",
    targetRoutes: routes,
    currentVersion: "5.1.0",
  });
  assert.equal(resolved.found, false);
  assert.equal(resolved.fallbackKind, "parent-section");
  assert.equal(resolved.resolvedRoute, "/release..notes/");
  assert.equal(resolved.targetUrl, "/theme/v/5.0.0/release..notes/");

  const html = renderMissingPageHtml({
    version: "5.0.0",
    routes,
    base: "/theme/",
    isCurrent: false,
  });
  const doc = parse(html);
  let scriptSource = "";
  walkMarkup(doc, (node) => {
    if (node.tagName === "script" && node.childNodes?.length) {
      scriptSource = node.childNodes.map((child) => child.value ?? "").join("");
    }
  });
  assert.ok(scriptSource.trim().length > 0, "expected inline script in missing-page HTML");

  function runInlineScript(search) {
    const detail = { textContent: "", hidden: true };
    const recommended = {
      href: "/theme/v/5.0.0/",
      textContent: "Open version 5.0.0 home",
      setAttribute(name, value) {
        if (name === "href") this.href = value;
      },
    };
    const sandbox = {
      URLSearchParams,
      decodeURIComponent,
      window: { location: { search } },
      document: {
        getElementById(id) {
          if (id === "missing-detail") return detail;
          if (id === "missing-recommended") return recommended;
          return null;
        },
      },
    };
    vm.runInNewContext(scriptSource, sandbox);
    return { detail, recommended };
  }

  // Segment containing ".." substring (NOT a dot segment) MUST resolve identically to JS resolver
  const validResult = runInlineScript("?from=%2Frelease..notes%2Fremoved%2F&target=5.0.0");
  assert.equal(validResult.detail.hidden, false);
  assert.equal(validResult.detail.textContent, "Requested route: /release..notes/removed/");
  assert.equal(validResult.recommended.href, resolved.targetUrl);
  assert.equal(validResult.recommended.textContent, "Continue to /release..notes/");

  // Literal and percent-encoded dot segments MUST abort cleanly
  for (const badSearch of [
    "?from=%2F..%2Fetc%2Fpasswd",
    "?from=%2Frelease..notes%2F.%2Fremoved%2F",
    "?from=%2F%252e%252e%2Fsecret%2F",
    "?from=%2F%252e%2Fsecret%2F",
  ]) {
    const blocked = runInlineScript(badSearch);
    assert.equal(blocked.detail.hidden, true, `expected script abort for ${badSearch}`);
    assert.equal(blocked.recommended.href, "/theme/v/5.0.0/");
  }
});

test("a2.10: BigInt SemVer comparison sorts huge version numbers and numeric prerelease IDs accurately", async (t) => {
  const { compareVersionsDesc, assembleVersionedSite } = await import("../site/lib/versions.mjs");

  const hugeMajors = ["9007199254740992.0.0", "9007199254740994.0.0", "9007199254740993.0.0"];
  assert.deepEqual([...hugeMajors].sort(compareVersionsDesc), [
    "9007199254740994.0.0",
    "9007199254740993.0.0",
    "9007199254740992.0.0",
  ]);
  assert.ok(compareVersionsDesc("9007199254740992.0.0", "9007199254740993.0.0") > 0);
  assert.ok(compareVersionsDesc("9007199254740993.0.0", "9007199254740992.0.0") < 0);

  const hugePrereleases = [
    "5.0.0-rc.9007199254740992",
    "5.0.0-rc.9007199254740994",
    "5.0.0-rc.9007199254740993",
  ];
  assert.deepEqual([...hugePrereleases].sort(compareVersionsDesc), [
    "5.0.0-rc.9007199254740994",
    "5.0.0-rc.9007199254740993",
    "5.0.0-rc.9007199254740992",
  ]);

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a2-10-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));
  const rA = path.join(scratch, "rA");
  const rB = path.join(scratch, "rB");
  await createSimulatedRelease(rA, "9007199254740992.0.0", [{ path: "/", outputHtml: "index.html", title: "A" }]);
  await createSimulatedRelease(rB, "9007199254740993.0.0", [{ path: "/", outputHtml: "index.html", title: "B" }]);
  const manifest = await assembleVersionedSite({
    releases: {
      "9007199254740992.0.0": rA,
      "9007199254740993.0.0": rB,
    },
    outDir: path.join(scratch, "out"),
    currentVersion: "9007199254740993.0.0",
  });
  assert.deepEqual(
    manifest.versions.map((v) => v.version),
    ["9007199254740993.0.0", "9007199254740992.0.0"],
  );
});

test("a2.11: CLI rejects malformed flags against a valid assembled --out with specific stderr errors and zero mutation", async (t) => {
  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a2-11-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const scriptPath = path.join(repoRoot, "scripts/site-versions.mjs");
  const releasesDir = path.join(scratch, "releases");
  const outDir = path.join(scratch, "published");
  await createSimulatedRelease(path.join(releasesDir, "5.0.0"), "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);
  await createSimulatedRelease(path.join(releasesDir, "5.1.0"), "5.1.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
  ]);

  const initial = spawnSync(
    process.execPath,
    [scriptPath, "--releases-dir", releasesDir, "--out", outDir, "--current", "5.1.0", "--json"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.equal(initial.status, 0, initial.stderr);

  const beforeManifest = await fs.readFile(path.join(outDir, "versions.json"), "utf8");
  const beforeIndex = await fs.readFile(path.join(outDir, "index.html"), "utf8");
  const beforeEntries = (await fs.readdir(outDir)).sort();

  const cases = [
    { args: [], expected: /Missing required --out option/ },
    { args: ["--out", outDir], expected: /Missing required --current option/ },
    { args: ["--out", "--json"], expected: /Missing or invalid value after --out/ },
    { args: ["--out", outDir, "--current", "--json"], expected: /Missing or invalid value after --current/ },
    { args: ["--releases-dir", "--out", outDir, "--current", "5.0.0"], expected: /Missing or invalid value after --releases-dir/ },
    { args: ["--out", outDir, "--current", "5.0.0", "--base", "--json"], expected: /Missing or invalid value after --base/ },
    { args: ["--out", outDir, "--out", outDir, "--current", "5.0.0"], expected: /Duplicate --out option/ },
    { args: ["--out", outDir, "--current", "5.0.0", "--current", "5.1.0"], expected: /Duplicate --current option/ },
    { args: ["--out", outDir, "--current", "5.0.0", "--json", "--json"], expected: /Duplicate --json option/ },
    { args: ["--out", outDir, "--current", "5.0.0", "--base", "/theme/", "--base", "/theme/"], expected: /Duplicate --base option/ },
    { args: ["--out", outDir, "--current", "5.0.0", "--unknown"], expected: /Unknown argument: --unknown/ },
    { args: ["--out", outDir, "--current", "5.0.0", "extra"], expected: /Unknown argument: extra/ },
    { args: ["--out", outDir, "--current", "../5.0.0"], expected: /Invalid version/ },
    { args: ["--out", outDir, "--current", "5.0.0", "--base", "/%2e%2e/"], expected: /Invalid site base/ },
  ];

  for (const { args, expected } of cases) {
    const res = spawnSync(process.execPath, [scriptPath, ...args], { cwd: scratch, encoding: "utf8" });
    assert.notEqual(res.status, 0, `expected failure for ${args.join(" ")}`);
    assert.equal(res.stdout, "", `expected empty stdout on CLI error for ${args.join(" ")}`);
    assert.match(res.stderr, expected, `stderr mismatch for ${args.join(" ")}: ${res.stderr}`);
  }

  assert.equal(await fs.readFile(path.join(outDir, "versions.json"), "utf8"), beforeManifest);
  assert.equal(await fs.readFile(path.join(outDir, "index.html"), "utf8"), beforeIndex);
  assert.deepEqual((await fs.readdir(outDir)).sort(), beforeEntries);
});
