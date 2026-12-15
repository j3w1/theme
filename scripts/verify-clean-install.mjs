#!/usr/bin/env node
/* Clean-install proof for @j3w1/ui:
   1. Inspects the packed tarball (no workspace:* specifiers, zero runtime deps,
      optional shiki peer, core gzip JS <= 60 KB, Shiki absent from core).
   2. Creates a fresh Vite + Vue 3.5 + TypeScript app in os.tmpdir() outside
      the workspace and installs the packed tarball.
   3. Runs vue-tsc --noEmit, vite build (verifying @j3w1/ui/styles.css bundles),
      and mounts a real component (J3Provider + J3Button) plus checks optional
      @j3w1/ui/code fallback without Shiki installed. */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pnpmCmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const CORE_GZIP_BUDGET_BYTES = 60 * 1024;

function resolveTarball(argv) {
  const idx = argv.indexOf("--tarball");
  if (idx >= 0) {
    const provided = argv[idx + 1];
    if (!provided) throw new Error("--tarball requires a path");
    return path.resolve(provided);
  }
  const releaseFile = path.join(repoRoot, ".cache/packages/release.json");
  if (!existsSync(releaseFile)) {
    throw new Error("No packed tarball found at .cache/packages/release.json; run pnpm run ui:pack first or pass --tarball <path>");
  }
  const release = JSON.parse(readFileSync(releaseFile, "utf8"));
  const tarball = path.join(repoRoot, ".cache/packages", release.file);
  if (!existsSync(tarball)) throw new Error(`Tarball listed in release.json is missing: ${tarball}`);
  return tarball;
}

function readTarEntry(tarball, entry) {
  return execFileSync("tar", ["-xOf", tarball, entry], { maxBuffer: 16 * 1024 * 1024 });
}

function verifyTarballContract(tarball) {
  const pkgRaw = readTarEntry(tarball, "package/package.json").toString("utf8");
  assert.doesNotMatch(pkgRaw, /workspace:/, "packed package.json must not contain workspace:* specifiers");
  const pkg = JSON.parse(pkgRaw);
  assert.equal(pkg.name, "@j3w1/ui");
  assert.deepEqual(pkg.dependencies ?? {}, {}, "core @j3w1/ui must keep zero runtime dependencies");
  assert.ok(pkg.peerDependencies?.vue, "vue peerDependency must be declared");
  assert.equal(pkg.peerDependenciesMeta?.shiki?.optional, true, "shiki must be an optional peer dependency");

  const coreJs = readTarEntry(tarball, "package/dist/index.js");
  const gzipped = gzipSync(coreJs, { level: 9 });
  assert.ok(
    gzipped.length <= CORE_GZIP_BUDGET_BYTES,
    `core dist/index.js gzipped size ${gzipped.length} exceeds ${CORE_GZIP_BUDGET_BYTES} bytes`,
  );
  assert.doesNotMatch(coreJs.toString("utf8"), /shiki/i, "core dist/index.js must not reference shiki");
  console.log(`Tarball contract OK: ${path.basename(tarball)} (core JS ${gzipped.length} B gzip, budget ${CORE_GZIP_BUDGET_BYTES} B)`);
}

function writeApp(dir, tarball) {
  const put = (rel, content) => {
    const full = path.join(dir, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  };

  put(
    "package.json",
    JSON.stringify(
      {
        name: "j3w1-clean-install-proof",
        private: true,
        type: "module",
        scripts: {
          build: "vite build",
          typecheck: "vue-tsc --noEmit",
        },
        dependencies: {
          "@j3w1/ui": `file:${tarball}`,
          vue: "3.5.47",
          "@vue/server-renderer": "3.5.47",
        },
        devDependencies: {
          "@vitejs/plugin-vue": "6.1.1",
          typescript: "5.9.3",
          vite: "8.4.2",
          "vue-tsc": "3.4.1",
        },
      },
      null,
      2,
    ) + "\n",
  );

  put(
    "tsconfig.json",
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2023",
          module: "ESNext",
          moduleResolution: "bundler",
          lib: ["ES2023", "DOM", "DOM.Iterable"],
          strict: true,
          skipLibCheck: true,
          noEmit: true,
        },
        include: ["src/**/*.ts", "src/**/*.vue"],
      },
      null,
      2,
    ) + "\n",
  );

  put(
    "vite.config.ts",
    `import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [vue()],
});
`,
  );

  put(
    "index.html",
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Clean-install proof</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
  );

  put(
    "src/App.vue",
    `<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Provider } from "@j3w1/ui";

const count = ref(0);
function onSave(): void {
  count.value += 1;
}
</script>

<template>
  <J3Provider locale="en" motion="reduce">
    <J3Button variant="primary" @click="onSave">Save proof ({{ count }})</J3Button>
  </J3Provider>
</template>
`,
  );

  put(
    "src/main.ts",
    `import "@j3w1/ui/styles.css";
import { createApp } from "vue";
import J3w1UI from "@j3w1/ui";
import App from "./App.vue";

createApp(App).use(J3w1UI).mount("#app");
`,
  );

  put(
    "src/verify-mount.mjs",
    `import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import J3w1UI, { J3Button, J3Provider } from "@j3w1/ui";
import { highlightCode, isShikiAvailable } from "@j3w1/ui/code";

const app = createSSRApp({
  render() {
    return h(
      J3Provider,
      { locale: "en", motion: "reduce" },
      { default: () => h(J3Button, { variant: "primary" }, { default: () => "Save proof" }) },
    );
  },
});
app.use(J3w1UI);

const html = await renderToString(app);
assert.match(html, /class="j3-provider"/);
assert.match(html, /data-j3-motion="reduce"/);
assert.match(html, /class="j3-button j3-button--primary"/);
assert.match(html, /Save proof/);

const req = createRequire(import.meta.url);
const stylesCss = readFileSync(req.resolve("@j3w1/ui/styles.css"), "utf8");
assert.match(stylesCss, /\\.j3-button/);
assert.match(stylesCss, /--color-action-primary-bg/);

assert.equal(await isShikiAvailable(), false, "shiki is not installed in the clean consumer app");
const code = await highlightCode("const ok = true;", "ts");
assert.equal(code.usedShiki, false);
assert.equal(code.fallback, true);
assert.match(code.html, /const ok = true;/);
console.log("Clean-install mount and optional @j3w1/ui/code fallback OK");
`,
  );
}

function main(argv) {
  const tarball = resolveTarball(argv);
  verifyTarballContract(tarball);

  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-clean-install-proof-"));
  try {
    writeApp(tmpDir, tarball);
    execFileSync(pnpmCmd, ["install", "--ignore-workspace", "--no-lockfile"], {
      cwd: tmpDir,
      stdio: "inherit",
    });
    execFileSync(pnpmCmd, ["exec", "vue-tsc", "--noEmit"], {
      cwd: tmpDir,
      stdio: "inherit",
    });
    execFileSync(pnpmCmd, ["exec", "vite", "build"], {
      cwd: tmpDir,
      stdio: "inherit",
    });

    const assetsDir = path.join(tmpDir, "dist/assets");
    const assets = readdirSync(assetsDir);
    const cssFile = assets.find((f) => f.endsWith(".css"));
    const jsFile = assets.find((f) => f.endsWith(".js"));
    assert.ok(cssFile, "vite build must emit a CSS bundle from @j3w1/ui/styles.css");
    assert.ok(jsFile, "vite build must emit a JS bundle");
    const builtCss = readFileSync(path.join(assetsDir, cssFile), "utf8");
    assert.match(builtCss, /\.j3-button/, "built CSS must include J3Button styles");
    assert.match(builtCss, /--color-action-primary-bg/, "built CSS must include theme tokens");

    execFileSync(process.execPath, ["src/verify-mount.mjs"], {
      cwd: tmpDir,
      stdio: "inherit",
    });
    console.log("Clean-install proof PASSED");
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

main(process.argv.slice(2));
