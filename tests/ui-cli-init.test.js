import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { UI_GUIDANCE } from "../scripts/lib/ui-rules.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cliBin = path.join(repoRoot, "packages/ui/cli/j3w1-ui.mjs");
const metadataPath = path.join(repoRoot, "packages/ui/cli/metadata.generated.json");

function makeTmpDir(t, prefix = "j3w1-ui-cli-") {
  const dir = mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => {
    try {
      const restore = (target) => {
        if (!existsSync(target)) return;
        try { chmodSync(target, 0o755); } catch {}
      };
      restore(path.join(dir, "AGENTS.md"));
      restore(path.join(dir, "src/main.ts"));
      rmSync(dir, { recursive: true, force: true });
    } catch {}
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

test("CLI rejects removed copy mode / kit command, --package-spec, --write, and unknown commands with exit code 2 (a1.2)", () => {
  const kit = runCli(["kit", "--components", "button", "--mode", "copy"]);
  assert.equal(kit.status, 2);
  assert.match(kit.stderr, /copy mode.*removed/i);

  const pkgSpec = runCli(["init", "--package-spec", "^5.0.0-alpha.0"]);
  assert.equal(pkgSpec.status, 2);

  const writeFlag = runCli(["init", "--write"]);
  assert.equal(writeFlag.status, 2);

  const unknown = runCli(["frobnicate"]);
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /unknown command/i);

  const version = runCli(["--version"]);
  assert.equal(version.status, 0);
  assert.match(version.stdout, /^@j3w1\/ui /);
});

test("j3w1-ui init on empty Vite app: dry run first, creates buildable index.html + entry, idempotent second run (a1.1)", (t) => {
  const dir = makeTmpDir(t);

  // Dry run first (default): touches nothing.
  const dry = runCli(["init", "--dir", dir, "--json"]);
  assert.equal(dry.status, 0, dry.stderr);
  const dryJson = JSON.parse(dry.stdout);
  assert.equal(dryJson.framework, "vite");
  assert.equal(dryJson.dryRun, true);
  assert.equal(dryJson.applied, false);
  assert.equal(dryJson.pendingChanges, 4);
  assert.equal(existsSync(path.join(dir, "package.json")), false);
  assert.equal(existsSync(path.join(dir, "index.html")), false);
  assert.equal(existsSync(path.join(dir, "src/main.ts")), false);
  assert.equal(existsSync(path.join(dir, "AGENTS.md")), false);

  // Apply changes.
  const applied = runCli(["init", "--dir", dir, "--apply", "--json"]);
  assert.equal(applied.status, 0, applied.stderr);
  const appliedJson = JSON.parse(applied.stdout);
  assert.equal(appliedJson.dryRun, false);
  assert.equal(appliedJson.applied, true);

  const pkg = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
  const meta = JSON.parse(readFileSync(metadataPath, "utf8"));
  assert.equal(pkg.dependencies["@j3w1/ui"], meta.package.version);
  assert.doesNotMatch(pkg.dependencies["@j3w1/ui"], /^[\^~]/, "npm dependency must be pinned to the exact version");
  assert.equal(readFileSync(path.join(dir, "src/main.ts"), "utf8"), 'import "@j3w1/ui/styles.css";\n');
  const html = readFileSync(path.join(dir, "index.html"), "utf8");
  assert.match(html, /<script type="module" src="\/src\/main\.ts"><\/script>/);
  const agents = readFileSync(path.join(dir, "AGENTS.md"), "utf8");
  assert.ok(agents.includes("<!-- ui-rules:start -->"));
  assert.ok(agents.includes(UI_GUIDANCE));
  assert.ok(agents.includes("<!-- ui-rules:end -->"));

  // Second run changes nothing.
  const beforePkg = readFileSync(path.join(dir, "package.json"), "utf8");
  const beforeHtml = readFileSync(path.join(dir, "index.html"), "utf8");
  const beforeMain = readFileSync(path.join(dir, "src/main.ts"), "utf8");
  const beforeAgents = readFileSync(path.join(dir, "AGENTS.md"), "utf8");
  const second = runCli(["init", "--dir", dir, "--apply", "--json"]);
  assert.equal(second.status, 0, second.stderr);
  const secondJson = JSON.parse(second.stdout);
  assert.equal(secondJson.pendingChanges, 0);
  assert.equal(secondJson.applied, false);
  assert.equal(readFileSync(path.join(dir, "package.json"), "utf8"), beforePkg);
  assert.equal(readFileSync(path.join(dir, "index.html"), "utf8"), beforeHtml);
  assert.equal(readFileSync(path.join(dir, "src/main.ts"), "utf8"), beforeMain);
  assert.equal(readFileSync(path.join(dir, "AGENTS.md"), "utf8"), beforeAgents);
});

test("j3w1-ui init handles existing Vite edge cases: devDependencies dedup, query src, transitive CSS import, 4-backtick fence & mixed EOLs (a1.2, a1.3, a1.5, a1.8)", (t) => {
  const dir = makeTmpDir(t);
  writeFiles(dir, {
    "package.json": JSON.stringify({
      name: "existing-vite",
      private: true,
      type: "module",
      dependencies: { vue: "^3.5.0" },
      devDependencies: { "@j3w1/ui": "^4.0.0", vite: "^8.0.0" },
    }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/app.ts?v=1#top"></script></body></html>\n',
    "src/app.ts": '// import "@j3w1/ui/styles.css";\nimport { createApp } from "vue";\nimport App from "./App.vue";\ncreateApp(App).mount("#app");\n',
    // Mixed CRLF outside markers + 4-backtick fence containing a 3-backtick line and example markers.
    "AGENTS.md": [
      "# Owner rules\r\n",
      "Keep this CRLF line untouched.\r\n",
      "````md\n",
      "```html\n",
      "<!-- ui-rules:start -->\n",
      "4-backtick example stays untouched\n",
      "<!-- ui-rules:end -->\n",
      "```\n",
      "````\n",
      "\n",
      "<!-- ui-rules:start -->\n",
      "stale rules content\n",
      "<!-- ui-rules:end -->\n",
      "\r\nOwner footer CRLF stays untouched.\r\n",
    ].join(""),
  });

  const res = runCli(["init", "--dir", dir, "--apply", "--json"]);
  assert.equal(res.status, 0, res.stderr);
  const pkg = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
  assert.equal(pkg.devDependencies?.["@j3w1/ui"], undefined, "duplicate devDependencies entry must be removed");
  assert.ok(pkg.dependencies["@j3w1/ui"]);

  // a1.3: resolved /src/app.ts?v=1#top -> src/app.ts (never created src/app.ts?v=1)
  assert.equal(existsSync(path.join(dir, "src/app.ts?v=1#top")), false);
  const entry = readFileSync(path.join(dir, "src/app.ts"), "utf8");
  assert.ok(entry.startsWith('import "@j3w1/ui/styles.css";\n'), "commented import must not suppress real import");

  // a1.8: 4-backtick example and mixed CRLF outside markers preserved byte-for-byte
  const agents = readFileSync(path.join(dir, "AGENTS.md"), "utf8");
  assert.ok(agents.includes("# Owner rules\r\nKeep this CRLF line untouched.\r\n"));
  assert.ok(agents.includes("4-backtick example stays untouched"));
  assert.ok(agents.includes("\r\nOwner footer CRLF stays untouched.\r\n"));
  assert.ok(agents.includes(UI_GUIDANCE));
  assert.ok(!agents.includes("stale rules content"));

  // a1.5: transitive CSS import via app.css does not add a duplicate import in main.ts
  const cssGraphDir = makeTmpDir(t, "j3w1-vite-cssgraph-");
  writeFiles(cssGraphDir, {
    "package.json": JSON.stringify({ name: "css-graph", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "src/main.ts": 'import "./app.css";\nconsole.log("ok");\n',
    "src/app.css": '@import "@j3w1/ui/styles.css";\nbody { margin: 0; }\n',
  });
  const graphRes = runCli(["init", "--dir", cssGraphDir, "--apply", "--json"]);
  assert.equal(graphRes.status, 0, graphRes.stderr);
  assert.equal(readFileSync(path.join(cssGraphDir, "src/main.ts"), "utf8"), 'import "./app.css";\nconsole.log("ok");\n');
});

test("j3w1-ui init rejects HTML entry traversal, remote URLs, and symlink escapes (a1.3, a1.4)", (t) => {
  const outside = makeTmpDir(t, "j3w1-outside-");
  const dir = makeTmpDir(t, "j3w1-escape-");
  writeFiles(dir, {
    "package.json": JSON.stringify({ name: "escape", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="https://cdn.example.com/main.js"></script></body></html>\n',
  });
  const remote = runCli(["init", "--dir", dir, "--apply"]);
  assert.equal(remote.status, 2);

  // Symlink parent directory escape
  const symDir = makeTmpDir(t, "j3w1-symlink-");
  writeFiles(symDir, {
    "package.json": JSON.stringify({ name: "sym", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
  });
  symlinkSync(outside, path.join(symDir, "src"));
  const symRes = runCli(["init", "--dir", symDir, "--apply"]);
  assert.equal(symRes.status, 2);
  assert.match(symRes.stderr, /symlink|outside/i);
  assert.equal(existsSync(path.join(outside, "main.ts")), false);
});

test("j3w1-ui init on empty and existing Nuxt apps handles trailing comments, nested $development.css, and non-array css (a1.6, a1.7)", (t) => {
  // Empty Nuxt app
  const emptyDir = makeTmpDir(t, "j3w1-nuxt-empty-");
  const dry = runCli(["init", "--dir", emptyDir, "--framework", "nuxt", "--json"]);
  assert.equal(dry.status, 0, dry.stderr);
  assert.equal(JSON.parse(dry.stdout).dryRun, true);
  assert.equal(existsSync(path.join(emptyDir, "nuxt.config.ts")), false);

  const applyEmpty = runCli(["init", "--dir", emptyDir, "--framework", "nuxt", "--apply", "--json"]);
  assert.equal(applyEmpty.status, 0, applyEmpty.stderr);
  const nuxtCfg = readFileSync(path.join(emptyDir, "nuxt.config.ts"), "utf8");
  assert.match(nuxtCfg, /css:\s*\["@j3w1\/ui\/styles\.css"\]/);
  const secondEmpty = runCli(["init", "--dir", emptyDir, "--apply", "--json"]);
  assert.equal(secondEmpty.status, 0);
  assert.equal(JSON.parse(secondEmpty.stdout).pendingChanges, 0);

  // a1.6 + a1.7: multiline css array with trailing line comment + commented import + nested $development.css
  const existingDir = makeTmpDir(t, "j3w1-nuxt-existing-");
  writeFiles(existingDir, {
    "package.json": JSON.stringify({ name: "existing-nuxt", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": [
      "export default defineNuxtConfig({",
      '  // "@j3w1/ui/styles.css" in a comment must not suppress setup',
      "  $development: {",
      '    css: ["~/assets/dev.css"],',
      "  },",
      "  css: [",
      '    "~/assets/main.css" // trailing comment',
      "  ],",
      "});",
      "",
    ].join("\n"),
    "AGENTS.md": "# My Nuxt app\n\nOwner instructions.\n",
  });

  const applyExisting = runCli(["init", "--dir", existingDir, "--apply", "--json"]);
  assert.equal(applyExisting.status, 0, applyExisting.stderr);
  const updatedCfg = readFileSync(path.join(existingDir, "nuxt.config.ts"), "utf8");
  // Must remain syntactically valid JavaScript/TypeScript!
  const evaluated = new Function(`const defineNuxtConfig = (x) => x; ${updatedCfg.replace(/^export default\s+/, "return ")}`)();
  assert.deepEqual(evaluated.css, ["~/assets/main.css", "@j3w1/ui/styles.css"]);
  assert.deepEqual(evaluated.$development.css, ["~/assets/dev.css"]);

  const secondExisting = runCli(["init", "--dir", existingDir, "--apply", "--json"]);
  assert.equal(secondExisting.status, 0);
  assert.equal(JSON.parse(secondExisting.stdout).pendingChanges, 0);

  // a1.7: non-array top-level css expression fails cleanly without duplicating css
  const exprDir = makeTmpDir(t, "j3w1-nuxt-expr-");
  writeFiles(exprDir, {
    "package.json": JSON.stringify({ name: "expr-nuxt", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": "const styles = [];\nexport default defineNuxtConfig({ css: styles });\n",
  });
  const exprRes = runCli(["init", "--dir", exprDir, "--apply"]);
  assert.equal(exprRes.status, 2);
  assert.match(exprRes.stderr, /non-array/i);
});

test("j3w1-ui init rollback restores both content and original file modes (a1.9)", (t) => {
  const dir = makeTmpDir(t, "j3w1-init-rollback-");
  const originalPkg = JSON.stringify({
    name: "rollback-app",
    private: true,
    dependencies: { vue: "^3.5.0" },
    devDependencies: { vite: "^8.0.0" },
  }, null, 2) + "\n";
  const originalMain = 'import { createApp } from "vue";\n';
  const originalAgents = "# Owner locked AGENTS\n";

  writeFiles(dir, {
    "package.json": originalPkg,
    "src/main.ts": originalMain,
    "AGENTS.md": originalAgents,
  });

  // Set custom mode 0o750 on src/main.ts and make AGENTS.md read-only to trigger rollback.
  chmodSync(path.join(dir, "src/main.ts"), 0o750);
  chmodSync(path.join(dir, "AGENTS.md"), 0o444);

  const res = runCli(["init", "--dir", dir, "--apply"]);
  assert.equal(res.status, 2);
  assert.match(res.stderr, /rolled back/i);

  assert.equal(readFileSync(path.join(dir, "package.json"), "utf8"), originalPkg);
  assert.equal(readFileSync(path.join(dir, "src/main.ts"), "utf8"), originalMain);
  assert.equal(statSync(path.join(dir, "src/main.ts")).mode & 0o777, 0o750, "original file mode must be preserved on rollback");
  assert.equal(readFileSync(path.join(dir, "AGENTS.md"), "utf8"), originalAgents);
});

test("j3w1-ui init regression tests for a2.1-a2.5 (unquoted HTML attrs, data-src, real JS/CSS imports, Nuxt shorthand/slice/conditional/comment-only, AGENTS trailing blanks & unclosed fence)", (t) => {
  // a2.1: unquoted type=module src=/src/client.ts?v1#top + data-src preceding src
  const viteDir = makeTmpDir(t, "j3w1-a2-vite-");
  writeFiles(viteDir, {
    "package.json": JSON.stringify({ name: "a2-vite", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type=module data-src="/unused.js" src=/src/client.ts?v1#top></script></body></html>\n',
    "src/client.ts": 'const help = \'import "@j3w1/ui/styles.css"\';\nconsole.log(help);\n',
  });
  const viteRes = runCli(["init", "--dir", viteDir, "--apply", "--json"]);
  assert.equal(viteRes.status, 0, viteRes.stderr);
  assert.equal(existsSync(path.join(viteDir, "unused.js")), false);
  assert.equal(existsSync(path.join(viteDir, "src/main.ts")), false);
  const clientSrc = readFileSync(path.join(viteDir, "src/client.ts"), "utf8");
  assert.ok(clientSrc.startsWith('import "@j3w1/ui/styles.css";\n'), "help string must not suppress real import");

  // a2.2: `import/* global CSS */"@j3w1/ui/styles.css"` is recognized as active (no duplicate)
  const commentImportDir = makeTmpDir(t, "j3w1-a2-comment-import-");
  writeFiles(commentImportDir, {
    "package.json": JSON.stringify({ name: "a2-ci", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "src/main.ts": 'import/* global CSS */"@j3w1/ui/styles.css";\n',
  });
  const ciRes = runCli(["init", "--dir", commentImportDir, "--apply", "--json"]);
  assert.equal(ciRes.status, 0, ciRes.stderr);
  assert.equal(readFileSync(path.join(commentImportDir, "src/main.ts"), "utf8"), 'import/* global CSS */"@j3w1/ui/styles.css";\n');

  // a2.3: Nuxt shorthand `{ css }`, chained `[...].slice(0, 1)`, and conditional element
  const shorthandDir = makeTmpDir(t, "j3w1-a2-shorthand-");
  writeFiles(shorthandDir, {
    "package.json": JSON.stringify({ name: "a2-sh", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": 'const css = ["~/assets/base.css"];\nexport default { css };\n',
  });
  assert.equal(runCli(["init", "--dir", shorthandDir, "--apply"]).status, 2);

  const sliceDir = makeTmpDir(t, "j3w1-a2-slice-");
  writeFiles(sliceDir, {
    "package.json": JSON.stringify({ name: "a2-sl", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": 'export default defineNuxtConfig({ css: ["~/assets/base.css"].slice(0, 1) });\n',
  });
  assert.equal(runCli(["init", "--dir", sliceDir, "--apply"]).status, 2);

  const condDir = makeTmpDir(t, "j3w1-a2-cond-");
  writeFiles(condDir, {
    "package.json": JSON.stringify({ name: "a2-cd", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": 'export default defineNuxtConfig({ css: [process.env.X ? "@j3w1/ui/styles.css" : "~/assets/a.css"] });\n',
  });
  const condRes = runCli(["init", "--dir", condDir, "--apply", "--json"]);
  assert.equal(condRes.status, 0, condRes.stderr);
  assert.match(readFileSync(path.join(condDir, "nuxt.config.ts"), "utf8"), /, "@j3w1\/ui\/styles\.css"\]/);

  // a2.4: Nuxt comment-only css array preserves the owner's comment and line breaks
  const commentArrDir = makeTmpDir(t, "j3w1-a2-comment-arr-");
  writeFiles(commentArrDir, {
    "package.json": JSON.stringify({ name: "a2-ca", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": "export default defineNuxtConfig({\n  css: [\n    /* keep this owner comment */\n  ],\n});\n",
  });
  const caRes = runCli(["init", "--dir", commentArrDir, "--apply", "--json"]);
  assert.equal(caRes.status, 0, caRes.stderr);
  const caCfg = readFileSync(path.join(commentArrDir, "nuxt.config.ts"), "utf8");
  assert.ok(caCfg.includes("/* keep this owner comment */"));
  assert.ok(caCfg.includes('"@j3w1/ui/styles.css"'));

  // a2.5: unmarked AGENTS.md preserves trailing blank lines; unclosed fence at EOF fails cleanly
  const blankAgentsDir = makeTmpDir(t, "j3w1-a2-blanks-");
  writeFiles(blankAgentsDir, {
    "package.json": JSON.stringify({ name: "a2-bl", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "AGENTS.md": "# Owner\n\n\n",
  });
  const blRes = runCli(["init", "--dir", blankAgentsDir, "--apply", "--json"]);
  assert.equal(blRes.status, 0, blRes.stderr);
  assert.ok(readFileSync(path.join(blankAgentsDir, "AGENTS.md"), "utf8").startsWith("# Owner\n\n\n<!-- ui-rules:start -->\n"));

  const unclosedFenceDir = makeTmpDir(t, "j3w1-a2-fence-");
  writeFiles(unclosedFenceDir, {
    "package.json": JSON.stringify({ name: "a2-fn", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "AGENTS.md": "# Owner\n```md\nunclosed fence at EOF\n",
  });
  const fnRes = runCli(["init", "--dir", unclosedFenceDir, "--apply"]);
  assert.equal(fnRes.status, 2);
  assert.match(fnRes.stderr, /unclosed fenced code block/i);
});

test("j3w1-ui init regression tests for a3.1-a3.5 and a3.14 (quoted > in script tag, nested template & regex literal, EOF @import, scss/less graph, parenthesized Nuxt css, concurrent edit detection)", async (t) => {
  // a3.2: `<script title="a > b" type=module src=/src/client.ts>` + fake script in data attr & inline script
  const htmlDir = makeTmpDir(t, "j3w1-a3-html-");
  writeFiles(htmlDir, {
    "package.json": JSON.stringify({ name: "a3-html", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": [
      "<!doctype html><html><body>",
      '<div data-fake=\'<script type="module" src="/fake1.ts"></script>\'></div>',
      '<script>const fake = \'<script type="module" src="/fake2.ts"><\\/script>\';</script>',
      '<script title="a > b" type=module src=/src/client.ts></script>',
      "</body></html>",
      "",
    ].join("\n"),
    "src/client.ts": 'const re = /\\(/;\nimport "@j3w1/ui/styles.css";\nconsole.log(re);\n',
  });
  const htmlRes = runCli(["init", "--dir", htmlDir, "--apply", "--json"]);
  assert.equal(htmlRes.status, 0, htmlRes.stderr);
  assert.equal(existsSync(path.join(htmlDir, "fake1.ts")), false);
  assert.equal(existsSync(path.join(htmlDir, "fake2.ts")), false);
  assert.equal(existsSync(path.join(htmlDir, "src/main.ts")), false);
  // a3.3: regex literal `/\(/` before genuine import must NOT cause duplicate import!
  assert.equal(
    readFileSync(path.join(htmlDir, "src/client.ts"), "utf8"),
    'const re = /\\(/;\nimport "@j3w1/ui/styles.css";\nconsole.log(re);\n',
  );

  // a3.3: nested template literal containing import text must NOT suppress real import
  const tplDir = makeTmpDir(t, "j3w1-a3-tpl-");
  writeFiles(tplDir, {
    "package.json": JSON.stringify({ name: "a3-tpl", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "src/main.ts": 'const msg = `outer ${`inner ${1}`} import "@j3w1/ui/styles.css"`;\nconsole.log(msg);\n',
  });
  const tplRes = runCli(["init", "--dir", tplDir, "--apply", "--json"]);
  assert.equal(tplRes.status, 0, tplRes.stderr);
  assert.ok(readFileSync(path.join(tplDir, "src/main.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a3.4: EOF CSS @import without trailing semicolon is recognized
  const eofCssDir = makeTmpDir(t, "j3w1-a3-eofcss-");
  writeFiles(eofCssDir, {
    "package.json": JSON.stringify({ name: "a3-eofcss", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "src/main.ts": 'import "./base.css";\n',
    "src/base.css": '@import "@j3w1/ui/styles.css"',
  });
  const eofRes = runCli(["init", "--dir", eofCssDir, "--apply", "--json"]);
  assert.equal(eofRes.status, 0, eofRes.stderr);
  assert.equal(readFileSync(path.join(eofCssDir, "src/main.ts"), "utf8"), 'import "./base.css";\n');

  // a3.5: init preserves .scss/.less stylesheet import graph independently of check's extensions
  const scssDir = makeTmpDir(t, "j3w1-a3-scss-");
  writeFiles(scssDir, {
    "package.json": JSON.stringify({ name: "a3-scss", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "src/main.ts": 'import "./base.scss";\n',
    "src/base.scss": '// scss comment\n@import url("@j3w1/ui/styles.css");\n',
  });
  const scssRes = runCli(["init", "--dir", scssDir, "--apply", "--json"]);
  assert.equal(scssRes.status, 0, scssRes.stderr);
  assert.equal(readFileSync(path.join(scssDir, "src/main.ts"), "utf8"), 'import "./base.scss";\n');

  // a3.14: parenthesized static literal in Nuxt css array is recognized as already present
  const parenNuxtDir = makeTmpDir(t, "j3w1-a3-paren-nuxt-");
  writeFiles(parenNuxtDir, {
    "package.json": JSON.stringify({ name: "a3-pn", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": 'export default defineNuxtConfig({ css: [("@j3w1/ui/styles.css")] });\n',
  });
  const pnRes = runCli(["init", "--dir", parenNuxtDir, "--apply", "--json"]);
  assert.equal(pnRes.status, 0, pnRes.stderr);
  assert.equal(
    readFileSync(path.join(parenNuxtDir, "nuxt.config.ts"), "utf8"),
    'export default defineNuxtConfig({ css: [("@j3w1/ui/styles.css")] });\n',
  );

  // a3.1: concurrent edit right after planning read AND during temp-file staging are both caught and rolled back
  const { promises: fsPromises } = await import("node:fs");
  const { runInit } = await import("../packages/ui/cli/init.mjs");

  // Window 1: edit AGENTS.md immediately after its planning read
  const concDir1 = makeTmpDir(t, "j3w1-a3-conc1-");
  writeFiles(concDir1, {
    "package.json": JSON.stringify({ name: "a3-conc1", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "src/main.ts": 'console.log("orig");\n',
    "AGENTS.md": "# Original\n",
  });
  const origReadFile = fsPromises.readFile;
  let injected1 = false;
  fsPromises.readFile = async function patchedRead(filePath, ...rest) {
    const out = await origReadFile.call(this, filePath, ...rest);
    if (!injected1 && String(filePath).endsWith("AGENTS.md")) {
      injected1 = true;
      writeFileSync(filePath, "# Edited concurrently after plan read\n", "utf8");
    }
    return out;
  };
  try {
    await assert.rejects(() => runInit({ dir: concDir1, apply: true }), /concurrent edit detected/i);
  } finally {
    fsPromises.readFile = origReadFile;
  }
  assert.equal(readFileSync(path.join(concDir1, "AGENTS.md"), "utf8"), "# Edited concurrently after plan read\n");
  assert.equal(readFileSync(path.join(concDir1, "src/main.ts"), "utf8"), 'console.log("orig");\n');

  // Window 2: edit src/main.ts during temp-file staging right before rename
  const concDir2 = makeTmpDir(t, "j3w1-a3-conc2-");
  writeFiles(concDir2, {
    "package.json": JSON.stringify({ name: "a3-conc2", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "src/main.ts": 'console.log("orig");\n',
    "AGENTS.md": "# Original\n",
  });
  const origOpen2 = fsPromises.open;
  let injected2 = false;
  fsPromises.open = async function patchedOpen2(filePath, ...rest) {
    const out = await origOpen2.call(this, filePath, ...rest);
    if (!injected2 && String(filePath).includes(".j3w1-ui-tmp-") && path.dirname(String(filePath)).endsWith("src")) {
      injected2 = true;
      writeFileSync(path.join(concDir2, "src/main.ts"), 'console.log("edited during staging");\n', "utf8");
    }
    return out;
  };
  try {
    await assert.rejects(() => runInit({ dir: concDir2, apply: true }), /concurrent edit detected/i);
  } finally {
    fsPromises.open = origOpen2;
  }
  assert.equal(readFileSync(path.join(concDir2, "src/main.ts"), "utf8"), 'console.log("edited during staging");\n');
});

test("j3w1-ui regression tests for a4.1-a4.10 (atomic no-clobber create, mode conflict, division vs regex, template interpolation commas, Vue {{ a<b }}, @import no-space/escaped-url/EOF, textarea raw text)", async (t) => {
  // a4.4 + a4.5: Nuxt config with `n: 12 / 2` division AND template interpolation containing commas
  const nuxtDir = makeTmpDir(t, "j3w1-a4-nuxt-");
  writeFiles(nuxtDir, {
    "package.json": JSON.stringify({ name: "a4-nuxt", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": 'export default defineNuxtConfig({\n  n: 12 / 2,\n  css: [`custom-${(1), "@j3w1/ui/styles.css", "name"}`],\n});\n',
  });
  const nuxtRes = runCli(["init", "--dir", nuxtDir, "--apply", "--json"]);
  assert.equal(nuxtRes.status, 0, nuxtRes.stderr);
  assert.match(readFileSync(path.join(nuxtDir, "nuxt.config.ts"), "utf8"), /, "@j3w1\/ui\/styles\.css"\]/);

  // a4.4: `if (ready) /\(/;` before real stylesheet import does NOT duplicate import
  const ifRegexDir = makeTmpDir(t, "j3w1-a4-ifregex-");
  writeFiles(ifRegexDir, {
    "package.json": JSON.stringify({ name: "a4-ir", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "src/main.ts": 'if (ready) /\\(/;\nimport "@j3w1/ui/styles.css";\n',
  });
  const irRes = runCli(["init", "--dir", ifRegexDir, "--apply", "--json"]);
  assert.equal(irRes.status, 0, irRes.stderr);
  assert.equal(readFileSync(path.join(ifRegexDir, "src/main.ts"), "utf8"), 'if (ready) /\\(/;\nimport "@j3w1/ui/styles.css";\n');

  // a4.8: `<textarea>` containing a fake `<script type="module">` is skipped when locating Vite entry
  const taHtmlDir = makeTmpDir(t, "j3w1-a4-ta-");
  writeFiles(taHtmlDir, {
    "package.json": JSON.stringify({ name: "a4-ta", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><textarea><script type="module" src="/fake.ts"></script></textarea><script type="module" src="/src/real.ts"></script></body></html>\n',
    "src/real.ts": 'console.log("real");\n',
  });
  const taRes = runCli(["init", "--dir", taHtmlDir, "--apply", "--json"]);
  assert.equal(taRes.status, 0, taRes.stderr);
  assert.equal(existsSync(path.join(taHtmlDir, "fake.ts")), false);
  assert.ok(readFileSync(path.join(taHtmlDir, "src/real.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a4.2: concurrent permission change (0644 -> 0600) is detected and never clobbered
  const { promises: fsPromises } = await import("node:fs");
  const { runInit } = await import("../packages/ui/cli/init.mjs");
  const modeDir = makeTmpDir(t, "j3w1-a4-mode-");
  writeFiles(modeDir, {
    "package.json": JSON.stringify({ name: "a4-mode", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "src/main.ts": 'console.log("orig");\n',
    "AGENTS.md": "# Owner\n",
  });
  chmodSync(path.join(modeDir, "src/main.ts"), 0o644);
  const origReadFile = fsPromises.readFile;
  let chmodded = false;
  fsPromises.readFile = async function patchedRead(filePath, ...rest) {
    const out = await origReadFile.call(this, filePath, ...rest);
    if (!chmodded && String(filePath).endsWith("src/main.ts")) {
      chmodded = true;
      chmodSync(filePath, 0o600);
    }
    return out;
  };
  try {
    await assert.rejects(() => runInit({ dir: modeDir, apply: true }), /concurrent permission change/i);
  } finally {
    fsPromises.readFile = origReadFile;
  }
  assert.equal(statSync(path.join(modeDir, "src/main.ts")).mode & 0o777, 0o600);
});

test("j3w1-ui init regression tests for a5.1-a5.4 and --dry-run/--apply conflict", async (t) => {
  // Reject --dry-run combined with --apply
  const conflictDir = makeTmpDir(t, "j3w1-a5-conflict-");
  writeFiles(conflictDir, {
    "package.json": JSON.stringify({ name: "a5-conflict", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
  });
  const conflictRes = runCli(["init", "--dir", conflictDir, "--dry-run", "--apply"]);
  assert.equal(conflictRes.status, 2);
  assert.match(conflictRes.stderr, /cannot be combined/i);

  // a5.4: member access `meter.if() / 2` and `meter.return / 2` treat `/` as division, not regex
  const memberDivDir = makeTmpDir(t, "j3w1-a5-div-");
  writeFiles(memberDivDir, {
    "package.json": JSON.stringify({ name: "a5-div", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": [
      "export default defineNuxtConfig({",
      "  ratio: meter.if() / 2 + meter.return / 4,",
      '  css: ["@j3w1/ui/styles.css"],',
      "});",
      "",
    ].join("\n"),
  });
  const memberDivRes = runCli(["init", "--dir", memberDivDir, "--apply", "--json"]);
  assert.equal(memberDivRes.status, 0, memberDivRes.stderr);
  assert.equal(
    readFileSync(path.join(memberDivDir, "nuxt.config.ts"), "utf8"),
    [
      "export default defineNuxtConfig({",
      "  ratio: meter.if() / 2 + meter.return / 4,",
      '  css: ["@j3w1/ui/styles.css"],',
      "});",
      "",
    ].join("\n"),
  );

  const { promises: fsPromises } = await import("node:fs");
  const { runInit } = await import("../packages/ui/cli/init.mjs");

  // a5.1: concurrent permission change AFTER reading bytes and before rename is detected via handle.stat()
  const postReadModeDir = makeTmpDir(t, "j3w1-a5-mode-");
  writeFiles(postReadModeDir, {
    "package.json": JSON.stringify({ name: "a5-mode", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "src/main.ts": 'console.log("orig");\n',
    "AGENTS.md": "# Owner\n",
  });
  chmodSync(path.join(postReadModeDir, "src/main.ts"), 0o644);
  const origOpen = fsPromises.open;
  let postReadChmodded = false;
  fsPromises.open = async function patchedOpen(filePath, flags, ...rest) {
    const handle = await origOpen.call(this, filePath, flags, ...rest);
    if (!postReadChmodded && flags === "r" && String(filePath).endsWith("src/main.ts")) {
      const origHandleReadFile = handle.readFile.bind(handle);
      handle.readFile = async function patchedHandleRead(...args) {
        const bytes = await origHandleReadFile(...args);
        if (!postReadChmodded) {
          postReadChmodded = true;
          chmodSync(filePath, 0o600);
        }
        return bytes;
      };
    }
    return handle;
  };
  try {
    await assert.rejects(() => runInit({ dir: postReadModeDir, apply: true }), /concurrent permission change/i);
  } finally {
    fsPromises.open = origOpen;
  }
  assert.equal(statSync(path.join(postReadModeDir, "src/main.ts")).mode & 0o777, 0o600);

  // a5.2 + a5.3: absent file uses staged temp + fs.link + fs.unlink; concurrent replacement right after link
  // is NOT treated as init's own inode during rollback (so another writer's file is preserved)
  const linkRaceDir = makeTmpDir(t, "j3w1-a5-link-");
  writeFiles(linkRaceDir, {
    "package.json": JSON.stringify({ name: "a5-link", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
  });
  // Make AGENTS.md unwritable later by making a directory at AGENTS.md so step 3 fails and triggers rollback of step 2 (src/main.ts)
  const origLink = fsPromises.link;
  let linkCalledForMain = false;
  let replacedByOtherWriter = false;
  fsPromises.link = async function patchedLink(existingPath, newPath) {
    const out = await origLink.call(this, existingPath, newPath);
    if (String(newPath).endsWith("src/main.ts")) {
      linkCalledForMain = true;
      // Simulate another writer atomically replacing src/main.ts immediately after publish,
      // before runInit records or rolls back.
      const otherTmp = path.join(path.dirname(newPath), "other-writer.tmp");
      writeFileSync(otherTmp, 'import "@j3w1/ui/styles.css";\n// other writer\n', "utf8");
      const { renameSync } = await import("node:fs");
      renameSync(otherTmp, newPath);
      replacedByOtherWriter = true;
    }
    return out;
  };
  // Force failure on AGENTS.md write after src/main.ts is linked by chmodding root dir read-only when AGENTS.md is opened?
  // Simpler: create AGENTS.md concurrently right after src/main.ts links so AGENTS.md link fails with EEXIST!
  const origLink2 = fsPromises.link;
  fsPromises.link = async function patchedLink2(existingPath, newPath) {
    const out = await origLink2.call(this, existingPath, newPath);
    if (String(newPath).endsWith("src/main.ts")) {
      writeFileSync(path.join(linkRaceDir, "AGENTS.md"), "# Concurrent AGENTS\n", "utf8");
    }
    return out;
  };
  try {
    await assert.rejects(() => runInit({ dir: linkRaceDir, apply: true }), /Init failed while writing files/i);
  } finally {
    fsPromises.link = origLink;
  }
  assert.equal(linkCalledForMain, true, "absent target must be published via atomic fs.link after staging");
  assert.equal(replacedByOtherWriter, true);
  assert.equal(
    readFileSync(path.join(linkRaceDir, "src/main.ts"), "utf8"),
    'import "@j3w1/ui/styles.css";\n// other writer\n',
    "rollback must preserve concurrent writer replacement because inode was captured from staged fd before publish",
  );
  assert.equal(
    readFileSync(path.join(linkRaceDir, "AGENTS.md"), "utf8"),
    "# Concurrent AGENTS\n",
    "atomic fs.link must not clobber concurrently created AGENTS.md",
  );
});
