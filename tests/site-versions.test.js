import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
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

async function writeRouteHtml(releaseDir, outputHtml, { title, version, routePath, base = "/theme/", extraBody = "" }) {
  const fullPath = path.join(releaseDir, outputHtml);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  const html = [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    `<title>${title} (${version})</title>`,
    `<link rel="stylesheet" href="${base}assets/theme-${version}.css">`,
    "</head>",
    "<body>",
    `<main id="main" data-version="${version}" data-route="${routePath}">`,
    `<h1>${title}</h1>`,
    `<p>Release ${version} route ${routePath}</p>`,
    `<a href="${base}">Home</a>`,
    extraBody,
    "</main>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
  await fs.writeFile(fullPath, html, "utf8");
}

async function createSimulatedRelease(releaseDir, version, routes, { base = "/theme/", releaseTokensCss = null } = {}) {
  await fs.mkdir(path.join(releaseDir, "assets"), { recursive: true });
  await fs.writeFile(
    path.join(releaseDir, "assets", `theme-${version}.css`),
    `:root { --release-css: "${version}"; color: var(--color-text-default); }\n`,
    "utf8",
  );
  if (releaseTokensCss !== null) {
    await fs.writeFile(path.join(releaseDir, "tokens.css"), releaseTokensCss, "utf8");
  }
  await fs.writeFile(path.join(releaseDir, "favicon.svg"), '<svg xmlns="http://www.w3.org/2000/svg"></svg>\n', "utf8");
  for (const route of routes) {
    await writeRouteHtml(releaseDir, route.outputHtml, {
      title: route.title,
      version,
      routePath: route.path,
      base,
      extraBody: route.extraBody ?? "",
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

async function copyTree(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  for (const entry of await fs.readdir(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) await copyTree(srcPath, destPath);
    else if (entry.isFile()) await fs.copyFile(srcPath, destPath);
  }
}

async function listHtmlFiles(rootDir, relPrefix = "") {
  const out = [];
  for (const entry of await fs.readdir(rootDir, { withFileTypes: true })) {
    const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) out.push(...(await listHtmlFiles(full, rel)));
    else if (entry.isFile() && entry.name.endsWith(".html")) out.push(rel);
  }
  return out.sort();
}

async function assertPermissionsTree(rootDir) {
  const rootStat = await fs.lstat(rootDir);
  assert.equal(rootStat.mode & 0o777, 0o755, `${rootDir}: directory must have 0755 permissions`);
  for (const entry of await fs.readdir(rootDir, { withFileTypes: true })) {
    const full = path.join(rootDir, entry.name);
    const st = await fs.lstat(full);
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) {
      await assertPermissionsTree(full);
    } else if (st.isFile()) {
      assert.equal(st.mode & 0o777, 0o644, `${full}: file must have 0644 permissions`);
    }
  }
}

async function assertMountUrlsResolve(htmlPath, mountRootDir, expectedPrefix, { siteRootDir = null } = {}) {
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
      const isPinnedVersionLink = node.tagName === "a" && val.startsWith("/theme/v/");
      if (!val.startsWith(expectedPrefix) && !isPinnedVersionLink) {
        badUrls.push(`<${node.tagName} ${attr}=${val}>`);
        continue;
      }
      if (isPinnedVersionLink && !val.startsWith(expectedPrefix)) {
        if (siteRootDir) {
          const siteRel = val.slice("/theme/".length).split(/[?#]/, 1)[0];
          checkedNavs.push({ baseDir: siteRootDir, rel: siteRel, raw: val });
        }
        continue;
      }
      const rel = val.slice(expectedPrefix.length).split(/[?#]/, 1)[0];
      if (node.tagName === "link" || node.tagName === "script") {
        checkedAssets.push({ baseDir: mountRootDir, rel, raw: val });
      } else if (node.tagName === "a") {
        checkedNavs.push({ baseDir: mountRootDir, rel, raw: val });
      }
    }
  });

  assert.deepEqual(badUrls, [], `${htmlPath}: found URLs outside ${expectedPrefix}: ${badUrls.join(", ")}`);
  assert.ok(checkedAssets.length > 0, `${htmlPath}: expected CSS/JS asset references`);
  assert.ok(checkedNavs.length > 0, `${htmlPath}: expected navigation <a> links`);

  for (const item of checkedAssets) {
    const filePath = path.join(item.baseDir, item.rel);
    assert.equal(await pathExists(filePath), true, `${htmlPath}: asset ${item.raw} missing at ${filePath}`);
  }
  for (const item of checkedNavs) {
    const targetFile =
      item.rel === "" || item.rel.endsWith("/") ? path.join(item.baseDir, item.rel, "index.html") : path.join(item.baseDir, item.rel);
    assert.equal(await pathExists(targetFile), true, `${htmlPath}: nav link ${item.raw} missing at ${targetFile}`);
  }
}

test("SemVer validation rejects traversal/invalid versions and sorts versions descending (including BigInt)", async () => {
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
  assert.deepEqual(sorted, ["5.10.0", "5.2.0", "5.1.0", "5.0.0", "5.0.0-rc.1", "5.0.0-alpha.1", "5.0.0-alpha.0"]);

  // BigInt precision above Number.MAX_SAFE_INTEGER
  assert.deepEqual(
    ["9007199254740992.0.0", "9007199254740994.0.0", "9007199254740993.0.0"].sort(compareVersionsDesc),
    ["9007199254740994.0.0", "9007199254740993.0.0", "9007199254740992.0.0"],
  );
  assert.deepEqual(
    ["5.0.0-rc.9007199254740992", "5.0.0-rc.9007199254740994", "5.0.0-rc.9007199254740993"].sort(compareVersionsDesc),
    ["5.0.0-rc.9007199254740994", "5.0.0-rc.9007199254740993", "5.0.0-rc.9007199254740992"],
  );
});

test("two-release lifecycle: immutable store, promote 5.1.0, missing-page fallback, rollback to 5.0.0, and static export", async (t) => {
  const {
    assembleVersionedSite,
    switchCurrentVersion,
    exportVersionedSite,
    resolveVersionSwitchTarget,
    readVersionsManifest,
  } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-lifecycle-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const releasesDir = path.join(scratch, "releases");
  const storeDir = path.join(scratch, "store");
  const storeReplay = path.join(scratch, "store-replay");
  const exportDir = path.join(scratch, "exported-site");

  const canonical = await buildRouteTable();
  assert.ok(canonical.routes.length > 10, "expected real canonical route table");

  const legacyRoute = { path: "/legacy-guide/", outputHtml: "legacy-guide/index.html", title: "Legacy guide" };
  const futureRoute = { path: "/components/j3future/", outputHtml: "components/j3future/index.html", title: "J3Future" };
  const routes500 = [...canonical.routes, legacyRoute];
  const routes510 = [...canonical.routes, futureRoute];

  await createSimulatedRelease(path.join(releasesDir, "5.0.0"), "5.0.0", routes500);

  // Phase 1: Assemble with current = 5.0.0
  const manifest1 = await assembleVersionedSite({ releasesDir, outDir: storeDir, currentVersion: "5.0.0" });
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

  const currentLink = path.join(storeDir, "current");
  assert.equal(await fs.readlink(currentLink), "generations/gen-000001-5.0.0");
  assert.match(await fs.readFile(path.join(currentLink, "index.html"), "utf8"), /data-version="5\.0\.0"/);
  assert.equal(await pathExists(path.join(currentLink, "legacy-guide/index.html")), true);
  assert.equal(await pathExists(path.join(currentLink, "v/5.0.0/legacy-guide/index.html")), true);

  const routesManifest500 = JSON.parse(await fs.readFile(path.join(currentLink, "v/5.0.0/routes.json"), "utf8"));
  assert.equal(routesManifest500.schemaVersion, 1);
  assert.equal(routesManifest500.version, "5.0.0");
  assert.equal(routesManifest500.routesCount, routes500.length);
  assert.ok(routesManifest500.routes.some((r) => r.path === "/components/j3button/"));
  assert.ok(routesManifest500.routes.some((r) => r.path === "/legacy-guide/"));
  assert.ok(!routesManifest500.routes.some((r) => r.path === "/missing-page/"));

  // Verify static fallback notice page for 5.0.0 (token-only, zero literal colours, accessible, ./notice-tokens.css)
  const expectedTokensCss = await fs.readFile(path.join(repoRoot, "exports/tokens.css"), "utf8");
  for (const noticeDir of [path.join(currentLink, "v/5.0.0/missing-page"), path.join(currentLink, "missing-page")]) {
    const html = await fs.readFile(path.join(noticeDir, "index.html"), "utf8");
    assert.match(html, /^<!doctype html>/i);
    assert.doesNotMatch(html, LITERAL_COLOR_RE, "missing-page HTML must contain zero literal colours");
    assert.doesNotMatch(html, /81\.25%/, "missing-page HTML must not set 81.25% root font-size");
    assert.doesNotMatch(html, /\bdashed\b/i, "focus outline must be solid, never dashed");
    assert.match(html, /outline:\s*1px\s+solid\s+var\(--color-interaction-focus-ring\)/);

    const doc = parse(html);
    let mainTabindex = null;
    let stylesheetHref = null;
    const badLinks = [];
    walkMarkup(doc, (node) => {
      if (node.tagName === "main" && attribute(node, "id") === "main") mainTabindex = attribute(node, "tabindex");
      if (node.tagName === "link" && attribute(node, "rel") === "stylesheet") stylesheetHref = attribute(node, "href");
      for (const attr of ["href", "src"]) {
        const val = attribute(node, attr);
        if (val && val.startsWith("/") && !val.startsWith("//") && !val.startsWith("/theme/")) badLinks.push(`${attr}=${val}`);
      }
    });
    assert.equal(mainTabindex, "-1", `${noticeDir}: <main id="main"> must carry tabindex="-1"`);
    assert.equal(stylesheetHref, "./notice-tokens.css", `${noticeDir}: must link ./notice-tokens.css`);
    assert.deepEqual(badLinks, []);
    assert.equal(await fs.readFile(path.join(noticeDir, "notice-tokens.css"), "utf8"), expectedTokensCss);
  }

  // Phase 2: Publish 5.1.0 and promote to current
  await createSimulatedRelease(path.join(releasesDir, "5.1.0"), "5.1.0", routes510);
  const manifest2 = await assembleVersionedSite({ releasesDir, outDir: storeDir, currentVersion: "5.1.0" });
  assert.equal(manifest2.current, "5.1.0");
  assert.equal(await fs.readlink(currentLink), "generations/gen-000002-5.1.0");
  assert.match(await fs.readFile(path.join(currentLink, "index.html"), "utf8"), /data-version="5\.1\.0"/);
  assert.equal(await pathExists(path.join(currentLink, "components/j3future/index.html")), true);
  assert.equal(await pathExists(path.join(currentLink, "legacy-guide/index.html")), false);
  assert.equal(await pathExists(path.join(currentLink, "v/5.0.0/legacy-guide/index.html")), true);

  // Version switch resolution
  const routesManifest510 = JSON.parse(await fs.readFile(path.join(currentLink, "v/5.1.0/routes.json"), "utf8"));
  assert.deepEqual(
    resolveVersionSwitchTarget({
      fromRoute: "/components/j3button/",
      targetVersion: "5.0.0",
      targetRoutes: routesManifest500,
      currentVersion: "5.1.0",
    }),
    {
      found: true,
      fallbackKind: "exact",
      fromRoute: "/components/j3button/",
      targetVersion: "5.0.0",
      isCurrentTarget: false,
      resolvedRoute: "/components/j3button/",
      targetUrl: "/theme/v/5.0.0/components/j3button/",
      fallbackUrl: "/theme/v/5.0.0/components/j3button/",
      noticeUrl: null,
    },
  );
  assert.deepEqual(
    resolveVersionSwitchTarget({
      fromRoute: "/theme/v/5.1.0/components/j3future/",
      targetVersion: "5.0.0",
      targetRoutes: routesManifest500,
      currentVersion: "5.1.0",
    }),
    {
      found: false,
      fallbackKind: "parent-section",
      fromRoute: "/components/j3future/",
      targetVersion: "5.0.0",
      isCurrentTarget: false,
      resolvedRoute: "/components/",
      targetUrl: "/theme/v/5.0.0/components/",
      fallbackUrl: "/theme/v/5.0.0/components/",
      noticeUrl: "/theme/v/5.0.0/missing-page/?from=%2Fcomponents%2Fj3future%2F&target=5.0.0",
    },
  );
  assert.deepEqual(
    resolveVersionSwitchTarget({
      fromRoute: "/legacy-guide/",
      targetVersion: "5.1.0",
      targetRoutes: routesManifest510,
      currentVersion: "5.1.0",
    }),
    {
      found: false,
      fallbackKind: "version-root",
      fromRoute: "/legacy-guide/",
      targetVersion: "5.1.0",
      isCurrentTarget: true,
      resolvedRoute: "/",
      targetUrl: "/theme/",
      fallbackUrl: "/theme/",
      noticeUrl: "/theme/missing-page/?from=%2Flegacy-guide%2F&target=5.1.0",
    },
  );

  // Phase 3: Roll back to 5.0.0 via switchCurrentVersion
  const manifestRollback = await switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" });
  assert.equal(manifestRollback.current, "5.0.0");
  assert.equal(await fs.readlink(currentLink), "generations/gen-000003-5.0.0");
  assert.match(await fs.readFile(path.join(currentLink, "index.html"), "utf8"), /data-version="5\.0\.0"/);
  assert.equal(await pathExists(path.join(currentLink, "components/j3future/index.html")), false);
  assert.equal(await pathExists(path.join(currentLink, "legacy-guide/index.html")), true);
  assert.equal(await pathExists(path.join(currentLink, "v/5.1.0/components/j3future/index.html")), true);

  // Standalone static export into fresh exportDir (for GitHub Pages upload)
  const exportedManifest = await exportVersionedSite({ outDir: storeDir, exportDir });
  assert.deepEqual(exportedManifest, manifestRollback);
  assert.deepEqual(await readVersionsManifest(exportDir), manifestRollback);
  assert.equal(await pathExists(path.join(exportDir, "legacy-guide/index.html")), true);
  assert.equal(await pathExists(path.join(exportDir, "v/5.1.0/components/j3future/index.html")), true);
  await assertPermissionsTree(exportDir);

  // Byte-determinism across rollback, fresh assembly, and standalone export (zero timestamps/hashes)
  await assembleVersionedSite({ releasesDir, outDir: storeReplay, currentVersion: "5.0.0" });
  const versionsBytesA = await fs.readFile(path.join(currentLink, "versions.json"), "utf8");
  const versionsBytesB = await fs.readFile(path.join(storeReplay, "current/versions.json"), "utf8");
  const versionsBytesC = await fs.readFile(path.join(exportDir, "versions.json"), "utf8");
  assert.equal(versionsBytesA, versionsBytesB);
  assert.equal(versionsBytesA, versionsBytesC);
  assert.deepEqual(await readVersionsManifest(storeDir), manifestRollback);
  assert.deepEqual(await readVersionsManifest(currentLink), manifestRollback);

  const headShort = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).stdout.trim();
  for (const text of [
    versionsBytesA,
    await fs.readFile(path.join(currentLink, "v/5.0.0/routes.json"), "utf8"),
    await fs.readFile(path.join(currentLink, "v/5.0.0/missing-page/index.html"), "utf8"),
  ]) {
    assert.doesNotMatch(text, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/);
    assert.doesNotMatch(text, /\b[0-9a-f]{40}\b/i);
    if (headShort) assert.equal(text.includes(headShort), false);
  }
});

test("a4.1 & a4.7: atomic symlink cutover has zero ENOENT window, recovers leftover .staging/, and sets 0755/0644 permissions", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a4-1-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const releasesDir = path.join(scratch, "releases");
  await createSimulatedRelease(path.join(releasesDir, "5.0.0"), "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home" }]);
  await createSimulatedRelease(path.join(releasesDir, "5.1.0"), "5.1.0", [{ path: "/", outputHtml: "index.html", title: "Home" }]);

  const storeDir = path.join(scratch, "store");
  await assembleVersionedSite({ releasesDir, outDir: storeDir, currentVersion: "5.0.0" });

  // a4.7: Check explicit 0755 dir / 0644 file permissions on entire store and active generation
  await assertPermissionsTree(storeDir);

  // Also verify initializing into a pre-existing empty 0700 mkdtemp dir upgrades permissions to 0755
  const emptyExistingStore = await fs.mkdtemp(path.join(scratch, "empty-store-"));
  const emptyExistingExport = await fs.mkdtemp(path.join(scratch, "empty-export-"));
  const { exportVersionedSite } = await import("../site/lib/versions.mjs");
  await assembleVersionedSite({ releasesDir, outDir: emptyExistingStore, currentVersion: "5.0.0" });
  await exportVersionedSite({ outDir: emptyExistingStore, exportDir: emptyExistingExport });
  await assertPermissionsTree(emptyExistingStore);
  await assertPermissionsTree(emptyExistingExport);

  // Concurrent switches while an active reader continuously reads storeDir/current/{index.html,versions.json}
  let keepReading = true;
  let readsCompleted = 0;
  const readerErrors = [];
  const readerPromise = (async () => {
    while (keepReading) {
      try {
        const [idx, ver] = await Promise.all([
          fs.readFile(path.join(storeDir, "current/index.html"), "utf8"),
          fs.readFile(path.join(storeDir, "current/versions.json"), "utf8"),
        ]);
        assert.ok(idx.includes("data-version="));
        assert.ok(JSON.parse(ver).current);
        readsCompleted += 1;
      } catch (err) {
        readerErrors.push(err);
      }
    }
  })();

  await Promise.all([
    switchCurrentVersion({ outDir: storeDir, targetVersion: "5.1.0" }),
    switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" }),
    switchCurrentVersion({ outDir: storeDir, targetVersion: "5.1.0" }),
  ]);
  keepReading = false;
  await readerPromise;

  assert.deepEqual(readerErrors, [], "storeDir/current must never hit ENOENT during promotion or rollback");
  assert.ok(readsCompleted > 0, "expected concurrent reads during symlink cutovers");

  // Simulated crash leaving incomplete staging artifacts inside storeDir/.staging/
  const leftoverDir = path.join(storeDir, ".staging", "gen-000099-5.0.0-aborted");
  await fs.mkdir(leftoverDir, { recursive: true });
  await fs.writeFile(path.join(leftoverDir, "partial.html"), "incomplete\n", "utf8");
  await fs.symlink("generations/gen-000099-5.0.0", path.join(storeDir, ".staging", "current-aborted"));

  // Current remains intact before recovery, and next switch cleans .staging/ and succeeds
  assert.match(await fs.readFile(path.join(storeDir, "current/index.html"), "utf8"), /data-version="5\.1\.0"/);
  const recovered = await switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" });
  assert.equal(recovered.current, "5.0.0");
  assert.equal(await pathExists(path.join(storeDir, ".staging")), false, "leftover .staging/ must be cleaned up");
  await assertPermissionsTree(storeDir);
  assert.deepEqual(
    (await fs.readdir(scratch)).filter((n) => n.endsWith(".lock") || n.includes(".init-")),
    [],
    "no lock or temp dirs may be left behind",
  );
});

test("a4.2: alternate-base build inputs and --base overrides are rejected fail-closed", async (t) => {
  const {
    assembleVersionedSite,
    switchCurrentVersion,
    exportVersionedSite,
    discoverReleaseRoutes,
    resolveVersionSwitchTarget,
    renderMissingPageHtml,
  } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a4-2-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  // 1. Release built for root mount "/" (/assets/...)
  const rootMountRelease = path.join(scratch, "rel-root");
  await createSimulatedRelease(rootMountRelease, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home" }], { base: "/" });
  await assert.rejects(discoverReleaseRoutes(rootMountRelease, { version: "5.0.0" }), /mount mismatch/i);

  const untouchedOut = path.join(scratch, "untouched-out");
  await assert.rejects(
    assembleVersionedSite({ releases: { "5.0.0": rootMountRelease }, outDir: untouchedOut, currentVersion: "5.0.0" }),
    /mount mismatch/i,
  );
  assert.equal(await pathExists(untouchedOut), false);

  // 2. Release built for "/preview/" mount
  const previewRelease = path.join(scratch, "rel-preview");
  await createSimulatedRelease(previewRelease, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home" }], { base: "/preview/" });
  await assert.rejects(
    assembleVersionedSite({ releases: { "5.0.0": previewRelease }, outDir: untouchedOut, currentVersion: "5.0.0" }),
    /mount mismatch/i,
  );
  assert.equal(await pathExists(untouchedOut), false);

  // 3. Release with wrong CSS url(/other/bg.svg) or wrong VitePress metadata.*.js base
  const badCssRelease = path.join(scratch, "rel-bad-css");
  await createSimulatedRelease(badCssRelease, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home" }]);
  await fs.writeFile(path.join(badCssRelease, "assets/theme-5.0.0.css"), '.hero { background-image: url("/other/bg.svg"); }\n', "utf8");
  await assert.rejects(discoverReleaseRoutes(badCssRelease, { version: "5.0.0" }), /mount mismatch/i);

  const badMetaRelease = path.join(scratch, "rel-bad-meta");
  await createSimulatedRelease(badMetaRelease, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home" }]);
  await fs.mkdir(path.join(badMetaRelease, "assets/chunks"), { recursive: true });
  await fs.writeFile(
    path.join(badMetaRelease, "assets/chunks/metadata.abc123.js"),
    'const s = JSON.parse("{\\"base\\":\\"/preview/\\"}");\n',
    "utf8",
  );
  await assert.rejects(discoverReleaseRoutes(badMetaRelease, { version: "5.0.0" }), /mount mismatch/i);

  // 4. JS API rejects custom `base` override option everywhere
  const goodRelease = path.join(scratch, "rel-good");
  await createSimulatedRelease(goodRelease, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home" }]);
  await assert.rejects(
    assembleVersionedSite({ releases: { "5.0.0": goodRelease }, outDir: untouchedOut, currentVersion: "5.0.0", base: "/preview/" }),
    /Custom base override is not supported/i,
  );
  await assert.rejects(
    switchCurrentVersion({ outDir: untouchedOut, targetVersion: "5.0.0", base: "/preview/" }),
    /Custom base override is not supported/i,
  );
  await assert.rejects(
    exportVersionedSite({ outDir: untouchedOut, exportDir: path.join(scratch, "exp"), base: "/preview/" }),
    /Custom base override is not supported/i,
  );
  await assert.rejects(discoverReleaseRoutes(goodRelease, { version: "5.0.0", base: "/preview/" }), /Custom base override is not supported/i);
  assert.throws(
    () => resolveVersionSwitchTarget({ fromRoute: "/", targetVersion: "5.0.0", targetRoutes: ["/"], base: "/preview/" }),
    /Custom base override is not supported/i,
  );
  assert.throws(
    () => renderMissingPageHtml({ version: "5.0.0", routes: ["/"], base: "/preview/" }),
    /Custom base override is not supported/i,
  );

  // 5. CLI rejects --base flag
  const scriptPath = path.join(repoRoot, "scripts/site-versions.mjs");
  const cliRes = spawnSync(process.execPath, [scriptPath, "--out", untouchedOut, "--current", "5.0.0", "--base", "/preview/"], {
    cwd: scratch,
    encoding: "utf8",
  });
  assert.notEqual(cliRes.status, 0);
  assert.match(cliRes.stderr, /Unknown argument: --base/);
  assert.equal(await pathExists(untouchedOut), false);
});

test("a4.3: input digest ignores assembler tokens.css changes, notice-tokens.css never clobbers release tokens.css, rollback restores original CSS", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a4-3-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const noticeCssV1 = path.join(scratch, "notice-v1.css");
  const noticeCssV2 = path.join(scratch, "notice-v2.css");
  await fs.writeFile(noticeCssV1, ":root { --notice-rev: 1; }\n", "utf8");
  await fs.writeFile(noticeCssV2, ":root { --notice-rev: 2; }\n", "utf8");

  const releasesDir = path.join(scratch, "releases");
  const releaseTokens500 = ':root { --release-tokens-version: "5.0.0"; }\n';
  const releaseTokens510 = ':root { --release-tokens-version: "5.1.0"; }\n';
  await createSimulatedRelease(
    path.join(releasesDir, "5.0.0"),
    "5.0.0",
    [{ path: "/", outputHtml: "index.html", title: "Home" }],
    { releaseTokensCss: releaseTokens500 },
  );

  const storeDir = path.join(scratch, "store");
  await assembleVersionedSite({ releasesDir, outDir: storeDir, currentVersion: "5.0.0", tokensCssPath: noticeCssV1 });

  assert.equal(await fs.readFile(path.join(storeDir, "current/tokens.css"), "utf8"), releaseTokens500);
  assert.equal(await fs.readFile(path.join(storeDir, "current/v/5.0.0/tokens.css"), "utf8"), releaseTokens500);
  assert.equal(await fs.readFile(path.join(storeDir, "current/missing-page/notice-tokens.css"), "utf8"), ":root { --notice-rev: 1; }\n");
  assert.equal(await fs.readFile(path.join(storeDir, "current/v/5.0.0/missing-page/notice-tokens.css"), "utf8"), ":root { --notice-rev: 1; }\n");

  // Assembler's notice tokens.css changes AND 5.1.0 is added while 5.0.0 input is unchanged: MUST SUCCEED
  await createSimulatedRelease(
    path.join(releasesDir, "5.1.0"),
    "5.1.0",
    [{ path: "/", outputHtml: "index.html", title: "Home" }],
    { releaseTokensCss: releaseTokens510 },
  );
  await assembleVersionedSite({ releasesDir, outDir: storeDir, currentVersion: "5.1.0", tokensCssPath: noticeCssV2 });

  assert.equal(await fs.readFile(path.join(storeDir, "current/tokens.css"), "utf8"), releaseTokens510);
  assert.equal(await fs.readFile(path.join(storeDir, "current/v/5.0.0/tokens.css"), "utf8"), releaseTokens500);
  assert.equal(await fs.readFile(path.join(storeDir, "current/missing-page/notice-tokens.css"), "utf8"), ":root { --notice-rev: 2; }\n");

  // Roll back to 5.0.0: current serves 5.0.0's exact original tokens.css & assets
  await switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0", tokensCssPath: noticeCssV2 });
  assert.equal(await fs.readFile(path.join(storeDir, "current/tokens.css"), "utf8"), releaseTokens500);
  assert.match(await fs.readFile(path.join(storeDir, "current/assets/theme-5.0.0.css"), "utf8"), /--release-css: "5\.0\.0"/);
  assert.equal(await pathExists(path.join(storeDir, "current/assets/theme-5.1.0.css")), false);
});

test("a4.4: unmanaged file or directory anywhere inside destination or exportDir is rejected fail-closed without deleting it", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion, exportVersionedSite } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a4-4-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const release500 = path.join(scratch, "5.0.0");
  await createSimulatedRelease(release500, "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
    { path: "/components/", outputHtml: "components/index.html", title: "Components" },
  ]);

  // 1. Pre-existing unmanaged directory with sentinel file & subdirectory
  const unmanagedOut = path.join(scratch, "unmanaged");
  await fs.mkdir(path.join(unmanagedOut, "nested"), { recursive: true });
  await fs.writeFile(path.join(unmanagedOut, "nested/sentinel.txt"), "keep-me\n", "utf8");
  await assert.rejects(
    assembleVersionedSite({ releases: { "5.0.0": release500 }, outDir: unmanagedOut, currentVersion: "5.0.0" }),
    /unmanaged/i,
  );
  assert.equal(await fs.readFile(path.join(unmanagedOut, "nested/sentinel.txt"), "utf8"), "keep-me\n");

  // 2. Managed store with unmanaged file/dir at top level, inside current/assets/, inside releases/5.0.0/, and inside generations/
  const storeDir = path.join(scratch, "managed");
  await assembleVersionedSite({ releases: { "5.0.0": release500 }, outDir: storeDir, currentVersion: "5.0.0" });

  // 2a. Top-level unmanaged directory
  const topUnmanagedDir = path.join(storeDir, "unmanaged-dir");
  await fs.mkdir(topUnmanagedDir, { recursive: true });
  await fs.writeFile(path.join(topUnmanagedDir, "keep.txt"), "top\n", "utf8");
  await assert.rejects(switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" }), /unmanaged/i);
  assert.equal(await fs.readFile(path.join(topUnmanagedDir, "keep.txt"), "utf8"), "top\n");
  await fs.rm(topUnmanagedDir, { recursive: true, force: true });

  // 2b. Deep unmanaged file inside active generation (storeDir/current/assets/unmanaged.txt)
  const deepGenFile = path.join(storeDir, "current/assets/unmanaged.txt");
  await fs.writeFile(deepGenFile, "deep-gen\n", "utf8");
  await assert.rejects(switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" }), /Integrity check failed|unmanaged/i);
  assert.equal(await fs.readFile(deepGenFile, "utf8"), "deep-gen\n");
  await fs.rm(deepGenFile);

  // 2c. Deep unmanaged file inside stored release (storeDir/releases/5.0.0/assets/unmanaged.txt)
  const deepRelFile = path.join(storeDir, "releases/5.0.0/assets/unmanaged.txt");
  await fs.writeFile(deepRelFile, "deep-rel\n", "utf8");
  await assert.rejects(switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" }), /Integrity check failed|unmanaged/i);
  assert.equal(await fs.readFile(deepRelFile, "utf8"), "deep-rel\n");
  await fs.rm(deepRelFile);

  // 2d. Unmanaged directory inside generations/
  const extraGenDir = path.join(storeDir, "generations/unmanaged-gen");
  await fs.mkdir(extraGenDir, { recursive: true });
  await fs.writeFile(path.join(extraGenDir, "keep.txt"), "gen\n", "utf8");
  await assert.rejects(switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" }), /Unmanaged/i);
  assert.equal(await fs.readFile(path.join(extraGenDir, "keep.txt"), "utf8"), "gen\n");
  await fs.rm(extraGenDir, { recursive: true, force: true });

  // 3. Non-empty exportDir rejected without deleting its contents
  const nonEmptyExport = path.join(scratch, "existing-export");
  await fs.mkdir(nonEmptyExport, { recursive: true });
  await fs.writeFile(path.join(nonEmptyExport, "keep.txt"), "export-keep\n", "utf8");
  await assert.rejects(exportVersionedSite({ outDir: storeDir, exportDir: nonEmptyExport }), /non-empty/i);
  assert.equal(await fs.readFile(path.join(nonEmptyExport, "keep.txt"), "utf8"), "export-keep\n");
});

test("a4.5 & a4.8: two complete real VitePress builds preserve pinned /theme/v/5.0.0/ links and distinct stylesheets across all HTML pages through promote and rollback", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion } = await import("../site/lib/versions.mjs");
  const { withVitePressBuildLock } = await import("../site/lib/build-lock.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a4-5-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const vpOut = path.join(scratch, "vp-dist");
  const vpCache = path.join(scratch, "vp-cache");
  const build = await withVitePressBuildLock(() =>
    spawnSync("pnpm", ["exec", "vitepress", "build", "site", "--outDir", vpOut, "--cacheDir", vpCache], {
      cwd: repoRoot,
      encoding: "utf8",
    }),
  );
  assert.equal(build.status, 0, `vitepress build failed:\n${build.stdout}\n${build.stderr}`);

  const releasesDir = path.join(scratch, "releases");
  const dir500 = path.join(releasesDir, "5.0.0");
  const dir510 = path.join(releasesDir, "5.1.0");
  await copyTree(vpOut, dir500);
  await copyTree(vpOut, dir510);

  const origCss = (await fs.readdir(path.join(dir500, "assets"))).find((f) => /^style\..+\.css$/.test(f));
  assert.ok(origCss, "expected VitePress style.*.css asset");

  // 5.0.0: inject explicit pinned /theme/v/5.0.0/ links + a 5.0.0-only legacy route
  const pinnedLinksMarkup =
    '<a id="pinned-500-home" href="/theme/v/5.0.0/">Pinned 5.0.0</a><a id="pinned-500-btn" href="/theme/v/5.0.0/components/j3button/">Pinned Button</a>';
  for (const relHtml of ["index.html", "components/j3button/index.html"]) {
    const p = path.join(dir500, relHtml);
    const text = await fs.readFile(p, "utf8");
    await fs.writeFile(p, text.replace("</body>", `${pinnedLinksMarkup}</body>`), "utf8");
  }
  await fs.mkdir(path.join(dir500, "legacy-guide"), { recursive: true });
  await fs.writeFile(
    path.join(dir500, "legacy-guide/index.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Legacy</title><link rel="stylesheet" href="/theme/assets/${origCss}"></head><body><main id="main"><a href="/theme/">Home</a></main></body></html>\n`,
    "utf8",
  );

  // 5.1.0 (a4.8): give 5.1.0 a distinct stylesheet across ALL HTML pages, add /components/j3future/, and omit /legacy-guide/
  const nextCss = "style.v510only.css";
  await fs.rename(path.join(dir510, "assets", origCss), path.join(dir510, "assets", nextCss));
  const allHtml510 = await listHtmlFiles(dir510);
  assert.ok(allHtml510.length > 20, "expected full VitePress HTML output");
  for (const relHtml of allHtml510) {
    const p = path.join(dir510, relHtml);
    const text = await fs.readFile(p, "utf8");
    await fs.writeFile(p, text.replaceAll(origCss, nextCss), "utf8");
  }
  await fs.mkdir(path.join(dir510, "components/j3future"), { recursive: true });
  await fs.writeFile(
    path.join(dir510, "components/j3future/index.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>J3Future</title><link rel="stylesheet" href="/theme/assets/${nextCss}"></head><body><main id="main"><a href="/theme/components/">Components</a></main></body></html>\n`,
    "utf8",
  );

  const storeDir = path.join(scratch, "store");

  // Step 1: Assemble 5.0.0
  await assembleVersionedSite({ releases: { "5.0.0": dir500 }, outDir: storeDir, currentVersion: "5.0.0" });
  const cur = path.join(storeDir, "current");

  // Explicit pinned /theme/v/5.0.0/ links preserved intact in BOTH current alias AND v/5.0.0/ archive
  assert.match(await fs.readFile(path.join(cur, "index.html"), "utf8"), /href="\/theme\/v\/5\.0\.0\/"/);
  assert.match(await fs.readFile(path.join(cur, "v/5.0.0/index.html"), "utf8"), /href="\/theme\/v\/5\.0\.0\/"/);
  assert.match(await fs.readFile(path.join(cur, "v/5.0.0/index.html"), "utf8"), /href="\/theme\/v\/5\.0\.0\/components\/j3button\/"/);

  await assertMountUrlsResolve(path.join(cur, "index.html"), cur, "/theme/");
  await assertMountUrlsResolve(path.join(cur, "components/j3button/index.html"), cur, "/theme/");
  await assertMountUrlsResolve(path.join(cur, "v/5.0.0/index.html"), path.join(cur, "v/5.0.0"), "/theme/v/5.0.0/", { siteRootDir: cur });
  await assertMountUrlsResolve(
    path.join(cur, "v/5.0.0/components/j3button/index.html"),
    path.join(cur, "v/5.0.0"),
    "/theme/v/5.0.0/",
    { siteRootDir: cur },
  );

  // Verify VitePress metadata JS base and compiled page chunk links in archived 5.0.0
  const metaFile500 = (await fs.readdir(path.join(cur, "v/5.0.0/assets/chunks"))).find((f) => f.startsWith("metadata."));
  assert.ok(metaFile500);
  assert.match(await fs.readFile(path.join(cur, "v/5.0.0/assets/chunks", metaFile500), "utf8"), /\\"base\\":\\"\/theme\/v\/5\.0\.0\/\\"/);
  const indexChunk500 = (await fs.readdir(path.join(cur, "v/5.0.0/assets"))).find((f) => /^index\.md\..+\.js$/.test(f) && !f.endsWith(".lean.js"));
  assert.ok(indexChunk500);
  assert.match(await fs.readFile(path.join(cur, "v/5.0.0/assets", indexChunk500), "utf8"), /href="\/theme\/v\/5\.0\.0\/introduction\/"/);

  // Step 2: Promote 5.1.0 (verifying ALL HTML pages in 5.1.0 use style.v510only.css, fixing a4.8!)
  await assembleVersionedSite({ releasesDir, outDir: storeDir, currentVersion: "5.1.0" });
  assert.equal(await pathExists(path.join(cur, "assets", origCss)), false);
  assert.equal(await pathExists(path.join(cur, "assets", nextCss)), true);
  for (const relHtml of allHtml510) {
    assert.equal(
      (await fs.readFile(path.join(cur, relHtml), "utf8")).includes(origCss),
      false,
      `5.1.0 current/${relHtml} must not retain stale 5.0.0 stylesheet reference`,
    );
    assert.equal(
      (await fs.readFile(path.join(cur, "v/5.1.0", relHtml), "utf8")).includes(origCss),
      false,
      `5.1.0 v/5.1.0/${relHtml} must not retain stale 5.0.0 stylesheet reference`,
    );
  }
  for (const relHtml of ["index.html", "introduction/index.html", "components/j3button/index.html", "components/j3future/index.html", "tokens/index.html"]) {
    await assertMountUrlsResolve(path.join(cur, relHtml), cur, "/theme/");
    await assertMountUrlsResolve(path.join(cur, "v/5.1.0", relHtml), path.join(cur, "v/5.1.0"), "/theme/v/5.1.0/", { siteRootDir: cur });
  }
  await assertMountUrlsResolve(path.join(cur, "v/5.0.0/index.html"), path.join(cur, "v/5.0.0"), "/theme/v/5.0.0/", { siteRootDir: cur });
  await assertMountUrlsResolve(path.join(cur, "v/5.0.0/legacy-guide/index.html"), path.join(cur, "v/5.0.0"), "/theme/v/5.0.0/", { siteRootDir: cur });

  // Step 3: Roll back to 5.0.0 via switchCurrentVersion
  await switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" });
  assert.equal(await pathExists(path.join(cur, "assets", origCss)), true);
  assert.equal(await pathExists(path.join(cur, "assets", nextCss)), false);
  assert.equal(await pathExists(path.join(cur, "components/j3future/index.html")), false);
  assert.equal(await pathExists(path.join(cur, "legacy-guide/index.html")), true);

  // a4.5: Pinned /theme/v/5.0.0/ links MUST survive rollback completely intact (zero reverse-rewriting!)
  const rolledBackIndex = await fs.readFile(path.join(cur, "index.html"), "utf8");
  assert.match(rolledBackIndex, /id="pinned-500-home" href="\/theme\/v\/5\.0\.0\/"/);
  assert.match(rolledBackIndex, /id="pinned-500-btn" href="\/theme\/v\/5\.0\.0\/components\/j3button\/"/);
  assert.match(await fs.readFile(path.join(cur, "assets/chunks", metaFile500), "utf8"), /\\"base\\":\\"\/theme\/\\"/);
  assert.match(await fs.readFile(path.join(cur, "assets", indexChunk500), "utf8"), /href="\/theme\/introduction\/"/);

  await assertMountUrlsResolve(path.join(cur, "index.html"), cur, "/theme/");
  await assertMountUrlsResolve(path.join(cur, "components/j3button/index.html"), cur, "/theme/");
  await assertMountUrlsResolve(path.join(cur, "v/5.0.0/index.html"), path.join(cur, "v/5.0.0"), "/theme/v/5.0.0/", { siteRootDir: cur });
  await assertMountUrlsResolve(path.join(cur, "v/5.1.0/index.html"), path.join(cur, "v/5.1.0"), "/theme/v/5.1.0/", { siteRootDir: cur });
});

test("a4.6 & a2.9: strict ASCII route segments reject %2e%2e, release%20notes, and non-ASCII while resolver and notice script agree on /release..notes/removed/", async (t) => {
  const { discoverReleaseRoutes, assembleVersionedSite, normalizeRoutePath, resolveVersionSwitchTarget, renderMissingPageHtml } =
    await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a4-6-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  for (const badDir of ["%2e%2e", "release%20notes", "release notes", "café"]) {
    const badRelease = path.join(scratch, `rel-${encodeURIComponent(badDir)}`);
    await createSimulatedRelease(badRelease, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home" }]);
    await writeRouteHtml(badRelease, `${badDir}/index.html`, { title: "Bad", version: "5.0.0", routePath: `/${badDir}/` });
    await assert.rejects(discoverReleaseRoutes(badRelease, { version: "5.0.0" }), /Invalid route/i, `expected dir rejection: ${badDir}`);
    const untouchedOut = path.join(scratch, `out-${encodeURIComponent(badDir)}`);
    await assert.rejects(
      assembleVersionedSite({ releases: { "5.0.0": badRelease }, outDir: untouchedOut, currentVersion: "5.0.0" }),
      /Invalid route/i,
    );
    assert.equal(await pathExists(untouchedOut), false);
  }

  for (const badRoute of [
    "/%2e%2e/",
    "/%2e/",
    "/release%20notes/",
    "/release notes/",
    "/café/",
    "/components/../escape/",
    "/components/./escape/",
    "/foo%2fbar/",
    "/foo\\bar/",
    "/foo\x00bar/",
  ]) {
    assert.throws(() => normalizeRoutePath(badRoute), /Invalid route/i, `expected rejection for ${badRoute}`);
    assert.throws(
      () => resolveVersionSwitchTarget({ fromRoute: badRoute, targetVersion: "5.0.0", targetRoutes: ["/"] }),
      /Invalid route/i,
    );
  }

  // /release..notes/removed/ -> /release..notes/ in both JS resolver and notice inline script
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

  const html = renderMissingPageHtml({ version: "5.0.0", routes, isCurrent: false });
  const doc = parse(html);
  let scriptSource = "";
  walkMarkup(doc, (node) => {
    if (node.tagName === "script" && node.childNodes?.length) {
      scriptSource = node.childNodes.map((child) => child.value ?? "").join("");
    }
  });
  assert.ok(scriptSource.trim().length > 0);

  function runInlineScript(search) {
    const detail = { textContent: "", hidden: true };
    const recommended = {
      href: "/theme/v/5.0.0/",
      textContent: "Open version 5.0.0 home",
      setAttribute(name, value) {
        if (name === "href") this.href = value;
      },
    };
    vm.runInNewContext(scriptSource, {
      URLSearchParams,
      window: { location: { search } },
      document: {
        getElementById(id) {
          if (id === "missing-detail") return detail;
          if (id === "missing-recommended") return recommended;
          return null;
        },
      },
    });
    return { detail, recommended };
  }

  const ok = runInlineScript("?from=%2Frelease..notes%2Fremoved%2F&target=5.0.0");
  assert.equal(ok.detail.hidden, false);
  assert.equal(ok.detail.textContent, "Requested route: /release..notes/removed/");
  assert.equal(ok.recommended.href, resolved.targetUrl);
  assert.equal(ok.recommended.textContent, "Continue to /release..notes/");

  for (const badSearch of [
    "?from=%2F..%2Fetc%2Fpasswd",
    "?from=%2Frelease..notes%2F.%2Fremoved%2F",
    "?from=%2F%252e%252e%2Fsecret%2F",
    "?from=%2Frelease%2520notes%2F",
    "?from=%2Frelease%20notes%2F",
    "?from=%2Fcaf%C3%A9%2F",
  ]) {
    const blocked = runInlineScript(badSearch);
    assert.equal(blocked.detail.hidden, true, `expected script abort for ${badSearch}`);
    assert.equal(blocked.recommended.href, "/theme/v/5.0.0/");
  }
});

test("symlink rejection, immutable releases, and invalid/traversal inputs fail closed without mutating disk", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion, readVersionsManifest } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-security-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const rel500 = path.join(scratch, "5.0.0");
  await createSimulatedRelease(rel500, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Original" }]);

  // 1. Traversal / unknown currentVersion before creating outDir
  const untouched = path.join(scratch, "untouched");
  await assert.rejects(
    assembleVersionedSite({ releases: { "../escape": rel500 }, outDir: untouched, currentVersion: "../escape" }),
    /Invalid version/i,
  );
  await assert.rejects(
    assembleVersionedSite({ releases: { "5.0.0": rel500 }, outDir: untouched, currentVersion: "5.9.9" }),
    /Unknown current version/i,
  );
  assert.equal(await pathExists(untouched), false);

  // 2. Immutable releases cannot be overwritten
  const storeDir = path.join(scratch, "store");
  await assembleVersionedSite({ releases: { "5.0.0": rel500 }, outDir: storeDir, currentVersion: "5.0.0" });
  const mutated500 = path.join(scratch, "5.0.0-mutated");
  await createSimulatedRelease(mutated500, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Mutated" }]);

  await assert.rejects(
    assembleVersionedSite({ releases: { "5.0.0": mutated500 }, outDir: storeDir, currentVersion: "5.0.0" }),
    /immutable|already-published/i,
  );
  await assert.rejects(
    assembleVersionedSite({ releases: { "5.0.0": mutated500 }, outDir: storeDir, currentVersion: "5.0.0", overwriteExisting: true }),
    /immutable|overwriteExisting/i,
  );

  // 3. Symlinked versions.json inside generation pointing outside storeDir
  const outsideFile = path.join(scratch, "outside.json");
  await fs.writeFile(outsideFile, "OUTSIDE_UNTOUCHED\n", "utf8");
  const genVersionsPath = path.join(storeDir, "generations/gen-000001-5.0.0/versions.json");
  const origVersionsText = await fs.readFile(genVersionsPath, "utf8");
  await fs.rm(genVersionsPath);
  await fs.symlink(outsideFile, genVersionsPath);

  await assert.rejects(readVersionsManifest(storeDir), /symlink/i);
  await assert.rejects(switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" }), /symlink/i);
  assert.equal(await fs.readFile(outsideFile, "utf8"), "OUTSIDE_UNTOUCHED\n");

  // Restore versions.json and test replacing it with a directory
  await fs.rm(genVersionsPath);
  await fs.mkdir(genVersionsPath);
  await assert.rejects(switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" }), /regular file/i);
  await fs.rm(genVersionsPath, { recursive: true });
  await fs.writeFile(genVersionsPath, origVersionsText, "utf8");

  // 4. Symlinked storeDir/current pointing outside storeDir
  const outsideDir = path.join(scratch, "outside-dir");
  await fs.mkdir(outsideDir, { recursive: true });
  const currentLink = path.join(storeDir, "current");
  await fs.rm(currentLink);
  await fs.symlink(outsideDir, currentLink);
  await assert.rejects(readVersionsManifest(storeDir), /Invalid current symlink target/i);
  await assert.rejects(switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" }), /Invalid current symlink target/i);
  await fs.rm(currentLink);
  await fs.symlink("generations/gen-000001-5.0.0", currentLink);

  // 5. Symlinked .j3w1-versions-store.json pointing outside storeDir
  const markerPath = path.join(storeDir, ".j3w1-versions-store.json");
  await fs.rm(markerPath);
  await fs.symlink(outsideFile, markerPath);
  await assert.rejects(readVersionsManifest(storeDir), /symlink/i);
  await assert.rejects(switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" }), /symlink/i);
  assert.equal(await fs.readFile(outsideFile, "utf8"), "OUTSIDE_UNTOUCHED\n");
});

test("CLI scripts/site-versions.mjs validates flags strictly (no --base) and supports assemble, --switch rollback, and --export", async (t) => {
  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-cli-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const scriptPath = path.join(repoRoot, "scripts/site-versions.mjs");
  const releasesDir = path.join(scratch, "releases");
  const storeDir = path.join(scratch, "store");
  const exportDir = path.join(scratch, "exported");

  await createSimulatedRelease(path.join(releasesDir, "5.0.0"), "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
    { path: "/legacy/", outputHtml: "legacy/index.html", title: "Legacy" },
  ]);
  await createSimulatedRelease(path.join(releasesDir, "5.1.0"), "5.1.0", [
    { path: "/", outputHtml: "index.html", title: "Home" },
    { path: "/components/j3future/", outputHtml: "components/j3future/index.html", title: "J3Future" },
  ]);

  // Assemble 5.1.0 via CLI
  const assemble510 = spawnSync(
    process.execPath,
    [scriptPath, "--releases-dir", releasesDir, "--out", storeDir, "--current", "5.1.0", "--json"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.equal(assemble510.status, 0, assemble510.stderr);
  assert.equal(await fs.readFile(path.join(storeDir, "current/versions.json"), "utf8"), assemble510.stdout);

  // Validate strict CLI error diagnostics against valid assembled storeDir with zero mutation
  const beforeLink = await fs.readlink(path.join(storeDir, "current"));
  const beforeManifest = await fs.readFile(path.join(storeDir, "current/versions.json"), "utf8");
  const cases = [
    { args: [], expected: /Missing required --out option/ },
    { args: ["--out", storeDir], expected: /Missing required --current or --switch option/ },
    { args: ["--out", "--json"], expected: /Missing or invalid value after --out/ },
    { args: ["--out", storeDir, "--current", "--json"], expected: /Missing or invalid value after --current/ },
    { args: ["--out", storeDir, "--switch", "--json"], expected: /Missing or invalid value after --switch/ },
    { args: ["--releases-dir", "--out", storeDir, "--current", "5.0.0"], expected: /Missing or invalid value after --releases-dir/ },
    { args: ["--out", storeDir, "--out", storeDir, "--switch", "5.0.0"], expected: /Duplicate --out option/ },
    { args: ["--out", storeDir, "--switch", "5.0.0", "--switch", "5.1.0"], expected: /Duplicate --switch option/ },
    { args: ["--out", storeDir, "--current", "5.0.0", "--switch", "5.0.0"], expected: /Cannot combine --current and --switch/ },
    { args: ["--releases-dir", releasesDir, "--out", storeDir, "--switch", "5.0.0"], expected: /Cannot combine --releases-dir and --switch/ },
    { args: ["--out", storeDir, "--switch", "5.0.0", "--json", "--json"], expected: /Duplicate --json option/ },
    { args: ["--out", storeDir, "--switch", "5.0.0", "--base", "/theme/"], expected: /Unknown argument: --base/ },
    { args: ["--out", storeDir, "--switch", "5.0.0", "--unknown"], expected: /Unknown argument: --unknown/ },
    { args: ["--out", storeDir, "--switch", "5.0.0", "extra"], expected: /Unknown argument: extra/ },
    { args: ["--out", storeDir, "--switch", "5.0.0", "--export", exportDir], expected: /Cannot combine --export/ },
    { args: ["--releases-dir", releasesDir, "--out", storeDir, "--current", "5.0.0", "--export", exportDir], expected: /Cannot combine --export/ },
    { args: ["--out", storeDir, "--switch", "../5.0.0"], expected: /Invalid version/ },
    { args: ["--out", storeDir, "--switch", "../5.0.0", "--json"], expected: /Invalid version/ },
  ];
  for (const { args, expected } of cases) {
    const res = spawnSync(process.execPath, [scriptPath, ...args], { cwd: scratch, encoding: "utf8" });
    assert.notEqual(res.status, 0, `expected failure for ${args.join(" ")}`);
    if (args.includes("--json")) {
      const parsed = JSON.parse(res.stdout);
      assert.equal(parsed.ok, false, `expected ok:false JSON error for ${args.join(" ")}`);
      assert.match(parsed.error, expected);
    } else {
      assert.equal(res.stdout, "");
      assert.match(res.stderr, expected);
    }
  }
  assert.equal(await fs.readlink(path.join(storeDir, "current")), beforeLink);
  assert.equal(await fs.readFile(path.join(storeDir, "current/versions.json"), "utf8"), beforeManifest);

  // Roll back via CLI --switch, then export standalone tree via --export (separate atomic commands per a8.3)
  const rollback500 = spawnSync(
    process.execPath,
    [scriptPath, "--out", storeDir, "--switch", "5.0.0", "--json"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.equal(rollback500.status, 0, rollback500.stderr);
  assert.equal(await fs.readFile(path.join(storeDir, "current/versions.json"), "utf8"), rollback500.stdout);
  const exported500 = spawnSync(
    process.execPath,
    [scriptPath, "--out", storeDir, "--export", exportDir, "--json"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.equal(exported500.status, 0, exported500.stderr);
  assert.equal(await fs.readFile(path.join(exportDir, "versions.json"), "utf8"), rollback500.stdout);
  assert.equal(await pathExists(path.join(storeDir, "current/legacy/index.html")), true);
  assert.equal(await pathExists(path.join(storeDir, "current/components/j3future/index.html")), false);
  assert.equal(await pathExists(path.join(exportDir, "v/5.1.0/components/j3future/index.html")), true);

  // Human-readable output mode
  const humanSummary = spawnSync(process.execPath, [scriptPath, "--out", storeDir, "--switch", "5.0.0"], {
    cwd: scratch,
    encoding: "utf8",
  });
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

async function collectFileBytes(rootDir, { excludeTopLevel = new Set() } = {}) {
  const files = new Map();
  async function walk(dir, prefix) {
    for (const entry of (await fs.readdir(dir, { withFileTypes: true })).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      if (!prefix && excludeTopLevel.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) throw new Error(`Unexpected symlink in tree: ${full}`);
      if (entry.isDirectory()) await walk(full, rel);
      else if (entry.isFile()) files.set(rel, await fs.readFile(full));
    }
  }
  await walk(rootDir, "");
  return files;
}

function runInlineNoticeScript(html, search, defaultHref) {
  const doc = parse(html);
  let scriptSource = "";
  walkMarkup(doc, (node) => {
    if (node.tagName === "script" && node.childNodes?.length) {
      scriptSource = node.childNodes.map((child) => child.value ?? "").join("");
    }
  });
  assert.ok(scriptSource.trim().length > 0, "expected inline script in missing-page notice HTML");
  const detail = { textContent: "", hidden: true };
  const recommended = {
    href: defaultHref,
    textContent: "Open version home",
    setAttribute(name, value) {
      if (name === "href") this.href = value;
    },
  };
  vm.runInNewContext(scriptSource, {
    URLSearchParams,
    window: { location: { search } },
    document: {
      getElementById(id) {
        if (id === "missing-detail") return detail;
        if (id === "missing-recommended") return recommended;
        return null;
      },
    },
  });
  return { detail, recommended };
}

test("a6.2, a8.1 & a8.2: real interrupted publication recovers cleanly for absent, empty, and managed stores while preserving untracked directories", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion, readVersionsManifest } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a8-1-2-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const releasesDir = path.join(scratch, "releases");
  await createSimulatedRelease(path.join(releasesDir, "5.0.0"), "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home 5.0.0" }]);
  await createSimulatedRelease(path.join(releasesDir, "5.1.0"), "5.1.0", [{ path: "/", outputHtml: "index.html", title: "Home 5.1.0" }]);
  const rel520 = path.join(scratch, "incoming-5.2.0");
  await createSimulatedRelease(rel520, "5.2.0", [{ path: "/", outputHtml: "index.html", title: "Home 5.2.0" }]);

  // Helper: run real assembleVersionedSite in a child process that hard-exits right before a specific rename target.
  const runInterruptedPublish = ({ outDir, releasesOpt, currentVersion, haltOnRenameDestSuffix }) => {
    const helperCode = `
      import fs from "node:fs/promises";
      import path from "node:path";
      import { assembleVersionedSite } from ${JSON.stringify(path.join(repoRoot, "site/lib/versions.mjs"))};
      const origRename = fs.rename;
      fs.rename = async function interceptedRename(src, dest) {
        if (String(dest).endsWith(${JSON.stringify(haltOnRenameDestSuffix)})) {
          process.exit(99);
        }
        return origRename.call(this, src, dest);
      };
      await assembleVersionedSite({
        ${releasesOpt},
        outDir: ${JSON.stringify(outDir)},
        currentVersion: ${JSON.stringify(currentVersion)},
      });
    `;
    const res = spawnSync(process.execPath, ["--input-type=module", "-e", helperCode], { cwd: repoRoot, encoding: "utf8" });
    assert.equal(res.status, 99, `expected simulated crash exit 99, got ${res.status}:\n${res.stderr}`);
  };

  // 1. Existing EMPTY output directory interrupted before initial store rename (a8.1):
  //    storeDir must remain empty (never left half-populated unmanaged), abandoned .init-* cleaned under lock on retry.
  const emptyStoreDir = path.join(scratch, "store-empty");
  await fs.mkdir(emptyStoreDir, { recursive: true });
  // Place an unowned sibling .init-* directory to prove recovery never touches unowned siblings.
  const unownedInitSibling = path.join(scratch, ".store-empty.init-unowned");
  await fs.mkdir(unownedInitSibling, { recursive: true });
  await fs.writeFile(path.join(unownedInitSibling, "keep.txt"), "keep-sibling\n", "utf8");

  runInterruptedPublish({
    outDir: emptyStoreDir,
    releasesOpt: `releasesDir: ${JSON.stringify(releasesDir)}`,
    currentVersion: "5.0.0",
    haltOnRenameDestSuffix: path.sep + "store-empty",
  });
  assert.deepEqual(await fs.readdir(emptyStoreDir), [], "empty storeDir must remain empty after interrupted initial publish");
  const emptyInitStagesBefore = (await fs.readdir(scratch)).filter((n) => n.startsWith(".store-empty.init-") && n !== ".store-empty.init-unowned");
  assert.equal(emptyInitStagesBefore.length, 1, "expected 1 abandoned owned .init-* stage before retry");

  const recoveredEmpty = await assembleVersionedSite({ releasesDir, outDir: emptyStoreDir, currentVersion: "5.0.0" });
  assert.equal(recoveredEmpty.current, "5.0.0");
  const emptyInitStagesAfter = (await fs.readdir(scratch)).filter((n) => n.startsWith(".store-empty.init-") && n !== ".store-empty.init-unowned");
  assert.deepEqual(emptyInitStagesAfter, [], "abandoned owned .init-* stage must be cleaned under lock on retry");
  assert.equal(await fs.readFile(path.join(unownedInitSibling, "keep.txt"), "utf8"), "keep-sibling\n");

  // 2. ABSENT output directory interrupted before initial store rename (a8.1):
  const absentStoreDir = path.join(scratch, "store-absent");
  runInterruptedPublish({
    outDir: absentStoreDir,
    releasesOpt: `releasesDir: ${JSON.stringify(releasesDir)}`,
    currentVersion: "5.0.0",
    haltOnRenameDestSuffix: path.sep + "store-absent",
  });
  assert.equal(await pathExists(absentStoreDir), false, "absent storeDir must remain absent after interrupted initial publish");
  const absentStagesBefore = (await fs.readdir(scratch)).filter((n) => n.startsWith(".store-absent.init-"));
  assert.equal(absentStagesBefore.length, 1, "expected 1 abandoned owned .init-* stage for absent storeDir");

  const recoveredAbsent = await assembleVersionedSite({ releasesDir, outDir: absentStoreDir, currentVersion: "5.0.0" });
  assert.equal(recoveredAbsent.current, "5.0.0");
  assert.deepEqual((await fs.readdir(scratch)).filter((n) => n.startsWith(".store-absent.init-")), []);

  // 3. Managed store interrupted AFTER renaming releases/5.2.0 and generations/gen-000002-5.2.0,
  //    right BEFORE committing .j3w1-versions-store.json (real writer + .j3w1-versions-pending.json) (a6.2, a8.2):
  const gen1Path = path.join(absentStoreDir, "generations/gen-000001-5.0.0");
  const gen1IndexBefore = await fs.readFile(path.join(gen1Path, "index.html"), "utf8");
  runInterruptedPublish({
    outDir: absentStoreDir,
    releasesOpt: `releases: { "5.2.0": ${JSON.stringify(rel520)} }`,
    currentVersion: "5.2.0",
    haltOnRenameDestSuffix: ".j3w1-versions-store.json",
  });
  assert.equal(await pathExists(path.join(absentStoreDir, ".j3w1-versions-pending.json")), true, "expected pending commit journal after crash");
  assert.equal(await pathExists(path.join(absentStoreDir, "releases/5.2.0")), true, "expected uncommitted release 5.2.0 on disk after crash");
  assert.equal(await pathExists(path.join(absentStoreDir, "generations/gen-000002-5.2.0")), true, "expected uncommitted generation on disk after crash");

  const switched = await switchCurrentVersion({ outDir: absentStoreDir, targetVersion: "5.1.0" });
  assert.equal(switched.current, "5.1.0");
  assert.equal(await fs.readlink(path.join(absentStoreDir, "current")), "generations/gen-000002-5.1.0");
  assert.equal(await pathExists(path.join(absentStoreDir, "releases/5.2.0")), false, "publisher-owned uncommitted release must be pruned on recovery");
  assert.equal(await pathExists(path.join(absentStoreDir, "generations/gen-000002-5.2.0")), false, "publisher-owned uncommitted generation must be pruned on recovery");
  assert.equal(await pathExists(path.join(absentStoreDir, ".j3w1-versions-pending.json")), false, "pending commit journal must be removed after recovery");
  assert.equal(await fs.readFile(path.join(gen1Path, "index.html"), "utf8"), gen1IndexBefore);
  assert.deepEqual(await readVersionsManifest(absentStoreDir), switched);

  // 4. Untracked SemVer-named directory copied by hand into releases/5.2.0 (a8.2) MUST fail closed AND preserve all user files!
  const copiedByHand = path.join(absentStoreDir, "releases/5.2.0");
  await fs.mkdir(copiedByHand, { recursive: true });
  await fs.writeFile(path.join(copiedByHand, "user-build.html"), "USER_DATA_DO_NOT_DELETE\n", "utf8");
  await assert.rejects(switchCurrentVersion({ outDir: absentStoreDir, targetVersion: "5.2.0" }), /Unmanaged/i);
  assert.equal(
    await fs.readFile(path.join(copiedByHand, "user-build.html"), "utf8"),
    "USER_DATA_DO_NOT_DELETE\n",
    "untracked SemVer directory in releases/ must NEVER be deleted during recovery",
  );
  await fs.rm(copiedByHand, { recursive: true, force: true });

  // 5. Untracked generation-named directory placed by hand into generations/ (a8.2) MUST also fail closed AND be preserved!
  const untrackedGen = path.join(absentStoreDir, "generations/gen-000099-5.1.0");
  await fs.mkdir(untrackedGen, { recursive: true });
  await fs.writeFile(path.join(untrackedGen, "keep-gen.txt"), "KEEP_GEN\n", "utf8");
  await assert.rejects(switchCurrentVersion({ outDir: absentStoreDir, targetVersion: "5.0.0" }), /Unmanaged/i);
  assert.equal(await fs.readFile(path.join(untrackedGen, "keep-gen.txt"), "utf8"), "KEEP_GEN\n");
  await fs.rm(untrackedGen, { recursive: true, force: true });
});

test("a6.3: ownership-safe directory-rename lock preserves live holder on timeout, recovers dead PID, and serializes concurrent processes", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a6-3-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const releasesDir = path.join(scratch, "releases");
  await createSimulatedRelease(path.join(releasesDir, "5.0.0"), "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home 5.0.0" }]);
  await createSimulatedRelease(path.join(releasesDir, "5.1.0"), "5.1.0", [{ path: "/", outputHtml: "index.html", title: "Home 5.1.0" }]);

  const storeDir = path.join(scratch, "store");
  await assembleVersionedSite({ releasesDir, outDir: storeDir, currentVersion: "5.0.0" });

  const lockDir = path.join(path.dirname(storeDir), `.${path.basename(storeDir)}.site-versions.lock`);

  // 1. Live holder lock with ancient mtime: timeout must NEVER evict by age or unlink live holder's lock
  const liveChild = spawn(process.execPath, ["-e", "process.stdin.resume()"], { stdio: ["pipe", "ignore", "ignore"] });
  t.after(() => {
    try {
      liveChild.kill("SIGKILL");
    } catch {}
  });
  const liveToken = "aabbccddeeff001122334455";
  const liveOwnerPath = path.join(lockDir, `owner-${liveToken}.json`);
  await fs.mkdir(lockDir, { mode: 0o755 });
  const liveOwnerPayload = JSON.stringify({ schemaVersion: 1, pid: liveChild.pid, token: liveToken });
  await fs.writeFile(liveOwnerPath, liveOwnerPayload, "utf8");
  const ancient = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
  await fs.utimes(liveOwnerPath, ancient, ancient);
  await fs.utimes(lockDir, ancient, ancient);

  await assert.rejects(
    switchCurrentVersion({ outDir: storeDir, targetVersion: "5.1.0", lockTimeoutMs: 120 }),
    /Timed out waiting for publication lock/i,
  );
  const lockStatAfterTimeout = await fs.lstat(lockDir);
  assert.equal(lockStatAfterTimeout.isDirectory(), true, "timeout must never remove live holder lockDir");
  assert.equal(await fs.readFile(liveOwnerPath, "utf8"), liveOwnerPayload, "timeout must never unlink live holder owner file");

  // Clean up live child + live lock
  await fs.unlink(liveOwnerPath);
  await fs.rmdir(lockDir);
  liveChild.kill("SIGKILL");

  // 2. Dead-PID recovery: lock owned by an exited PID must be recovered cleanly
  const exited = spawnSync(process.execPath, ["-e", ""], { encoding: "utf8" });
  assert.equal(exited.status, 0);
  assert.ok(Number.isInteger(exited.pid) && exited.pid > 0);
  const deadToken = "11223344556677889900aabb";
  const deadOwnerPath = path.join(lockDir, `owner-${deadToken}.json`);
  await fs.mkdir(lockDir, { mode: 0o755 });
  await fs.writeFile(deadOwnerPath, JSON.stringify({ schemaVersion: 1, pid: exited.pid, token: deadToken }), "utf8");

  const recovered = await switchCurrentVersion({ outDir: storeDir, targetVersion: "5.1.0", lockTimeoutMs: 2000 });
  assert.equal(recovered.current, "5.1.0");
  assert.equal(await pathExists(lockDir), false, "recovered lockDir must be removed after release");

  // 3. Concurrent multi-process publishers stay serialized without corruption
  const scriptPath = path.join(repoRoot, "scripts/site-versions.mjs");
  const targets = ["5.0.0", "5.1.0", "5.0.0", "5.1.0"];
  const results = await Promise.all(
    targets.map(
      (ver) =>
        new Promise((resolve, reject) => {
          const proc = spawn(process.execPath, [scriptPath, "--out", storeDir, "--switch", ver, "--json"], {
            cwd: scratch,
            stdio: ["ignore", "pipe", "pipe"],
          });
          let stdout = "";
          let stderr = "";
          proc.stdout.on("data", (d) => { stdout += d; });
          proc.stderr.on("data", (d) => { stderr += d; });
          proc.on("error", reject);
          proc.on("close", (code) => resolve({ code, stdout, stderr, ver }));
        }),
    ),
  );
  for (const res of results) {
    assert.equal(res.code, 0, `concurrent switch to ${res.ver} failed: ${res.stderr}`);
    assert.equal(JSON.parse(res.stdout).current, res.ver);
  }
  const marker = JSON.parse(await fs.readFile(path.join(storeDir, ".j3w1-versions-store.json"), "utf8"));
  assert.equal(marker.nextSeq, 1 + 1 + 1 + targets.length, "every concurrent switch must produce a distinct serialized generation");
  assert.deepEqual(
    (await fs.readdir(scratch)).filter((n) => n.endsWith(".lock") || n.includes(".lock-stage-")),
    [],
    "no lock or lock-stage dirs may remain",
  );
});

test("a6.4: assembleVersionedSite stages snapshot before validating and digesting so mid-publish source mutation cannot corrupt store", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a6-4-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const storeDir = path.join(scratch, "store");
  const src500 = path.join(scratch, "src-5.0.0");
  await createSimulatedRelease(src500, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home 5.0.0" }]);
  await assembleVersionedSite({ releases: { "5.0.0": src500 }, outDir: storeDir, currentVersion: "5.0.0" });

  const lockDir = path.join(path.dirname(storeDir), `.${path.basename(storeDir)}.site-versions.lock`);
  const holdLock = async () => {
    const token = "deadbeef0011223344556677";
    const ownerPath = path.join(lockDir, `owner-${token}.json`);
    await fs.mkdir(lockDir, { mode: 0o755 });
    await fs.writeFile(ownerPath, JSON.stringify({ schemaVersion: 1, pid: process.pid, token }), "utf8");
    return async () => {
      await fs.unlink(ownerPath);
      await fs.rmdir(lockDir).catch((err) => {
        if (!err || typeof err !== "object" || !("code" in err) || (err.code !== "ENOENT" && err.code !== "ENOTEMPTY" && err.code !== "EEXIST")) {
          throw err;
        }
      });
    };
  };

  // Case 1: Mutate source content while publish waits for lock -> staged digest MUST match stored release bytes
  const src510 = path.join(scratch, "src-5.1.0");
  await createSimulatedRelease(src510, "5.1.0", [{ path: "/", outputHtml: "index.html", title: "Before Mutation" }]);
  const releaseLock1 = await holdLock();
  const pending510 = assembleVersionedSite({ releases: { "5.1.0": src510 }, outDir: storeDir, currentVersion: "5.1.0" });
  await new Promise((r) => setTimeout(r, 80));
  await writeRouteHtml(src510, "index.html", { title: "After Mutation", version: "5.1.0", routePath: "/" });
  await releaseLock1();

  const manifest510 = await pending510;
  assert.equal(manifest510.current, "5.1.0");
  assert.match(await fs.readFile(path.join(storeDir, "releases/5.1.0/index.html"), "utf8"), /After Mutation/);
  assert.match(await fs.readFile(path.join(storeDir, "current/index.html"), "utf8"), /After Mutation/);
  // Subsequent switch validates stored release digest against marker -> must succeed without integrity error
  const switchedBack = await switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" });
  assert.equal(switchedBack.current, "5.0.0");

  // Case 2: Mutate source to inject off-mount URL while publish waits for lock -> MUST be rejected from staged snapshot
  const src520 = path.join(scratch, "src-5.2.0");
  await createSimulatedRelease(src520, "5.2.0", [{ path: "/", outputHtml: "index.html", title: "Clean 5.2.0" }]);
  const releaseLock2 = await holdLock();
  const pending520 = assembleVersionedSite({ releases: { "5.2.0": src520 }, outDir: storeDir, currentVersion: "5.2.0" });
  await new Promise((r) => setTimeout(r, 80));
  await writeRouteHtml(src520, "index.html", {
    title: "Bad 5.2.0",
    version: "5.2.0",
    routePath: "/",
    extraBody: '<a href="/other/off-mount/">Bad</a>',
  });
  await releaseLock2();

  await assert.rejects(pending520, /mount mismatch/i);
  assert.equal(await pathExists(path.join(storeDir, "releases/5.2.0")), false);
});

test("a6.5: readVersionsManifest reads current symlink coherently during concurrent switches without rejecting valid generations", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion, readVersionsManifest } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a6-5-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const releasesDir = path.join(scratch, "releases");
  await createSimulatedRelease(path.join(releasesDir, "5.0.0"), "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home 5.0.0" }]);
  await createSimulatedRelease(path.join(releasesDir, "5.1.0"), "5.1.0", [{ path: "/", outputHtml: "index.html", title: "Home 5.1.0" }]);

  const storeDir = path.join(scratch, "store");
  await assembleVersionedSite({ releasesDir, outDir: storeDir, currentVersion: "5.0.0" });

  // Deterministic interleaving 1: switch occurs right after .j3w1-versions-store.json is read
  const origReadFile = fs.readFile;
  const origReadlink = fs.readlink;
  t.after(() => {
    fs.readFile = origReadFile;
    fs.readlink = origReadlink;
  });

  const markerPath = path.join(storeDir, ".j3w1-versions-store.json");
  let markerHookTriggered = false;
  fs.readFile = async function wrappedReadFile(targetPath, ...rest) {
    const content = await origReadFile.call(this, targetPath, ...rest);
    if (!markerHookTriggered && path.resolve(String(targetPath)) === markerPath) {
      markerHookTriggered = true;
      await switchCurrentVersion({ outDir: storeDir, targetVersion: "5.1.0" });
    }
    return content;
  };
  const manifestAfterMarkerRace = await readVersionsManifest(storeDir);
  fs.readFile = origReadFile;
  assert.equal(markerHookTriggered, true, "expected marker read barrier to trigger");
  assert.ok(manifestAfterMarkerRace.current === "5.0.0" || manifestAfterMarkerRace.current === "5.1.0");

  // Deterministic interleaving 2: switch occurs right after current symlink is read
  const currentLinkPath = path.join(storeDir, "current");
  let readlinkHookTriggered = false;
  fs.readlink = async function wrappedReadlink(targetPath, ...rest) {
    const target = await origReadlink.call(this, targetPath, ...rest);
    if (!readlinkHookTriggered && path.resolve(String(targetPath)) === currentLinkPath) {
      readlinkHookTriggered = true;
      await switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" });
    }
    return target;
  };
  const manifestAfterLinkRace = await readVersionsManifest(currentLinkPath);
  fs.readlink = origReadlink;
  assert.equal(readlinkHookTriggered, true, "expected readlink barrier to trigger");
  assert.equal(manifestAfterLinkRace.current, "5.1.0");

  let keepReading = true;
  let totalReads = 0;
  const readErrors = [];
  const currentLink = path.join(storeDir, "current");
  const startReader = (target) =>
    (async () => {
      while (keepReading) {
        try {
          const manifest = await readVersionsManifest(target);
          assert.ok(manifest.current === "5.0.0" || manifest.current === "5.1.0");
          totalReads += 1;
        } catch (err) {
          readErrors.push(err);
        }
      }
    })();

  const readers = [startReader(storeDir), startReader(storeDir), startReader(currentLink), startReader(currentLink)];
  for (let i = 0; i < 20; i += 1) {
    await switchCurrentVersion({ outDir: storeDir, targetVersion: i % 2 === 0 ? "5.1.0" : "5.0.0" });
  }
  keepReading = false;
  await Promise.all(readers);

  assert.deepEqual(readErrors, [], "readVersionsManifest must never reject a valid generation during concurrent switches");
  assert.ok(totalReads > 20, "expected concurrent readVersionsManifest completions");
});

test("a6.6 & a8.3: combined publish/switch with --export is rejected during argument validation while standalone export stays atomic", async (t) => {
  const { assembleVersionedSite, exportVersionedSite, readVersionsManifest, switchCurrentVersion } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a6-6-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const scriptPath = path.join(repoRoot, "scripts/site-versions.mjs");
  const releasesDir = path.join(scratch, "releases");
  const storeDir = path.join(scratch, "store");
  await createSimulatedRelease(path.join(releasesDir, "5.0.0"), "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home 5.0.0" }]);
  await createSimulatedRelease(path.join(releasesDir, "5.1.0"), "5.1.0", [{ path: "/", outputHtml: "index.html", title: "Home 5.1.0" }]);

  await assembleVersionedSite({ releasesDir, outDir: storeDir, currentVersion: "5.1.0" });
  const linkBefore = await fs.readlink(path.join(storeDir, "current"));
  const okExport = path.join(scratch, "ok-export");

  // CLI --switch + --export must fail upfront with valid JSON on --json and leave current untouched
  const failSwitchExport = spawnSync(
    process.execPath,
    [scriptPath, "--out", storeDir, "--switch", "5.0.0", "--export", okExport, "--json"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.notEqual(failSwitchExport.status, 0);
  const parsedSwitchErr = JSON.parse(failSwitchExport.stdout);
  assert.equal(parsedSwitchErr.ok, false);
  assert.match(parsedSwitchErr.error, /Cannot combine --export/);
  assert.equal(await fs.readlink(path.join(storeDir, "current")), linkBefore);
  assert.equal(await pathExists(okExport), false);

  // CLI --releases-dir + --current + --export must also fail upfront with valid JSON on --json
  const failAssembleExport = spawnSync(
    process.execPath,
    [scriptPath, "--releases-dir", releasesDir, "--out", storeDir, "--current", "5.0.0", "--export", okExport, "--json"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.notEqual(failAssembleExport.status, 0);
  const parsedAssembleErr = JSON.parse(failAssembleExport.stdout);
  assert.equal(parsedAssembleErr.ok, false);
  assert.match(parsedAssembleErr.error, /Cannot combine --export/);
  assert.equal(await fs.readlink(path.join(storeDir, "current")), linkBefore);

  // JS API rejects exportDir on assembleVersionedSite and switchCurrentVersion
  await assert.rejects(
    assembleVersionedSite({ releasesDir, outDir: storeDir, currentVersion: "5.0.0", exportDir: okExport }),
    /exportDir is not supported/i,
  );
  await assert.rejects(
    switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0", exportDir: okExport }),
    /exportDir is not supported/i,
  );
  assert.equal(await fs.readlink(path.join(storeDir, "current")), linkBefore);

  // Separate switch then standalone export succeeds cleanly; standalone export to non-empty dir fails closed
  const nonEmptyExport = path.join(scratch, "non-empty-export");
  await fs.mkdir(nonEmptyExport, { recursive: true });
  await fs.writeFile(path.join(nonEmptyExport, "keep.txt"), "keep-export\n", "utf8");
  const switched = await switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0" });
  assert.equal(switched.current, "5.0.0");
  await assert.rejects(exportVersionedSite({ outDir: storeDir, exportDir: nonEmptyExport }), /non-empty/i);
  assert.equal(await fs.readFile(path.join(nonEmptyExport, "keep.txt"), "utf8"), "keep-export\n");

  const exportedManifest = await exportVersionedSite({ outDir: storeDir, exportDir: okExport });
  assert.deepEqual(exportedManifest, switched);
  assert.deepEqual(await readVersionsManifest(okExport), switched);
});

test("a6.7: disjointness check rejects <store>/..export and symlink aliases pointing into <store>", async (t) => {
  const { assembleVersionedSite, exportVersionedSite } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a6-7-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const rel500 = path.join(scratch, "rel-5.0.0");
  await createSimulatedRelease(rel500, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home 5.0.0" }]);
  const storeDir = path.join(scratch, "store");
  await assembleVersionedSite({ releases: { "5.0.0": rel500 }, outDir: storeDir, currentVersion: "5.0.0" });

  // 1. <store>/..export must NOT bypass disjointness
  const dotDotExport = path.join(storeDir, "..export");
  await assert.rejects(
    exportVersionedSite({ outDir: storeDir, exportDir: dotDotExport }),
    /must not overlap/i,
  );
  assert.equal(await pathExists(dotDotExport), false);

  // 2. Symlink pointing to <store> with nested child export target
  const storeAlias = path.join(scratch, "store-alias");
  await fs.symlink(storeDir, storeAlias);
  await assert.rejects(
    exportVersionedSite({ outDir: storeDir, exportDir: path.join(storeAlias, "nested-export") }),
    /must not overlap/i,
  );
  assert.equal(await pathExists(path.join(storeDir, "nested-export")), false);

  // 3. Dangling symlink pointing into a future child of <store>
  const danglingAlias = path.join(scratch, "dangling-alias");
  await fs.symlink(path.join(storeDir, "future-sub"), danglingAlias);
  await assert.rejects(
    exportVersionedSite({ outDir: storeDir, exportDir: path.join(danglingAlias, "leaf") }),
    /must not overlap/i,
  );
  assert.equal(await pathExists(path.join(storeDir, "future-sub")), false);

  // 4. Sibling ..export outside <store> IS genuinely disjoint and allowed
  const siblingDotDot = path.join(scratch, "..export");
  const exported = await exportVersionedSite({ outDir: storeDir, exportDir: siblingDotDot });
  assert.equal(exported.current, "5.0.0");
});

test("a6.8: CSS @import validates /theme/ mount rules and rewrites on-mount @import URLs in pinned copies", async (t) => {
  const { discoverReleaseRoutes, assembleVersionedSite } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a6-8-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  // 1. Off-mount @import forms must all be rejected
  for (const [label, cssBody] of [
    ["double-quote", '@import "/other/guide.css";\n'],
    ["single-quote", "@import '/other/guide.css';\n"],
    ["no-space", '@import"/other/guide.css";\n'],
    ["url-double", '@import url("/other/guide.css");\n'],
    ["url-single", "@import url('/other/guide.css');\n"],
    ["url-bare", "@import url(/other/guide.css);\n"],
  ]) {
    const badDir = path.join(scratch, `bad-${label}`);
    await createSimulatedRelease(badDir, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home" }]);
    await fs.writeFile(path.join(badDir, "assets/theme-5.0.0.css"), cssBody, "utf8");
    await assert.rejects(discoverReleaseRoutes(badDir, { version: "5.0.0" }), /mount mismatch/i, `expected rejection for ${label}`);
  }

  // Inline <style> @import in HTML must also be rejected
  const badInlineHtml = path.join(scratch, "bad-inline-html");
  await createSimulatedRelease(badInlineHtml, "5.0.0", [
    { path: "/", outputHtml: "index.html", title: "Home", extraBody: '<style>@import "/other/inline.css";</style>' },
  ]);
  await assert.rejects(discoverReleaseRoutes(badInlineHtml, { version: "5.0.0" }), /mount mismatch/i);

  // 2. On-mount @import forms must be rewritten to /theme/v/5.0.0/ in pinned copies (and preserved in current)
  const goodDir = path.join(scratch, "good-5.0.0");
  await createSimulatedRelease(goodDir, "5.0.0", [{ path: "/", outputHtml: "index.html", title: "Home" }]);
  await fs.writeFile(path.join(goodDir, "assets/extra.css"), ".extra { color: var(--color-text-default); }\n", "utf8");
  const cssInput = [
    '@import "/theme/assets/extra.css";',
    "@import '/theme/assets/extra.css' screen;",
    '@import url("/theme/assets/extra.css");',
    "@import url('/theme/assets/extra.css');",
    "@import url(/theme/assets/extra.css);",
    '@import "/theme/v/5.0.0/assets/extra.css";',
    "",
  ].join("\n");
  await fs.writeFile(path.join(goodDir, "assets/theme-5.0.0.css"), cssInput, "utf8");

  const storeDir = path.join(scratch, "store");
  await assembleVersionedSite({ releases: { "5.0.0": goodDir }, outDir: storeDir, currentVersion: "5.0.0" });

  assert.equal(await fs.readFile(path.join(storeDir, "current/assets/theme-5.0.0.css"), "utf8"), cssInput);
  const pinnedCss = await fs.readFile(path.join(storeDir, "current/v/5.0.0/assets/theme-5.0.0.css"), "utf8");
  assert.equal(
    pinnedCss,
    [
      '@import "/theme/v/5.0.0/assets/extra.css";',
      "@import '/theme/v/5.0.0/assets/extra.css' screen;",
      '@import url("/theme/v/5.0.0/assets/extra.css");',
      "@import url('/theme/v/5.0.0/assets/extra.css');",
      "@import url(/theme/v/5.0.0/assets/extra.css);",
      '@import "/theme/v/5.0.0/assets/extra.css";',
      "",
    ].join("\n"),
  );
});

test("a6.9 & a6.10: real VitePress flat guide.html pages and Vue-bound compiled JS links rewrite cleanly in pinned copies and resolve via routes manifest", async (t) => {
  const { assembleVersionedSite, resolveVersionSwitchTarget } = await import("../site/lib/versions.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a6-9-10-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  await fs.symlink(path.join(repoRoot, "node_modules"), path.join(scratch, "node_modules"));
  const docsDir = path.join(scratch, "docs");
  await fs.mkdir(path.join(docsDir, ".vitepress"), { recursive: true });
  await fs.mkdir(path.join(docsDir, "docs"), { recursive: true });
  await fs.writeFile(path.join(docsDir, ".vitepress/config.mjs"), 'export default { base: "/theme/", cleanUrls: false };\n', "utf8");
  await fs.writeFile(
    path.join(docsDir, "index.md"),
    [
      "<script setup>",
      'const guideHref = "/theme/guide.html";',
      "const sectionHref = `/theme/guide.html#details`;",
      'const pinnedHref = "/theme/v/5.0.0/guide.html";',
      "</script>",
      "",
      "# Home",
      "",
      '<a id="vue-bound" :href="guideHref">Vue bound guide</a>',
      '<a id="vue-tpl" :href="sectionHref">Vue template guide</a>',
      '<a id="vue-inline" :href="\'/theme/guide.html\'">Vue inline guide</a>',
      '<a id="vue-pinned" :href="pinnedHref">Pinned 5.0.0 guide</a>',
      '<a id="static-link" href="/theme/guide.html">Static guide</a>',
      "",
    ].join("\n"),
    "utf8",
  );
  await fs.writeFile(path.join(docsDir, "guide.md"), "# Guide\n\n## Details {#details}\n\nFlat guide page.\n", "utf8");
  await fs.writeFile(path.join(docsDir, "docs/nested.md"), "# Nested\n\nNested flat page.\n", "utf8");

  const vpOut500 = path.join(scratch, "dist-5.0.0");
  const vpCache = path.join(scratch, "vp-cache");
  const build = spawnSync("pnpm", ["exec", "vitepress", "build", docsDir, "--outDir", vpOut500, "--cacheDir", vpCache], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.equal(build.status, 0, `vitepress build failed:\n${build.stdout}\n${build.stderr}`);
  assert.equal(await pathExists(path.join(vpOut500, "guide.html")), true, "expected flat guide.html from VitePress");
  assert.equal(await pathExists(path.join(vpOut500, "404.html")), true, "expected 404.html from VitePress");

  const vpOut510 = path.join(scratch, "dist-5.1.0");
  await copyTree(vpOut500, vpOut510);
  await fs.rm(path.join(vpOut510, "docs/nested.html"));
  await writeRouteHtml(vpOut510, "docs/future.html", { title: "Future", version: "5.1.0", routePath: "/docs/future.html" });

  const storeDir = path.join(scratch, "store");
  await assembleVersionedSite({ releases: { "5.0.0": vpOut500, "5.1.0": vpOut510 }, outDir: storeDir, currentVersion: "5.1.0" });

  const cur = path.join(storeDir, "current");
  // a6.9: Both prerendered HTML AND compiled JS page modules under v/5.0.0/assets/ must point to /theme/v/5.0.0/
  const pinnedIndexHtml = await fs.readFile(path.join(cur, "v/5.0.0/index.html"), "utf8");
  assert.match(pinnedIndexHtml, /href="\/theme\/v\/5\.0\.0\/guide\.html"/);
  assert.match(pinnedIndexHtml, /href="\/theme\/v\/5\.0\.0\/guide\.html#details"/);
  assert.equal(pinnedIndexHtml.includes("/theme/v/5.0.0/v/5.0.0/"), false, "already-pinned URL must not be double-prefixed");
  await assertMountUrlsResolve(path.join(cur, "v/5.0.0/index.html"), path.join(cur, "v/5.0.0"), "/theme/v/5.0.0/", { siteRootDir: cur });

  const indexJsModules = (await fs.readdir(path.join(cur, "v/5.0.0/assets"))).filter((f) => /^index\.md\..+\.js$/.test(f));
  assert.ok(indexJsModules.length > 0, "expected compiled index.md.*.js modules");
  for (const modFile of indexJsModules) {
    const pinnedJs = await fs.readFile(path.join(cur, "v/5.0.0/assets", modFile), "utf8");
    assert.match(pinnedJs, /\/theme\/v\/5\.0\.0\/guide\.html/, `${modFile} must rewrite Vue-bound link to /theme/v/5.0.0/guide.html`);
    assert.match(pinnedJs, /\/theme\/v\/5\.0\.0\/guide\.html#details/, `${modFile} must rewrite template literal link`);
    assert.equal(pinnedJs.includes("/theme/guide.html"), false, `${modFile} must not retain unpinned /theme/guide.html link`);
    assert.equal(pinnedJs.includes("/theme/v/5.0.0/v/5.0.0/"), false, `${modFile} must not double-prefix already-pinned link`);
  }

  // a6.10: Flat .html pages indexed in routes.json (excluding 404.html) and preserved through resolveVersionSwitchTarget
  const routes500 = JSON.parse(await fs.readFile(path.join(cur, "v/5.0.0/routes.json"), "utf8"));
  assert.ok(routes500.routes.some((r) => r.path === "/guide.html" && r.outputHtml === "guide.html"), "guide.html must be indexed");
  assert.ok(routes500.routes.some((r) => r.path === "/docs/nested.html" && r.outputHtml === "docs/nested.html"), "docs/nested.html must be indexed");
  assert.equal(routes500.routes.some((r) => r.path.includes("404.html")), false, "404.html must be excluded");
  assert.equal(routes500.routes.some((r) => r.path.includes("missing-page")), false, "missing-page must be excluded");

  assert.deepEqual(
    resolveVersionSwitchTarget({
      fromRoute: "/theme/guide.html",
      targetVersion: "5.0.0",
      targetRoutes: routes500,
      currentVersion: "5.1.0",
    }),
    {
      found: true,
      fallbackKind: "exact",
      fromRoute: "/guide.html",
      targetVersion: "5.0.0",
      isCurrentTarget: false,
      resolvedRoute: "/guide.html",
      targetUrl: "/theme/v/5.0.0/guide.html",
      fallbackUrl: "/theme/v/5.0.0/guide.html",
      noticeUrl: null,
    },
  );

  assert.deepEqual(
    resolveVersionSwitchTarget({
      fromRoute: "/theme/v/5.0.0/guide.html",
      targetVersion: "5.1.0",
      targetRoutes: JSON.parse(await fs.readFile(path.join(cur, "v/5.1.0/routes.json"), "utf8")),
      currentVersion: "5.1.0",
    }),
    {
      found: true,
      fallbackKind: "exact",
      fromRoute: "/guide.html",
      targetVersion: "5.1.0",
      isCurrentTarget: true,
      resolvedRoute: "/guide.html",
      targetUrl: "/theme/guide.html",
      fallbackUrl: "/theme/guide.html",
      noticeUrl: null,
    },
  );

  const missingFlat = resolveVersionSwitchTarget({
    fromRoute: "/theme/docs/future.html",
    targetVersion: "5.0.0",
    targetRoutes: routes500,
    currentVersion: "5.1.0",
  });
  assert.equal(missingFlat.found, false);
  assert.equal(missingFlat.fromRoute, "/docs/future.html");
  assert.equal(missingFlat.noticeUrl, "/theme/v/5.0.0/missing-page/?from=%2Fdocs%2Ffuture.html&target=5.0.0");
});

test("a6.11: real VitePress 5.0.0-alpha.0 -> 5.1.0 -> 5.0.0-alpha.0 rollback matches every file byte-for-byte and falls back cleanly on newer-only routes", async (t) => {
  const { assembleVersionedSite, switchCurrentVersion, resolveVersionSwitchTarget } = await import("../site/lib/versions.mjs");
  const { withVitePressBuildLock } = await import("../site/lib/build-lock.mjs");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a6-11-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const vpOut = path.join(scratch, "vp-dist");
  const vpCache = path.join(scratch, "vp-cache");
  const build = await withVitePressBuildLock(() =>
    spawnSync("pnpm", ["exec", "vitepress", "build", "site", "--outDir", vpOut, "--cacheDir", vpCache], {
      cwd: repoRoot,
      encoding: "utf8",
    }),
  );
  assert.equal(build.status, 0, `vitepress build failed:\n${build.stdout}\n${build.stderr}`);

  const releasesDir = path.join(scratch, "releases");
  const dirAlpha = path.join(releasesDir, "5.0.0-alpha.0");
  const dir510 = path.join(releasesDir, "5.1.0");
  await copyTree(vpOut, dirAlpha);
  await copyTree(vpOut, dir510);

  const origCss = (await fs.readdir(path.join(dirAlpha, "assets"))).find((f) => /^style\..+\.css$/.test(f));
  assert.ok(origCss);
  const nextCss = "style.v510.css";
  await fs.rename(path.join(dir510, "assets", origCss), path.join(dir510, "assets", nextCss));
  for (const relHtml of await listHtmlFiles(dir510)) {
    const p = path.join(dir510, relHtml);
    await fs.writeFile(p, (await fs.readFile(p, "utf8")).replaceAll(origCss, nextCss), "utf8");
  }
  await writeRouteHtml(dir510, "components/j3future/index.html", { title: "J3Future", version: "5.1.0", routePath: "/components/j3future/" });
  await writeRouteHtml(dir510, "future-only/index.html", { title: "Future Only", version: "5.1.0", routePath: "/future-only/" });

  const originalAlphaFiles = await collectFileBytes(dirAlpha);
  assert.ok(originalAlphaFiles.size > 100, `expected >100 real VitePress files, got ${originalAlphaFiles.size}`);

  const storeDir = path.join(scratch, "store");
  await assembleVersionedSite({ releases: { "5.0.0-alpha.0": dirAlpha }, outDir: storeDir, currentVersion: "5.0.0-alpha.0" });
  await assembleVersionedSite({ releasesDir, outDir: storeDir, currentVersion: "5.1.0" });
  const rolledBack = await switchCurrentVersion({ outDir: storeDir, targetVersion: "5.0.0-alpha.0" });
  assert.equal(rolledBack.current, "5.0.0-alpha.0");

  // Whole-release byte-for-byte comparison across ALL files in stored release AND rolled-back current
  const excludeGenerated = new Set(["v", "versions.json", "routes.json", "missing-page"]);
  const storedAlphaFiles = await collectFileBytes(path.join(storeDir, "releases/5.0.0-alpha.0"));
  const rolledBackCurrentFiles = await collectFileBytes(path.join(storeDir, "current"), { excludeTopLevel: excludeGenerated });

  assert.deepEqual([...storedAlphaFiles.keys()], [...originalAlphaFiles.keys()]);
  assert.deepEqual([...rolledBackCurrentFiles.keys()], [...originalAlphaFiles.keys()]);
  for (const [relPath, expectedBytes] of originalAlphaFiles.entries()) {
    assert.equal(Buffer.compare(storedAlphaFiles.get(relPath), expectedBytes), 0, `stored release byte mismatch: ${relPath}`);
    assert.equal(Buffer.compare(rolledBackCurrentFiles.get(relPath), expectedBytes), 0, `rolled-back current byte mismatch: ${relPath}`);
  }

  // Post-rollback missing-page fallback on newer-only routes (parent-section and version-root)
  const routesAlpha = JSON.parse(await fs.readFile(path.join(storeDir, "current/routes.json"), "utf8"));
  const parentFallback = resolveVersionSwitchTarget({
    fromRoute: "/theme/v/5.1.0/components/j3future/",
    targetVersion: "5.0.0-alpha.0",
    targetRoutes: routesAlpha,
    currentVersion: "5.0.0-alpha.0",
  });
  assert.deepEqual(parentFallback, {
    found: false,
    fallbackKind: "parent-section",
    fromRoute: "/components/j3future/",
    targetVersion: "5.0.0-alpha.0",
    isCurrentTarget: true,
    resolvedRoute: "/components/",
    targetUrl: "/theme/components/",
    fallbackUrl: "/theme/components/",
    noticeUrl: "/theme/missing-page/?from=%2Fcomponents%2Fj3future%2F&target=5.0.0-alpha.0",
  });

  const rootFallback = resolveVersionSwitchTarget({
    fromRoute: "/theme/v/5.1.0/future-only/",
    targetVersion: "5.0.0-alpha.0",
    targetRoutes: routesAlpha,
    currentVersion: "5.0.0-alpha.0",
  });
  assert.deepEqual(rootFallback, {
    found: false,
    fallbackKind: "version-root",
    fromRoute: "/future-only/",
    targetVersion: "5.0.0-alpha.0",
    isCurrentTarget: true,
    resolvedRoute: "/",
    targetUrl: "/theme/",
    fallbackUrl: "/theme/",
    noticeUrl: "/theme/missing-page/?from=%2Ffuture-only%2F&target=5.0.0-alpha.0",
  });

  const noticeHtml = await fs.readFile(path.join(storeDir, "current/missing-page/index.html"), "utf8");
  const scriptRes = runInlineNoticeScript(noticeHtml, "?from=%2Fcomponents%2Fj3future%2F&target=5.0.0-alpha.0", "/theme/");
  assert.equal(scriptRes.detail.hidden, false);
  assert.equal(scriptRes.detail.textContent, "Requested route: /components/j3future/");
  assert.equal(scriptRes.recommended.href, "/theme/components/");
});

test("a8.4, a8.5 & a8.6: multi-file mount diagnostics with exact lines, valid --json error output, and VitePress inline code url(...) preservation", async (t) => {
  const { assembleVersionedSite, discoverReleaseRoutes } = await import("../site/lib/versions.mjs");
  const { createMarkdownRenderer } = await import("vitepress");

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a8-4-6-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const scriptPath = path.join(repoRoot, "scripts/site-versions.mjs");

  // a8.4 + a8.5: Multi-file off-mount release collects diagnostics across BOTH guide.html and index.html with exact 1-based lines
  const badReleasesDir = path.join(scratch, "bad-releases");
  const bad500 = path.join(badReleasesDir, "5.0.0");
  await fs.mkdir(bad500, { recursive: true });
  await fs.writeFile(
    path.join(bad500, "guide.html"),
    [
      "<!doctype html>",
      "<html>",
      "<body>",
      '<a href="/other/off-guide/">Bad Guide Link</a>',
      "</body>",
      "</html>",
    ].join("\n"),
    "utf8",
  );
  await fs.writeFile(
    path.join(bad500, "index.html"),
    [
      "<!doctype html>",
      "<html>",
      "<head>",
      "<style>",
      ".hero {",
      "  background: url(/other/off-bg.svg);",
      "}",
      "</style>",
      "</head>",
      "<body>",
      '<div style="background: url(/other/off-inline.svg)">x</div>',
      "</body>",
      "</html>",
    ].join("\n"),
    "utf8",
  );

  const badStoreDir = path.join(scratch, "bad-store");
  const cliBad = spawnSync(
    process.execPath,
    [scriptPath, "--releases-dir", badReleasesDir, "--out", badStoreDir, "--current", "5.0.0", "--json"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.notEqual(cliBad.status, 0, "off-mount release must fail CLI");
  const cliJson = JSON.parse(cliBad.stdout);
  assert.equal(cliJson.ok, false);
  assert.ok(Array.isArray(cliJson.diagnostics), "expected diagnostics array in --json failure output");
  assert.ok(
    cliJson.diagnostics.some((d) => d.file === "guide.html" && d.line === 4 && d.rule === "mount-mismatch"),
    `expected guide.html:4 diagnostic, got:\n${JSON.stringify(cliJson.diagnostics, null, 2)}`,
  );
  assert.ok(
    cliJson.diagnostics.some((d) => d.file === "index.html" && d.line === 6 && d.rule === "mount-mismatch"),
    `expected index.html:6 <style> diagnostic, got:\n${JSON.stringify(cliJson.diagnostics, null, 2)}`,
  );
  assert.ok(
    cliJson.diagnostics.some((d) => d.file === "index.html" && d.line === 11 && d.rule === "mount-mismatch"),
    `expected index.html:11 style attribute diagnostic, got:\n${JSON.stringify(cliJson.diagnostics, null, 2)}`,
  );
  assert.equal(await pathExists(badStoreDir), false, "failed validation must not create store");

  // a8.6: Real VitePress Markdown renderer inline code `url(/assets/example.svg)` does NOT block assembly,
  // and `url(/theme/assets/example.svg)` in prose/code is NOT mutated in pinned copies, while real <style> / style="" ARE rewritten.
  const md = await createMarkdownRenderer(path.join(repoRoot, "site"));
  const renderedProse = md.render(
    [
      "# CSS Examples",
      "",
      "External example: `url(/assets/example.svg)` and `@import \"/other/example.css\";`.",
      "",
      "Mounted example: `url(/theme/assets/example.svg)`.",
      "",
    ].join("\n"),
    {},
  );
  const proseRelease = path.join(scratch, "prose-5.0.0");
  await fs.mkdir(path.join(proseRelease, "assets"), { recursive: true });
  await fs.writeFile(path.join(proseRelease, "assets/bg.svg"), "<svg/>", "utf8");
  await fs.writeFile(path.join(proseRelease, "assets/inline.svg"), "<svg/>", "utf8");
  await fs.writeFile(
    path.join(proseRelease, "index.html"),
    [
      "<!doctype html>",
      "<html>",
      "<head>",
      "<style>",
      ".hero { background: url(/theme/assets/bg.svg); }",
      "</style>",
      "</head>",
      "<body>",
      `<main>${renderedProse}<div style="background: url('/theme/assets/inline.svg')">Box</div></main>`,
      "</body>",
      "</html>",
    ].join("\n"),
    "utf8",
  );

  // Must pass mount discovery cleanly despite `url(/assets/example.svg)` in generated <code>
  const discovered = await discoverReleaseRoutes(proseRelease, { version: "5.0.0" });
  assert.equal(discovered.routesCount, 1);

  const proseStore = path.join(scratch, "prose-store");
  await assembleVersionedSite({ releases: { "5.0.0": proseRelease }, outDir: proseStore, currentVersion: "5.0.0" });
  const pinnedHtml = await fs.readFile(path.join(proseStore, "current/v/5.0.0/index.html"), "utf8");
  assert.ok(
    pinnedHtml.includes("<code>url(/assets/example.svg)</code>"),
    "inline code url(/assets/example.svg) must remain untouched in pinned HTML",
  );
  assert.ok(
    pinnedHtml.includes("<code>url(/theme/assets/example.svg)</code>"),
    "inline code url(/theme/assets/example.svg) must NOT be rewritten in pinned prose",
  );
  assert.ok(
    pinnedHtml.includes("url(/theme/v/5.0.0/assets/bg.svg)"),
    "real <style> url() must still be rewritten in pinned HTML",
  );
  assert.ok(
    pinnedHtml.includes("url('/theme/v/5.0.0/assets/inline.svg')"),
    "real style attribute url() must still be rewritten in pinned HTML",
  );
});
