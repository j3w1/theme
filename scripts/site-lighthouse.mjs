#!/usr/bin/env node
/* Runs Lighthouse CI (@lhci/cli) against lighthouserc.json on the built docs site,
   verifies every sampled route and every category/timing/size budget directly from
   the collected LHR JSONs and LHCI assertion results, prints a per-route table,
   and writes .cache/lhci/summary.json. */

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const LHCI_VERSION = "0.18.0";

const CATEGORY_PREFIX = "categories:";
const RESOURCE_PREFIX = "resource-summary:";
const RESOURCE_SUFFIX = ":size";

/** Parse and validate lighthouserc.json assertions and sampled routes. */
export function parseLighthouseConfig(config) {
  const urls = config?.ci?.collect?.url;
  const numberOfRuns = config?.ci?.collect?.numberOfRuns ?? 1;
  const assertions = config?.ci?.assert?.assertions;
  const outputDir = config?.ci?.upload?.outputDir ?? ".cache/lhci";

  if (!Array.isArray(urls) || urls.length === 0) {
    throw new Error("lighthouserc.json must define a non-empty ci.collect.url array.");
  }
  if (!Number.isInteger(numberOfRuns) || numberOfRuns < 1) {
    throw new Error(`lighthouserc.json ci.collect.numberOfRuns must be a positive integer, got ${numberOfRuns}`);
  }
  if (!assertions || typeof assertions !== "object" || Object.keys(assertions).length === 0) {
    throw new Error("lighthouserc.json must define ci.assert.assertions.");
  }

  return { urls, numberOfRuns, assertions, outputDir };
}

function readLhrMetric(lhr, assertionKey) {
  if (assertionKey.startsWith(CATEGORY_PREFIX)) {
    const categoryId = assertionKey.slice(CATEGORY_PREFIX.length);
    const score = lhr?.categories?.[categoryId]?.score;
    return typeof score === "number" && Number.isFinite(score) ? score : null;
  }
  if (assertionKey.startsWith(RESOURCE_PREFIX) && assertionKey.endsWith(RESOURCE_SUFFIX)) {
    const resourceType = assertionKey.slice(RESOURCE_PREFIX.length, -RESOURCE_SUFFIX.length);
    const items = lhr?.audits?.["resource-summary"]?.details?.items;
    if (!Array.isArray(items)) return null;
    const item = items.find((entry) => entry?.resourceType === resourceType);
    const size = item?.transferSize;
    return typeof size === "number" && Number.isFinite(size) ? size : null;
  }
  const value = lhr?.audits?.[assertionKey]?.numericValue;
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function aggregateRuns(values, mode) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  if (mode === "min") return sorted[0];
  if (mode === "max") return sorted[sorted.length - 1];
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Verify Lighthouse CI output artifacts against lighthouserc.json:
 * - Every configured URL has numberOfRuns LHR runs in manifest.json.
 * - LHCI's assertion-results.json has zero failed error-level assertions.
 * - Every configured category, timing and resource-summary budget passes on the
 *   representative/median LHR values for every sampled route.
 */
export function evaluateLighthouseArtifacts({ config, manifest, lhrsByUrl, assertionResults }) {
  const { urls, numberOfRuns, assertions } = parseLighthouseConfig(config);
  const violations = [];
  const routes = [];

  if (!Array.isArray(manifest) || manifest.length === 0) {
    violations.push("Missing or empty Lighthouse manifest.json");
  }

  if (!Array.isArray(assertionResults) || assertionResults.length === 0) {
    violations.push("Missing or empty Lighthouse assertion-results.json");
  } else {
    for (const entry of assertionResults) {
      if (entry?.level === "error" && entry?.passed !== true) {
        violations.push(
          `LHCI assertion failed on ${entry.url ?? "unknown"} (${entry.auditId}${entry.auditProperty ? `:${entry.auditProperty}` : ""}): actual=${entry.actual} expected ${entry.operator} ${entry.expected}`,
        );
      }
    }
  }

  for (const url of urls) {
    const runs = lhrsByUrl.get(url) ?? [];
    if (runs.length < numberOfRuns) {
      violations.push(`${url}: expected ${numberOfRuns} Lighthouse runs, found ${runs.length}`);
    }

    const categories = {};
    const metrics = {};
    const resourceBytes = {};

    for (const [key, spec] of Object.entries(assertions)) {
      const [level, opts = {}] = Array.isArray(spec) ? spec : [spec, {}];
      const measuredValues = runs
        .map((lhr) => readLhrMetric(lhr, key))
        .filter((v) => typeof v === "number");

      if (measuredValues.length === 0) {
        violations.push(`${url}: missing LHR measurement for ${key}`);
        continue;
      }

      if (typeof opts.minScore === "number") {
        // Categories: check median across runs (and record min/median).
        const median = aggregateRuns(measuredValues, "median");
        const catId = key.slice(CATEGORY_PREFIX.length);
        categories[catId] = Number(median.toFixed(3));
        if (level === "error" && median < opts.minScore) {
          violations.push(`${url}: ${key} median ${median} < minScore ${opts.minScore}`);
        }
      } else if (typeof opts.maxNumericValue === "number") {
        // Timings and resource sizes: check median across runs (matching Lighthouse representative run).
        const median = aggregateRuns(measuredValues, "median");
        if (key.startsWith(RESOURCE_PREFIX) && key.endsWith(RESOURCE_SUFFIX)) {
          const kind = key.slice(RESOURCE_PREFIX.length, -RESOURCE_SUFFIX.length);
          resourceBytes[kind] = Math.round(median);
        } else {
          metrics[key] = Number(median.toFixed(4));
        }
        if (level === "error" && median > opts.maxNumericValue) {
          violations.push(`${url}: ${key} median ${median} > maxNumericValue ${opts.maxNumericValue}`);
        }
      }
    }

    routes.push({
      url,
      runs: runs.length,
      categories,
      metrics,
      resourceBytes,
    });
  }

  const assertionEntries = Array.isArray(assertionResults) ? assertionResults : [];
  const expectedAssertions = urls.length * Object.keys(assertions).length;
  if (assertionEntries.length > 0 && assertionEntries.length < expectedAssertions) {
    violations.push(
      `Expected at least ${expectedAssertions} LHCI assertion results (${urls.length} URLs x ${Object.keys(assertions).length} assertions), found ${assertionEntries.length}`,
    );
  }

  return {
    ok: violations.length === 0,
    urlsChecked: urls.length,
    runsPerUrl: numberOfRuns,
    assertionCount: assertionEntries.length,
    routes,
    violations,
  };
}

export function formatLighthouseSummary(report) {
  const lines = [
    `j3w1/theme Lighthouse budgets: ${report.ok ? "OK" : "FAILED"} (${report.urlsChecked} routes x ${report.runsPerUrl} runs, ${report.assertionCount} assertions)`,
    "",
  ];
  for (const r of report.routes) {
    const pathname = new URL(r.url).pathname;
    const c = r.categories;
    const m = r.metrics;
    const b = r.resourceBytes;
    lines.push(
      `${pathname} | perf=${c.performance} a11y=${c.accessibility} bp=${c["best-practices"]} seo=${c.seo} | fcp=${Math.round(m["first-contentful-paint"] ?? -1)}ms lcp=${Math.round(m["largest-contentful-paint"] ?? -1)}ms cls=${m["cumulative-layout-shift"]} tbt=${Math.round(m["total-blocking-time"] ?? -1)}ms | doc=${b.document}B css=${b.stylesheet}B js=${b.script}B total=${b.total}B`,
    );
  }
  if (report.violations.length > 0) {
    lines.push("", "Violations:", ...report.violations.map((v) => `- ${v}`));
  }
  return `${lines.join("\n")}\n`;
}

async function resolveChromePath() {
  if (process.env.CHROME_PATH?.trim()) return process.env.CHROME_PATH.trim();
  const { chromium } = await import("@playwright/test");
  const executable = chromium.executablePath();
  if (!executable || !existsSync(executable)) {
    throw new Error(`Playwright Chromium binary not found at ${executable || "(empty)"}`);
  }
  return executable;
}

async function main() {
  const configPath = path.join(rootDir, "lighthouserc.json");
  const config = JSON.parse(await fs.readFile(configPath, "utf8"));
  const { outputDir } = parseLighthouseConfig(config);
  const absOutDir = path.resolve(rootDir, outputDir);
  const lhciWorkDir = path.join(rootDir, ".lighthouseci");
  const distDir = process.env.J3W1_SITE_DIST?.trim()
    ? path.resolve(rootDir, process.env.J3W1_SITE_DIST.trim())
    : path.join(rootDir, "dist");

  if (!existsSync(path.join(distDir, "index.html"))) {
    throw new Error(`Built site not found at ${distDir}; run pnpm run site:build first.`);
  }

  const chromePath = await resolveChromePath();
  await fs.rm(absOutDir, { recursive: true, force: true });
  await fs.rm(lhciWorkDir, { recursive: true, force: true });
  await fs.mkdir(absOutDir, { recursive: true });

  let lhciStatus = 1;
  try {
    const preset = config?.ci?.collect?.settings?.preset;
    const lhciArgs = [
      "dlx",
      `--package=@lhci/cli@${LHCI_VERSION}`,
      "lhci",
      "autorun",
      `--collect.chromePath=${chromePath}`,
      "--collect.settings.chromeFlags=--no-sandbox --disable-dev-shm-usage",
      "--assert.includePassedAssertions",
      ...(preset ? [`--collect.settings.preset=${preset}`] : []),
    ];
    const res = spawnSync("pnpm", lhciArgs, {
      cwd: rootDir,
      env: { ...process.env, J3W1_SITE_DIST: distDir },
      stdio: "inherit",
    });
    lhciStatus = res.status ?? 1;

    const assertionSrc = path.join(lhciWorkDir, "assertion-results.json");
    const assertionDest = path.join(absOutDir, "assertion-results.json");
    let assertionResults = [];
    if (existsSync(assertionSrc)) {
      await fs.copyFile(assertionSrc, assertionDest);
      assertionResults = JSON.parse(await fs.readFile(assertionDest, "utf8"));
    }

    const manifestPath = path.join(absOutDir, "manifest.json");
    let manifest = existsSync(manifestPath)
      ? JSON.parse(await fs.readFile(manifestPath, "utf8"))
      : [];

    const lhrsByUrl = new Map();
    if (manifest.length > 0) {
      for (const entry of manifest) {
        if (!entry?.url || !entry?.jsonPath || !existsSync(entry.jsonPath)) continue;
        const lhr = JSON.parse(await fs.readFile(entry.jsonPath, "utf8"));
        const list = lhrsByUrl.get(entry.url) ?? [];
        list.push(lhr);
        lhrsByUrl.set(entry.url, list);
      }
    } else if (existsSync(lhciWorkDir)) {
      // When lhci autorun stops on an assert failure before upload, recover collected LHRs for diagnostics.
      const files = (await fs.readdir(lhciWorkDir)).filter((f) => /^lhr-.*\.json$/.test(f)).sort();
      const recovered = [];
      for (const file of files) {
        const src = path.join(lhciWorkDir, file);
        const dest = path.join(absOutDir, file);
        await fs.copyFile(src, dest);
        const lhr = JSON.parse(await fs.readFile(dest, "utf8"));
        const url = lhr?.requestedUrl ?? lhr?.finalDisplayedUrl;
        if (!url) continue;
        const list = lhrsByUrl.get(url) ?? [];
        list.push(lhr);
        lhrsByUrl.set(url, list);
        recovered.push({ url, jsonPath: dest });
      }
      manifest = recovered;
    }

    const report = evaluateLighthouseArtifacts({ config, manifest, lhrsByUrl, assertionResults });
    if (lhciStatus !== 0) {
      report.violations.push(`lhci autorun exited with status ${lhciStatus}`);
      report.ok = false;
    }

    await fs.writeFile(path.join(absOutDir, "summary.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
    process.stdout.write(formatLighthouseSummary(report));
    if (!report.ok) process.exitCode = 1;
  } finally {
    await fs.rm(lhciWorkDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
