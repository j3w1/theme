import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { UI_GUIDANCE } from "../scripts/lib/ui-rules.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cliBin = path.join(repoRoot, "packages/ui/cli/j3w1-ui.mjs");
const metadataPath = path.join(repoRoot, "packages/ui/cli/metadata.generated.json");

function makeTmpDir(t, prefix = "j3w1-ui-check-") {
  const dir = mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => {
    try { rmSync(dir, { recursive: true, force: true }); } catch {}
  });
  return dir;
}

function runCli(args, options = {}) {
  const res = spawnSync(process.execPath, [cliBin, ...args], {
    cwd: options.cwd ?? repoRoot,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  return {
    status: res.status ?? 1,
    stdout: res.stdout ?? "",
    stderr: res.stderr ?? "",
  };
}

function writeFiles(dir, files) {
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content, "utf8");
  }
}

test("CLI metadata is derived from generated components.json, approved tokens, core CSS and D1 ui-rules", () => {
  const meta = JSON.parse(readFileSync(metadataPath, "utf8"));
  const componentsDoc = JSON.parse(readFileSync(path.join(repoRoot, "exports/ui/components.json"), "utf8"));
  assert.equal(meta.schemaVersion, 1);
  assert.equal(meta.package.name, "@j3w1/ui");
  assert.equal(meta.agents.content, UI_GUIDANCE);
  assert.equal(meta.components.length, componentsDoc.components.length);
  assert.ok(meta.components.some((c) => c.name === "J3Button"));
  assert.ok(meta.components.some((c) => c.name === "J3Fieldset"));
  assert.ok(meta.palette.hex.includes("#c81a1a"));
  assert.ok(meta.palette.hex.includes("#000000"));
  assert.equal(meta.palette.hex.includes("#d6a24b"), false, "proposed amber.600 must be excluded");
  assert.equal(meta.nativeControls.find((r) => r.tag === "fieldset")?.kit, "J3Fieldset");
  assert.equal(meta.nativeControls.find((r) => r.tag === "select")?.kit, "J3Select");
  assert.ok(meta.coreClasses.includes("j3-button"));
  assert.ok(meta.durations.tokens.includes("--motion-fast"));
  // a1.2: duration aliases resolved from typed time values; colour tokens like --time-rule excluded.
  assert.ok(meta.durations.tokens.includes("--quick"));
  assert.ok(meta.durations.tokens.includes("--regular"));
  assert.ok(meta.durations.tokens.includes("--slow"));
  assert.equal(meta.durations.tokens.includes("--time-rule"), false);
  assert.equal(meta.durations.tokens.includes("--color-v5-time-rule"), false);
});

test("j3w1-ui check passes with exit code 0 on a clean consumer app fixture", (t) => {
  const dir = makeTmpDir(t, "j3w1-check-good-");
  writeFiles(dir, {
    "src/App.vue": [
      "<template>",
      "  <J3Provider>",
      "    <J3Stack>",
      "      <!-- <button>commented native button is ignored</button> -->",
      '      <input type="hidden" name="csrf" value="ok" />',
      "      <button-group><select-menu /></button-group>",
      '      <J3Button variant="primary">Save</J3Button>',
      '      <J3Checkbox v-model="checked">Confirm</J3Checkbox>',
      '      <J3Badge tone="ok">Ready</J3Badge>',
      "    </J3Stack>",
      "  </J3Provider>",
      "</template>",
      "",
      "<style scoped>",
      "/* #123456 inside a comment is ignored */",
      ".app-card {",
      '  content: "#123456";',
      "  background: var(--color-v5-canvas);",
      "  color: var(--color-v5-text);",
      "  transition: opacity var(--motion-fast) var(--motion-ease);",
      "  clip-path: url(#card-clip);",
      "}",
      "@media (prefers-reduced-motion: reduce) {",
      "  .app-card { transition-duration: 0.01ms; animation-duration: 0ms; }",
      "}",
      "</style>",
      "",
    ].join("\n"),
    "src/theme.css": ".app-shell { border: 1px solid var(--color-v5-line); transition: border-color var(--motion-regular); }\n",
    "index.html": '<!doctype html><html><body><script>const x = "<button>in script</button>";</script></body></html>\n',
    "src/helper.tsx": "export const x = () => <button>unsupported tsx not counted</button>;\n",
  });

  const res = runCli(["check", "--dir", dir, "--json"]);
  assert.equal(res.status, 0, res.stdout + res.stderr);
  const report = JSON.parse(res.stdout);
  assert.equal(report.ok, true);
  assert.equal(report.exitCode, 0);
  assert.equal(report.summary.files, 2);
  assert.equal(report.summary.errors, 0);
  assert.equal(report.summary.warnings, 0);
  assert.deepEqual(report.findings, []);
});

test("j3w1-ui check catches native controls, off-palette/named/custom-prop colours, core style copies, and hard-coded durations", (t) => {
  const dir = makeTmpDir(t, "j3w1-check-bad-");
  writeFiles(dir, {
    "src/BadView.vue": [
      "<template>",
      "  <template v-if=\"ok\"><span>inner</span></template >",
      '  <div title="<template>">',
      '    <button type="button">After nested template</button>',
      '    <input data-type="hidden" type="checkbox" />',
      "    <fieldset><legend>Group</legend></fieldset>",
      "    <select><option>A</option></select>",
      '    <div data-style="color: red;" style="/* note */color: red;">Inline</div>',
      "    <style-guide><button>Inside style-guide</button></style-guide>",
      "  </div>",
      "</template>",
      "",
      "<style scoped>",
      "@media (min-width: 600px) { .j3-button { color: rebeccapurple; } }",
      '.x { content: "/*"; }',
      ".app-box {",
      "  --my-fg: #123456;",
      "  background:",
      "    #d6a24b;",
      "  color: #c81a1a;",
      "  border-color: rgb(10, 20, 30);",
      "  transition: opacity",
      "    var(--motion-custom, .5s) ease;",
      "  animation-delay: -.5s; transition-delay: -200ms; transition-duration: 1e+2ms;",
      "}",
      "@scope (.j3-button) { :scope { opacity: 0.5; } }",
      "@scope-extra (.j3-button) { :scope { opacity: 0.5; } }",
      "@layer { @layer j3.components { .ok { opacity: 1; } } }",
      "@layer ordinary,",
      "  j3.components;",
      "</style>",
      "",
    ].join("\n"),
    "src/extra.css": [
      '.a { content: "<script>"; content: "<!--"; color: red; }',
      ".b { color: #123456; transition-duration: 200ms; }",
      ".c { color: rebeccapurple; }",
      "",
    ].join("\n"),
  });

  const res = runCli(["check", "--dir", dir, "--json"]);
  assert.equal(res.status, 1);
  const report = JSON.parse(res.stdout);
  const find = (file, line, rule) => report.findings.find((f) => f.file === file && f.line === line && f.rule === rule);

  assert.ok(find("src/BadView.vue", 4, "native-control")?.message.includes("J3Button"));
  assert.ok(find("src/BadView.vue", 5, "native-control")?.message.includes("J3Checkbox"));
  assert.ok(find("src/BadView.vue", 6, "native-control")?.message.includes("J3Fieldset"));
  const sel = find("src/BadView.vue", 7, "native-control");
  assert.ok(sel && sel.message.includes("J3Select"));
  assert.ok(find("src/BadView.vue", 8, "palette-color"));
  assert.ok(find("src/BadView.vue", 9, "native-control"));
  assert.ok(find("src/BadView.vue", 14, "core-style-copy"));
  assert.ok(find("src/BadView.vue", 14, "palette-color")?.message.includes("rebeccapurple"));
  assert.ok(find("src/BadView.vue", 17, "palette-color"));
  assert.equal(find("src/BadView.vue", 19, "palette-color")?.severity, "error");
  assert.equal(find("src/BadView.vue", 20, "palette-color")?.severity, "warn");
  assert.ok(find("src/BadView.vue", 21, "palette-color"));
  assert.ok(find("src/BadView.vue", 23, "hardcoded-duration")?.message.includes(".5s"));
  assert.equal(report.findings.filter((f) => f.file === "src/BadView.vue" && f.line === 24 && f.rule === "hardcoded-duration").length, 3);
  assert.ok(find("src/BadView.vue", 26, "core-style-copy"));
  assert.equal(find("src/BadView.vue", 27, "core-style-copy"), undefined);
  assert.equal(find("src/BadView.vue", 28, "core-style-copy"), undefined);
  assert.equal(find("src/BadView.vue", 29, "core-style-copy"), undefined);
  assert.ok(find("src/BadView.vue", 30, "core-style-copy"));

  assert.ok(find("src/extra.css", 1, "palette-color"));
  assert.ok(find("src/extra.css", 2, "palette-color"));
  assert.ok(find("src/extra.css", 2, "hardcoded-duration"));
  assert.ok(find("src/extra.css", 3, "palette-color"));
});

test("j3w1-ui check handles Vue mustache strings, textarea </template>, escaped CSS @import URLs, unknown @importurl, and unfinished url() in linear time", (t) => {
  const dir = makeTmpDir(t, "j3w1-check-edge-");
  writeFiles(dir, {
    "src/VueEdge.vue": [
      '<script setup>const s = "<style>.bad { color: red; }</style>";</script>',
      "<template>",
      '  <div>{{ "<textarea>" }}{{ a<b }}</div>',
      "  <button>Visible after mustache textarea</button>",
      "  <textarea></template><button>Raw text only</button></textarea>",
      "  <button>Visible after textarea closing template</button>",
      "</template>",
      "<style scoped>",
      '.emoji { content: "😀"; /* comment */ }',
      ".j3-button { color: var(--color-v5-text); }",
      '@import"./no-space.css" layer(j3.components);',
      "@import url(a\\);b.css) layer(j3.components);",
      '@import "multi\\\nline.css" layer(j3.components);',
      "@importurl(a.css) layer(j3.components);",
      '@import "./consumer.css" supports(--feature: layer(j3.components));',
      `@import url(${"a".repeat(200)}`,
      "</style>",
      "",
    ].join("\n"),
    "src/eof-layer.css": "@layer j3.components",
  });

  const started = Date.now();
  const res = runCli(["check", "--dir", dir, "--json"]);
  assert.ok(Date.now() - started < 5000, "unfinished url() must scan in linear time");
  assert.equal(res.status, 1);
  const report = JSON.parse(res.stdout);
  const find = (file, line, rule) => report.findings.find((f) => f.file === file && f.line === line && f.rule === rule);

  assert.equal(find("src/VueEdge.vue", 1, "palette-color"), undefined);
  assert.ok(find("src/VueEdge.vue", 4, "native-control"));
  assert.equal(report.findings.filter((f) => f.file === "src/VueEdge.vue" && f.line === 5 && f.rule === "native-control").length, 1);
  assert.ok(find("src/VueEdge.vue", 6, "native-control"));
  assert.ok(find("src/VueEdge.vue", 10, "core-style-copy"));
  assert.ok(find("src/VueEdge.vue", 11, "core-style-copy"));
  assert.ok(find("src/VueEdge.vue", 12, "core-style-copy"));
  assert.ok(find("src/VueEdge.vue", 14, "core-style-copy"));
  assert.equal(find("src/VueEdge.vue", 15, "core-style-copy"), undefined, "@importurl is not @import");
  assert.equal(find("src/VueEdge.vue", 16, "core-style-copy"), undefined, "supports(layer(...)) is not import layer");
  assert.ok(find("src/eof-layer.css", 1, "core-style-copy"));
});

test("j3w1-ui check flushes large piped JSON output without truncation (2,000 findings)", (t) => {
  const dir = makeTmpDir(t, "j3w1-check-large-");
  const lines = [];
  for (let i = 0; i < 2000; i += 1) lines.push(`.c${i} { color: #123456; }`);
  writeFiles(dir, { "src/many.css": `${lines.join("\n")}\n` });

  const res = runCli(["check", "--dir", dir, "--json"]);
  assert.equal(res.status, 1);
  const parsed = JSON.parse(res.stdout);
  assert.equal(parsed.summary.errors, 2000);
  assert.equal(parsed.findings.length, 2000);
});

test("j3w1-ui check exit codes distinguish warnings from --strict and missing paths", (t) => {
  const dir = makeTmpDir(t, "j3w1-check-warn-");
  writeFiles(dir, { "src/warn.css": ".app-fade { transition: opacity 150ms ease; }\n" });

  assert.equal(runCli(["check", "--dir", dir]).status, 0);
  assert.equal(runCli(["check", "--dir", dir, "--strict"]).status, 1);
  assert.equal(runCli(["check", "--dir", path.join(dir, "does-not-exist")]).status, 2);
});

test("j3w1-ui check regression tests for D3-01 a1.3-a1.14 (nested template comments, Vue PascalCase, iframe raw text, HTML entities, opaque alpha hex, named colors in custom props/drop-shadow, escaped url(), custom-prop durations, CSS ident escapes, symlink root, CR lines, 16k style blocks)", (t) => {
  const dir = makeTmpDir(t, "j3w1-d301-a1-");
  writeFiles(dir, {
    "src/A1.vue": [
      "<template>",
      '  <template v-if="true"><!-- <button>commented</button> --><J3Button>OK</J3Button></template>',
      "  <Button>PascalCase Vue component</Button>",
      '  <iframe title="Examples"><button>Fallback text</button></iframe>',
      '  <input type="hidd&#101;n" />',
      '  <div style="color: &#35;123456">Entity hex</div>',
      "</template>",
      "<style scoped>",
      ".ok-alpha { color: #000000ff; background: #000f; }",
      ".custom-props { --brand: rebeccapurple; --app-fade: 250ms; color: var(--brand); transition: opacity var(--app-fade); }",
      ".fn-color { filter: drop-shadow(0 0 2px red); }",
      ".url-esc { background: url(a\\)#123456); }",
      ".j3\\-button { opacity: 1; }",
      ".j3-button\\:custom, .j3-buttoné { opacity: 1; }",
      "@import 'theme.css' layer(j\\33.components);",
      "</style>",
      "",
    ].join("\n"),
    // a1.13: CR-delimited stylesheet
    "src/cr.css": ".a { color: var(--color-v5-text); }\r.b { color: #123456; }\r",
  });

  // a1.12: symlink root `--dir linked-app` must traverse the target app
  const parent = makeTmpDir(t, "j3w1-d301-symparent-");
  const linked = path.join(parent, "linked-app");
  symlinkSync(dir, linked);

  const res = runCli(["check", "--dir", linked, "--json"]);
  assert.equal(res.status, 1);
  const report = JSON.parse(res.stdout);
  const find = (file, line, rule) => report.findings.find((f) => f.file === file && f.line === line && f.rule === rule);

  // a1.3, a1.4, a1.5, a1.6: zero native-control false positives on lines 2-5; entity hex on line 6 caught
  assert.equal(report.findings.filter((f) => f.file === "src/A1.vue" && f.rule === "native-control").length, 0);
  assert.ok(find("src/A1.vue", 6, "palette-color"));
  // a1.7: opaque alpha hex `#000000ff` and `#000f` match approved `#000000` (warn, not error)
  const alphaFindings = report.findings.filter((f) => f.file === "src/A1.vue" && f.line === 9 && f.rule === "palette-color");
  assert.equal(alphaFindings.length, 2);
  assert.ok(alphaFindings.every((f) => f.severity === "warn"));
  // a1.8 + a1.10: `--brand: rebeccapurple` and `--app-fade: 250ms` and `drop-shadow(... red)` all caught
  assert.ok(find("src/A1.vue", 10, "palette-color")?.message.includes("rebeccapurple"));
  assert.ok(find("src/A1.vue", 10, "hardcoded-duration")?.message.includes("250ms"));
  assert.ok(find("src/A1.vue", 11, "palette-color")?.message.includes("red"));
  // a1.9: `url(a\)#123456)` must NOT produce a palette error
  assert.equal(find("src/A1.vue", 12, "palette-color"), undefined);
  // a1.11: `.j3\-button` and `layer(j\33.components)` caught; `.j3-button\:custom` and `.j3-buttoné` NOT flagged
  assert.ok(find("src/A1.vue", 13, "core-style-copy"));
  assert.equal(find("src/A1.vue", 14, "core-style-copy"), undefined);
  assert.ok(find("src/A1.vue", 15, "core-style-copy"));
  // a1.13: CR-delimited file reports line 2 (not line 1)
  assert.ok(find("src/cr.css", 2, "palette-color"));

  // a1.14: 16,000 style blocks scan in linear time (< 3s)
  const perfDir = makeTmpDir(t, "j3w1-d301-perf-");
  writeFiles(perfDir, {
    "src/Many.vue": `<template><J3Button>OK</J3Button></template>\n${"<style>.a{opacity:1}</style>\n".repeat(16000)}`,
  });
  const t0 = Date.now();
  const perfRes = runCli(["check", "--dir", perfDir, "--json"]);
  assert.equal(perfRes.status, 0);
  assert.ok(Date.now() - t0 < 3000, `16,000 style blocks took ${Date.now() - t0}ms (expected < 3000ms)`);
});

test("j3w1-ui check regression tests for D3-01 a2.1-a2.9 (HTML entities & decoded newlines, Vue <Iframe>, unquoted iframe src=/, nested drop-shadow, custom-prop gradient & !important, escaped url fn, CSS ident duration, escaped layer dot, inline url paren)", (t) => {
  const dir = makeTmpDir(t, "j3w1-d301-a2-");
  writeFiles(dir, {
    "src/A2.vue": [
      "<template>",
      '  <div style="color: &num;123456">named num</div>',
      '  <div style="color: &#X23;123456">upper hex</div>',
      '  <input type="hidd&#101n" />',
      '  <div style="color:&#10;#123456">decoded newline stays line 5</div>',
      "  <Iframe><button>Native inside PascalCase Iframe</button></Iframe>",
      "  <iframe src=/embeds/><button>Fallback text</button></iframe>",
      '  <div style="background-image: url(a\\(b); transition: opacity 250ms">inline paren</div>',
      "</template>",
      "<style scoped>",
      ".a { filter: drop-shadow(var(--x, 0px) 0 2px red); }",
      ".b { --wash: linear-gradient(red, blue); --brand: red !important; }",
      ".c { background: u\\72 l(a\\)#123456); }",
      ".d { --label: wide\\ 250ms; --speed: var(--fast\\:250ms); }",
      "@layer j3\\2e feature { .ok { opacity: 1; } }",
      "</style>",
      "",
    ].join("\n"),
  });

  const res = runCli(["check", "--dir", dir, "--json"]);
  assert.equal(res.status, 1);
  const report = JSON.parse(res.stdout);
  const find = (file, line, rule) => report.findings.find((f) => f.file === file && f.line === line && f.rule === rule);

  // a2.1 + a2.2
  assert.ok(find("src/A2.vue", 2, "palette-color"));
  assert.ok(find("src/A2.vue", 3, "palette-color"));
  assert.equal(find("src/A2.vue", 4, "native-control"), undefined);
  assert.ok(find("src/A2.vue", 5, "palette-color"));
  // a2.3 + a2.4
  assert.ok(find("src/A2.vue", 6, "native-control"));
  assert.equal(find("src/A2.vue", 7, "native-control"), undefined);
  // a2.9
  assert.ok(find("src/A2.vue", 8, "hardcoded-duration"));
  // a2.5
  assert.ok(find("src/A2.vue", 11, "palette-color")?.message.includes("red"));
  const line12Colors = report.findings.filter((f) => f.file === "src/A2.vue" && f.line === 12 && f.rule === "palette-color");
  assert.equal(line12Colors.length, 3);
  // a2.6
  assert.equal(find("src/A2.vue", 13, "palette-color"), undefined);
  // a2.7
  assert.equal(find("src/A2.vue", 14, "hardcoded-duration"), undefined);
  // a2.8
  assert.equal(find("src/A2.vue", 15, "core-style-copy"), undefined);
});

test("j3w1-ui check regression tests for D3-01 a3.1-a3.7 (exact-case &NUM;, PascalCase </Template>, escaped linear-gradient, escaped var(--stop\\20 red), hex-escape ident durations, 80k-digit & 80k-space linear time)", (t) => {
  const dir = makeTmpDir(t, "j3w1-d301-a3-");
  writeFiles(dir, {
    "src/A3.vue": [
      "<template>",
      '  <div style="--label: &NUM;123456">Exact-case entity stays literal</div>',
      "  <Template><J3Button /></Template><button>Native sibling after PascalCase Template</button>",
      "</template>",
      "<style scoped>",
      ".a { --gradient: linear\\-gradient(red, blue); }",
      ".b { --label: shade\\ linear-gradient(red, blue); }",
      ".c { --gradient: linear-gradient(var(--stop\\20 red), var(--other)); }",
      ".d { --label: wide\\20 250ms; --speed: var(--fast\\3a 250ms); --hash: #250ms; --accent: 250msé; }",
      ".e { --delay: 250\\6d s; }",
      `.perf { --big: ${"9".repeat(80000)}; --empty:${" ".repeat(80000)}; }`,
      "</style>",
      "",
    ].join("\n"),
  });

  const t0 = Date.now();
  const res = runCli(["check", "--dir", dir, "--json"]);
  assert.ok(Date.now() - t0 < 3000, `80k-digit & 80k-space scan took ${Date.now() - t0}ms (expected < 3000ms)`);
  assert.equal(res.status, 1);
  const report = JSON.parse(res.stdout);
  const find = (file, line, rule) => report.findings.find((f) => f.file === file && f.line === line && f.rule === rule);

  // a3.1: &NUM; is NOT decoded to #
  assert.equal(find("src/A3.vue", 2, "palette-color"), undefined);
  // a3.2: </Template> does NOT close <template>; sibling <button> is caught
  assert.ok(find("src/A3.vue", 3, "native-control"));
  // a3.3: escaped linear\-gradient(red, blue) caught; shade\ linear-gradient(...) NOT falsely caught
  assert.equal(report.findings.filter((f) => f.file === "src/A3.vue" && f.line === 6 && f.rule === "palette-color").length, 2);
  assert.equal(find("src/A3.vue", 7, "palette-color"), undefined);
  // a3.4: var(--stop\20 red) does NOT trigger red named-colour error
  assert.equal(find("src/A3.vue", 8, "palette-color"), undefined);
  // a3.5: hex-escape ident durations, #250ms, 250msé are NOT flagged; 250\6d s IS flagged
  assert.equal(find("src/A3.vue", 9, "hardcoded-duration"), undefined);
  assert.ok(find("src/A3.vue", 10, "hardcoded-duration"));
});

test("j3w1-ui check regression tests for D3-01 a4.1-a4.4 (nested </TEMPLATE>, hash/at-keyword escaped gradient, 1-250ms & 1-.01ms signed dimensions, var(\\2d\\2d red))", (t) => {
  const dir = makeTmpDir(t, "j3w1-d301-a4-");
  writeFiles(dir, {
    "src/A4.vue": [
      "<template>",
      '  <template v-if="active"><span>ok</span></TEMPLATE>',
      "  <button>Native after uppercase nested closer</button>",
      "</template>",
      "<style scoped>",
      ".a { color: red; }",
      ".b { --h: #\\6c inear-gradient(red,blue); --at: @\\6c inear-gradient(red,blue); }",
      ".c { --sequence: 1-250ms; --other: 1-.01ms; }",
      ".d { --grad: linear-gradient(var(\\2d\\2d red), var(--other)); }",
      "</style>",
      "",
    ].join("\n"),
  });

  const res = runCli(["check", "--dir", dir, "--json"]);
  assert.equal(res.status, 1);
  const report = JSON.parse(res.stdout);
  const find = (file, line, rule) => report.findings.find((f) => f.file === file && f.line === line && f.rule === rule);

  // a4.1: nested </TEMPLATE> restores depth; following <button> and <style> color: red are both caught
  assert.ok(find("src/A4.vue", 3, "native-control"));
  assert.ok(find("src/A4.vue", 6, "palette-color"));
  // a4.2: hash and at-keyword tokens are NOT gradient calls
  assert.equal(find("src/A4.vue", 7, "palette-color"), undefined);
  // a4.3: 1-250ms and 1-.01ms both produce hardcoded-duration warnings
  assert.equal(report.findings.filter((f) => f.file === "src/A4.vue" && f.line === 8 && f.rule === "hardcoded-duration").length, 2);
  // a4.4: var(\2d\2d red) is skipped as a custom-property identifier
  assert.equal(find("src/A4.vue", 9, "palette-color"), undefined);
});

test("j3w1-ui check regression test for D3-01 a5.1 (PascalCase <Template> component nested inside <template v-if>)", (t) => {
  const dir = makeTmpDir(t, "j3w1-d301-a5-");
  writeFiles(dir, {
    "src/A5.vue": [
      "<template>",
      '  <template v-if="active">',
      "    <Template><J3Button /></Template>",
      "  </template>",
      "  <button>Native control</button>",
      "</template>",
      "",
    ].join("\n"),
  });

  const res = runCli(["check", "--dir", dir, "--json"]);
  assert.equal(res.status, 1);
  const report = JSON.parse(res.stdout);
  const btn = report.findings.find((f) => f.file === "src/A5.vue" && f.line === 5 && f.rule === "native-control");
  assert.ok(btn, "line 5 native <button> after nested <Template> must be reported");
});

test("j3w1-ui check regression tests for D3-01 a6.1-a6.3 (mixed-case nested </tEmPlAtE>, root </TEMPLATE>, and </template x> trailing text)", (t) => {
  const dir = makeTmpDir(t, "j3w1-d301-a6-");
  writeFiles(dir, {
    "src/MixedCase.vue": [
      "<template>",
      '  <template v-if="true"><span /></tEmPlAtE>',
      '  <template v-if="true"><span>ok</span></template x>',
      "  <button>Native control</button>",
      "</TEMPLATE>",
      "<style scoped>",
      ".bad { color: #123456; }",
      "</style>",
      "",
    ].join("\n"),
  });

  const res = runCli(["check", "--dir", dir, "--json"]);
  assert.equal(res.status, 1);
  const report = JSON.parse(res.stdout);
  assert.ok(report.findings.find((f) => f.file === "src/MixedCase.vue" && f.line === 4 && f.rule === "native-control"));
  assert.ok(report.findings.find((f) => f.file === "src/MixedCase.vue" && f.line === 7 && f.rule === "palette-color"));
});

test("j3w1-ui check --strict refuses one-sided coloured marks (side-line) while allowing quiet 1px structural dividers and 4-sided frames", (t) => {
  const dir = makeTmpDir(t, "j3w1-check-sideline-");
  writeFiles(dir, {
    "src/SideLines.vue": [
      "<template><div class=\"item\">Item</div></template>",
      "<style scoped>",
      ".bad-left { border-left: 3px solid var(--color-v5-active); }",
      ".bad-inline { border-inline-start: 2px solid var(--color-v5-primary); }",
      ".bad-color { border-left-color: var(--color-v5-danger); }",
      ".bad-top { border-top: 2px solid var(--color-v5-active); }",
      ".bad-shadow { box-shadow: inset 3px 0 0 var(--color-v5-active); }",
      ".bad-top-color { border-top-color: var(--color-v5-active); }",
      ".bad-block-color { border-block-start-color: var(--color-v5-danger); }",
      ".bad-width { border-left-width: 3px; }",
      ".bad-shadow-rgb { box-shadow: inset 3px 0 rgb(229, 57, 53); }",
      ".bad-shadow-hex { box-shadow: inset 0 2px #990000; }",
      ".bad-shadow-color-first { box-shadow: inset rgb(229, 57, 53) 3px 0 0; }",
      ".ok-divider { border-left: 1px solid var(--color-v5-line); border-top: 1px solid var(--color-v5-hairline); }",
      ".ok-hair { border-left: var(--v5-size-hair) solid var(--color-v5-line); border-inline-start: var(--v5-size-hair) solid var(--color-v5-hairline); border-top: var(--hair) solid var(--color-v5-line); }",
      ".ok-frame { border: 1px solid var(--color-v5-control); }",
      ".ok-reset { border-left: 0; border-right: none; border-inline-start-color: transparent; }",
      ".ok-inset-frame { box-shadow: inset 0 0 0 1px var(--color-v5-control); }",
      ".ok-bottom-tab { box-shadow: inset 0 -2px var(--color-v5-accent); }",
      "</style>",
      "",
    ].join("\n"),
  });

  const nonStrict = runCli(["check", "--dir", dir, "--json"]);
  assert.equal(nonStrict.status, 1, "raw rgb/hex palette errors still fail non-strict");
  const strict = runCli(["check", "--dir", dir, "--strict", "--json"]);
  assert.equal(strict.status, 1);
  const report = JSON.parse(strict.stdout);
  const sideLines = report.findings.filter((f) => f.rule === "side-line");
  assert.deepEqual(
    sideLines.map((f) => f.line),
    [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
    `expected side-line findings on lines 3-13 only, got ${JSON.stringify(sideLines)}`,
  );
  assert.ok(sideLines.every((f) => f.severity === "warn"));
});

test("j3w1-ui check flags raw <kbd> and recommends J3Kbd", (t) => {
  const dir = makeTmpDir(t, "j3w1-check-kbd-");
  writeFiles(dir, {
    "src/Keys.vue": [
      "<template>",
      "  <p>Press <kbd>Esc</kbd> to cancel, or use <J3Kbd>Esc</J3Kbd>.</p>",
      "</template>",
      "",
    ].join("\n"),
  });

  const res = runCli(["check", "--dir", dir, "--json"]);
  assert.equal(res.status, 1);
  const report = JSON.parse(res.stdout);
  const kbd = report.findings.find((f) => f.file === "src/Keys.vue" && f.line === 2 && f.rule === "native-control");
  assert.ok(kbd && kbd.message.includes("J3Kbd"));
});
