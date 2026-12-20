import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORE_SIZE_REPORT_FILE = path.resolve(pkgRoot, "../../.cache/packages/core-size-last.json");
const BASELINE_CORE_GZIP_BYTES = 33119;

function reportVitestCoreSize(bytes: number, statePath: string, log: (msg: string) => void = console.log): string {
  let previous: number = BASELINE_CORE_GZIP_BYTES;
  if (existsSync(statePath)) {
    try {
      const parsed = JSON.parse(readFileSync(statePath, "utf8")) as { gzipBytes?: unknown };
      if (typeof parsed?.gzipBytes === "number" && Number.isFinite(parsed.gzipBytes)) {
        previous = parsed.gzipBytes;
      }
    } catch {
      // Fall back to committed baseline if unreadable.
    }
  }
  const diff = bytes - previous;
  const sign = diff >= 0 ? "+" : "";
  const report = `Core dist/index.js size (report-only, A46): ${bytes} B gzip (delta ${sign}${diff} B vs previous ${previous} B)`;
  log(report);
  try {
    mkdirSync(path.dirname(statePath), { recursive: true });
    writeFileSync(statePath, JSON.stringify({ gzipBytes: bytes }, null, 2) + "\n");
  } catch {
    // Best-effort persistence: never fail the test on unwritable cache paths.
  }
  return report;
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

  it("reports whole-entry core JS size and delta without gating (A46) and keeps core free of Shiki when built", () => {
    const distIndex = path.join(pkgRoot, "dist/index.js");
    if (!existsSync(distIndex)) return;
    const js = readFileSync(distIndex);
    const gzipped = gzipSync(js, { level: 9 });
    const report = reportVitestCoreSize(gzipped.length, CORE_SIZE_REPORT_FILE);
    expect(report).toMatch(/Core dist\/index\.js size \(report-only, A46\): \d+ B gzip \(delta [+-]\d+ B vs previous \d+ B\)/);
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

  it("persists consecutive Vitest measurements for delta calculation and ignores unwritable cache paths (A46)", () => {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-vitest-budget-"));
    try {
      const stateFile = path.join(tmpDir, "core-size-last.json");
      const printed: string[] = [];
      reportVitestCoreSize(66_000, stateFile, (m) => printed.push(m));
      reportVitestCoreSize(67_200, stateFile, (m) => printed.push(m));
      expect(printed).toEqual([
        `Core dist/index.js size (report-only, A46): 66000 B gzip (delta +${66_000 - BASELINE_CORE_GZIP_BYTES} B vs previous ${BASELINE_CORE_GZIP_BYTES} B)`,
        "Core dist/index.js size (report-only, A46): 67200 B gzip (delta +1200 B vs previous 66000 B)",
      ]);

      const readOnlyDir = path.join(tmpDir, "readonly");
      mkdirSync(readOnlyDir, { recursive: true });
      chmodSync(readOnlyDir, 0o555);
      try {
        const roLines: string[] = [];
        expect(() => reportVitestCoreSize(70_000, path.join(readOnlyDir, "nested", "state.json"), (m) => roLines.push(m))).not.toThrow();
        expect(roLines).toHaveLength(1);
      } finally {
        chmodSync(readOnlyDir, 0o755);
      }
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
