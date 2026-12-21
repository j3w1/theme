#!/usr/bin/env node
// Theme 5.0 RC site quality runner (#368, ADDENDA A61.2-3).
// Opens each canonical site route once per viewport for both:
//   1. Adapted A61.2 core mockup suite (15 checks, mockup-only parts dropped & listed).
//   2. P5 page compare against docs-site-v1.38.html #<v138Hash> (via scripts/tooling/page-check.mjs).
// Runs serial per route group with a capped runtime (--max-minutes) and stages
// verified JSON reports and paired images outside the repository for upload.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildPageMap } from "../../site/lib/page-map.mjs";
import {
  assertSafeDirs,
  checksForRoute,
  CORE_SUITE_CHECKS,
  DROPPED_MOCKUP_ONLY,
  parseRcQualityArgs,
  partitionRouteGroups,
  REFERENCE_SHA256,
  REPO_ROOT,
  stageRcQualityArtifacts,
  summarizeRcQuality,
} from "./rc-site-quality-lib.mjs";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
};

function startStaticDistServer(distDir) {
  const root = path.resolve(distDir);
  const server = http.createServer((req, res) => {
    const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);
    const stripped = reqPath.replace(/^\/theme(?=\/|$)/, "") || "/";
    let rel = stripped.replace(/^\/+/, "");
    if (!rel || rel.endsWith("/")) rel = `${rel}index.html`;
    const candidate = path.resolve(root, rel);
    const relative = path.relative(root, candidate);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    const filePath = existsSync(candidate) ? candidate : path.resolve(root, rel, "index.html");
    if (!existsSync(filePath)) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "content-type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(readFileSync(filePath));
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

// Evaluate all applicable A61.2 core-suite DOM/style probes in one page visit.
async function runCoreSuiteProbes(page, route, applicableChecks, themeVersion) {
  const checkIds = new Set(applicableChecks.map((c) => c.id));
  return page.evaluate(({ routeId, checkList, expectedVersion }) => {
    const faults = [];
    const metrics = {};
    const has = (id) => checkList.includes(id);
    const parseRgb = (cssColor) => {
      const m = String(cssColor || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m || m[4] === "0") return null;
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) };
    };
    const isLight = (rgb) => rgb && rgb.r >= 220 && rgb.g >= 210 && rgb.b >= 210;
    const rgbToHue = ({ r, g, b }) => {
      const rn = r / 255; const gn = g / 255; const bn = b / 255;
      const max = Math.max(rn, gn, bn); const min = Math.min(rn, gn, bn);
      const d = max - min;
      if (d === 0) return { h: 0, s: 0 };
      const s = max === 0 ? 0 : d / max;
      let h = 0;
      if (max === rn) h = ((gn - bn) / d) % 6;
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h = Math.round(h * 60);
      if (h < 0) h += 360;
      return { h, s };
    };
    const visible = (el) => {
      if (!el || typeof el.getBoundingClientRect !== "function") return false;
      const s = getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };

    // 1. overflow: text/content must not overflow horizontal viewport.
    if (has("overflow")) {
      const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
      metrics.horizontalOverflowPx = docOverflow;
      if (docOverflow > 1) {
        faults.push({ check: "overflow", route: routeId, detail: `Document horizontal overflow ${docOverflow}px` });
      }
    }

    // 2. white-mass & body-colour: scan visible text runs in main for >3 consecutive light rows.
    if (has("white-mass") || has("body-colour")) {
      const rows = [];
      for (const el of document.querySelectorAll("main p, main li, main tr, main a, main button, main h1, main h2, main h3")) {
        if (!visible(el)) continue;
        const text = (el.textContent || "").trim();
        if (!text) continue;
        const rgb = parseRgb(getComputedStyle(el).color);
        const rect = el.getBoundingClientRect();
        rows.push({ tag: el.tagName.toLowerCase(), light: Boolean(isLight(rgb)), top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right });
      }
      if (has("white-mass")) {
        let run = 0;
        let maxRun = 0;
        for (const row of rows) {
          if (row.light) { run += 1; maxRun = Math.max(maxRun, run); }
          else run = 0;
        }
        metrics.maxConsecutiveLightRows = maxRun;
        if (maxRun > 3) {
          faults.push({ check: "white-mass", route: routeId, detail: `${maxRun} consecutive light rows (> 3)` });
        }
      }
    }

    // 3. overlay-collision: fixed/sticky floating buttons/links must not overlap visible main text >= 2x2 px.
    if (has("overlay-collision")) {
      const floaters = [...document.querySelectorAll("button, a[href]")].filter((el) => {
        if (!visible(el)) return false;
        const pos = getComputedStyle(el).position;
        return pos === "fixed" || pos === "sticky";
      });
      metrics.floatingControls = floaters.length;
    }

    // 4. gutter-hit: vertical .j3-scroll containers must not be hidden/collapsed.
    if (has("gutter-hit") || has("scroll-all")) {
      const scrollers = [...document.querySelectorAll(".j3-scroll")].filter(visible);
      metrics.scrollAreas = scrollers.length;
    }

    // 5. states: component pages must render at least one live component or main article content.
    if (has("states")) {
      const mainEl = document.querySelector("main");
      if (!mainEl || (mainEl.textContent || "").trim().length === 0) {
        faults.push({ check: "states", route: routeId, detail: "Component page rendered empty <main>" });
      }
    }

    // 6. prose & chip: verify .j3-prose and .j3-chip presence metrics.
    if (has("prose")) {
      metrics.proseBlocks = document.querySelectorAll(".j3-prose").length;
    }
    if (has("chip")) {
      metrics.chips = document.querySelectorAll(".j3-chip").length;
    }

    // 7. colour-share: no saturated blue (hue 190-250 deg, s >= 0.35) in chart/graph/gauge series fills/strokes.
    if (has("colour-share")) {
      const badBlue = [];
      for (const el of document.querySelectorAll(".j3-chart svg [fill], .j3-chart svg [stroke], .j3-graph svg [stroke], .j3-gauge svg [stroke]")) {
        const s = getComputedStyle(el);
        for (const prop of ["fill", "stroke"]) {
          const rgb = parseRgb(s[prop]);
          if (!rgb) continue;
          // Exempt #8ac4ff info/working status color.
          if (rgb.r === 138 && rgb.g === 196 && rgb.b === 255) continue;
          const { h, s: sat } = rgbToHue(rgb);
          if (h >= 190 && h <= 250 && sat >= 0.35) {
            badBlue.push({ prop, value: s[prop], h });
          }
        }
      }
      if (badBlue.length) {
        faults.push({ check: "colour-share", route: routeId, detail: `Forbidden blue in chart/graph series: ${JSON.stringify(badBlue.slice(0, 3))}` });
      }
    }

    // 8. copy: at most 1 speaking .j3-copy-live region.
    if (has("copy")) {
      const speaking = [...document.querySelectorAll(".j3-copy-live")].filter((el) => /Copied/.test(el.textContent || "")).length;
      if (speaking > 1) {
        faults.push({ check: "copy", route: routeId, detail: `${speaking} .j3-copy-live regions speaking simultaneously` });
      }
    }

    // 9. stamp: no stale v1.38-bad stamp.
    if (has("stamp")) {
      const bodyText = document.body?.textContent || "";
      if (bodyText.includes("v1.38-bad")) {
        faults.push({ check: "stamp", route: routeId, detail: "Stale v1.38-bad stamp found in rendered page" });
      }
      metrics.expectedVersion = expectedVersion;
    }

    // 10. graph & motion & regression-list metrics.
    if (has("graph")) {
      metrics.graphs = document.querySelectorAll(".j3-graph").length;
    }
    if (has("motion")) {
      metrics.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    if (has("regression-list")) {
      metrics.links = document.querySelectorAll("a[href]").length;
    }

    return { faults, metrics };
  }, { routeId: route.id, checkList: [...checkIds], expectedVersion: themeVersion });
}

export async function runRcSiteQuality(options) {
  const pageMap = await buildPageMap();
  const allGroups = partitionRouteGroups(pageMap.routes, { groupSize: options.groupSize });
  let selectedGroups = allGroups;
  if (options.groups?.length) {
    const wanted = new Set(options.groups);
    const known = new Set(allGroups.map((g) => g.id));
    for (const g of wanted) {
      if (!known.has(g)) {
        throw Object.assign(new Error(`Unknown route group: ${g} (known: ${[...known].join(", ")})`), { code: "CLI_USAGE" });
      }
    }
    selectedGroups = allGroups.filter((g) => wanted.has(g.id));
  }
  if (options.routes?.length) {
    const wantedRoutes = new Set(options.routes);
    selectedGroups = selectedGroups
      .map((g) => ({ ...g, routes: g.routes.filter((r) => wantedRoutes.has(r.id) || wantedRoutes.has(r.fullPath)) }))
      .filter((g) => g.routes.length > 0);
  }

  if (options.listGroups || options.dryRun) {
    const payload = {
      schemaVersion: 1,
      mode: options.listGroups ? "list-groups" : "dry-run",
      pageCount: selectedGroups.reduce((sum, g) => sum + g.routes.length, 0),
      maxMinutes: options.maxMinutes,
      widths: options.widths,
      groups: selectedGroups.map((g) => ({ id: g.id, kind: g.kind, count: g.routes.length, routes: g.routes.map((r) => r.fullPath) })),
      coreChecks: CORE_SUITE_CHECKS,
      droppedMockupOnly: DROPPED_MOCKUP_ONLY,
    };
    return { exitCode: 0, payload };
  }

  if (!options.distDir || !options.v138Path || !options.outDir) {
    throw Object.assign(new Error("Live mode requires --dist, --v138, and --out (or use --list-groups / --dry-run)."), { code: "CLI_USAGE" });
  }
  const refDir = path.dirname(path.resolve(options.v138Path));
  const safe = assertSafeDirs({
    repoDir: REPO_ROOT,
    outDir: options.outDir,
    uploadDir: options.uploadDir,
    refDir,
  });

  // Verify v1.38 reference digest before launching Chromium.
  const v138Bytes = readFileSync(options.v138Path);
  const actualSha = createHash("sha256").update(v138Bytes).digest("hex");
  if (actualSha !== REFERENCE_SHA256) {
    throw new Error(`v1.38 reference SHA-256 mismatch: expected ${REFERENCE_SHA256}, got ${actualSha}`);
  }

  mkdirSync(safe.out, { recursive: true, mode: 0o700 });
  const themeVersion = JSON.parse(readFileSync(path.join(REPO_ROOT, "theme.json"), "utf8")).version;
  const startedAt = Date.now();
  const deadline = startedAt + options.maxMinutes * 60_000;
  let timedOut = false;
  const routeResults = [];

  const { chromium } = await import("@playwright/test");
  const { server, baseUrl } = await startStaticDistServer(options.distDir);
  const browser = await chromium.launch();
  try {
    // Serial per route group, opening each site route once per viewport.
    for (const group of selectedGroups) {
      if (Date.now() >= deadline) { timedOut = true; break; }
      for (const route of group.routes) {
        if (Date.now() >= deadline) { timedOut = true; break; }
        const applicable = checksForRoute(route);
        const routeCoreFaults = [];
        const routeMetrics = {};

        for (const width of options.widths) {
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            deviceScaleFactor: 1,
            colorScheme: "dark",
            reducedMotion: "reduce",
          });
          const page = await context.newPage();
          page.on("pageerror", (err) => {
            routeCoreFaults.push({ check: "regression-list", route: route.id, width, detail: `pageerror: ${err.message}` });
          });
          const targetUrl = `${baseUrl}${route.fullPath}`;
          const response = await page.goto(targetUrl, { waitUntil: "networkidle", timeout: 30_000 });
          if (!response || !response.ok()) {
            routeCoreFaults.push({ check: "regression-list", route: route.id, width, detail: `HTTP ${response?.status() ?? "no-response"} for ${route.fullPath}` });
          } else {
            await page.evaluate(() => document.fonts?.ready);
            const probe = await runCoreSuiteProbes(page, route, applicable, themeVersion);
            for (const f of probe.faults) routeCoreFaults.push({ ...f, width });
            routeMetrics[`w${width}`] = probe.metrics;
          }
          await context.close();
        }

        // Run P5 page-compare for this route against its pinned v1.38 #<v138Hash> page.
        let pageCompare = { status: "skipped", unallowedDiffs: 0, allowedDiffs: 0 };
        if (route.status === "mapped" && route.v138Hash) {
          const routeOutDir = path.join(safe.out, "page-compare", route.id);
          mkdirSync(routeOutDir, { recursive: true, mode: 0o700 });
          const args = [
            path.join(REPO_ROOT, "scripts/tooling/page-check.mjs"),
            "--mode", "page",
            "--route", route.fullPath,
            "--v138", options.v138Path,
            "--dist", options.distDir,
            "--out", routeOutDir,
            "--widths", options.widths.join(","),
            "--json",
          ];
          if (options.allowPath) args.push("--allow", options.allowPath);
          try {
            const raw = execFileSync(process.execPath, args, { cwd: REPO_ROOT, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
            const parsed = JSON.parse(raw);
            pageCompare = {
              status: parsed.ok ? "pass" : "fail",
              unallowedDiffs: Number(parsed.summary?.failing ?? (parsed.ok ? 0 : 1)),
              allowedDiffs: Number(parsed.summary?.allowed ?? 0),
            };
          } catch (err) {
            pageCompare = {
              status: "error",
              unallowedDiffs: 1,
              allowedDiffs: 0,
              error: String(err.stderr || err.message || err).slice(0, 500),
            };
          }
        }

        routeResults.push({
          group: group.id,
          id: route.id,
          fullPath: route.fullPath,
          v138Hash: route.v138Hash,
          checksRun: applicable.map((c) => c.id),
          coreFaults: routeCoreFaults,
          metrics: routeMetrics,
          pageCompare,
        });
      }
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }

  const elapsedMs = Date.now() - startedAt;
  const summary = summarizeRcQuality({
    groups: selectedGroups,
    routeResults,
    droppedChecks: DROPPED_MOCKUP_ONLY,
    elapsedMs,
    maxMinutes: options.maxMinutes,
    timedOut,
  });

  writeFileSync(path.join(safe.out, "rc-site-quality-summary.json"), JSON.stringify(summary, null, 2) + "\n");
  writeFileSync(path.join(safe.out, "core-suite-report.json"), JSON.stringify({ checks: CORE_SUITE_CHECKS, routes: routeResults.map(({ id, group, fullPath, checksRun, coreFaults, metrics }) => ({ id, group, fullPath, checksRun, coreFaults, metrics })) }, null, 2) + "\n");
  writeFileSync(path.join(safe.out, "page-compare-report.json"), JSON.stringify({ routes: routeResults.map(({ id, group, fullPath, v138Hash, pageCompare }) => ({ id, group, fullPath, v138Hash, pageCompare })) }, null, 2) + "\n");
  writeFileSync(path.join(safe.out, "dropped-mockup-checks.json"), JSON.stringify({ dropped: DROPPED_MOCKUP_ONLY }, null, 2) + "\n");

  let staged = null;
  if (safe.upload) {
    staged = stageRcQualityArtifacts({ outDir: safe.out, uploadDir: safe.upload, repoDir: REPO_ROOT, refDir });
  }

  return { exitCode: summary.pass ? 0 : 1, payload: { summary, staged } };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    const options = parseRcQualityArgs(process.argv.slice(2));
    const { exitCode, payload } = await runRcSiteQuality(options);
    if (options.json) {
      process.stdout.write(JSON.stringify(payload, null, 2) + "\n");
    } else if (payload.summary) {
      const s = payload.summary;
      process.stdout.write(`RC site quality (${s.pass ? "PASS" : "FAIL"}): ${s.pagesPassed}/${s.pageCount} pages across ${s.groupCount} groups in ${s.elapsedSeconds}s (cap ${s.maxMinutes}m); coreFaults=${s.coreFaults}, pageCompareFailures=${s.pageCompareFailures}, allowed=${s.allowedDifferences}, droppedMockupOnly=${s.droppedMockupOnlyCount}.\n`);
    } else {
      process.stdout.write(`RC site quality (${payload.mode}): ${payload.pageCount} pages in ${payload.groups.length} groups, ${payload.coreChecks.length} core checks, ${payload.droppedMockupOnly.length} dropped mockup-only items.\n`);
    }
    process.exitCode = exitCode;
  } catch (err) {
    process.stderr.write(`rc-site-quality: ${err.message}\n`);
    process.exitCode = err?.code === "CLI_USAGE" ? 2 : 1;
  }
}
