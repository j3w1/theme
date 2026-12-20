#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { parse } from "parse5";
import { attribute, walkMarkup } from "./lib/markup.mjs";
import { listen, serveTree } from "./tooling/static-server.mjs";
import { buildRouteTable, SITE_BASE } from "../site/lib/routes.mjs";
import { SAMPLED_SPEED_ROUTES, socialImageSlug, SPEED_BUDGETS } from "../site/lib/seo.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Field INP must only be reported when measured from real users (CrUX / RUM).
export const UNMEASURED_FIELD_INP = Object.freeze({
  status: "not_measured",
  value: null,
});

export function parseArgs(argv) {
  let mode = null;
  let asJson = false;
  let outPath = null;
  let distPath = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--budgets" || arg === "--measure") {
      const nextMode = arg.slice(2);
      if (mode !== null) {
        throw new Error(
          mode === nextMode
            ? `Duplicate ${arg} option`
            : "Cannot combine --budgets and --measure",
        );
      }
      mode = nextMode;
    } else if (arg === "--json") {
      if (asJson) {
        throw new Error("Duplicate --json option");
      }
      asJson = true;
    } else if (arg === "--out") {
      if (outPath !== null) {
        throw new Error("Duplicate --out option");
      }
      const next = argv[i + 1];
      if (!next || next.startsWith("-") || !next.trim()) {
        throw new Error("Missing or invalid path after --out");
      }
      outPath = next;
      i += 1;
    } else if (arg === "--dist") {
      if (distPath !== null) {
        throw new Error("Duplicate --dist option");
      }
      const next = argv[i + 1];
      if (!next || next.startsWith("-") || !next.trim()) {
        throw new Error("Missing or invalid path after --dist");
      }
      distPath = next;
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (mode === null) {
    throw new Error("Missing required mode: pass --budgets or --measure");
  }

  return { mode, asJson, outPath, distPath };
}

function gzipSize(buffer) {
  return zlib.gzipSync(buffer, { level: 9 }).length;
}

function routePathToOutputHtml(fullRoutePath) {
  if (!fullRoutePath.startsWith(SITE_BASE)) {
    throw new Error(`Sampled route outside ${SITE_BASE}: ${fullRoutePath}`);
  }
  const rel = fullRoutePath.slice(SITE_BASE.length).replace(/^\/+|\/+$/g, "");
  return rel ? `${rel}/index.html` : "index.html";
}

function extractReferencedAssets(html) {
  const doc = parse(html);
  const assets = new Set();
  walkMarkup(doc, (node) => {
    for (const attrName of ["href", "src"]) {
      const val = attribute(node, attrName);
      if (val && val.startsWith(`${SITE_BASE}assets/`)) {
        assets.add(val.slice(SITE_BASE.length));
      }
    }
  });
  return [...assets].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

export async function evaluateBudgets({ distDir = path.join(rootDir, "dist") } = {}) {
  const routeTable = await buildRouteTable();
  const routesByFullPath = new Map(routeTable.routes.map((r) => [r.fullPath, r]));
  const violations = [];
  const measuredRoutes = [];
  const assetCache = new Map();

  const readAssetSizes = async (relAssetPath) => {
    if (assetCache.has(relAssetPath)) return assetCache.get(relAssetPath);
    const buf = await fs.readFile(path.join(distDir, relAssetPath));
    const entry = { raw: buf.length, gzip: gzipSize(buf) };
    assetCache.set(relAssetPath, entry);
    return entry;
  };

  for (const fullPath of SAMPLED_SPEED_ROUTES) {
    const route = routesByFullPath.get(fullPath);
    if (!route) {
      violations.push(`${fullPath}: sampled route missing from canonical route table`);
      continue;
    }

    const outputHtml = routePathToOutputHtml(fullPath);
    const htmlAbs = path.join(distDir, outputHtml);
    let htmlBuf;
    try {
      htmlBuf = await fs.readFile(htmlAbs);
    } catch {
      violations.push(`${fullPath}: missing built HTML (${outputHtml})`);
      continue;
    }

    const htmlRawBytes = htmlBuf.length;
    const htmlGzipBytes = gzipSize(htmlBuf);
    const referencedAssets = extractReferencedAssets(htmlBuf.toString("utf8"));

    let cssRawBytes = 0;
    let cssGzipBytes = 0;
    let jsRawBytes = 0;
    let jsGzipBytes = 0;

    for (const relAsset of referencedAssets) {
      let sizes;
      try {
        sizes = await readAssetSizes(relAsset);
      } catch {
        violations.push(`${fullPath}: missing referenced asset ${relAsset}`);
        continue;
      }
      if (relAsset.endsWith(".css")) {
        cssRawBytes += sizes.raw;
        cssGzipBytes += sizes.gzip;
      } else if (relAsset.endsWith(".js")) {
        jsRawBytes += sizes.raw;
        jsGzipBytes += sizes.gzip;
      }
    }

    const socialSlug = socialImageSlug(route);
    let socialImageBytes = 0;
    try {
      const pngStat = await fs.stat(path.join(distDir, "og", `${socialSlug}.png`));
      socialImageBytes = pngStat.size;
    } catch {
      violations.push(`${fullPath}: missing social image og/${socialSlug}.png`);
    }

    const totalRawBytes = htmlRawBytes + cssRawBytes + jsRawBytes;
    const totalGzipBytes = htmlGzipBytes + cssGzipBytes + jsGzipBytes;

    const checks = [
      ["htmlGzipBytes", htmlGzipBytes, SPEED_BUDGETS.gzipBytes.html],
      ["cssGzipBytes", cssGzipBytes, SPEED_BUDGETS.gzipBytes.css],
      ["jsGzipBytes", jsGzipBytes, SPEED_BUDGETS.gzipBytes.js],
      ["totalGzipBytes", totalGzipBytes, SPEED_BUDGETS.gzipBytes.total],
      ["socialImageBytes", socialImageBytes, SPEED_BUDGETS.gzipBytes.socialImage],
      ["htmlRawBytes", htmlRawBytes, SPEED_BUDGETS.lighthouse.transferBytes.document],
      ["cssRawBytes", cssRawBytes, SPEED_BUDGETS.lighthouse.transferBytes.stylesheet],
      ["jsRawBytes", jsRawBytes, SPEED_BUDGETS.lighthouse.transferBytes.script],
      ["totalRawBytes", totalRawBytes, SPEED_BUDGETS.lighthouse.transferBytes.total],
    ];
    for (const [metric, actual, maxAllowed] of checks) {
      if (actual > maxAllowed) {
        violations.push(`${fullPath}: ${metric} (${actual}) exceeds budget (${maxAllowed})`);
      }
    }

    measuredRoutes.push({
      route: fullPath,
      outputHtml,
      htmlRawBytes,
      htmlGzipBytes,
      cssRawBytes,
      cssGzipBytes,
      jsRawBytes,
      jsGzipBytes,
      totalRawBytes,
      totalGzipBytes,
      socialImageBytes,
    });
  }

  return {
    schemaVersion: 1,
    mode: "budgets",
    ok: violations.length === 0,
    sampledRoutes: [...SAMPLED_SPEED_ROUTES],
    budgets: SPEED_BUDGETS,
    fieldINP: { ...UNMEASURED_FIELD_INP },
    measured: {
      routes: measuredRoutes,
    },
    violations,
  };
}

export async function measureInteractionLatency({ distDir = path.join(rootDir, "dist") } = {}) {
  const { chromium } = await import("@playwright/test");
  const server = serveTree({ root: distDir, base: SITE_BASE });
  await listen(server, 0, "127.0.0.1", "site-speed");
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const origin = `http://127.0.0.1:${port}`;

  const violations = [];
  const results = [];
  let browser;

  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    for (const fullPath of SAMPLED_SPEED_ROUTES) {
      const targetUrl = `${origin}${fullPath}`;
      const response = await page.goto(targetUrl, { waitUntil: "load" });
      if (!response || response.status() !== 200) {
        violations.push(`${fullPath}: unexpected HTTP status ${response?.status() ?? "none"}`);
        continue;
      }

      const latencyMs = await page.evaluate(async () => {
        const target =
          document.querySelector("header nav a") ||
          document.querySelector("a[href='#main']") ||
          document.body;
        const start = performance.now();
        target.focus?.();
        target.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
        target.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return Math.round((performance.now() - start) * 100) / 100;
      });

      if (latencyMs > SPEED_BUDGETS.lab.interactionLatencyBudgetMs) {
        violations.push(
          `${fullPath}: lab interaction latency (${latencyMs}ms) exceeds budget (${SPEED_BUDGETS.lab.interactionLatencyBudgetMs}ms)`,
        );
      }

      results.push({
        route: fullPath,
        labInteractionLatencyMs: latencyMs,
      });
    }
  } finally {
    await browser?.close();
    await new Promise((resolve) => server.close(resolve));
  }

  return {
    schemaVersion: 1,
    mode: "measure",
    ok: violations.length === 0,
    sampledRoutes: [...SAMPLED_SPEED_ROUTES],
    budgets: SPEED_BUDGETS,
    fieldINP: { ...UNMEASURED_FIELD_INP },
    measured: {
      routes: results,
    },
    violations,
  };
}

function formatTextReport(report) {
  const lines = [
    `j3w1/theme site speed (${report.mode}): ${report.ok ? "OK" : "FAILED"}`,
    `Sampled routes: ${report.sampledRoutes.length}`,
    `Field INP: ${report.fieldINP.status} (${report.fieldINP.value})`,
    "",
  ];
  for (const r of report.measured.routes) {
    if (report.mode === "budgets") {
      lines.push(
        `${r.route} | html=${r.htmlGzipBytes}B css=${r.cssGzipBytes}B js=${r.jsGzipBytes}B total=${r.totalGzipBytes}B og=${r.socialImageBytes}B`,
      );
    } else {
      lines.push(`${r.route} | labInteractionLatencyMs=${r.labInteractionLatencyMs}ms`);
    }
  }
  if (report.violations.length > 0) {
    lines.push("", "Violations:", ...report.violations.map((v) => `- ${v}`));
  }
  return `${lines.join("\n")}\n`;
}

async function main(argv) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }

  const distDir = options.distPath
    ? path.resolve(process.cwd(), options.distPath)
    : path.join(rootDir, "dist");

  const report =
    options.mode === "budgets"
      ? await evaluateBudgets({ distDir })
      : await measureInteractionLatency({ distDir });

  const jsonText = `${JSON.stringify(report, null, 2)}\n`;

  if (options.outPath) {
    const resolved = path.resolve(process.cwd(), options.outPath);
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.writeFile(resolved, jsonText, "utf8");
  }

  if (options.asJson) {
    process.stdout.write(jsonText);
  } else {
    process.stdout.write(formatTextReport(report));
  }

  if (!report.ok) {
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
