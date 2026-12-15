import { copyFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(pkgRoot, "../..");

const copyTokensCss = () => ({
  name: "j3w1-copy-tokens-css",
  closeBundle() {
    const outDir = path.join(pkgRoot, "dist");
    mkdirSync(outDir, { recursive: true });
    copyFileSync(path.join(repoRoot, "exports/tokens.css"), path.join(outDir, "tokens.css"));
  },
});

export default defineConfig({
  plugins: [vue(), copyTokensCss()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: false,
    lib: {
      entry: {
        index: path.resolve(pkgRoot, "src/index.ts"),
        code: path.resolve(pkgRoot, "src/code.ts"),
      },
      formats: ["es"],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      external: ["vue", "shiki", /^shiki\//],
      output: {
        assetFileNames: (assetInfo) => {
          if (assetInfo.names?.some((n) => n.endsWith(".css"))) return "styles.css";
          return "[name][extname]";
        },
      },
    },
  },
});
