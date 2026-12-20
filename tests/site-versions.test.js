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

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-versions-a4-5-"));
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
    { args: ["--out", storeDir, "--switch", "../5.0.0"], expected: /Invalid version/ },
  ];
  for (const { args, expected } of cases) {
    const res = spawnSync(process.execPath, [scriptPath, ...args], { cwd: scratch, encoding: "utf8" });
    assert.notEqual(res.status, 0, `expected failure for ${args.join(" ")}`);
    assert.equal(res.stdout, "");
    assert.match(res.stderr, expected);
  }
  assert.equal(await fs.readlink(path.join(storeDir, "current")), beforeLink);
  assert.equal(await fs.readFile(path.join(storeDir, "current/versions.json"), "utf8"), beforeManifest);

  // Roll back via CLI --switch and export standalone tree via --export
  const rollback500 = spawnSync(
    process.execPath,
    [scriptPath, "--out", storeDir, "--switch", "5.0.0", "--export", exportDir, "--json"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.equal(rollback500.status, 0, rollback500.stderr);
  assert.equal(await fs.readFile(path.join(storeDir, "current/versions.json"), "utf8"), rollback500.stdout);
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
