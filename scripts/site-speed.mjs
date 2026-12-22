#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { parse } from "parse5";
import { attribute, walkMarkup } from "./lib/markup.mjs";
import { listen, send, serveTree } from "./tooling/static-server.mjs";
import { buildRouteTable, SITE_BASE } from "../site/lib/routes.mjs";
import { SAMPLED_SPEED_ROUTES, socialImageSlug, SPEED_BUDGETS } from "../site/lib/seo.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sizeRecordPath = path.join(rootDir, "site/speed-sizes.json");
const isReportOnly = (kind) => SPEED_BUDGETS.reportOnlySizes.includes(kind);

/** Largest value per report-only size, with its change from the recorded run (A173). */
export function reportSizes(rows, sizes, recorded = {}) {
  return sizes.map(([metric, budget, read]) => {
    const values = rows.map((row) => read(row)).filter((value) => typeof value === "number");
    const bytes = values.length ? Math.max(...values) : null;
    const previous = recorded[metric] ?? null;
    return {
      metric,
      bytes,
      budget,
      overBudget: bytes !== null && bytes > budget,
      previous,
      change: bytes === null || previous === null ? null : bytes - previous,
    };
  });
}

async function readSizeRecord() {
  try {
    return JSON.parse(await fs.readFile(sizeRecordPath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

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
  let record = false;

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
    } else if (arg === "--record") {
      if (record) {
        throw new Error("Duplicate --record option");
      }
      record = true;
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

  return { mode, asJson, outPath, distPath, ...(record ? { record } : {}) };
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
      ["cssGzipBytes", cssGzipBytes, SPEED_BUDGETS.gzipBytes.css, "stylesheet"],
      ["jsGzipBytes", jsGzipBytes, SPEED_BUDGETS.gzipBytes.js, "script"],
      ["totalGzipBytes", totalGzipBytes, SPEED_BUDGETS.gzipBytes.total, "total"],
      ["socialImageBytes", socialImageBytes, SPEED_BUDGETS.gzipBytes.socialImage],
      ["htmlRawBytes", htmlRawBytes, SPEED_BUDGETS.lighthouse.transferBytes.document],
      ["cssRawBytes", cssRawBytes, SPEED_BUDGETS.lighthouse.transferBytes.stylesheet, "stylesheet"],
      ["jsRawBytes", jsRawBytes, SPEED_BUDGETS.lighthouse.transferBytes.script, "script"],
      ["totalRawBytes", totalRawBytes, SPEED_BUDGETS.lighthouse.transferBytes.total, "total"],
    ];
    for (const [metric, actual, maxAllowed, kind] of checks) {
      if (actual > maxAllowed && !isReportOnly(kind)) {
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

  const { gzipBytes, lighthouse } = SPEED_BUDGETS;
  const sizes = reportSizes(measuredRoutes, [
    ["cssGzipBytes", gzipBytes.css, (r) => r.cssGzipBytes],
    ["jsGzipBytes", gzipBytes.js, (r) => r.jsGzipBytes],
    ["totalGzipBytes", gzipBytes.total, (r) => r.totalGzipBytes],
    ["cssRawBytes", lighthouse.transferBytes.stylesheet, (r) => r.cssRawBytes],
    ["jsRawBytes", lighthouse.transferBytes.script, (r) => r.jsRawBytes],
    ["totalRawBytes", lighthouse.transferBytes.total, (r) => r.totalRawBytes],
  ], (await readSizeRecord()).budgets);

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
    sizes,
    violations,
  };
}

async function loadLighthouseBudgets(lighthousercPath) {
  const lh = JSON.parse(await fs.readFile(lighthousercPath, "utf8"));
  const assertions = lh?.ci?.assert?.assertions ?? {};
  const maxOf = (key, fallback) => {
    const entry = assertions[key];
    const value = Array.isArray(entry) ? entry[1]?.maxNumericValue : undefined;
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
  };
  return {
    fcpMs: maxOf("first-contentful-paint", SPEED_BUDGETS.lighthouse.metricsMs.firstContentfulPaint),
    lcpMs: maxOf("largest-contentful-paint", SPEED_BUDGETS.lighthouse.metricsMs.largestContentfulPaint),
    cls: maxOf("cumulative-layout-shift", SPEED_BUDGETS.lighthouse.cumulativeLayoutShift),
    tbtMs: maxOf("total-blocking-time", SPEED_BUDGETS.lighthouse.metricsMs.totalBlockingTime),
    transferBytes: {
      document: maxOf("resource-summary:document:size", SPEED_BUDGETS.lighthouse.transferBytes.document),
      stylesheet: maxOf("resource-summary:stylesheet:size", SPEED_BUDGETS.lighthouse.transferBytes.stylesheet),
      script: maxOf("resource-summary:script:size", SPEED_BUDGETS.lighthouse.transferBytes.script),
      total: maxOf("resource-summary:total:size", SPEED_BUDGETS.lighthouse.transferBytes.total),
    },
    interactionLatencyMs: SPEED_BUDGETS.lab.interactionLatencyBudgetMs,
  };
}

async function defaultLaunchBrowser() {
  const { chromium } = await import("@playwright/test");
  return chromium.launch({ headless: true });
}

export async function measureInteractionLatency({
  distDir = path.join(rootDir, "dist"),
  routes = SAMPLED_SPEED_ROUTES,
  lighthousercPath = path.join(rootDir, "lighthouserc.json"),
  launchBrowser = defaultLaunchBrowser,
} = {}) {
  const [routeTable, lhBudgets] = await Promise.all([
    buildRouteTable(),
    loadLighthouseBudgets(lighthousercPath),
  ]);
  const titlesByFullPath = Object.fromEntries(routeTable.routes.map((r) => [r.fullPath, r.title]));

  const notFound = async (res) => {
    try {
      send(res, 404, "text/html; charset=utf-8", await fs.readFile(path.join(distDir, "404.html")));
    } catch {
      send(res, 404, null, "404");
    }
  };
  const server = serveTree({ root: distDir, base: SITE_BASE, notFound });
  await listen(server, 0, "127.0.0.1", "site-speed");
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const origin = `http://127.0.0.1:${port}`;

  const violations = [];
  const results = [];
  let browser;
  let primaryError = null;
  let browserCloseError = null;
  let serverCloseError = null;

  try {
    try {
      browser = await launchBrowser();

      for (const fullPath of routes) {
        const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        let routeError = null;
        try {
          const page = await context.newPage();
          await page.addInitScript(() => {
            const state = {
              fcpMs: null,
              lcpMs: null,
              cls: 0,
              longTasks: [],
            };
            window.__j3SpeedMetrics = state;
            try {
              new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                  if (entry.name === "first-contentful-paint") {
                    state.fcpMs = entry.startTime;
                  }
                }
              }).observe({ type: "paint", buffered: true });
            } catch {}
            try {
              new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                  state.lcpMs = entry.startTime;
                }
              }).observe({ type: "largest-contentful-paint", buffered: true });
            } catch {}
            try {
              new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                  if (!entry.hadRecentInput) {
                    state.cls += entry.value;
                  }
                }
              }).observe({ type: "layout-shift", buffered: true });
            } catch {}
            try {
              new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                  state.longTasks.push({ startTime: entry.startTime, duration: entry.duration });
                }
              }).observe({ type: "longtask", buffered: true });
            } catch {}
          });

          const targetUrl = `${origin}${fullPath}`;
          const response = await page.goto(targetUrl, { waitUntil: "networkidle" });
          if (!response || response.status() !== 200) {
            violations.push(`${fullPath}: unexpected HTTP status ${response?.status() ?? "none"}`);
            continue;
          }

          const collected = await page.evaluate(
            async ({ currentPath, siteBase, routeTitles }) => {
              await new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve)),
              );
              const state = window.__j3SpeedMetrics ?? {
                fcpMs: null,
                lcpMs: null,
                cls: 0,
                longTasks: [],
              };

              const paintEntries = performance.getEntriesByName("first-contentful-paint");
              const rawFcp = state.fcpMs ?? paintEntries[0]?.startTime ?? null;
              const rawLcp = state.lcpMs;
              const rawCls = state.cls ?? 0;
              const rawTbt = (state.longTasks ?? []).reduce(
                (sum, task) => sum + Math.max(0, (task.duration ?? 0) - 50),
                0,
              );

              const navEntry = performance.getEntriesByType("navigation")[0];
              const documentBytes = Math.round(
                (navEntry?.transferSize || navEntry?.encodedBodySize || 0),
              );
              let stylesheetBytes = 0;
              let scriptBytes = 0;
              let otherResourceBytes = 0;
              for (const entry of performance.getEntriesByType("resource")) {
                const size = Math.round(entry.transferSize || entry.encodedBodySize || 0);
                let pathname = "";
                try {
                  pathname = new URL(entry.name, window.location.origin).pathname;
                } catch {}
                if (pathname.endsWith(".css")) {
                  stylesheetBytes += size;
                } else if (pathname.endsWith(".js") || pathname.endsWith(".mjs")) {
                  scriptBytes += size;
                } else {
                  otherResourceBytes += size;
                }
              }
              const totalBytes = documentBytes + stylesheetBytes + scriptBytes + otherResourceBytes;

              const currentH1 = document.querySelector("main#main h1")?.textContent?.trim() ?? "";
              let navCandidate = null;
              for (const [scopeSelector, scope] of [
                ["header", document.querySelector("header")],
                ["main#main", document.querySelector("main#main")],
              ]) {
                if (!scope || navCandidate) continue;
                const anchors = scope.querySelectorAll("a[href]");
                for (const anchor of anchors) {
                  const rawHref = anchor.getAttribute("href");
                  if (!rawHref || rawHref.startsWith("#")) continue;
                  let resolved;
                  try {
                    resolved = new URL(anchor.href, window.location.origin);
                  } catch {
                    continue;
                  }
                  if (resolved.origin !== window.location.origin) continue;
                  if (!resolved.pathname.startsWith(siteBase)) continue;
                  if (resolved.pathname === currentPath) continue;
                  const targetTitle = routeTitles[resolved.pathname];
                  if (!targetTitle || targetTitle === currentH1) continue;
                  const rect = anchor.getBoundingClientRect();
                  if (rect.width <= 0 || rect.height <= 0) continue;
                  navCandidate = {
                    selector: `${scopeSelector} a[href=${JSON.stringify(rawHref)}]`,
                    targetPathname: resolved.pathname,
                    targetTitle,
                  };
                  break;
                }
              }

              return {
                fcpMs: rawFcp === null ? null : Math.round(rawFcp * 100) / 100,
                lcpMs: rawLcp === null ? null : Math.round(rawLcp * 100) / 100,
                cls: Math.round(rawCls * 10000) / 10000,
                tbtMs: Math.round(rawTbt * 100) / 100,
                transferBytes: {
                  document: documentBytes,
                  stylesheet: stylesheetBytes,
                  script: scriptBytes,
                  total: totalBytes,
                },
                navCandidate,
              };
            },
            { currentPath: fullPath, siteBase: SITE_BASE, routeTitles: titlesByFullPath },
          );

          const { fcpMs, lcpMs, cls, tbtMs, transferBytes, navCandidate } = collected;
          let labInteractionLatencyMs = null;
          let interactionVerified = false;
          let interactionTargetRoute = navCandidate?.targetPathname ?? null;

          if (!navCandidate) {
            violations.push(
              `${fullPath}: no real interactive navigation link found in <header> or <main>`,
            );
          } else {
            try {
              await page.evaluate(
                ({ expectedPath, expectedTitle }) => {
                  const tracker = { trustedClickStart: null };
                  tracker.done = new Promise((resolve, reject) => {
                    let settled = false;
                    const timeoutId = setTimeout(() => {
                      if (settled) return;
                      settled = true;
                      observer.disconnect();
                      reject(
                        new Error(
                          `Timed out waiting for navigation to ${expectedPath} with h1 "${expectedTitle}"`,
                        ),
                      );
                    }, 5000);
                    const finishIfReady = () => {
                      if (settled || tracker.trustedClickStart === null) return;
                      if (
                        window.location.pathname === expectedPath &&
                        document.querySelector("main#main h1")?.textContent?.trim() ===
                          expectedTitle
                      ) {
                        settled = true;
                        observer.disconnect();
                        clearTimeout(timeoutId);
                        requestAnimationFrame(() =>
                          requestAnimationFrame(() => {
                            const end = performance.now();
                            resolve({
                              latencyMs:
                                Math.round(Math.max(0, end - tracker.trustedClickStart) * 100) /
                                100,
                              trusted: true,
                            });
                          }),
                        );
                      }
                    };
                    const observer = new MutationObserver(finishIfReady);
                    observer.observe(document.documentElement, {
                      childList: true,
                      subtree: true,
                      characterData: true,
                    });
                    window.addEventListener("popstate", finishIfReady);
                    window.addEventListener(
                      "click",
                      (event) => {
                        if (event.isTrusted && tracker.trustedClickStart === null) {
                          tracker.trustedClickStart = performance.now();
                          finishIfReady();
                        }
                      },
                      { capture: true },
                    );
                  });
                  window.__j3Interaction = tracker;
                },
                {
                  expectedPath: navCandidate.targetPathname,
                  expectedTitle: navCandidate.targetTitle,
                },
              );

              const linkLocator = page.locator(navCandidate.selector).first();
              await linkLocator.click();
              const outcome = await page.evaluate(() => window.__j3Interaction.done);
              if (!outcome?.trusted || typeof outcome.latencyMs !== "number") {
                throw new Error("Trusted click interaction did not complete");
              }
              labInteractionLatencyMs = outcome.latencyMs;
              interactionVerified = true;
            } catch (interactionErr) {
              violations.push(
                `${fullPath}: trusted interactive navigation to ${navCandidate.targetPathname} failed (${interactionErr.message})`,
              );
            }
          }

          if (fcpMs === null) {
            violations.push(`${fullPath}: missing first-contentful-paint measurement`);
          } else if (fcpMs > lhBudgets.fcpMs) {
            violations.push(
              `${fullPath}: first-contentful-paint (${fcpMs}ms) exceeds budget (${lhBudgets.fcpMs}ms)`,
            );
          }

          if (lcpMs === null) {
            violations.push(`${fullPath}: missing largest-contentful-paint measurement`);
          } else if (lcpMs > lhBudgets.lcpMs) {
            violations.push(
              `${fullPath}: largest-contentful-paint (${lcpMs}ms) exceeds budget (${lhBudgets.lcpMs}ms)`,
            );
          }

          if (cls > lhBudgets.cls) {
            violations.push(
              `${fullPath}: cumulative-layout-shift (${cls}) exceeds budget (${lhBudgets.cls})`,
            );
          }

          if (tbtMs > lhBudgets.tbtMs) {
            violations.push(
              `${fullPath}: total-blocking-time (${tbtMs}ms) exceeds budget (${lhBudgets.tbtMs}ms)`,
            );
          }

          for (const [kind, actual, maxAllowed] of [
            ["document", transferBytes.document, lhBudgets.transferBytes.document],
            ["stylesheet", transferBytes.stylesheet, lhBudgets.transferBytes.stylesheet],
            ["script", transferBytes.script, lhBudgets.transferBytes.script],
            ["total", transferBytes.total, lhBudgets.transferBytes.total],
          ]) {
            if (actual > maxAllowed && !isReportOnly(kind)) {
              violations.push(
                `${fullPath}: transferBytes.${kind} (${actual}) exceeds budget (${maxAllowed})`,
              );
            }
          }

          if (
            labInteractionLatencyMs !== null &&
            labInteractionLatencyMs > lhBudgets.interactionLatencyMs
          ) {
            violations.push(
              `${fullPath}: lab interaction latency (${labInteractionLatencyMs}ms) exceeds budget (${lhBudgets.interactionLatencyMs}ms)`,
            );
          }

          results.push({
            route: fullPath,
            fcpMs,
            lcpMs,
            cls,
            tbtMs,
            transferBytes,
            labInteractionLatencyMs,
            interactionTargetRoute,
            interactionVerified,
          });
        } catch (err) {
          routeError = err;
          throw err;
        } finally {
          try {
            await context.close();
          } catch (ctxCloseErr) {
            if (!routeError) throw ctxCloseErr;
          }
        }
      }
    } catch (err) {
      primaryError = err;
    } finally {
      if (browser) {
        try {
          await browser.close();
        } catch (closeErr) {
          browserCloseError = closeErr;
        }
      }
    }
  } finally {
    try {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    } catch (closeErr) {
      serverCloseError = closeErr;
    }
  }

  if (primaryError) throw primaryError;
  if (browserCloseError) throw browserCloseError;
  if (serverCloseError) throw serverCloseError;

  const sizes = reportSizes(results, SPEED_BUDGETS.reportOnlySizes.map((kind) => [
    `transferBytes.${kind}`,
    lhBudgets.transferBytes[kind],
    (r) => r.transferBytes?.[kind],
  ]), (await readSizeRecord()).measure);

  return {
    schemaVersion: 1,
    mode: "measure",
    ok: violations.length === 0,
    sampledRoutes: [...routes],
    budgets: SPEED_BUDGETS,
    fieldINP: { ...UNMEASURED_FIELD_INP },
    measured: {
      routes: results,
    },
    sizes,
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
      lines.push(
        `${r.route} | fcp=${r.fcpMs}ms lcp=${r.lcpMs}ms cls=${r.cls} tbt=${r.tbtMs}ms doc=${r.transferBytes?.document}B css=${r.transferBytes?.stylesheet}B js=${r.transferBytes?.script}B total=${r.transferBytes?.total}B click=${r.labInteractionLatencyMs}ms -> ${r.interactionTargetRoute}`,
      );
    }
  }
  lines.push("", "Sizes, report-only until the 5.0 release candidate (largest sampled page):");
  for (const s of report.sizes) {
    const change = s.change === null ? "no recorded run" : `${s.change >= 0 ? "+" : ""}${s.change}B from the recorded run`;
    lines.push(`- ${s.metric} ${s.bytes}B (${change}); limit ${s.budget}B${s.overBudget ? ", over" : ""}`);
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

  if (options.record) {
    const recorded = await readSizeRecord();
    recorded[report.mode] = Object.fromEntries(report.sizes.map((s) => [s.metric, s.bytes]));
    await fs.writeFile(sizeRecordPath, `${JSON.stringify(recorded, null, 2)}\n`, "utf8");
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
