import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORE_SIZE_REPORT_FILE = path.resolve(pkgRoot, "../../.cache/packages/core-size-last.json");

function readPreviousCoreSize(statePath: string): number | null {
  if (!existsSync(statePath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(statePath, "utf8")) as { gzipBytes?: unknown };
    return typeof parsed?.gzipBytes === "number" && Number.isFinite(parsed.gzipBytes) ? parsed.gzipBytes : null;
  } catch {
    return null;
  }
}

describe("@j3w1/ui package boundaries and bundle budget", () => {
  it("declares zero runtime dependencies and keeps shiki as an optional peer", () => {
    const pkg = JSON.parse(readFileSync(path.join(pkgRoot, "package.json"), "utf8"));
    expect(pkg.dependencies ?? {}).toEqual({});
    expect(pkg.peerDependencies?.vue).toBe("^3.5.0");
    expect(pkg.peerDependencies?.shiki).toBeTruthy();
    expect(pkg.peerDependenciesMeta?.shiki?.optional).toBe(true);
    expect(JSON.stringify(pkg)).not.toContain("workspace:");
  });

  it("reports whole-entry core JS size without gating (A46) and keeps core free of Shiki when built", () => {
    const distIndex = path.join(pkgRoot, "dist/index.js");
    if (!existsSync(distIndex)) return;
    const js = readFileSync(distIndex);
    const gzipped = gzipSync(js, { level: 9 });
    const previous = readPreviousCoreSize(CORE_SIZE_REPORT_FILE);
    const delta = previous === null
      ? "delta n/a, first run"
      : `delta ${gzipped.length - previous >= 0 ? "+" : ""}${gzipped.length - previous} B vs previous ${previous} B`;
    const report = `Core dist/index.js size (report-only, A46): ${gzipped.length} B gzip (${delta})`;
    console.log(report);
    expect(report).toMatch(/Core dist\/index\.js size \(report-only, A46\): \d+ B gzip \(delta /);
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
