import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { describe, expect, it } from "vitest";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const stylesDir = path.join(pkgRoot, "src/styles");
const componentsDir = path.join(stylesDir, "components");

// Pre-split baseline of packages/ui/dist/styles.css built at v5 base b087229d (A60).
const PRE_SPLIT_STYLES_BYTES = 117199;
const PRE_SPLIT_STYLES_SHA256 = "24149c7f88b0d32f8b8f319aa1a5db61022299af23e4e0bb36c1b5d1ae302201";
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

  it("builds dist/styles.css byte-identical to the pre-split v5 baseline (b087229d)", () => {
    const distPath = path.join(pkgRoot, "dist/styles.css");
    if (!existsSync(distPath) && !process.env.REQUIRE_UI_DIST) return;
    const bytes = readFileSync(distPath);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    expect(bytes.length).toBe(PRE_SPLIT_STYLES_BYTES);
    expect(sha256).toBe(PRE_SPLIT_STYLES_SHA256);
  });
});
