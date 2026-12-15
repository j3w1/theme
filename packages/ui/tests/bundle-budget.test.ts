import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORE_GZIP_BUDGET_BYTES = 60 * 1024;

describe("@j3w1/ui package boundaries and bundle budget", () => {
  it("declares zero runtime dependencies and keeps shiki as an optional peer", () => {
    const pkg = JSON.parse(readFileSync(path.join(pkgRoot, "package.json"), "utf8"));
    expect(pkg.dependencies ?? {}).toEqual({});
    expect(pkg.peerDependencies?.vue).toBe("^3.5.0");
    expect(pkg.peerDependencies?.shiki).toBeTruthy();
    expect(pkg.peerDependenciesMeta?.shiki?.optional).toBe(true);
    expect(JSON.stringify(pkg)).not.toContain("workspace:");
  });

  it("keeps core JS under the 60 KB gzip budget and free of Shiki when built", () => {
    const distIndex = path.join(pkgRoot, "dist/index.js");
    if (!existsSync(distIndex)) return;
    const js = readFileSync(distIndex);
    const gzipped = gzipSync(js, { level: 9 });
    expect(gzipped.length).toBeLessThanOrEqual(CORE_GZIP_BUDGET_BYTES);
    expect(js.toString("utf8")).not.toMatch(/shiki/i);

    const distDts = path.join(pkgRoot, "dist/index.d.ts");
    const distCodeDts = path.join(pkgRoot, "dist/code.d.ts");
    const distStyles = path.join(pkgRoot, "dist/styles.css");
    const distTokens = path.join(pkgRoot, "dist/tokens.css");
    expect(existsSync(distDts)).toBe(true);
    expect(existsSync(distCodeDts)).toBe(true);
    expect(existsSync(distStyles)).toBe(true);
    expect(existsSync(distTokens)).toBe(true);

    const dtsText = readFileSync(distDts, "utf8");
    expect(dtsText).not.toMatch(/\.css["']/);
    expect(dtsText).toMatch(/declare module ["']vue["']/);
    expect(dtsText).toMatch(/interface GlobalComponents/);

    const tokensCss = readFileSync(distTokens, "utf8");
    expect(tokensCss).toMatch(/:root,\s*\[data-density="compact"\]/);
    expect(tokensCss).toMatch(/--density-control-height:\s*24px/);
    expect(tokensCss).toMatch(/\[data-density="comfortable"\]/);
    expect(tokensCss).toMatch(/--density-control-height:\s*32px/);
  });
});
