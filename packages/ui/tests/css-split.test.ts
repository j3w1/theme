import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { describe, expect, it } from "vitest";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const stylesDir = path.join(pkgRoot, "src/styles");
const componentsDir = path.join(stylesDir, "components");

const ALLOWED_NON_COMPONENT_IMPORTS = new Set([
  "../../../../exports/tokens.css",
  "./base.css",
  "./layout.css",
]);

function parseAndValidateImports(cssText: string): string[] {
  const root = postcss.parse(cssText);
  const seenTargets = new Set<string>();
  const importedComponents: string[] = [];
  root.walkAtRules((rule) => {
    if (rule.name.toLowerCase() !== "import") return;
    const afterName = rule.raws.afterName ?? "";
    if (!/^[ \t]+$/.test(afterName)) {
      throw new Error(`Invalid whitespace/comment after @import: ${JSON.stringify(afterName)}`);
    }
    const params = rule.params.trim();
    const quoted = params.match(/^["']([^"']+)["']$/);
    if (!quoted) {
      throw new Error(`Unsupported @import syntax in index.css: @import ${params};`);
    }
    const target = quoted[1];
    if (seenTargets.has(target)) {
      throw new Error(`Duplicate @import target in index.css: ${target}`);
    }
    seenTargets.add(target);
    if (ALLOWED_NON_COMPONENT_IMPORTS.has(target)) return;
    const cmp = target.match(/^\.\/components\/([a-z0-9-]+\.css)$/);
    if (!cmp) {
      throw new Error(`Unexpected @import target in index.css: ${target}`);
    }
    importedComponents.push(cmp[1]);
  });
  return importedComponents;
}

describe("per-component CSS split (A60)", () => {
  it("imports every component stylesheet exactly once from src/styles/index.css with no orphans or alternate @import forms", () => {
    const importedComponents = parseAndValidateImports(readFileSync(path.join(stylesDir, "index.css"), "utf8"));
    const onDisk = readdirSync(componentsDir).filter((f) => f.endsWith(".css")).sort();
    expect([...importedComponents].sort()).toEqual(onDisk);
    // Guard self-checks: reject comments after @import, url(...), and duplicate non-component or component imports.
    expect(() => parseAndValidateImports('@import /* hi */ "./base.css";')).toThrow(/Invalid whitespace\/comment/);
    expect(() => parseAndValidateImports('@import url("./base.css");')).toThrow(/Unsupported @import syntax/);
    expect(() => parseAndValidateImports('@import "./base.css";\n@import "./base.css";')).toThrow(/Duplicate @import target/);
  });
});
