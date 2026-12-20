import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const stylesDir = path.join(pkgRoot, "src/styles");
const componentsDir = path.join(stylesDir, "components");

// Pre-split baseline of packages/ui/dist/styles.css built at v5 base 6754c6eb (A60).
const PRE_SPLIT_STYLES_BYTES = 109209;
const PRE_SPLIT_STYLES_SHA256 = "69b5ae91db376b37b1f2313e4d937b7dd31e0deee19cb78d1c9a94a6c17d3de6";

describe("per-component CSS split (A60)", () => {
  it("imports every component stylesheet exactly once from src/styles/index.css with no orphans", () => {
    const indexCss = readFileSync(path.join(stylesDir, "index.css"), "utf8");
    const imported = [...indexCss.matchAll(/^@import\s+["']\.\/components\/([^"']+)["'];\s*$/gm)].map((m) => m[1]);
    const onDisk = readdirSync(componentsDir).filter((f) => f.endsWith(".css")).sort();
    expect(new Set(imported).size).toBe(imported.length);
    expect([...imported].sort()).toEqual(onDisk);
  });

  it("builds dist/styles.css byte-identical to the pre-split v5 baseline (6754c6eb)", () => {
    const distPath = path.join(pkgRoot, "dist/styles.css");
    if (!existsSync(distPath)) {
      throw new Error("packages/ui/dist/styles.css is missing; run pnpm --filter @j3w1/ui build first");
    }
    const bytes = readFileSync(distPath);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    expect(bytes.length).toBe(PRE_SPLIT_STYLES_BYTES);
    expect(sha256).toBe(PRE_SPLIT_STYLES_SHA256);
  });
});
