import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { parse } from "parse5";
import { exists, listFiles, readJson, readText, repoRoot } from "../scripts/lib/fs.mjs";
import { PORTS } from "../scripts/ci/shards.mjs";
import { anchorFor, SITE_COMPONENT_SECTIONS } from "../scripts/lib/anchors.mjs";
import { attribute, walkMarkup } from "../scripts/lib/markup.mjs";
import { cleanupSharedSiteDist, getSharedSiteDist } from "./helpers/site-dist.mjs";

test.after(async () => {
  await cleanupSharedSiteDist();
});

const REQUIRED_DOC_IDS = [
  "home",
  "introduction",
  "principles",
  "install",
  "use-in-vue",
  "use-with-agents",
  "build-docs",
  "colour",
  "type",
  "spacing-and-density",
  "motion",
  "icons",
  "scrollbar",
  "checklist",
  "contrast",
  "focus-and-selection",
  "tokens",
  "components",
  "forms",
  "tables-and-filters",
  "chat",
  "dashboards",
  "finance-patterns",
  "editor-colour-scheme",
  "editor-syntax",
  "editor-chrome",
  "editor-diff",
  "editor-terminal",
  "editor-exports",
  "app-themes",
  "changelog",
  "playground",
];

const DROPPED_4X_IDS = ["without-vue", "writing", "decisions"];

const textOf = (node) =>
  node.nodeName === "#text"
    ? node.value
    : (node.childNodes ?? []).map(textOf).join("");

test("Astro entry points are retired and VitePress scaffold scripts are configured", async () => {
  const pkg = await readJson("package.json");
  assert.equal(pkg.devDependencies.astro, undefined, "astro devDependency must be removed");
  assert.equal(
    pkg.devDependencies["@astrojs/markdown-remark"],
    undefined,
    "@astrojs/markdown-remark devDependency must be removed",
  );
  assert.match(
    pkg.devDependencies.vitepress ?? "",
    /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/,
    "vitepress must be pinned to an exact version without range prefixes",
  );
  for (const scriptName of ["dev", "preview", "site:dev", "site:build", "site:preview", "site:routes"]) {
    assert.ok(pkg.scripts[scriptName], `package.json missing script ${scriptName}`);
    if (scriptName !== "site:routes") {
      assert.match(pkg.scripts[scriptName], /\bvitepress\b/, `${scriptName} must invoke vitepress`);
    }
    assert.doesNotMatch(pkg.scripts[scriptName], /\bastro\b/, `${scriptName} must not invoke astro`);
  }

  for (const retired of [
    "astro.config.mjs",
    "site/integrations",
    "site/src/content.config.ts",
    "site/src/layouts",
    "site/src/pages",
    "site/src/components",
    "site/src/lib",
    "site/src/scripts",
  ]) {
    assert.equal(await exists(retired), false, `retired Astro path still exists: ${retired}`);
  }

  for (const required of [
    "site/.vitepress/config.mts",
    "site/.vitepress/env.d.ts",
    "site/.vitepress/theme/index.ts",
    "site/.vitepress/theme/Layout.vue",
    "site/.vitepress/theme/docs-chrome.css",
    "packages/ui/src/docs/VitePressLayout.vue",
    "packages/ui/src/docs/vitepress.css",
    "site/lib/routes.mjs",
    "site/pages/[route].md",
    "site/pages/[route].paths.mjs",
    "scripts/site-routes.mjs",
  ]) {
    assert.equal(await exists(required), true, `missing VitePress scaffold file: ${required}`);
  }
});

test("VitePress docs layout uses tokens only and never sets :root font-size 81.25% (A16)", async () => {
  const configText = await readText("site/.vitepress/config.mts");
  assert.match(configText, /base:\s*["']\/theme\/["']|base:\s*SITE_BASE/, "VitePress base must be /theme/");
  assert.match(configText, /outDir:\s*["']\.\.\/dist["']/, "VitePress outDir must target root dist/");
  assert.match(configText, /cacheDir:\s*["']\.\.\/\.cache\/vitepress["']/, "VitePress cacheDir must target root .cache/vitepress");

  assert.equal(await exists("site/.vitepress/theme/placeholder.css"), false);
  for (const file of ["site/.vitepress/theme/Layout.vue", "site/.vitepress/theme/docs-chrome.css", "packages/ui/src/docs/VitePressLayout.vue", "packages/ui/src/docs/vitepress.css"]) {
    const text = await readText(file);
    assert.doesNotMatch(
      text,
      /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i,
      `${file} must not contain literal colour values`,
    );
    assert.doesNotMatch(
      text,
      /81\.25%/,
      `${file} must not set 81.25% root font-size (A16)`,
    );
  }
});

test("anchors come exclusively from scripts/lib/anchors.mjs with no hand-coded page anchor literals", async () => {
  assert.deepEqual(
    [...SITE_COMPONENT_SECTIONS],
    ["example", "usage", "examples", "states", "accessibility", "api", "related"],
  );
  assert.equal(anchorFor.siteCategory("Data display"), "cat-data-display");
  assert.equal(anchorFor.siteSection("Start here"), "start-here");
  assert.equal(anchorFor.componentSection("accessibility"), "accessibility");
  assert.throws(() => anchorFor.componentSection("unknown-section"), /Unknown component section anchor/);
  assert.throws(() => anchorFor.siteSection("---"), /Invalid site section anchor name/);

  const routesSource = await readText("site/lib/routes.mjs");
  assert.match(routesSource, /from "\.\.\/\.\.\/scripts\/lib\/anchors\.mjs"/);

  const pageFiles = await listFiles("site/pages", { filter: (f) => f.endsWith(".md") });
  assert.ok(pageFiles.length > 0);
  for (const pageFile of pageFiles) {
    const text = await readText(pageFile);
    assert.doesNotMatch(text, /\{#[^}]+\}/, `${pageFile} must not hand-code anchor IDs`);
  }
});

test("canonical route table covers all docs, shipped D1 components, and permanent ports", async () => {
  const { buildRouteTable } = await import("../site/lib/routes.mjs");
  const uiPkg = await readJson("packages/ui/package.json");
  const componentsExport = await readJson("exports/ui/components.json");

  const report = await buildRouteTable();
  assert.equal(report.schemaVersion, 1);
  assert.deepEqual(report.package, { name: uiPkg.name, version: uiPkg.version });
  assert.equal(report.version, uiPkg.version);
  assert.equal(report.site.base, "/theme/");
  assert.equal(report.site.url, "https://j3w1.github.io/theme/");

  const ids = new Set();
  const paths = new Set();
  const htmlOutputs = new Set();
  const mdPaths = new Set();

  for (const route of report.routes) {
    assert.ok(!ids.has(route.id), `duplicate route id: ${route.id}`);
    assert.ok(!paths.has(route.path), `duplicate route path: ${route.path}`);
    assert.ok(!htmlOutputs.has(route.outputHtml), `duplicate outputHtml: ${route.outputHtml}`);
    assert.ok(!mdPaths.has(route.markdownPath), `duplicate markdownPath: ${route.markdownPath}`);
    ids.add(route.id);
    paths.add(route.path);
    htmlOutputs.add(route.outputHtml);
    mdPaths.add(route.markdownPath);

    assert.equal(route.version, uiPkg.version);
    assert.ok(route.path.startsWith("/") && route.path.endsWith("/"), `trailing slash required: ${route.path}`);
    assert.ok(route.fullPath.startsWith("/theme/") && route.fullPath.endsWith("/"), `fullPath under /theme/: ${route.fullPath}`);
    assert.equal(route.url, `https://j3w1.github.io${route.fullPath}`);
    assert.ok(route.outputHtml.endsWith("index.html"), `directory HTML output required: ${route.outputHtml}`);
    assert.ok(route.markdownPath.endsWith(".md"), `markdown twin required: ${route.markdownPath}`);
    assert.equal(route.markdownFullPath, `/theme/${route.markdownPath}`);
    assert.equal(route.markdownUrl, `https://j3w1.github.io/theme/${route.markdownPath}`);
    assert.ok(Array.isArray(route.anchors) && route.anchors.length > 0, `anchors required on ${route.id}`);
    assert.equal(new Set(route.anchors).size, route.anchors.length, `duplicate anchors on ${route.id}`);
    for (const anchor of route.anchors) {
      assert.match(anchor, /^[a-z][a-z0-9-]*$/, `invalid anchor "${anchor}" on ${route.id}`);
    }
  }

  for (const docId of REQUIRED_DOC_IDS) {
    assert.ok(ids.has(docId), `missing required docs route: ${docId}`);
  }
  for (const droppedId of DROPPED_4X_IDS) {
    assert.ok(!ids.has(droppedId), `dropped 4.x route must not exist: ${droppedId}`);
  }

  const componentRoutes = report.routes.filter((r) => r.kind === "component");
  assert.equal(componentRoutes.length, componentsExport.components.length);
  for (const comp of componentsExport.components) {
    const route = componentRoutes.find((r) => r.id === comp.id);
    assert.ok(route, `missing component route for ${comp.name} (${comp.id})`);
    assert.equal(route.path, `/components/${comp.id}/`);
    assert.equal(route.url, comp.docsUrl);
    assert.equal(route.markdownUrl, comp.markdownUrl);
    assert.deepEqual(route.anchors, [...SITE_COMPONENT_SECTIONS]);
  }

  const portRoutes = report.routes.filter((r) => r.kind === "app-theme");
  assert.equal(portRoutes.length, PORTS.length);
  for (const port of PORTS) {
    const route = portRoutes.find((r) => r.path === `/app-themes/${port}/`);
    assert.ok(route, `missing app-theme route for port ${port}`);
  }

  const chatgptRoute = portRoutes.find((r) => r.path === "/app-themes/chatgpt/");
  assert.match(chatgptRoute.description, /Appearance/i);
  assert.match(chatgptRoute.description, /preset/i);
  assert.doesNotMatch(chatgptRoute.description, /user stylesheet/i);

  assert.equal(report.counts.total, report.routes.length);
  assert.equal(report.counts.components, componentsExport.components.length);
  assert.equal(report.counts.appThemes, PORTS.length);
});

test("canonical route table rejects missing or empty component docsUrl and markdownUrl", async () => {
  const { buildRouteTable } = await import("../site/lib/routes.mjs");
  const baseComponents = await readJson("exports/ui/components.json");
  const sample = baseComponents.components[0];

  for (const bad of [
    { ...sample, docsUrl: undefined },
    { ...sample, docsUrl: "" },
    { ...sample, markdownUrl: undefined },
    { ...sample, markdownUrl: "" },
  ]) {
    await assert.rejects(
      buildRouteTable({ componentsExport: { ...baseComponents, components: [bad] } }),
      /Route URL mismatch|Markdown twin URL mismatch/,
    );
  }
});

test("route report CLI is deterministic, free of timestamps or commit hashes, and validates arguments", async (t) => {
  const first = spawnSync(process.execPath, ["scripts/site-routes.mjs", "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.equal(first.status, 0, first.stderr);
  const second = spawnSync(process.execPath, ["scripts/site-routes.mjs", "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.equal(second.status, 0, second.stderr);
  assert.equal(first.stdout, second.stdout, "route report must be byte-deterministic");
  const parsed = JSON.parse(first.stdout);
  assert.equal(parsed.schemaVersion, 1);
  assert.ok(parsed.routes.length >= REQUIRED_DOC_IDS.length + PORTS.length);
  assert.doesNotMatch(first.stdout, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/, "route report must not embed timestamps");
  assert.doesNotMatch(first.stdout, /\b[0-9a-f]{40}\b/i, "route report must not embed commit hashes");
  const headShort = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).stdout.trim();
  if (headShort) {
    assert.equal(first.stdout.includes(headShort), false, "route report must not embed current short HEAD SHA");
  }

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-routes-cli-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  const scriptPath = path.join(repoRoot, "scripts/site-routes.mjs");
  for (const badArgs of [
    ["--out", "--json"],
    ["--out"],
    ["--unknown"],
    ["--out", "a.json", "--out", "b.json"],
    ["positional"],
  ]) {
    const res = spawnSync(process.execPath, [scriptPath, ...badArgs], {
      cwd: scratch,
      encoding: "utf8",
    });
    assert.notEqual(res.status, 0, `expected non-zero exit for args: ${badArgs.join(" ")}`);
  }
  assert.deepEqual(await fs.readdir(scratch), [], "malformed CLI invocations must not write any files");

  const outFile = path.join(scratch, "nested", "routes.json");
  const good = spawnSync(process.execPath, [scriptPath, "--out", outFile, "--json"], {
    cwd: scratch,
    encoding: "utf8",
  });
  assert.equal(good.status, 0, good.stderr);
  assert.equal(await fs.readFile(outFile, "utf8"), good.stdout);
});

test("VitePress builds and prerenders static HTML for every canonical route under /theme/", async () => {
  const { buildRouteTable } = await import("../site/lib/routes.mjs");
  const report = await buildRouteTable();
  const distDir = await getSharedSiteDist();

  // Pages that another page links to, outside the sidebar: it draws a closed group's links only when it opens (A404).
  const linked = new Set();
  for (const route of report.routes) {
    const htmlPath = path.join(distDir, route.outputHtml);
    const html = await fs.readFile(htmlPath, "utf8");
    assert.match(html, /^<!doctype html>/i, `${route.outputHtml}: missing doctype`);
    assert.doesNotMatch(html, /\/_astro\//, `${route.outputHtml}: leftover _astro asset reference`);

    const doc = parse(html);
    let mainFound = false;
    let h1Text = "";
    const foundIds = new Set();
    const badAssetPaths = [];

    const collectLinks = (node) => {
      if ((attribute(node, "class") ?? "").split(/\s+/).includes("docs-side-nav")) return;
      const href = node.tagName === "a" ? attribute(node, "href")?.split(/[?#]/)[0] : undefined;
      if (href && href !== route.fullPath) linked.add(href);
      for (const child of node.childNodes ?? []) collectLinks(child);
    };
    collectLinks(doc);
    walkMarkup(doc, (node) => {
      if (node.tagName === "main" && attribute(node, "id") === "main") mainFound = true;
      if (node.tagName === "h1" && !h1Text) h1Text = textOf(node).trim();
      const id = attribute(node, "id");
      if (id) foundIds.add(id);
      for (const attrName of ["href", "src"]) {
        const val = attribute(node, attrName);
        if (val && val.startsWith("/") && !val.startsWith("//") && !val.startsWith("/theme/")) {
          badAssetPaths.push(`${attrName}=${val}`);
        }
      }
    });

    assert.ok(mainFound, `${route.outputHtml}: missing <main id="main">`);
    // A399: the two overviews show "Overview"; their browser tab keeps the longer title.
    const heading = ["components", "app-themes"].includes(route.id) ? "Overview" : route.title;
    assert.equal(h1Text, heading, `${route.outputHtml}: <h1> mismatch`);
    for (const anchor of route.anchors) {
      assert.ok(foundIds.has(anchor), `${route.outputHtml}: missing canonical anchor #${anchor}`);
    }
    assert.deepEqual(badAssetPaths, [], `${route.outputHtml}: root-absolute links outside /theme/`);
  }
  assert.deepEqual(report.routes.map(({ fullPath }) => fullPath).filter((fullPath) => !linked.has(fullPath)), [],
    "pages that no other page links to");

  const chatgptHtml = await fs.readFile(path.join(distDir, "app-themes/chatgpt/index.html"), "utf8");
  assert.match(chatgptHtml, /Appearance/i);
  assert.doesNotMatch(chatgptHtml, /user stylesheet/i);

  const installHtml = await fs.readFile(path.join(distDir, "install/index.html"), "utf8");
  assert.match(installHtml, /Packages awaiting approval: @j3w1\/ui skills/);
  assert.match(installHtml, /work without approving it/);

  const changelogHtml = await fs.readFile(path.join(distDir, "changelog/index.html"), "utf8");
  assert.match(changelogHtml, /id="v5-1-0"/);
  assert.match(changelogHtml, /id="v5-0-0"/);
  assert.match(changelogHtml, /5\.1\.0 · Dec 25, 2026/);
  assert.match(changelogHtml, /Remembered sidebar groups/);

  const assetsDir = path.join(distDir, "assets");
  const assetEntries = await fs.readdir(assetsDir);
  const cssFiles = assetEntries.filter((f) => f.endsWith(".css"));
  assert.ok(cssFiles.length > 0, "built site must emit at least one CSS asset");
  for (const cssFile of cssFiles) {
    const cssText = await fs.readFile(path.join(assetsDir, cssFile), "utf8");
    assert.doesNotMatch(cssText, /81\.25%/, `built CSS ${cssFile} must not set 81.25% root font-size (A16)`);
  }

  for (const staticAsset of ["favicon.svg", "robots.txt"]) {
    await fs.access(path.join(distDir, staticAsset));
  }
});
