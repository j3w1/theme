import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
  // Compact is the only density; any other data-density value changes nothing.
  lines.push('  :root, [data-density="compact"] {');
  for (const key of DENSITY_KEYS) {
    const value = tokens[`density.compact.${key}`]?.css;
    if (!value) throw new Error(`Missing resolved density token: density.compact.${key}`);
    lines.push(`    --density-${key}: ${value};`);
  }
  lines.push("  }", "}");
  return `${lines.join("\n")}\n`;
}

const emitPackageStyles = (): Plugin => ({
  name: "j3w1-emit-package-styles",
  async closeBundle() {
    const outDir = path.join(pkgRoot, "dist");
    mkdirSync(outDir, { recursive: true });
    const baseTokens = readFileSync(path.join(repoRoot, "exports/tokens.css"), "utf8");
    writeFileSync(path.join(outDir, "tokens.css"), `${baseTokens}\n${buildDensityCssFromResolved()}`);

    mkdirSync(path.join(outDir, "docs"), { recursive: true });
    copyFileSync(path.join(pkgRoot, "src/docs/vitepress.css"), path.join(outDir, "docs/vitepress.css"));

    await viteBuild({
      configFile: false,
      root: pkgRoot,
      logLevel: "silent",
      build: {
        outDir: "dist",
        emptyOutDir: false,
        sourcemap: false,
        cssCodeSplit: true,
        // Lightning CSS rounds the v5 text sizes (0.7187496875rem becomes 0.71875rem).
        cssMinify: "esbuild",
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

const WORKER_SRC_RE = /new\s+Worker\(\s*new\s+URL\(\s*["']\.\.\/primitives\/regex-worker\.ts["']\s*,\s*import\.meta\.url\s*\)\s*,\s*\{\s*type:\s*["']module["']\s*\}\s*\)/g;
const WORKER_PLACEHOLDER = "__J3_REGEX_WORKER_CTOR__()";
// The worker sits at the dist root while its caller keeps its source folder, so the URL depends on the emitting module.
const workerDistExpr = (chunkFile: string): string => {
  const relative = path.posix.relative(path.posix.dirname(chunkFile), "regex-worker.js");
  const specifier = relative.startsWith(".") ? relative : `./${relative}`;
  return `new Worker(new URL("${specifier}", import.meta.url), { type: "module" })`;
};

const emitRegexWorker = (): Plugin => ({
  name: "j3w1-emit-regex-worker",
  apply: "build",
  enforce: "pre",
  transform(code, id) {
    if (!id.endsWith("/src/metadata/code-editor.ts") && !id.endsWith("\\src\\metadata\\code-editor.ts")) {
      return null;
    }
    if (!WORKER_SRC_RE.test(code)) return null;
    WORKER_SRC_RE.lastIndex = 0;
    return { code: code.replace(WORKER_SRC_RE, WORKER_PLACEHOLDER), map: null };
  },
  renderChunk(code, chunk) {
    if (!code.includes(WORKER_PLACEHOLDER)) return null;
    return { code: code.replaceAll(WORKER_PLACEHOLDER, workerDistExpr(chunk.fileName)), map: null };
  },
  async closeBundle() {
    await viteBuild({
      configFile: false,
      root: pkgRoot,
      logLevel: "silent",
      build: {
        outDir: "dist",
        emptyOutDir: false,
        sourcemap: false,
        minify: true,
        lib: {
          entry: path.resolve(pkgRoot, "src/primitives/regex-worker.ts"),
          formats: ["es"],
          fileName: () => "regex-worker.js",
        },
      },
    });
  },
});

export default defineConfig({
  plugins: [emitRegexWorker(), vue(), emitPackageStyles()],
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
        "docs/vitepress": path.resolve(pkgRoot, "src/docs/vitepress.ts"),
        "docs/vitepress-config": path.resolve(pkgRoot, "src/docs/vitepress-config.ts"),
      },
      formats: ["es"],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      external: ["vue", "vitepress", /^node:/, /^@j3w1\/ui\/.*\.css$/, /^pdfjs-dist(?:\/|$)/, "shiki", /^shiki\//],
      // Metadata modules define top-level *Metadata objects that read *Defaults.<prop>; without this,
      // Rollup retains dead *Defaults objects and bare property reads in dist/index.js, bloating single-component imports.
      treeshake: { propertyReadSideEffects: false },
      // One module per source file, so a consumer's bundler can split the kit by page (#556, A173).
      output: { preserveModules: true, preserveModulesRoot: path.resolve(pkgRoot, "src") },
    },
  },
});
