/* Rules on the site source that do not need a build: no storage access of its
   own, no service worker, no inline handlers or external scripts, anchors
   come from one module, no root-absolute links or base path in templates. */

import assert from "node:assert/strict";
import test from "node:test";
import { exists, listFiles, readText } from "../scripts/lib/fs.mjs";

const BINARY_ASSET_RE = /\.(?:png|jpe?g|webp|gif|ico|woff2?|ttf|otf|eot|pdf|tgz)$/i;
const isVitePressTextSource = (file) =>
  !file.includes("/cache/") && !file.includes("/dist/") && !BINARY_ASSET_RE.test(file);

const sources = (await Promise.all(["site/.vitepress", "site/lib", "site/pages", "packages/ui/src/docs"].map((dir) => listFiles(dir, { filter: isVitePressTextSource })))).flat();
/* The files that hold page markup, the page frame in the package included; site/lib builds data, routes and URLs. */
const templates = sources.filter((f) => !f.startsWith("site/lib/"));

test("the site source is not empty and has both templates and libraries", () => {
  for (const file of ["site/.vitepress/theme/Layout.vue", "packages/ui/src/docs/VitePressLayout.vue"]) assert.ok(templates.includes(file), file);
  assert.ok(sources.includes("site/lib/routes.mjs"));
});

test("the site never touches browser storage itself", async () => {
  for (const file of sources) assert.doesNotMatch(await readText(file), /localStorage|sessionStorage|indexedDB/, `${file} touches storage directly`);
});

test("no service worker, no inline event handlers, no external scripts or stylesheets", async () => {
  for (const file of sources) {
    const text = await readText(file);
    assert.doesNotMatch(text, /serviceWorker|navigator\.storage/, file);
    assert.doesNotMatch(text, /\son[a-z]+="/i, `${file} inline handler`);
    assert.doesNotMatch(text, /<script[^>]+src="https?:/, `${file} external script`);
    assert.doesNotMatch(text, /<link[^>]+href="https?:/, `${file} external stylesheet`);
  }
});

test("templates never hard-code the base path or root-absolute links", async () => {
  for (const file of templates) {
    const text = await readText(file);
    assert.doesNotMatch(text, /href="\/(?!\/)|src="\/(?!\/)/, `${file} root-absolute attribute`);
    assert.doesNotMatch(text, /["'`]\/theme\//, `${file} hard-codes /theme/ (use the site base)`);
  }
});

test("anchors are only produced by scripts/lib/anchors.mjs", async () => {
  for (const file of templates) {
    const text = await readText(file);
    for (const m of text.matchAll(/\bid=\{?["'`]+(c|f|d|t|s)-\$\{/g)) assert.fail(`${file}: hand-built anchor ${m[0]}`);
  }
});

const LEGACY_STYLE_REF_RE = /src[\\/]styles[\\/]/i;

test("the 4.0 site source is gone and VitePress never imports from it (D2-08)", async () => {
  assert.equal(await exists("site/src"), false, "site/src must be deleted");
  for (const file of sources) {
    assert.doesNotMatch(await readText(file), LEGACY_STYLE_REF_RE, `${file} must not reference legacy site/src/styles/`);
  }

  // Self-check that the guard catches every CSS/Sass/Stylus/Vue/HTML/JS/TS import or path form
  // (with or without whitespace, case-insensitive, quoted or unquoted) and every Vite-supported
  // text source extension (.css, .sass, .styl, .vue, .cts).
  for (const sample of [
    '@import "../src/styles/themed-controls.css";',
    '@import"../src/styles/themed-controls.css";',
    '@import url("../src/styles/tokens.generated.css");',
    "@import url(../src/styles/themed-controls.css);",
    "@IMPORT url(../src/styles/themed-controls.css);",
    '@use "../src/styles/themed-controls.css";',
    '<style src="../../src/styles/themed-controls.css"></style>',
    'import "../src/styles/base.css";',
    'import"../src/styles/themed-controls.css";',
    'import { x } from "../../src/styles/site.css";',
    'const s = await import(`../src/styles/base.css`);',
    'require("../src/styles/site.css");',
    '<link rel="stylesheet" href="../src/styles/chrome.css">',
  ]) {
    assert.match(sample, LEGACY_STYLE_REF_RE, `Guard must match ${sample}`);
  }
  for (const samplePath of [
    "site/pages/local.css",
    "site/pages/local.sass",
    "site/pages/local.styl",
    "site/lib/Widget.vue",
    "site/lib/helper.cts",
  ]) {
    assert.ok(isVitePressTextSource(samplePath), `Filter must include ${samplePath}`);
  }
});
