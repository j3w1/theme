/* Rules on the site source that do not need a build: storage namespace,
   no service worker, anchors come from one module, no root-absolute links
   in templates, base joined only through withBase. */

import assert from "node:assert/strict";
import test from "node:test";
import { listFiles, readText } from "../scripts/lib/fs.mjs";

const sources = await listFiles("site/src", { filter: (f) => /\.(ts|astro|css|mjs)$/.test(f) });

test("localStorage is touched only by storage.ts and every key carries the j3w1-theme: prefix", async () => {
  for (const file of sources) {
    const text = await readText(file);
    if (file.endsWith("scripts/storage.ts")) {
      assert.match(text, /PREFIX = "j3w1-theme:"/);
      continue;
    }
    if (file.endsWith("layouts/SpecLayout.astro")) {
      /* the inline restore script may read, never write, and only prefixed keys */
      assert.doesNotMatch(text, /localStorage\.setItem/);
      for (const m of text.matchAll(/localStorage\.getItem\("([^"]+)"\)/g)) assert.ok(m[1].startsWith("j3w1-theme:"), m[1]);
      continue;
    }
    assert.doesNotMatch(text, /localStorage|sessionStorage|indexedDB/, `${file} touches storage directly`);
  }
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
  for (const file of sources.filter((f) => /\.(astro|ts)$/.test(f))) {
    const text = await readText(file);
    if (file.endsWith("lib/base.ts")) continue;
    assert.doesNotMatch(text, /href="\/(?!\/)|src="\/(?!\/)/, `${file} root-absolute attribute`);
    assert.doesNotMatch(text, /["'`]\/theme\//, `${file} hard-codes /theme/ (use withBase)`);
  }
});

test("anchors are only produced by scripts/lib/anchors.mjs", async () => {
  for (const file of sources.filter((f) => f.endsWith(".astro"))) {
    const text = await readText(file);
    for (const m of text.matchAll(/id=\{?["'`](c|f|d|t|s)-\$\{/g)) assert.fail(`${file}: hand-built anchor ${m[0]}`);
  }
});

test("demonstration fragments resolve locally while historical records and strict IDREFs stay exact (R-j)", async () => {
  const { renderSpecimenMarkup } = await import("../scripts/lib/specimen-markup.mjs");
  const { namespaceMarkup } = await import("../scripts/lib/markup.mjs");
  const { parseFragment } = await import("parse5");
  const source = '<a href="#demo">Demo</a><a id="own" href="#application">Own</a><a href="#panel">Panel</a><div id="panel"></div>';
  const live = renderSpecimenMarkup(source, "live");
  assert.match(live, /href="#demo-live" id="demo-live"/);
  assert.match(live, /id="own-live" href="#own-live"/);
  assert.match(live, /href="#panel-live"/);
  const historical = renderSpecimenMarkup(source, "record", { inert: true, resolveLinks: false });
  assert.match(historical, /href="#demo-record" tabindex="-1"/);
  assert.doesNotMatch(historical, /id="demo-record"/);
  assert.throws(() => namespaceMarkup(parseFragment('<label for="missing">Label</label>'), (id) => id), /Unresolved markup ID reference/);
});

test("code-editor whitespace remains decorative while historical bytes stay exact", async () => {
  const { renderSpecimenMarkup } = await import("../scripts/lib/specimen-markup.mjs");
  const source = '<span class="code-editor-ws" aria-hidden="true">··</span>';
  assert.equal(renderSpecimenMarkup(source, "graphic"), '<span class="code-editor-ws" aria-hidden="true" data-whitespace="··"></span>');
  assert.equal(renderSpecimenMarkup(source, "record", { decorations: false }), source);
});

const RETIRED_ASTRO_FILES = [
  "site/src/styles/base.css",
  "site/src/styles/chrome.css",
  "site/src/styles/hex-swatches.css",
  "site/src/styles/print.css",
  "site/src/styles/releases.css",
  "site/src/styles/site.css",
  "site/src/styles/components/field.css",
  "site/src/styles/components/fieldset.css",
  "site/src/styles/components/switch.css",
];

const RETAINED_TOP_LEVEL_STYLES = new Set([
  "site/src/styles/recipe-foundation.css",
  "site/src/styles/themed-controls.css",
  "site/src/styles/tokens.generated.css",
]);

const LEGACY_STYLE_REF_RE = /src[\\/]styles[\\/]/i;

const BINARY_ASSET_RE = /\.(?:png|jpe?g|webp|gif|ico|woff2?|ttf|otf|eot|pdf|tgz)$/i;
const isVitePressTextSource = (file) =>
  !file.includes("/cache/") && !file.includes("/dist/") && !BINARY_ASSET_RE.test(file);

test("VitePress site never imports from site/src/styles and retired 4.x Astro leftovers are absent (D2-08)", async () => {
  const { existsSync } = await import("node:fs");
  const path = await import("node:path");
  const { repoRoot } = await import("../scripts/lib/fs.mjs");

  for (const rel of RETIRED_ASTRO_FILES) {
    assert.equal(existsSync(path.join(repoRoot, rel)), false, `${rel} must be deleted`);
  }

  const topLevelStyles = await listFiles("site/src/styles", {
    filter: (f) => /^site\/src\/styles\/[^/]+\.css$/.test(f),
  });
  for (const file of topLevelStyles) {
    assert.ok(
      RETAINED_TOP_LEVEL_STYLES.has(file),
      `Unexpected top-level legacy stylesheet in site/src/styles/: ${file}`,
    );
  }

  const vitepressFiles = [
    ...(await listFiles("site/.vitepress", { filter: isVitePressTextSource })),
    ...(await listFiles("site/lib", { filter: isVitePressTextSource })),
    ...(await listFiles("site/pages", { filter: isVitePressTextSource })),
  ];
  assert.ok(vitepressFiles.length > 0, "expected VitePress source files under site/");

  for (const file of vitepressFiles) {
    const text = await readText(file);
    assert.doesNotMatch(
      text,
      LEGACY_STYLE_REF_RE,
      `${file} must not reference legacy site/src/styles/`,
    );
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
