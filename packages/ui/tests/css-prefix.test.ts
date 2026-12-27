import { readUiStyles } from "./helpers/styles";
// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("@j3w1/ui CSS layers and .j3- prefix contract", () => {
  it("declares @layer j3.tokens, j3.base, j3.components and avoids raw colour literals in source CSS", () => {
    const css = readUiStyles();
    expect(css).toContain("@layer j3.tokens, j3.base, j3.components;");
    expect(css).toContain("@layer j3.tokens {");
    expect(css).toContain("@layer j3.base {");
    expect(css).toContain("@layer j3.components {");
    // css-split checks the import list. Every local import must also have
    // expanded here for the colour and class checks to see its contents.
    expect(css).not.toMatch(/@import\s+["']\.\//i);
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
    const stripped = css
      .replace(/@import\s+[^;]+;/g, "")
      .replace(/@layer\s+[^{;]+/g, "");
    // Every class selector in packages/ui/src/styles/index.css carries the .j3- prefix.
    const classes = [...stripped.matchAll(/\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g)].map((m) => m[1]);
    expect(classes.length).toBeGreaterThan(0);
    expect(classes.filter((name) => !name.startsWith("j3-"))).toEqual([]);
  });

  it("emits layered j3.tokens, j3.base, and j3.components in built dist/styles.css", () => {
    const distStyles = path.join(pkgRoot, "dist/styles.css");
    if (!existsSync(distStyles)) return;
    const css = readFileSync(distStyles, "utf8");
    const tokensAt = css.indexOf("@layer j3.tokens");
    const baseAt = css.indexOf("@layer j3.base");
    const componentsAt = css.indexOf("@layer j3.components");
    expect(tokensAt).toBeGreaterThanOrEqual(0);
    expect(baseAt).toBeGreaterThan(tokensAt);
    expect(componentsAt).toBeGreaterThan(baseAt);
    // Safari draws J3CodeEditor's wavy and dotted marks only with the prefix.
    expect(css.match(/-webkit-text-decoration:\s*underline (?:wavy|dotted)/g) ?? []).toHaveLength(3);
  });
});
