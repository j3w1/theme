import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
  assert.equal(meta.nativeControls.find((r) => r.tag === "select")?.kit, null);
  assert.ok(meta.coreClasses.includes("j3-button"));
  assert.ok(meta.durations.tokens.includes("--motion-fast"));
});

test("CLI rejects removed copy mode / kit command and unknown commands with exit code 2", () => {
  const kit = runCli(["kit", "--components", "button", "--mode", "copy"]);
  assert.equal(kit.status, 2);
  assert.match(kit.stderr, /copy mode.*removed/i);

  const unknown = runCli(["frobnicate"]);
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /unknown command/i);

  const version = runCli(["--version"]);
  assert.equal(version.status, 0);
  assert.match(version.stdout, /^@j3w1\/ui /);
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
      "  background: var(--color-surface-canvas);",
      "  color: var(--color-text-default);",
      "  transition: opacity var(--motion-fast) var(--motion-ease);",
      "  clip-path: url(#card-clip);",
      "}",
      "@media (prefers-reduced-motion: reduce) {",
      "  .app-card { transition-duration: 0.01ms; animation-duration: 0ms; }",
      "}",
      "</style>",
      "",
    ].join("\n"),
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
    "public/page.html": [
      "<!doctype html><html><head>",
      "<style>",
      '.a { content: "<script>"; content: "<!--"; color: red; }',
      "</style>",
      "<style>.b { color: #123456; transition-duration: 200ms; }</style>",
      "</head><body>",
      '<script>const icon = "😀"; const s = "<style>p { color: red; }</style>";</script><button>After emoji script</button>',
      "<div>1 < 2</div>",
      "<style>.c { color: rebeccapurple; }</style>",
      "</body></html>",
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
  assert.ok(sel && !sel.message.includes("J3Select"));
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

  assert.ok(find("public/page.html", 3, "palette-color"));
  assert.ok(find("public/page.html", 5, "palette-color"));
  assert.ok(find("public/page.html", 5, "hardcoded-duration"));
  assert.ok(find("public/page.html", 7, "native-control"));
  assert.ok(find("public/page.html", 9, "palette-color"));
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
      ".j3-button { color: var(--color-text-default); }",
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
