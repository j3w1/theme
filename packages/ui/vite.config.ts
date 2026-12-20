import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { build as viteBuild, defineConfig, type Plugin } from "vite";

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(pkgRoot, "../..");

const DENSITY_KEYS = ["control-height", "row-height", "control-padding-x", "icon", "gap"] as const;

function buildDensityCssFromResolved(): string {
  const resolved = JSON.parse(readFileSync(path.join(repoRoot, "exports/tokens.resolved.json"), "utf8")) as {
    profiles: Record<string, { tokens: Record<string, { css: string }> }>;
    defaultProfile: string;
  };
  const tokens = resolved.profiles[resolved.defaultProfile].tokens;
  const lines: string[] = ["@layer j3.tokens {"];
  for (const mode of ["compact", "comfortable"] as const) {
    // D-038: compact is the default density when no data-density attribute is set.
    lines.push(mode === "compact" ? '  :root, [data-density="compact"] {' : `  [data-density="${mode}"] {`);
    for (const key of DENSITY_KEYS) {
      const value = tokens[`density.${mode}.${key}`]?.css;
      if (!value) throw new Error(`Missing resolved density token: density.${mode}.${key}`);
      lines.push(`    --density-${key}: ${value};`);
    }
    lines.push("  }");
  }
  lines.push("}");
  return `${lines.join("\n")}\n`;
}

const emitPackageStyles = (): Plugin => ({
  name: "j3w1-emit-package-styles",
  async closeBundle() {
    const outDir = path.join(pkgRoot, "dist");
    mkdirSync(outDir, { recursive: true });
    const baseTokens = readFileSync(path.join(repoRoot, "exports/tokens.css"), "utf8");
    writeFileSync(path.join(outDir, "tokens.css"), `${baseTokens}\n${buildDensityCssFromResolved()}`);

    await viteBuild({
      configFile: false,
      root: pkgRoot,
      logLevel: "silent",
      build: {
        outDir: "dist",
        emptyOutDir: false,
        sourcemap: false,
        cssCodeSplit: true,
        rollupOptions: {
          input: {
            styles: path.resolve(pkgRoot, "src/styles/index.css"),
          },
          output: {
            assetFileNames: (assetInfo) => {
              if (assetInfo.names?.some((n) => n.endsWith(".css"))) return "styles.css";
              return "[name][extname]";
            },
          },
          plugins: [
            {
              name: "j3w1-drop-css-entry-chunk",
              generateBundle(_options, bundle) {
                for (const [fileName, output] of Object.entries(bundle)) {
                  if (output.type === "chunk") delete bundle[fileName];
                }
              },
            },
          ],
        },
      },
    });
  },
});

export default defineConfig({
  plugins: [vue(), emitPackageStyles()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: false,
    lib: {
      entry: {
        index: path.resolve(pkgRoot, "src/index.ts"),
        code: path.resolve(pkgRoot, "src/code.ts"),
        documents: path.resolve(pkgRoot, "src/documents.ts"),
        docs: path.resolve(pkgRoot, "src/docs.ts"),
      },
      formats: ["es"],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      external: ["vue", /^pdfjs-dist(?:\/|$)/, "shiki", /^shiki\//],
      // Metadata modules define top-level *Metadata objects that read *Defaults.<prop>; without this,
      // Rollup retains dead *Defaults objects and bare property reads in dist/index.js, bloating single-component imports.
      treeshake: { propertyReadSideEffects: false },
    },
  },
});
