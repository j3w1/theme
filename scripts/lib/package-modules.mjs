// Structure checks for the packed @j3w1/ui modules (#556, A173). The package ships one module per source file, so a
// check that reads dist/index.js alone sees only re-exports; these follow the imports instead.
import path from "node:path";
import { gzipSync } from "node:zlib";

// Static imports and re-exports start a line in the built modules; import() can sit anywhere.
const IMPORT = /^(?:import|export)\s(?:[^;"'()=]*?\sfrom\s+)?["']([^"'\n]+)["']|\bimport\s*\(\s*["']([^"'\n]+)["']\s*\)/gm;
const DYNAMIC = /\bimport\s*\(/g;
const DYNAMIC_LITERAL = /\bimport\s*\(\s*["'][^"'\n]+["']\s*\)/g;
const ASSET = /new URL\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url\s*\)/g;

const specifiers = (code, pattern) => [...code.matchAll(pattern)].map((match) => match[1] ?? match[2]);
const resolveFrom = (file, specifier) => path.posix.join(path.posix.dirname(file), specifier);

function reach(files, entry) {
  const seen = new Set();
  const bare = new Set();
  const queue = [entry];
  for (let file = queue.pop(); file; file = queue.pop()) {
    if (seen.has(file)) continue;
    if (!files.has(file)) throw new Error(`Packed module dist/${file} is missing`);
    seen.add(file);
    const code = files.get(file);
    // An import() this pattern cannot read (a comment, template, variable or second argument) must not pass unseen.
    if ((code.match(DYNAMIC)?.length ?? 0) !== (code.match(DYNAMIC_LITERAL)?.length ?? 0)) {
      throw new Error(`dist/${file} has an import() without a plain string specifier`);
    }
    for (const specifier of specifiers(code, IMPORT)) {
      if (specifier.startsWith(".")) queue.push(resolveFrom(file, specifier));
      else bare.add(specifier);
    }
  }
  return { modules: seen, bare };
}

/** files: Map of dist-relative path to JS text. components: names that must each keep their own module. */
export function verifyPackageModules(files, components) {
  const core = reach(files, "index.js");
  for (const entry of ["code.js", "docs.js", "documents.js", "docs/vitepress.js", "docs/vitepress-config.js"]) reach(files, entry);

  for (const name of components) {
    if (!files.has(`components/${name}.vue.js`)) throw new Error(`${name} has no module of its own in dist/components`);
  }
  const foreign = [...core.bare].filter((specifier) => specifier !== "vue");
  if (foreign.length) throw new Error(`Core @j3w1/ui must import only vue, found ${foreign.join(", ")}`);
  const docsOnly = specifiers(files.get("docs.js"), IMPORT)
    .filter((specifier) => specifier.startsWith("./components/"))
    .map((specifier) => resolveFrom("docs.js", specifier))
    // The build emits J3X2.vue.js (the public wrapper) beside J3X.vue.js (the component code).
    .flatMap((file) => [file, file.replace(/2\.vue\.js$/, ".vue.js")]);
  for (const file of ["code.js", "docs.js", "docs/vitepress.js", "docs/vitepress-config.js", ...docsOnly]) {
    if (core.modules.has(file)) throw new Error(`Core @j3w1/ui must not reach dist/${file}`);
  }
  const assets = new Set();
  for (const [file, code] of files) {
    for (const specifier of specifiers(code, ASSET)) {
      const asset = resolveFrom(file, specifier);
      if (!files.has(asset)) throw new Error(`dist/${file} loads missing ${specifier}`);
      if (core.modules.has(file)) assets.add(asset);
    }
    // Vite inlines a .ts worker under this type when its URL is not rewritten to the packed file.
    if (code.includes("data:video/mp2t")) throw new Error(`dist/${file} inlines a worker as a data URL`);
  }
  if (!assets.has("regex-worker.js")) throw new Error("Core @j3w1/ui must load the packed dist/regex-worker.js");
  const gzipBytes = [...core.modules].reduce((sum, file) => sum + gzipSync(files.get(file), { level: 9 }).length, 0);
  return { modules: files.size, coreModules: core.modules.size, coreGzipBytes: gzipBytes };
}

// The 5.0 limits of the whole package: gzip size of the 5.0.0 pack plus 10 %, rounded up to the next KiB.
// Script is every module of the core entry added up (A46); index.js itself only lists imports since #556.
// Raised from 614 to 620 KiB after merging #1143 (J3NavRail, J3DockPanel) and adding J3FlameGraph (#1182, theme lead approved msg_254cf72a8dce).
export const CORE_GZIP_LIMIT_BYTES = 620 * 1024;
export const STYLES_GZIP_LIMIT_BYTES = 92 * 1024;

/** Fails when a part of the package is over its limit. */
export function assertSizeLimit(name, bytes, limit) {
  if (bytes > limit) throw new Error(`${name} is ${bytes} B gzip, over its limit of ${limit} B`);
}
