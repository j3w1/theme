import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test, expect } from "./evidence-fixture.mjs";
import { verification } from "./verification.mjs";
import { repoRoot } from "../../scripts/lib/fs.mjs";
import { SAMPLED_SPEED_ROUTES } from "../../site/lib/seo.mjs";
import { measureInteractionLatency } from "../../scripts/site-speed.mjs";

let scratchDir = "";
let builtDistDir = "";

test.beforeAll(async () => {
  const { withVitePressBuildLock } = await import("../../site/lib/build-lock.mjs");
  scratchDir = await fs.mkdtemp(path.join(tmpdir(), "site-speed-browser-"));
  builtDistDir = path.join(scratchDir, "dist");
  const cacheDir = path.join(scratchDir, "cache");
  const res = await withVitePressBuildLock(() =>
    spawnSync(
      "pnpm",
      ["exec", "vitepress", "build", "site", "--outDir", builtDistDir, "--cacheDir", cacheDir],
      { cwd: repoRoot, encoding: "utf8" },
    ),
  );
  expect(res.status, `vitepress build failed:\n${res.stdout}\n${res.stderr}`).toBe(0);
});

test.afterAll(async () => {
  if (scratchDir) {
    await fs.rm(scratchDir, { recursive: true, force: true });
  }
});

test(
  "site-speed --measure records real Chromium lab metrics, trusted nav clicks, and fails closed without nav links",
  verification({
    component: "page",
    category: "rendering",
    states: ["default"],
    variants: ["sampled-routes"],
    note: "Runs scripts/site-speed.mjs against a real VitePress build in Chromium over loopback HTTP, verifying real lab FCP/LCP/CLS/TBT, transfer bytes, trusted click-to-paint latency, and fail-closed behaviour when navigation links are absent. Field INP stays not_measured.",
  }),
  async () => {
    test.setTimeout(60_000);
    const report = await measureInteractionLatency({ distDir: builtDistDir });
    // Printed on every run with its long tasks, so a page that comes close to the limit shows before it fails, and why.
    console.log(`blocking time: ${report.measured.routes.map((r) => `${r.route} ${Math.round(r.tbtMs)} ms (${r.longTasksMs.join(" + ") || "no long task"})`).join(", ")}`);
    expect(report.ok, `measure violations: ${JSON.stringify(report.violations)}`).toBe(true);
    expect(report.violations).toEqual([]);
    expect(report.fieldINP).toEqual({ status: "not_measured", value: null });
    expect(report.measured.routes).toHaveLength(SAMPLED_SPEED_ROUTES.length);

    for (const r of report.measured.routes) {
      expect(typeof r.fcpMs).toBe("number");
      expect(Number.isFinite(r.fcpMs) && r.fcpMs >= 0).toBe(true);
      expect(typeof r.lcpMs).toBe("number");
      expect(Number.isFinite(r.lcpMs) && r.lcpMs >= 0).toBe(true);
      expect(typeof r.cls).toBe("number");
      expect(Number.isFinite(r.cls) && r.cls >= 0).toBe(true);
      expect(typeof r.tbtMs).toBe("number");
      expect(Number.isFinite(r.tbtMs) && r.tbtMs >= 0).toBe(true);
      expect(r.transferBytes.document).toBeGreaterThan(0);
      expect(r.transferBytes.stylesheet).toBeGreaterThan(0);
      expect(r.transferBytes.script).toBeGreaterThan(0);
      expect(r.transferBytes.total).toBeGreaterThanOrEqual(r.transferBytes.document);
      expect(typeof r.labInteractionLatencyMs).toBe("number");
      expect(Number.isFinite(r.labInteractionLatencyMs) && r.labInteractionLatencyMs >= 0).toBe(true);
      expect(r.interactionVerified).toBe(true);
      expect(r.interactionTargetRoute.startsWith("/theme/")).toBe(true);
      expect(r.interactionTargetRoute).not.toBe(r.route);
    }

    // Fail closed when a page has no real navigation links (no inert body fallback).
    const noNavDist = await fs.mkdtemp(path.join(tmpdir(), "site-speed-nonav-"));
    try {
      await fs.cp(builtDistDir, noNavDist, { recursive: true });
      const tokensHtmlPath = path.join(noNavDist, "tokens", "index.html");
      const tokensHtml = await fs.readFile(tokensHtmlPath, "utf8");
      const strippedHtml = tokensHtml
        .replace(/<header\b[^>]*>[\s\S]*?<\/header>/i, "<header></header>")
        .replace(/<a\b[^>]*href="\/theme\/[^"]*"[^>]*>/gi, "<span>")
        .replace(/<\/a>/gi, "</span>")
        .replace(/<script\b[^>]*src="\/theme\/assets\/[^"]*"[^>]*><\/script>/gi, "");
      await fs.writeFile(tokensHtmlPath, strippedHtml, "utf8");

      const failReport = await measureInteractionLatency({
        distDir: noNavDist,
        routes: ["/theme/tokens/"],
      });
      expect(failReport.ok).toBe(false);
      expect(
        failReport.violations.some((v) => /tokens.*interactive|navigation|link/i.test(v)),
      ).toBe(true);
    } finally {
      await fs.rm(noNavDist, { recursive: true, force: true });
    }
  },
);
