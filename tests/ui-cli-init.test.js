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

  // Explicit parent-directory traversal in index.html script src
  const travDir = makeTmpDir(t, "j3w1-trav-");
  writeFiles(travDir, {
    "package.json": JSON.stringify({ name: "trav", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="../escape.ts"></script></body></html>\n',
  });
  const trav = runCli(["init", "--dir", travDir, "--apply"]);
  assert.equal(trav.status, 2);
  assert.match(trav.stderr, /outside application root/i);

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

  // a1.11: conditional reference to @j3w1/ui/styles.css in Nuxt css array is rejected rather than duplicated
  const condDir = makeTmpDir(t, "j3w1-a2-cond-");
  writeFiles(condDir, {
    "package.json": JSON.stringify({ name: "a2-cd", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": 'export default defineNuxtConfig({ css: [process.env.X ? "@j3w1/ui/styles.css" : "~/assets/a.css"] });\n',
  });
  const condRes = runCli(["init", "--dir", condDir, "--apply", "--json"]);
  assert.equal(condRes.status, 2);
  assert.match(condRes.stderr, /conditional|dynamic/i);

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
  const origOpen1 = fsPromises.open;
  let injected1 = false;
  fsPromises.open = async function patchedOpen1(filePath, flags, ...rest) {
    const handle = await origOpen1.call(this, filePath, flags, ...rest);
    if (!injected1 && flags === "r" && String(filePath).endsWith("AGENTS.md")) {
      const origHandleRead = handle.readFile.bind(handle);
      handle.readFile = async function patchedHandleRead1(...args) {
        const out = await origHandleRead(...args);
        if (!injected1) {
          injected1 = true;
          writeFileSync(filePath, "# Edited concurrently after plan read\n", "utf8");
        }
        return out;
      };
    }
    return handle;
  };
  try {
    await assert.rejects(() => runInit({ dir: concDir1, apply: true }), /concurrent edit detected/i);
  } finally {
    fsPromises.open = origOpen1;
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
    "nuxt.config.ts": 'export default defineNuxtConfig({\n  n: 12 / 2,\n  css: [`custom-${(1), "other", "name"}`],\n});\n',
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
  const origOpenA4 = fsPromises.open;
  let a4Opens = 0;
  let chmodded = false;
  fsPromises.open = async function patchedOpenA4(filePath, flags, ...rest) {
    const handle = await origOpenA4.call(this, filePath, flags, ...rest);
    if (!chmodded && flags === "r" && String(filePath).endsWith("src/main.ts")) {
      a4Opens += 1;
      if (a4Opens >= 2) {
        chmodded = true;
        chmodSync(filePath, 0o600);
      }
    }
    return handle;
  };
  try {
    await assert.rejects(() => runInit({ dir: modeDir, apply: true }), /concurrent permission change/i);
  } finally {
    fsPromises.open = origOpenA4;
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
  let mainReadOpens = 0;
  let postReadChmodded = false;
  fsPromises.open = async function patchedOpen(filePath, flags, ...rest) {
    const handle = await origOpen.call(this, filePath, flags, ...rest);
    if (!postReadChmodded && flags === "r" && String(filePath).endsWith("src/main.ts")) {
      mainReadOpens += 1;
      if (mainReadOpens >= 2) {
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
    }
    return handle;
  };
  try {
    await assert.rejects(() => runInit({ dir: postReadModeDir, apply: true }), /concurrent permission change/i);
  } finally {
    fsPromises.open = origOpen;
  }
  assert.equal(statSync(path.join(postReadModeDir, "src/main.ts")).mode & 0o777, 0o600);

  // a5.2 + a5.3 + a1.15: publish-time fs.link EEXIST collision on AGENTS.md (injected AFTER preflight,
  // right before fs.link) triggers rollback of src/main.ts while preserving a concurrent replacement of src/main.ts
  const linkRaceDir = makeTmpDir(t, "j3w1-a5-link-");
  writeFiles(linkRaceDir, {
    "package.json": JSON.stringify({ name: "a5-link", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
  });
  const origLink = fsPromises.link;
  let linkCalledForMain = false;
  let linkAttemptedForAgents = false;
  let replacedByOtherWriter = false;
  let replacedIno = null;
  fsPromises.link = async function patchedLink(existingPath, newPath) {
    if (String(newPath).endsWith("AGENTS.md")) {
      linkAttemptedForAgents = true;
      // Inject file AFTER preflight and staging, immediately before fs.link(tmp, AGENTS.md) so fs.link itself hits EEXIST.
      writeFileSync(newPath, "# Concurrent AGENTS\n", "utf8");
      return origLink.call(this, existingPath, newPath);
    }
    const out = await origLink.call(this, existingPath, newPath);
    if (String(newPath).endsWith("src/main.ts")) {
      linkCalledForMain = true;
      // a2.13: replace src/main.ts with IDENTICAL bytes and mode but a DIFFERENT inode so only inode checks protect it.
      const exactBytes = readFileSync(newPath);
      const exactMode = statSync(newPath).mode & 0o777;
      const otherTmp = path.join(path.dirname(newPath), "other-writer.tmp");
      writeFileSync(otherTmp, exactBytes);
      chmodSync(otherTmp, exactMode);
      replacedIno = statSync(otherTmp).ino;
      const { renameSync } = await import("node:fs");
      renameSync(otherTmp, newPath);
      replacedByOtherWriter = true;
    }
    return out;
  };
  try {
    await assert.rejects(() => runInit({ dir: linkRaceDir, apply: true }), /EEXIST/i);
  } finally {
    fsPromises.link = origLink;
  }
  assert.equal(linkCalledForMain, true, "absent target must be published via atomic fs.link after staging");
  assert.equal(linkAttemptedForAgents, true, "AGENTS.md collision must happen at fs.link publish time");
  assert.equal(replacedByOtherWriter, true);
  assert.equal(
    statSync(path.join(linkRaceDir, "src/main.ts")).ino,
    replacedIno,
    "rollback must preserve concurrent replacement with identical bytes/mode because staged inode differs",
  );
  assert.equal(
    readFileSync(path.join(linkRaceDir, "AGENTS.md"), "utf8"),
    "# Concurrent AGENTS\n",
    "atomic fs.link must not clobber concurrently created AGENTS.md",
  );
});

test("j3w1-ui init regression tests for D3-02 a1.1-a1.13 (snapshots, inline module, HTML entities/template, Vite edges/queries/types, lexer block/++, Nuxt spread/computed/transitive, optionalDeps, non-UTF-8)", async (t) => {
  // a1.5: inline <script type="module"> in index.html is rejected instead of writing a dead src/main.ts
  const inlineDir = makeTmpDir(t, "j3w1-d302-inline-");
  writeFiles(inlineDir, {
    "package.json": JSON.stringify({ name: "inline", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module">console.log("inline");</script></body></html>\n',
  });
  const inlineRes = runCli(["init", "--dir", inlineDir, "--apply"]);
  assert.equal(inlineRes.status, 2);
  assert.match(inlineRes.stderr, /inline/i);
  assert.equal(existsSync(path.join(inlineDir, "src/main.ts")), false);

  // a1.5: Vite app with only package.json (no index.html and no src/main.*) scaffolds BOTH index.html and src/main.ts
  const pkgOnlyDir = makeTmpDir(t, "j3w1-d302-pkgonly-");
  writeFiles(pkgOnlyDir, {
    "package.json": JSON.stringify({ name: "pkgonly", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
  });
  const pkgOnlyRes = runCli(["init", "--dir", pkgOnlyDir, "--apply", "--json"]);
  assert.equal(pkgOnlyRes.status, 0, pkgOnlyRes.stderr);
  assert.equal(existsSync(path.join(pkgOnlyDir, "index.html")), true);
  assert.equal(existsSync(path.join(pkgOnlyDir, "src/main.ts")), true);

  // a1.6: HTML entities in script src and inert <template><script type="module"></template> skipped
  const htmlEntDir = makeTmpDir(t, "j3w1-d302-htmlent-");
  writeFiles(htmlEntDir, {
    "package.json": JSON.stringify({ name: "htmlent", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><template><script type="module" src="/src/inert.ts"></script></template><script type="module" src="&#47;src&#47;real.ts"></script></body></html>\n',
    "src/real.ts": 'console.log("real");\n',
  });
  const htmlEntRes = runCli(["init", "--dir", htmlEntDir, "--apply", "--json"]);
  assert.equal(htmlEntRes.status, 0, htmlEntRes.stderr);
  assert.equal(existsSync(path.join(htmlEntDir, "src/inert.ts")), false);
  assert.ok(readFileSync(path.join(htmlEntDir, "src/real.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a1.7: directory index (./startup -> startup/index.js/ts), root-relative (/src/reexport.ts), export from, and CSS @import
  const graphEdgesDir = makeTmpDir(t, "j3w1-d302-edges-");
  writeFiles(graphEdgesDir, {
    "package.json": JSON.stringify({ name: "edges", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'import "./startup";\n',
    "src/startup/index.ts": 'export * from "/src/reexport";\n',
    "src/reexport.ts": 'import "./global.css";\nexport const ready = true;\n',
    "src/global.css": '@import "@j3w1/ui/styles.css";\n',
  });
  const edgesRes = runCli(["init", "--dir", graphEdgesDir, "--apply", "--json"]);
  assert.equal(edgesRes.status, 0, edgesRes.stderr);
  assert.equal(readFileSync(path.join(graphEdgesDir, "src/main.ts"), "utf8"), 'import "./startup";\n');

  // a1.8: ?raw / ?inline CSS imports and TypeScript `import type` are NOT counted as active global CSS wiring
  const inactiveDir = makeTmpDir(t, "j3w1-d302-inactive-");
  writeFiles(inactiveDir, {
    "package.json": JSON.stringify({ name: "inactive", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'import type { Foo } from "./types";\nimport rawCss from "./theme.css?raw";\nimport inlineCss from "./theme.css?inline";\nconsole.log(rawCss, inlineCss);\n',
    "src/types.ts": 'import "@j3w1/ui/styles.css";\nexport type Foo = string;\n',
    "src/theme.css": '@import "@j3w1/ui/styles.css";\n',
  });
  const inactiveRes = runCli(["init", "--dir", inactiveDir, "--apply", "--json"]);
  assert.equal(inactiveRes.status, 0, inactiveRes.stderr);
  assert.ok(readFileSync(path.join(inactiveDir, "src/main.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a1.9: statement block `}` followed by regex `/foo(/;` and postfix `i++ / 2` division
  const lexDir = makeTmpDir(t, "j3w1-d302-lex-");
  writeFiles(lexDir, {
    "package.json": JSON.stringify({ name: "lex", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": '{ const x = 1; }\n/\\(/;\nconst y = i++ / 2;\nimport "@j3w1/ui/styles.css";\n',
  });
  const lexRes = runCli(["init", "--dir", lexDir, "--apply", "--json"]);
  assert.equal(lexRes.status, 0, lexRes.stderr);
  assert.equal(readFileSync(path.join(lexDir, "src/main.ts"), "utf8"), '{ const x = 1; }\n/\\(/;\nconst y = i++ / 2;\nimport "@j3w1/ui/styles.css";\n');

  // a1.10: Nuxt statically computed ["css"] updated; trailing object spread rejected
  const nuxtCompDir = makeTmpDir(t, "j3w1-d302-nuxtcomp-");
  writeFiles(nuxtCompDir, {
    "package.json": JSON.stringify({ name: "nuxtcomp", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": 'export default defineNuxtConfig({\n  ["css"]: ["~/assets/a.css"],\n});\n',
  });
  const nuxtCompRes = runCli(["init", "--dir", nuxtCompDir, "--apply", "--json"]);
  assert.equal(nuxtCompRes.status, 0, nuxtCompRes.stderr);
  assert.match(readFileSync(path.join(nuxtCompDir, "nuxt.config.ts"), "utf8"), /"@j3w1\/ui\/styles\.css"/);

  const nuxtSpreadDir = makeTmpDir(t, "j3w1-d302-nuxtspread-");
  writeFiles(nuxtSpreadDir, {
    "package.json": JSON.stringify({ name: "nuxtspread", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": 'export default defineNuxtConfig({\n  css: ["~/assets/a.css"],\n  ...extraConfig,\n});\n',
  });
  assert.equal(runCli(["init", "--dir", nuxtSpreadDir, "--apply"]).status, 2);

  // a2.10 + a2.11: Nuxt dynamic computed key [cssKey], getter `get css()`, and later conditional kit ref are all rejected
  const nuxtDynKeyDir = makeTmpDir(t, "j3w1-d302-nuxtdyn-");
  writeFiles(nuxtDynKeyDir, {
    "package.json": JSON.stringify({ name: "nuxtdyn", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": 'export default defineNuxtConfig({\n  css: ["~/assets/a.css"],\n  [cssKey]: [],\n});\n',
  });
  assert.equal(runCli(["init", "--dir", nuxtDynKeyDir, "--apply"]).status, 2);

  const nuxtGetterDir = makeTmpDir(t, "j3w1-d302-nuxtget-");
  writeFiles(nuxtGetterDir, {
    "package.json": JSON.stringify({ name: "nuxtget", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": 'export default defineNuxtConfig({\n  css: ["~/assets/a.css"],\n  get css() { return []; },\n});\n',
  });
  assert.equal(runCli(["init", "--dir", nuxtGetterDir, "--apply"]).status, 2);

  const nuxtLaterCondDir = makeTmpDir(t, "j3w1-d302-nuxtlater-");
  writeFiles(nuxtLaterCondDir, {
    "package.json": JSON.stringify({ name: "nuxtlater", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.ts": 'export default defineNuxtConfig({\n  css: ["@j3w1/ui/styles.css", cond ? "@j3w1/ui/styles.css" : "./x.css"],\n});\n',
  });
  assert.equal(runCli(["init", "--dir", nuxtLaterCondDir, "--apply"]).status, 2);

  // a1.12: optionalDependencies["@j3w1/ui"] is removed and pinned in dependencies
  const optDepDir = makeTmpDir(t, "j3w1-d302-optdep-");
  writeFiles(optDepDir, {
    "package.json": JSON.stringify({
      name: "optdep",
      private: true,
      devDependencies: { vite: "^8.0.0" },
      optionalDependencies: { "@j3w1/ui": "^4.0.0" },
    }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'import "@j3w1/ui/styles.css";\n',
  });
  const optDepRes = runCli(["init", "--dir", optDepDir, "--apply", "--json"]);
  assert.equal(optDepRes.status, 0, optDepRes.stderr);
  const optPkg = JSON.parse(readFileSync(path.join(optDepDir, "package.json"), "utf8"));
  assert.equal(optPkg.optionalDependencies, undefined);
  assert.equal(optPkg.dependencies["@j3w1/ui"], JSON.parse(readFileSync(metadataPath, "utf8")).package.version);

  // a1.13: invalid UTF-8 AGENTS.md is rejected before any writes
  const badUtf8Dir = makeTmpDir(t, "j3w1-d302-utf8-");
  writeFiles(badUtf8Dir, {
    "package.json": JSON.stringify({ name: "utf8", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'console.log("ok");\n',
  });
  const badBytes = Buffer.from([0x23, 0x20, 0xff, 0xfe, 0x0a]);
  writeFileSync(path.join(badUtf8Dir, "AGENTS.md"), badBytes);
  const badUtf8Res = runCli(["init", "--dir", badUtf8Dir, "--apply"]);
  assert.equal(badUtf8Res.status, 2);
  assert.match(badUtf8Res.stderr, /UTF-8/i);
  assert.deepEqual(readFileSync(path.join(badUtf8Dir, "AGENTS.md")), badBytes);

  // a1.3: concurrent edit to read-only index.html during apply triggers rollback
  const { promises: fsPromises } = await import("node:fs");
  const { runInit } = await import("../packages/ui/cli/init.mjs");
  const htmlRaceDir = makeTmpDir(t, "j3w1-d302-htmlrace-");
  writeFiles(htmlRaceDir, {
    "package.json": JSON.stringify({ name: "htmlrace", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'console.log("orig");\n',
  });
  const origRename = fsPromises.rename;
  let mutatedHtml = false;
  fsPromises.rename = async function patchedRename(srcPath, destPath) {
    const out = await origRename.call(this, srcPath, destPath);
    if (!mutatedHtml && String(destPath).endsWith("src/main.ts")) {
      mutatedHtml = true;
      writeFileSync(
        path.join(htmlRaceDir, "index.html"),
        '<!doctype html><html><body><script type="module" src="/src/other.ts"></script></body></html>\n',
        "utf8",
      );
    }
    return out;
  };
  try {
    await assert.rejects(() => runInit({ dir: htmlRaceDir, apply: true }), /concurrent edit detected/i);
  } finally {
    fsPromises.rename = origRename;
  }
  assert.equal(readFileSync(path.join(htmlRaceDir, "src/main.ts"), "utf8"), 'console.log("orig");\n');
});

test("j3w1-ui init regression tests for D3-02 a2.1-a2.11 (BOM, &#X2f;, <iframe/>, ASI export, function expr /, print @import, nuxt.config.ts race, replaced dir)", async (t) => {
  // a2.4: UTF-8 BOM in AGENTS.md is preserved byte-for-byte on apply
  const bomDir = makeTmpDir(t, "j3w1-d302-bom-");
  writeFiles(bomDir, {
    "package.json": JSON.stringify({ name: "bom", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'import "@j3w1/ui/styles.css";\n',
  });
  writeFileSync(path.join(bomDir, "AGENTS.md"), Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from("# Owner BOM\n", "utf8")]));
  const bomRes = runCli(["init", "--dir", bomDir, "--apply", "--json"]);
  assert.equal(bomRes.status, 0, bomRes.stderr);
  const bomOut = readFileSync(path.join(bomDir, "AGENTS.md"));
  assert.deepEqual(bomOut.subarray(0, 3), Buffer.from([0xef, 0xbb, 0xbf]), "UTF-8 BOM must be preserved");
  assert.match(bomOut.toString("utf8"), /<!-- ui-rules:start -->/);

  // a2.6: uppercase &#X2f; entity in script src AND <iframe/> stays open until </iframe>
  const htmlA2Dir = makeTmpDir(t, "j3w1-d302-htmla2-");
  writeFiles(htmlA2Dir, {
    "package.json": JSON.stringify({ name: "htmla2", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><iframe/><script type="module" src="/src/fake.ts"></script></iframe><script type="module" src="&#X2f;src&#X2f;real.ts"></script></body></html>\n',
    "src/real.ts": 'console.log("real");\n',
  });
  const htmlA2Res = runCli(["init", "--dir", htmlA2Dir, "--apply", "--json"]);
  assert.equal(htmlA2Res.status, 0, htmlA2Res.stderr);
  assert.equal(existsSync(path.join(htmlA2Dir, "src/fake.ts")), false);
  assert.ok(readFileSync(path.join(htmlA2Dir, "src/real.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a2.7 + a2.9: semicolon-free `export const` followed by `import`, and `const x = function() {} / 2;` before same-line import
  const jsA2Dir = makeTmpDir(t, "j3w1-d302-jsa2-");
  writeFiles(jsA2Dir, {
    "package.json": JSON.stringify({ name: "jsa2", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'export const n = function() {} / 2\nimport "@j3w1/ui/styles.css";\n',
  });
  const jsA2Res = runCli(["init", "--dir", jsA2Dir, "--apply", "--json"]);
  assert.equal(jsA2Res.status, 0, jsA2Res.stderr);
  assert.equal(readFileSync(path.join(jsA2Dir, "src/main.ts"), "utf8"), 'export const n = function() {} / 2\nimport "@j3w1/ui/styles.css";\n');

  // a2.11: `@import "@j3w1/ui/styles.css" print;` is NOT global CSS wiring
  const printDir = makeTmpDir(t, "j3w1-d302-print-");
  writeFiles(printDir, {
    "package.json": JSON.stringify({ name: "print", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'import "./print.css";\n',
    "src/print.css": '@import "@j3w1/ui/styles.css" print;\n',
  });
  const printRes = runCli(["init", "--dir", printDir, "--apply", "--json"]);
  assert.equal(printRes.status, 0, printRes.stderr);
  assert.ok(readFileSync(path.join(printDir, "src/main.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a2.2: replaced created directory (different inode) is NOT removed on rollback
  const { promises: fsPromises } = await import("node:fs");
  const { runInit } = await import("../packages/ui/cli/init.mjs");
  const dirRaceRoot = makeTmpDir(t, "j3w1-d302-dirrace-");
  writeFiles(dirRaceRoot, {
    "package.json": JSON.stringify({ name: "dirrace", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
  });
  const origLink = fsPromises.link;
  let origDirIno = null;
  let replacedDirIno = null;
  fsPromises.link = async function patchedLinkDir(existingPath, newPath) {
    if (String(newPath).endsWith("AGENTS.md")) {
      // Rename init's created src/ aside so its inode stays alive (cannot be reused), then create a brand new empty src/.
      const srcDir = path.join(dirRaceRoot, "src");
      const srcAside = path.join(dirRaceRoot, "src-aside");
      origDirIno = statSync(srcDir).ino;
      const { renameSync } = await import("node:fs");
      renameSync(srcDir, srcAside);
      mkdirSync(srcDir);
      replacedDirIno = statSync(srcDir).ino;
      writeFileSync(newPath, "# Concurrent AGENTS\n", "utf8");
      return origLink.call(this, existingPath, newPath);
    }
    return origLink.call(this, existingPath, newPath);
  };
  try {
    await assert.rejects(() => runInit({ dir: dirRaceRoot, apply: true }), /EEXIST/i);
  } finally {
    fsPromises.link = origLink;
  }
  assert.notEqual(replacedDirIno, origDirIno, "replacement directory must have a distinct inode");
  assert.equal(existsSync(path.join(dirRaceRoot, "src")), true, "rollback must not remove a replaced directory");
  assert.equal(statSync(path.join(dirRaceRoot, "src")).ino, replacedDirIno);

  // a2.3: creating higher-priority nuxt.config.ts during apply targeting nuxt.config.js is detected and rolled back
  const nuxtProbeDir = makeTmpDir(t, "j3w1-d302-nuxtprobe-");
  writeFiles(nuxtProbeDir, {
    "package.json": JSON.stringify({ name: "nuxtprobe", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
    "nuxt.config.js": "export default defineNuxtConfig({});\n",
  });
  const origRename = fsPromises.rename;
  let createdTs = false;
  fsPromises.rename = async function patchedRenameNuxt(srcPath, destPath) {
    const out = await origRename.call(this, srcPath, destPath);
    if (!createdTs && String(destPath).endsWith("nuxt.config.js")) {
      createdTs = true;
      writeFileSync(path.join(nuxtProbeDir, "nuxt.config.ts"), "export default defineNuxtConfig({});\n", "utf8");
    }
    return out;
  };
  try {
    await assert.rejects(() => runInit({ dir: nuxtProbeDir, apply: true }), /concurrent file creation/i);
  } finally {
    fsPromises.rename = origRename;
  }
  assert.equal(readFileSync(path.join(nuxtProbeDir, "nuxt.config.js"), "utf8"), "export default defineNuxtConfig({});\n");
});

test("j3w1-ui init regression tests for D3-02 a3.4-a3.9 (package.json BOM, <svg><script/></svg>, ASI export {}, async function expr /, binary .png import, async/* Nuxt css methods)", (t) => {
  // a3.4: package.json with UTF-8 BOM parses and preserves BOM
  const pkgBomDir = makeTmpDir(t, "j3w1-d302-pkgbom-");
  writeFiles(pkgBomDir, {
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'import "@j3w1/ui/styles.css";\n',
  });
  writeFileSync(
    path.join(pkgBomDir, "package.json"),
    Buffer.concat([
      Buffer.from([0xef, 0xbb, 0xbf]),
      Buffer.from(JSON.stringify({ name: "pkgbom", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n", "utf8"),
    ]),
  );
  const pkgBomRes = runCli(["init", "--dir", pkgBomDir, "--apply", "--json"]);
  assert.equal(pkgBomRes.status, 0, pkgBomRes.stderr);
  assert.deepEqual(readFileSync(path.join(pkgBomDir, "package.json")).subarray(0, 3), Buffer.from([0xef, 0xbb, 0xbf]));

  // a3.5: inline <svg><script/></svg> is self-closing in foreign content and does NOT swallow the real module script
  const svgDir = makeTmpDir(t, "j3w1-d302-svg-");
  writeFiles(svgDir, {
    "package.json": JSON.stringify({ name: "svg", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><svg><script/></svg><script type="module" src="/src/real.ts"></script></body></html>\n',
    "src/real.ts": 'console.log("real");\n',
  });
  const svgRes = runCli(["init", "--dir", svgDir, "--apply", "--json"]);
  assert.equal(svgRes.status, 0, svgRes.stderr);
  assert.ok(readFileSync(path.join(svgDir, "src/real.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a3.6 + a4.8: ASI-separated `export { ready }` followed directly by side-effect stylesheet import and `from` import (no semicolons)
  const asiExportDir = makeTmpDir(t, "j3w1-d302-asiexp-");
  writeFiles(asiExportDir, {
    "package.json": JSON.stringify({ name: "asiexp", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/other.ts": "export const x = 1\n",
    "src/main.ts": [
      "const ready = true",
      "export { ready }",
      'import "@j3w1/ui/styles.css"',
      'import { x } from "./other"',
      "console.log(x)",
      "",
    ].join("\n"),
  });
  const asiExportRes = runCli(["init", "--dir", asiExportDir, "--apply", "--json"]);
  assert.equal(asiExportRes.status, 0, asiExportRes.stderr);
  assert.equal(readFileSync(path.join(asiExportDir, "src/main.ts"), "utf8").match(/@j3w1\/ui\/styles\.css/g)?.length, 1);

  // a3.7 + a4.5 + a5.4: ASI-separated `async function start() {}` followed by regex `/\(/;` AND `async function() {} / 2`
  // followed by an existing stylesheet import MUST preserve src/main.ts unchanged (no duplicate import)
  const asyncLexDir = makeTmpDir(t, "j3w1-d302-asynclex-");
  const asyncMainSrc = [
    "const setup = {}",
    "async function start() {}",
    "/\\(/;",
    'const n = async function() {} / 2; import "@j3w1/ui/styles.css";',
    "console.log(setup, start, n);",
    "",
  ].join("\n");
  writeFiles(asyncLexDir, {
    "package.json": JSON.stringify({ name: "asynclex", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": asyncMainSrc,
  });
  const asyncLexRes = runCli(["init", "--dir", asyncLexDir, "--apply", "--json"]);
  assert.equal(asyncLexRes.status, 0, asyncLexRes.stderr);
  assert.equal(readFileSync(path.join(asyncLexDir, "src/main.ts"), "utf8"), asyncMainSrc);

  // a3.8 + a4.6 + a5.3: binary `./hero.png` AND symlinked `./hero-link.png` win over sibling `.png.ts` and are NOT scanned
  const assetDir = makeTmpDir(t, "j3w1-d302-asset-");
  writeFiles(assetDir, {
    "package.json": JSON.stringify({ name: "asset", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/hero.png.ts": 'import "@j3w1/ui/styles.css";\n',
    "src/hero-link.png.ts": 'import "@j3w1/ui/styles.css";\n',
    "src/main.ts": 'import hero from "./hero.png";\nimport heroLink from "./hero-link.png";\nconsole.log(hero, heroLink);\n',
  });
  writeFileSync(path.join(assetDir, "src/hero.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0xfe]));
  symlinkSync(path.join(assetDir, "src/hero.png"), path.join(assetDir, "src/hero-link.png"));
  const assetRes = runCli(["init", "--dir", assetDir, "--apply", "--json"]);
  assert.equal(assetRes.status, 0, assetRes.stderr);
  assert.ok(readFileSync(path.join(assetDir, "src/main.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a4.4 + a5.2: MathML <annotation-xml encoding="application/xml"> stays foreign (skipped),
  // while SVG <foreignObject><desc></desc><script type="module" src="/src/fo.ts"></script></foreignObject> finds /src/fo.ts
  const foDir = makeTmpDir(t, "j3w1-d302-fo-");
  writeFiles(foDir, {
    "package.json": JSON.stringify({ name: "fo", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": [
      "<!doctype html><html><body>",
      '<math><annotation-xml encoding="application/xml"><script type="module" src="/src/fake.ts"/></annotation-xml></math>',
      '<svg><foreignObject><desc></desc><script type="module" src="/src/fo.ts"></script></foreignObject></svg>',
      "</body></html>",
      "",
    ].join("\n"),
    "src/fo.ts": 'console.log("fo");\n',
  });
  const foRes = runCli(["init", "--dir", foDir, "--apply", "--json"]);
  assert.equal(foRes.status, 0, foRes.stderr);
  assert.equal(existsSync(path.join(foDir, "src/fake.ts")), false);
  assert.ok(readFileSync(path.join(foDir, "src/fo.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a3.9 + a4.7: Nuxt `async css() {}`, `*css() {}`, `async css<T>() {}`, and `*css<T>() {}` overrides are rejected
  for (const snippet of [
    "async css() { return []; }",
    '*css() { yield "x"; }',
    "async css<T>() { return []; }",
    '*css<T>() { yield "x"; }',
  ]) {
    const nuxtMethDir = makeTmpDir(t, "j3w1-d302-nuxtmeth-");
    writeFiles(nuxtMethDir, {
      "package.json": JSON.stringify({ name: "nuxtmeth", private: true, devDependencies: { nuxt: "^3.16.0" } }, null, 2) + "\n",
      "nuxt.config.ts": `export default defineNuxtConfig({\n  css: [],\n  ${snippet},\n});\n`,
    });
    assert.equal(runCli(["init", "--dir", nuxtMethDir, "--apply"]).status, 2, `expected rejection for ${snippet}`);
  }
});

test("j3w1-ui init regression tests for D3-02 a6.1-a6.4 (untrimmed encoding, MathML->SVG foreignObject, nested SVG+HTML title RCDATA, dir symlink fallback)", (t) => {
  // a6.1 + a6.2 + a6.3: untrimmed `encoding=" text/html "` is NOT an HTML integration point;
  // nested HTML <title> inside SVG <title> is RCDATA; MathML <mtext><svg><foreignObject> finds the real module script
  const nsDir = makeTmpDir(t, "j3w1-d302-a6ns-");
  writeFiles(nsDir, {
    "package.json": JSON.stringify({ name: "a6ns", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": [
      "<!doctype html><html><body>",
      '<math><annotation-xml encoding=" text/html "><script type="module" src="/src/fake1.ts"/></annotation-xml></math>',
      '<svg><title><title><script type="module" src="/src/fake2.ts"></script></title></title></svg>',
      '<math><mtext><svg><foreignObject><script type="module" src="/src/real.ts"></script></foreignObject></svg></mtext></math>',
      "</body></html>",
      "",
    ].join("\n"),
    "src/real.ts": 'console.log("real");\n',
  });
  const nsRes = runCli(["init", "--dir", nsDir, "--apply", "--json"]);
  assert.equal(nsRes.status, 0, nsRes.stderr);
  assert.equal(existsSync(path.join(nsDir, "src/fake1.ts")), false);
  assert.equal(existsSync(path.join(nsDir, "src/fake2.ts")), false);
  assert.ok(readFileSync(path.join(nsDir, "src/real.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a6.4: symlink to a directory (`./widget` -> dir) falls through to `./widget.ts`
  const dirSymDir = makeTmpDir(t, "j3w1-d302-a6sym-");
  writeFiles(dirSymDir, {
    "package.json": JSON.stringify({ name: "a6sym", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'import "./widget";\n',
    "src/widget.ts": 'import "@j3w1/ui/styles.css";\n',
    "src/widget-dir/placeholder.txt": "ok\n",
  });
  symlinkSync(path.join(dirSymDir, "src/widget-dir"), path.join(dirSymDir, "src/widget"));
  const dirSymRes = runCli(["init", "--dir", dirSymDir, "--apply", "--json"]);
  assert.equal(dirSymRes.status, 0, dirSymRes.stderr);
  assert.equal(readFileSync(path.join(dirSymDir, "src/main.ts"), "utf8"), 'import "./widget";\n');
});

test("j3w1-ui init regression tests for D3-02 a7.1-a7.4 (foreign CDATA, mrow parent, nested annotation-xml encoding, unclosed mtext before /math, slash-closed RCDATA title)", (t) => {
  // a7.1 + a7.3: foreign CDATA and <annotation-xml><mrow><svg> are skipped, and unclosed <mtext> unwinds at </math>
  const cdataDir = makeTmpDir(t, "j3w1-d302-a7cdata-");
  writeFiles(cdataDir, {
    "package.json": JSON.stringify({ name: "a7cdata", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": [
      "<!doctype html><html><body>",
      '<math><annotation-xml encoding="application/xml"><![CDATA[<svg><foreignObject><script type="module" src="/src/fake1.ts"></script></foreignObject></svg>]]></annotation-xml></math>',
      '<math><annotation-xml encoding="application/xml"><mrow><svg><foreignObject><script type="module" src="/src/fake2.ts"></script></foreignObject></svg></mrow></annotation-xml></math>',
      '<math><mtext>label</math><script type="module" src="/src/real1.ts"></script>',
      "</body></html>",
      "",
    ].join("\n"),
    "src/real1.ts": 'console.log("real1");\n',
  });
  const cdataRes = runCli(["init", "--dir", cdataDir, "--apply", "--json"]);
  assert.equal(cdataRes.status, 0, cdataRes.stderr);
  assert.equal(existsSync(path.join(cdataDir, "src/fake1.ts")), false);
  assert.equal(existsSync(path.join(cdataDir, "src/fake2.ts")), false);
  assert.ok(readFileSync(path.join(cdataDir, "src/real1.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a7.2: nested <annotation-xml encoding="text/html"> inside <annotation-xml encoding="application/xml"> finds HTML module
  const nestedAnnDir = makeTmpDir(t, "j3w1-d302-a7ann-");
  writeFiles(nestedAnnDir, {
    "package.json": JSON.stringify({ name: "a7ann", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><math><annotation-xml encoding="application/xml"><annotation-xml encoding="text/html"><script type="module" src="/src/nested.ts"></script></annotation-xml></annotation-xml></math></body></html>\n',
    "src/nested.ts": 'console.log("nested");\n',
  });
  const nestedAnnRes = runCli(["init", "--dir", nestedAnnDir, "--apply", "--json"]);
  assert.equal(nestedAnnRes.status, 0, nestedAnnRes.stderr);
  assert.ok(readFileSync(path.join(nestedAnnDir, "src/nested.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a7.4: slash-closed RCDATA </title/> inside SVG <title> closes inner <title> and finds following module script
  const titleSlashDir = makeTmpDir(t, "j3w1-d302-a7title-");
  writeFiles(titleSlashDir, {
    "package.json": JSON.stringify({ name: "a7title", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><svg><title><title>label</title/><script type="module" src="/src/after-title.ts"></script></title></svg></body></html>\n',
    "src/after-title.ts": 'console.log("after-title");\n',
  });
  const titleSlashRes = runCli(["init", "--dir", titleSlashDir, "--apply", "--json"]);
  assert.equal(titleSlashRes.status, 0, titleSlashRes.stderr);
  assert.ok(readFileSync(path.join(titleSlashDir, "src/after-title.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));
});

test("j3w1-ui init regression tests for D3-02 a8.1-a8.3 (foreignObject CDATA, mtext->span->svg->foreignObject, quoted > in RCDATA end tag)", (t) => {
  // a8.1 + a8.3: CDATA inside SVG <foreignObject> is skipped; quoted `>` in `</title x="> ...">` is consumed
  const foCdataDir = makeTmpDir(t, "j3w1-d302-a8fo-");
  writeFiles(foCdataDir, {
    "package.json": JSON.stringify({ name: "a8fo", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": [
      "<!doctype html><html><body>",
      "<svg><foreignObject><![CDATA[<script type='module' src='/src/fake1.ts'></script>]]></foreignObject></svg>",
      `<svg><title><title>label</title x="> <script type='module' src='/src/fake2.ts'></script>"><script type="module" src="/src/real.ts"></script></title></svg>`,
      "</body></html>",
      "",
    ].join("\n"),
    "src/real.ts": 'console.log("real");\n',
  });
  const foCdataRes = runCli(["init", "--dir", foCdataDir, "--apply", "--json"]);
  assert.equal(foCdataRes.status, 0, foCdataRes.stderr);
  assert.equal(existsSync(path.join(foCdataDir, "src/fake1.ts")), false);
  assert.equal(existsSync(path.join(foCdataDir, "src/fake2.ts")), false);
  assert.ok(readFileSync(path.join(foCdataDir, "src/real.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a8.2: `<math><mtext><span><svg><foreignObject><script type="module" src="/src/main.ts">` finds main.ts
  const mtextSpanDir = makeTmpDir(t, "j3w1-d302-a8mtext-");
  writeFiles(mtextSpanDir, {
    "package.json": JSON.stringify({ name: "a8mtext", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": "<!doctype html><html><body><math><mtext><span><svg><foreignObject><script type='module' src='/src/main.ts'></script></foreignObject></svg></span></mtext></math></body></html>\n",
    "src/main.ts": 'console.log("main");\n',
  });
  const mtextSpanRes = runCli(["init", "--dir", mtextSpanDir, "--apply", "--json"]);
  assert.equal(mtextSpanRes.status, 0, mtextSpanRes.stderr);
  assert.ok(readFileSync(path.join(mtextSpanDir, "src/main.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));
});

test("j3w1-ui init regression tests for D3-02 a9.1-a9.4 (HTML div boundary for CDATA/foreign close, mtext->span->mglyph, mtext noembed/xmp, unquoted apostrophe in closing tag)", (t) => {
  // a9.1: `<svg><foreignObject><div><![CDATA[x><script ...>]]>` ends bogus comment at `x>` and finds first module
  const divCdataDir = makeTmpDir(t, "j3w1-d302-a9cdata-");
  writeFiles(divCdataDir, {
    "package.json": JSON.stringify({ name: "a9cdata", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><svg><foreignObject><div><![CDATA[x><script type="module" src="/src/first.ts"></script>]]></div></foreignObject></svg><script type="module" src="/src/second.ts"></script></body></html>\n',
    "src/first.ts": 'console.log("first");\n',
    "src/second.ts": 'console.log("second");\n',
  });
  const divCdataRes = runCli(["init", "--dir", divCdataDir, "--apply", "--json"]);
  assert.equal(divCdataRes.status, 0, divCdataRes.stderr);
  assert.ok(readFileSync(path.join(divCdataDir, "src/first.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));
  assert.equal(readFileSync(path.join(divCdataDir, "src/second.ts"), "utf8"), 'console.log("second");\n');

  // a9.1b: `<svg><foreignObject><div><math><mrow></foreignObject>` must not pop foreignObject across HTML div
  const divMathDir = makeTmpDir(t, "j3w1-d302-a9divmath-");
  writeFiles(divMathDir, {
    "package.json": JSON.stringify({ name: "a9divmath", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><svg><foreignObject><div><math><mrow></foreignObject><script type="module" src="/src/fake.ts"></script></mrow></math></div></foreignObject></svg><script type="module" src="/src/real.ts"></script></body></html>\n',
    "src/real.ts": 'console.log("real");\n',
  });
  const divMathRes = runCli(["init", "--dir", divMathDir, "--apply", "--json"]);
  assert.equal(divMathRes.status, 0, divMathRes.stderr);
  assert.equal(existsSync(path.join(divMathDir, "src/fake.ts")), false);
  assert.ok(readFileSync(path.join(divMathDir, "src/real.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a9.2: `<math><mtext><span><mglyph><script ...>` AND `<math><mtext><mtext></mtext><script ...>`
  const mglyphDir = makeTmpDir(t, "j3w1-d302-a9mglyph-");
  writeFiles(mglyphDir, {
    "package.json": JSON.stringify({ name: "a9mglyph", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><math><mtext><span><mglyph><script type="module" src="/src/mg.ts"></script></mglyph></span></mtext></math></body></html>\n',
    "src/mg.ts": 'console.log("mg");\n',
  });
  const mglyphRes = runCli(["init", "--dir", mglyphDir, "--apply", "--json"]);
  assert.equal(mglyphRes.status, 0, mglyphRes.stderr);
  assert.ok(readFileSync(path.join(mglyphDir, "src/mg.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  const nestedMtextDir = makeTmpDir(t, "j3w1-d302-a9mtext-");
  writeFiles(nestedMtextDir, {
    "package.json": JSON.stringify({ name: "a9mtext", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><math><mtext><mtext></mtext><script type="module" src="/src/in-mtext.ts"></script></mtext></math></body></html>\n',
    "src/in-mtext.ts": 'console.log("in-mtext");\n',
  });
  const nestedMtextRes = runCli(["init", "--dir", nestedMtextDir, "--apply", "--json"]);
  assert.equal(nestedMtextRes.status, 0, nestedMtextRes.stderr);
  assert.ok(readFileSync(path.join(nestedMtextDir, "src/in-mtext.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a9.3 + a9.4: `<noembed>`/`<xmp>` raw text skipped inside `<math><mtext>`, and `</textarea data-x=foo'bar>` closes at `>`
  const rawDir = makeTmpDir(t, "j3w1-d302-a9raw-");
  writeFiles(rawDir, {
    "package.json": JSON.stringify({ name: "a9raw", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": [
      "<!doctype html><html><body>",
      '<math><mtext><noembed><script type="module" src="/src/fake1.ts"></script></noembed><xmp><script type="module" src="/src/fake2.ts"></script></xmp></mtext></math>',
      "<textarea>text</textarea data-x=foo'bar>",
      '<script type="module" src="/src/real.ts"></script>',
      "</body></html>",
      "",
    ].join("\n"),
    "src/real.ts": 'console.log("real");\n',
  });
  const rawRes = runCli(["init", "--dir", rawDir, "--apply", "--json"]);
  assert.equal(rawRes.status, 0, rawRes.stderr);
  assert.equal(existsSync(path.join(rawDir, "src/fake1.ts")), false);
  assert.equal(existsSync(path.join(rawDir, "src/fake2.ts")), false);
  assert.ok(readFileSync(path.join(rawDir, "src/real.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));
});

test("j3w1-ui init regression tests for D3-02 a10.1-a10.4 (template unwind, implicit p close by hr/xmp, void image, unquoted apostrophe attrs)", (t) => {
  // a10.1: `</template>` unwinds `<p>` inside `<svg><foreignObject><template><p>Label</template>` so CDATA is skipped
  const tplDir = makeTmpDir(t, "j3w1-d302-a10tpl-");
  writeFiles(tplDir, {
    "package.json": JSON.stringify({ name: "a10tpl", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><svg><foreignObject><template><p>Label</template><![CDATA[x><script type="module" src="/src/wrong.ts"></script>]]></foreignObject></svg><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'console.log("main");\n',
  });
  const tplRes = runCli(["init", "--dir", tplDir, "--apply", "--json"]);
  assert.equal(tplRes.status, 0, tplRes.stderr);
  assert.equal(existsSync(path.join(tplDir, "src/wrong.ts")), false);
  assert.ok(readFileSync(path.join(tplDir, "src/main.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a10.2: `<hr>` and `<xmp>` implicitly close `<p>` inside `<math><mtext>`, restoring mathText for `<mglyph>`
  const pCloseDir = makeTmpDir(t, "j3w1-d302-a10pclose-");
  writeFiles(pCloseDir, {
    "package.json": JSON.stringify({ name: "a10pclose", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": [
      "<!doctype html><html><body>",
      '<math><mtext><p>Label<hr><mglyph><script type="module" src="/src/wrong1.ts"></script></mglyph></mtext></math>',
      '<math><mtext><p>Label<xmp>raw</xmp><mglyph><script type="module" src="/src/wrong2.ts"></script></mglyph></mtext></math>',
      '<script type="module" src="/src/main.ts"></script>',
      "</body></html>",
      "",
    ].join("\n"),
    "src/main.ts": 'console.log("main");\n',
  });
  const pCloseRes = runCli(["init", "--dir", pCloseDir, "--apply", "--json"]);
  assert.equal(pCloseRes.status, 0, pCloseRes.stderr);
  assert.equal(existsSync(path.join(pCloseDir, "src/wrong1.ts")), false);
  assert.equal(existsSync(path.join(pCloseDir, "src/wrong2.ts")), false);
  assert.ok(readFileSync(path.join(pCloseDir, "src/main.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a10.3: HTML `<image>` is void (reprocessed as `<img>`), so `<math><mtext><image><mglyph>` stays in mathText
  const imgDir = makeTmpDir(t, "j3w1-d302-a10img-");
  writeFiles(imgDir, {
    "package.json": JSON.stringify({ name: "a10img", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": '<!doctype html><html><body><math><mtext><image src="icon.png"><mglyph><script type="module" src="/src/wrong.ts"></script></mglyph></mtext></math><script type="module" src="/src/main.ts"></script></body></html>\n',
    "src/main.ts": 'console.log("main");\n',
  });
  const imgRes = runCli(["init", "--dir", imgDir, "--apply", "--json"]);
  assert.equal(imgRes.status, 0, imgRes.stderr);
  assert.equal(existsSync(path.join(imgDir, "src/wrong.ts")), false);
  assert.ok(readFileSync(path.join(imgDir, "src/main.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  // a10.4: unquoted attribute values preserve apostrophes (`type=module'oops` is not module; `src=/src/wrong.ts'actual.ts` is not truncated)
  const attrDir = makeTmpDir(t, "j3w1-d302-a10attr-");
  writeFiles(attrDir, {
    "package.json": JSON.stringify({ name: "a10attr", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": [
      "<!doctype html><html><body>",
      "<script type=module'oops src=/src/wrong.ts></script>",
      '<script type="module" src="/src/main.ts"></script>',
      "</body></html>",
      "",
    ].join("\n"),
    "src/main.ts": 'console.log("main");\n',
  });
  const attrRes = runCli(["init", "--dir", attrDir, "--apply", "--json"]);
  assert.equal(attrRes.status, 0, attrRes.stderr);
  assert.equal(existsSync(path.join(attrDir, "src/wrong.ts")), false);
  assert.ok(readFileSync(path.join(attrDir, "src/main.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));

  const srcAttrDir = makeTmpDir(t, "j3w1-d302-a10srcattr-");
  writeFiles(srcAttrDir, {
    "package.json": JSON.stringify({ name: "a10srcattr", private: true, devDependencies: { vite: "^8.0.0" } }, null, 2) + "\n",
    "index.html": "<!doctype html><html><body><script type=module src=/src/wrong.ts'actual.ts></script></body></html>\n",
    "src/wrong.ts": 'console.log("wrong");\n',
    "src/wrong.ts'actual.ts": 'console.log("actual");\n',
  });
  const srcAttrRes = runCli(["init", "--dir", srcAttrDir, "--apply", "--json"]);
  assert.equal(srcAttrRes.status, 0, srcAttrRes.stderr);
  assert.equal(readFileSync(path.join(srcAttrDir, "src/wrong.ts"), "utf8"), 'console.log("wrong");\n');
  assert.ok(readFileSync(path.join(srcAttrDir, "src/wrong.ts'actual.ts"), "utf8").startsWith('import "@j3w1/ui/styles.css";\n'));
});
