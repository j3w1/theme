import path from "node:path";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: pkgRoot,
  plugins: [vue()],
  // Published examples import the package by name, as a consumer would. Its exports point at dist, which CI builds
  // after the unit tests, so an example mounted by a test runs against the source. So do the stylesheets the docs theme imports.
  resolve: { alias: [{ find: /^@j3w1\/ui$/, replacement: path.join(pkgRoot, "src/index.ts") },
    { find: "@j3w1/ui/styles.css", replacement: path.join(pkgRoot, "src/styles/index.css") },
    { find: "@j3w1/ui/docs/vitepress.css", replacement: path.join(pkgRoot, "src/docs/vitepress.css") }] },
  test: {
    environment: "happy-dom",
    include: ["tests/**/*.test.ts"],
  },
});
