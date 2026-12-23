// Structure checks for the packed @j3w1/ui modules (#556, A173). The package ships one module per source file, so a
// check that reads dist/index.js alone sees only re-exports; these follow the imports instead.
import path from "node:path";
import { gzipSync } from "node:zlib";

// Static imports and re-exports start a line in the built modules; import() can sit anywhere.
const IMPORT = /^(?:import|export)\s(?:[^;"'()=]*?\sfrom\s+)?["']([^"'\n]+)["']|\bimport\(\s*["']([^"'\n]+)["']\s*\)/gm;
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
    for (const specifier of specifiers(files.get(file), IMPORT)) {
      if (specifier.startsWith(".")) queue.push(resolveFrom(file, specifier));
      else bare.add(specifier);
    }
  }
  return { modules: seen, bare };
}

/** files: Map of dist-relative path to JS text. components: names that must each keep their own module. */
export function verifyPackageModules(files, components) {
  const core = reach(files, "index.js");
  for (const entry of ["code.js", "docs.js", "documents.js"]) reach(files, entry);

  for (const name of components) {
    if (!files.has(`components/${name}.vue.js`)) throw new Error(`${name} has no module of its own in dist/components`);
  }
  const foreign = [...core.bare].filter((specifier) => specifier !== "vue");
  if (foreign.length) throw new Error(`Core @j3w1/ui must import only vue, found ${foreign.join(", ")}`);
  const docsOnly = specifiers(files.get("docs.js"), IMPORT)
    .filter((specifier) => specifier.startsWith("./components/"))
    .map((specifier) => resolveFrom("docs.js", specifier));
  for (const file of ["code.js", "docs.js", ...docsOnly]) {
    if (core.modules.has(file)) throw new Error(`Core @j3w1/ui must not reach dist/${file}`);
  }
  for (const [file, code] of files) {
    for (const specifier of specifiers(code, ASSET)) {
      if (!files.has(resolveFrom(file, specifier))) throw new Error(`dist/${file} loads missing ${specifier}`);
    }
  }
  const gzipBytes = [...core.modules].reduce((sum, file) => sum + gzipSync(files.get(file), { level: 9 }).length, 0);
  return { modules: files.size, coreModules: core.modules.size, coreGzipBytes: gzipBytes };
}
