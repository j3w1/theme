import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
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
