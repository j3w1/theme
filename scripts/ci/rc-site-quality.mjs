#!/usr/bin/env node
// Theme 5.0 RC site quality runner (#368, ADDENDA A61.2-3).
// Opens each canonical site route ONCE per viewport on one shared local server and
// one Chromium instance for BOTH:
//   1. Adapted A61.2 core mockup suite (15 checks with real DOM/style assertions).
//   2. P5 page compare against docs-site-v1.38.html #<v138Hash> (reusing
//      captureFullScrollablePng, diffImages, and judgePageCaptures directly).
// Runs serial per route group with per-operation deadlines (--max-minutes) and
// stages verified JSON reports + paired PNGs into a fresh out-of-repo uploadDir.

import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PNG } from "pngjs";
import { buildPageMap } from "../../site/lib/page-map.mjs";
import { judgePageCaptures, stitchVerticalPngs, withDeadline } from "../../site/lib/page-check.mjs";
import { captureFullScrollablePng, diffImages } from "../tooling/page-check.mjs";
import {
  assertNoSymlinks,
  assertSafeDirs,
  checksForRoute,
  CORE_SUITE_CHECKS,
  DROPPED_MOCKUP_ONLY,
  loadAllowancesForRoute,
  parseRcQualityArgs,
  partitionRouteGroups,
  REFERENCE_SHA256,
  REPO_ROOT,
  selectPlannedGroups,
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

const V138_ROUTE_PATH = "/__parity/v138/index.html";
const CLEANUP_TIMEOUT_MS = 5_000;

function loadApprovedPaletteHexes() {
  const palettePath = path.join(REPO_ROOT, "tokens/palette.json");
  const raw = JSON.parse(readFileSync(palettePath, "utf8"));
  const hexes = new Set(["#000000", "#ffffff"]);
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (typeof node.$value === "string" && /^#[0-9a-f]{6}$/i.test(node.$value)) {
      hexes.add(node.$value.toLowerCase());
    }
    for (const val of Object.values(node)) walk(val);
  };
  walk(raw);
  return [...hexes];
}

function startUnifiedServer(distDir, v138Path) {
  const distRoot = path.resolve(distDir);
  const fontsRoot = path.join(REPO_ROOT, "fonts");
  const v138Bytes = readFileSync(v138Path);

  const server = http.createServer((req, res) => {
    const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);
    if (reqPath === V138_ROUTE_PATH) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(v138Bytes);
      return;
    }
    if (reqPath.startsWith("/__parity/fonts/") || reqPath.startsWith("/__parity/v138/dist/theme-5.0.0-v1.38/fonts/")) {
      const relFont = reqPath.replace(/^\/__parity\/(?:v138\/dist\/theme-5\.0\.0-v1\.38\/)?fonts\//, "");
      const candidate = path.resolve(fontsRoot, relFont);
      const relative = path.relative(fontsRoot, candidate);
      if (relative.startsWith("..") || path.isAbsolute(relative) || !existsSync(candidate)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(candidate).toLowerCase();
      res.writeHead(200, { "content-type": MIME_TYPES[ext] || "application/octet-stream" });
      res.end(readFileSync(candidate));
      return;
    }

    const stripped = reqPath.replace(/^\/theme(?=\/|$)/, "") || "/";
    let rel = stripped.replace(/^\/+/, "");
    if (!rel || rel.endsWith("/")) rel = `${rel}index.html`;
    const candidate = path.resolve(distRoot, rel);
    const relative = path.relative(distRoot, candidate);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    const filePath = existsSync(candidate) ? candidate : path.resolve(distRoot, rel, "index.html");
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

// Run all applicable A61.2 core-suite assertions on the ALREADY-LOADED site page.
async function runCoreSuiteProbes(page, route, applicableChecks, { themeVersion, paletteHexes, remaining }) {
  const checkList = applicableChecks.map((c) => c.id);
  return withDeadline(
    page.evaluate(({ routeId, checks, expectedVersion, approvedHexes }) => {
      const faults = [];
      const metrics = {};
      const has = (id) => checks.includes(id);
      const paletteSet = new Set(approvedHexes);

      const parseRgb = (cssColor) => {
        const m = String(cssColor || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!m || m[4] === "0") return null;
        return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) };
      };
      const toHex = ({ r, g, b }) => `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
      const isLight = (rgb) => Boolean(rgb && rgb.r >= 220 && rgb.g >= 210 && rgb.b >= 210);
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
      const intersect = (a, b) => {
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        return w > 0 && h > 0 ? { w, h } : null;
      };

      const mainEl = document.querySelector("main") || document.body;

      // Collect visible text runs via Range.getClientRects() for white-mass, overflow, and overlay-collision.
      const textRuns = [];
      if (has("white-mass") || has("overflow") || has("overlay-collision")) {
        const walker = document.createTreeWalker(mainEl, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const text = (node.textContent || "").trim();
          if (!text) continue;
          const el = node.parentElement;
          if (!el || !visible(el)) continue;
          const style = getComputedStyle(el);
          const rgb = parseRgb(style.color);
          const range = document.createRange();
          range.selectNodeContents(node);
          const rects = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
          if (!rects.length) continue;
          const isExemptHeading = Boolean(el.closest("h1, h2, h3, h4, h5, h6, figcaption, .j3-example-caption"));
          const charsPerRect = Math.max(1, Math.round(text.length / rects.length));
          for (const r of rects) {
            textRuns.push({
              el,
              rect: { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height },
              chars: charsPerRect,
              light: isLight(rgb),
              exemptWindow: isExemptHeading,
            });
          }
        }
      }

      // 1. white-mass: <= 3 consecutive light visual rows AND <= 35% light chars in any 240x240 px window (>= 40 chars).
      if (has("white-mass") && textRuns.length) {
        const sorted = [...textRuns].sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left);
        const lines = [];
        for (const run of sorted) {
          const last = lines[lines.length - 1];
          if (last && Math.abs(run.rect.top - last.top) <= Math.max(run.rect.height, last.height) * 0.6) {
            last.totalChars += run.chars;
            if (run.light) last.lightChars += run.chars;
            last.left = Math.min(last.left, run.rect.left);
            last.right = Math.max(last.right, run.rect.right);
            last.bottom = Math.max(last.bottom, run.rect.bottom);
          } else {
            lines.push({
              top: run.rect.top,
              bottom: run.rect.bottom,
              left: run.rect.left,
              right: run.rect.right,
              height: run.rect.height,
              totalChars: run.chars,
              lightChars: run.light ? run.chars : 0,
            });
          }
        }
        let consecutive = 0;
        let maxConsecutive = 0;
        for (let idx = 0; idx < lines.length; idx += 1) {
          const line = lines[idx];
          const isLightRow = line.totalChars > 0 && line.lightChars / line.totalChars >= 0.6;
          if (isLightRow) {
            if (idx > 0) {
              const prev = lines[idx - 1];
              const gap = line.top - prev.bottom;
              const overlapW = Math.min(line.right, prev.right) - Math.max(line.left, prev.left);
              const minW = Math.max(1, Math.min(line.right - line.left, prev.right - prev.left));
              if (gap <= Math.max(line.height, prev.height) && overlapW / minW >= 0.5) consecutive += 1;
              else consecutive = 1;
            } else {
              consecutive = 1;
            }
            maxConsecutive = Math.max(maxConsecutive, consecutive);
          } else {
            consecutive = 0;
          }
        }
        metrics.maxConsecutiveLightRows = maxConsecutive;
        if (maxConsecutive > 3) {
          faults.push({ check: "white-mass", route: routeId, detail: `${maxConsecutive} consecutive light visual rows (> 3)` });
        }

        // 240x240 px grid (40 px step) for windows with >= 40 chars.
        let maxWindowShare = 0;
        const maxY = Math.min(4000, Math.max(...sorted.map((r) => r.rect.bottom)));
        const maxX = Math.max(...sorted.map((r) => r.rect.right));
        for (let wy = 0; wy < maxY; wy += 40) {
          for (let wx = 0; wx < maxX; wx += 40) {
            const win = { left: wx, top: wy, right: wx + 240, bottom: wy + 240 };
            let total = 0;
            let lightCount = 0;
            for (const run of sorted) {
              if (run.rect.bottom < win.top || run.rect.top > win.bottom) continue;
              if (intersect(run.rect, win)) {
                total += run.chars;
                if (run.light && !run.exemptWindow) lightCount += run.chars;
              }
            }
            if (total >= 40) {
              const share = lightCount / total;
              if (share > maxWindowShare) maxWindowShare = share;
            }
          }
        }
        metrics.maxLightWindowShare = Number(maxWindowShare.toFixed(3));
        if (maxWindowShare > 0.35) {
          faults.push({ check: "white-mass", route: routeId, detail: `240x240 window light share ${(maxWindowShare * 100).toFixed(1)}% (> 35%)` });
        }
      }

      // 2. body-colour: every visible text element in main uses an approved palette RGB.
      if (has("body-colour")) {
        const offPalette = [];
        for (const el of mainEl.querySelectorAll("p, li, td, th, label, button, a, span, code, h1, h2, h3, h4")) {
          if (!visible(el)) continue;
          const ownText = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
          if (!ownText) continue;
          const rgb = parseRgb(getComputedStyle(el).color);
          if (!rgb) continue;
          const hex = toHex(rgb);
          if (!paletteSet.has(hex)) {
            offPalette.push({ tag: el.tagName.toLowerCase(), hex, text: ownText.slice(0, 30) });
          }
        }
        metrics.offPaletteTextCount = offPalette.length;
        if (offPalette.length) {
          faults.push({ check: "body-colour", route: routeId, detail: `Off-palette text colour: ${JSON.stringify(offPalette.slice(0, 3))}` });
        }
      }

      // 3. overflow: viewport horizontal overflow AND framed/clipped element text overflow > 1 px.
      if (has("overflow")) {
        const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
        metrics.horizontalOverflowPx = docOverflow;
        if (docOverflow > 1) {
          faults.push({ check: "overflow", route: routeId, detail: `Document horizontal overflow ${docOverflow}px` });
        }
        const clippedOverflow = [];
        for (const run of textRuns) {
          let box = run.el;
          while (box && box !== document.body) {
            const s = getComputedStyle(box);
            const hasFrame = s.overflowX === "hidden" || s.overflowX === "clip" || parseFloat(s.borderRightWidth) > 0;
            if (hasFrame) {
              const scrolls = box.scrollWidth > box.clientWidth + 1 && (s.overflowX === "auto" || s.overflowX === "scroll");
              const ellipses = s.textOverflow === "ellipsis";
              if (!scrolls && !ellipses) {
                const br = box.getBoundingClientRect();
                if (run.rect.right > br.right + 1.5 || run.rect.left < br.left - 1.5) {
                  clippedOverflow.push({ tag: box.tagName.toLowerCase(), overflowPx: Number((run.rect.right - br.right).toFixed(1)) });
                }
              }
              break;
            }
            box = box.parentElement;
          }
        }
        metrics.boxOverflowCount = clippedOverflow.length;
        if (clippedOverflow.length) {
          faults.push({ check: "overflow", route: routeId, detail: `Text overflows framed/clipped box: ${JSON.stringify(clippedOverflow.slice(0, 3))}` });
        }
      }

      // 4. overlay-collision: fixed/sticky/absolute buttons/links must not overlap visible main text >= 2x2 px.
      if (has("overlay-collision")) {
        const collisions = [];
        const floaters = [...document.querySelectorAll("button, a[href]")].filter((el) => {
          if (!visible(el)) return false;
          if (el.closest("[popover]:popover-open, dialog[open], [role='dialog'], [role='menu'], [role='listbox']")) return false;
          const pos = getComputedStyle(el).position;
          return pos === "fixed" || pos === "sticky" || pos === "absolute";
        });
        for (const f of floaters) {
          const fr = f.getBoundingClientRect();
          for (const run of textRuns) {
            if (f.contains(run.el) || run.el.contains(f)) continue;
            const ov = intersect(fr, run.rect);
            if (ov && ov.w >= 2 && ov.h >= 2) {
              collisions.push({ floater: f.tagName.toLowerCase(), w: Number(ov.w.toFixed(1)), h: Number(ov.h.toFixed(1)) });
              break;
            }
          }
        }
        metrics.overlayCollisionCount = collisions.length;
        if (collisions.length) {
          faults.push({ check: "overlay-collision", route: routeId, detail: `Floating control overlaps text: ${JSON.stringify(collisions.slice(0, 3))}` });
        }
      }

      // 5. scroll-all: visible in-page overflow auto/scroll containers with overflow must actually scroll.
      if (has("scroll-all")) {
        const stuck = [];
        for (const el of mainEl.querySelectorAll("*")) {
          if (!visible(el)) continue;
          const s = getComputedStyle(el);
          if ((s.overflowY === "auto" || s.overflowY === "scroll") && el.scrollHeight > el.clientHeight + 4) {
            const before = el.scrollTop;
            el.scrollTop = Math.min(20, el.scrollHeight - el.clientHeight);
            const after = el.scrollTop;
            el.scrollTop = before;
            if (after === before) {
              stuck.push(el.className || el.tagName.toLowerCase());
            }
          }
        }
        metrics.stuckScrollers = stuck.length;
        if (stuck.length) {
          faults.push({ check: "scroll-all", route: routeId, detail: `Scrollable container refused scrollTop advance: ${stuck.slice(0, 3).join(", ")}` });
        }
      }

      // 6. gutter-hit: vertical .j3-scroll gutter column must not be covered by unrelated elements or intruded on by controls.
      if (has("gutter-hit")) {
        const gutterFaults = [];
        for (const area of document.querySelectorAll(".j3-scroll")) {
          if (!visible(area) || area.scrollHeight <= area.clientHeight + 2) continue;
          const overlay = area.nextElementSibling?.classList.contains("j3-scroll-overlay") ? area.nextElementSibling : null;
          if (!overlay || !visible(overlay)) continue;
          const gr = overlay.getBoundingClientRect();
          const midX = gr.left + gr.width / 2;
          const midY = gr.top + gr.height / 2;
          if (midX >= 0 && midX < window.innerWidth && midY >= 0 && midY < window.innerHeight) {
            const hit = document.elementFromPoint(midX, midY);
            if (hit && !overlay.contains(hit) && !area.contains(hit)) {
              gutterFaults.push({ kind: "cover", hit: hit.tagName.toLowerCase() });
            }
          }
          for (const ctrl of area.querySelectorAll("a[href], button, input, select, textarea")) {
            if (!visible(ctrl)) continue;
            const cr = ctrl.getBoundingClientRect();
            if (cr.right > gr.left + 1 && cr.bottom > gr.top && cr.top < gr.bottom) {
              gutterFaults.push({ kind: "reserve", ctrl: ctrl.tagName.toLowerCase() });
            }
          }
        }
        metrics.gutterFaults = gutterFaults.length;
        if (gutterFaults.length) {
          faults.push({ check: "gutter-hit", route: routeId, detail: `Scroll gutter fault: ${JSON.stringify(gutterFaults.slice(0, 3))}` });
        }
      }

      // 7. states: component pages must render live component specimens.
      if (has("states")) {
        const liveSpecs = mainEl.querySelectorAll("[data-j3-cmp], [class*='j3-']").length;
        metrics.liveSpecimens = liveSpecs;
        if (liveSpecs === 0) {
          faults.push({ check: "states", route: routeId, detail: "Component page rendered zero live @j3w1/ui specimens" });
        }
      }

      // 8. prose: .j3-prose reading paragraphs stay on approved reading scale (12-18 px) and non-pure-white ink.
      if (has("prose")) {
        const proseFaults = [];
        for (const p of mainEl.querySelectorAll(".j3-prose p")) {
          if (!visible(p) || p.closest("[data-j3-cmp], .j3-example-frame")) continue;
          const s = getComputedStyle(p);
          const px = parseFloat(s.fontSize);
          const rgb = parseRgb(s.color);
          if (px < 11 || px > 20) proseFaults.push({ kind: "size", px });
          if (rgb && toHex(rgb) === "#ffffff") proseFaults.push({ kind: "pure-white" });
        }
        metrics.proseFaults = proseFaults.length;
        if (proseFaults.length) {
          faults.push({ check: "prose", route: routeId, detail: `Prose scale/ink fault: ${JSON.stringify(proseFaults.slice(0, 3))}` });
        }
      }

      // 9. chip: visible .j3-chip text stays on palette; current breadcrumb uses light ink.
      if (has("chip")) {
        const chipFaults = [];
        for (const chip of mainEl.querySelectorAll(".j3-chip")) {
          if (!visible(chip)) continue;
          const rgb = parseRgb(getComputedStyle(chip).color);
          if (rgb && !paletteSet.has(toHex(rgb))) chipFaults.push({ kind: "chip-ink", hex: toHex(rgb) });
        }
        for (const crumb of document.querySelectorAll("[aria-current='page']")) {
          if (!visible(crumb)) continue;
          const rgb = parseRgb(getComputedStyle(crumb).color);
          if (rgb && !paletteSet.has(toHex(rgb))) chipFaults.push({ kind: "crumb-ink", hex: toHex(rgb) });
        }
        metrics.chipFaults = chipFaults.length;
        if (chipFaults.length) {
          faults.push({ check: "chip", route: routeId, detail: `Chip/breadcrumb ink fault: ${JSON.stringify(chipFaults.slice(0, 3))}` });
        }
      }

      // 10. colour-share: no saturated blue (hue 190-250 deg, s >= 0.35) in data-viz marks (exempting #8ac4ff).
      if (has("colour-share")) {
        const badBlue = [];
        const vizSelector = ".j3-chart svg *, .j3-graph svg *, .j3-gauge svg *, .j3-sparkline svg *, .j3-meter svg *, .j3-treemap svg *, .j3-funnel svg *, .j3-heatmap svg *";
        for (const el of document.querySelectorAll(vizSelector)) {
          if (!/^(path|rect|circle|ellipse|polygon|polyline|line)$/i.test(el.tagName)) continue;
          const s = getComputedStyle(el);
          for (const prop of ["fill", "stroke"]) {
            const rgb = parseRgb(s[prop]);
            if (!rgb) continue;
            if (rgb.r === 138 && rgb.g === 196 && rgb.b === 255) continue;
            const { h, s: sat } = rgbToHue(rgb);
            if (h >= 190 && h <= 250 && sat >= 0.35) badBlue.push({ prop, hex: toHex(rgb), h });
          }
        }
        metrics.badBlueCount = badBlue.length;
        if (badBlue.length) {
          faults.push({ check: "colour-share", route: routeId, detail: `Forbidden blue in chart/graph series: ${JSON.stringify(badBlue.slice(0, 3))}` });
        }
      }

      // 11. graph: on graph routes, verify SVG graph exists and edges do not cross interior of non-endpoint node boxes.
      if (has("graph")) {
        const graphs = [...document.querySelectorAll(".j3-graph")].filter(visible);
        metrics.graphs = graphs.length;
        for (const g of graphs) {
          const nodes = [...g.querySelectorAll(".j3-graph-node, [data-node-id]")].filter(visible);
          const edges = [...g.querySelectorAll("path[data-edge], .j3-graph-edge")];
          if (nodes.length === 0) {
            faults.push({ check: "graph", route: routeId, detail: "Visible .j3-graph has zero rendered nodes" });
          }
          for (const edge of edges) {
            if (typeof edge.getTotalLength !== "function") continue;
            const len = edge.getTotalLength();
            if (!(len > 0)) continue;
            const mid = edge.getPointAtLength(len / 2);
            const svg = edge.ownerSVGElement;
            if (!svg) continue;
            const sr = svg.getBoundingClientRect();
            const px = sr.left + mid.x;
            const py = sr.top + mid.y;
            for (const n of nodes) {
              const nr = n.getBoundingClientRect();
              if (px > nr.left + 1 && px < nr.right - 1 && py > nr.top + 1 && py < nr.bottom - 1) {
                faults.push({ check: "graph", route: routeId, detail: "Graph edge midpoint crosses interior of node box (R07)" });
                break;
              }
            }
          }
        }
      }

      // 12. motion: under prefers-reduced-motion: reduce, interactive components must not keep long (> 50 ms) durations.
      if (has("motion")) {
        const longMotion = [];
        for (const el of document.querySelectorAll(".j3-switch *, .j3-checkbox *, .j3-radio *, .j3-disclosure *, .j3-tooltip")) {
          if (!visible(el)) continue;
          const s = getComputedStyle(el);
          for (const durStr of [s.transitionDuration, s.animationDuration]) {
            for (const part of String(durStr || "").split(",")) {
              const trimmed = part.trim();
              const ms = trimmed.endsWith("ms") ? parseFloat(trimmed) : trimmed.endsWith("s") ? parseFloat(trimmed) * 1000 : 0;
              if (ms > 50) longMotion.push({ tag: el.tagName.toLowerCase(), dur: trimmed });
            }
          }
        }
        metrics.longReducedMotionCount = longMotion.length;
        if (longMotion.length) {
          faults.push({ check: "motion", route: routeId, detail: `Long duration under prefers-reduced-motion: ${JSON.stringify(longMotion.slice(0, 3))}` });
        }
      }

      // 13. copy: <= 1 .j3-copy-live per mounted Vue app, <= 1 speaking.
      if (has("copy")) {
        const regions = [...document.querySelectorAll(".j3-copy-live")];
        const apps = [...document.querySelectorAll("[data-v-app]")].filter((x) => x.__vue_app__).length;
        const speaking = regions.filter((el) => /Copied/.test(el.textContent || "")).length;
        if (apps > 0 && regions.length > apps) {
          faults.push({ check: "copy", route: routeId, detail: `${regions.length} .j3-copy-live regions for ${apps} mounted Vue apps` });
        }
        if (speaking > 1) {
          faults.push({ check: "copy", route: routeId, detail: `${speaking} .j3-copy-live regions speaking simultaneously` });
        }
      }

      // 14. stamp: no v1.38-bad stamp; [data-theme-version] matches theme.json version when present.
      if (has("stamp")) {
        const bodyText = document.body?.textContent || "";
        if (bodyText.includes("v1.38-bad")) {
          faults.push({ check: "stamp", route: routeId, detail: "Stale v1.38-bad stamp found in rendered page" });
        }
        for (const el of document.querySelectorAll("[data-theme-version]")) {
          const v = el.getAttribute("data-theme-version");
          if (v && v !== expectedVersion) {
            faults.push({ check: "stamp", route: routeId, detail: `Version stamp ${v} !== expected ${expectedVersion}` });
          }
        }
      }

      // 15. regression-list: no retired --j3-v4-* custom properties in active stylesheets.
      if (has("regression-list")) {
        const retired = [];
        for (const sheet of document.styleSheets) {
          let rules;
          try { rules = sheet.cssRules; } catch { continue; }
          for (const rule of rules) {
            if (rule.cssText && /--j3-v4-/.test(rule.cssText)) {
              retired.push(rule.cssText.slice(0, 60));
            }
          }
        }
        if (retired.length) {
          faults.push({ check: "regression-list", route: routeId, detail: `Retired 4.0 custom property in stylesheet: ${retired[0]}` });
        }
      }

      return { faults, metrics };
    }, { routeId: route.id, checks: checkList, expectedVersion: themeVersion, approvedHexes: paletteHexes }),
    remaining(),
    `core-suite(${route.id})`,
  );
}

export async function runRcSiteQuality(options) {
  const pageMap = await buildPageMap();
  const allGroups = partitionRouteGroups(pageMap.routes, { groupSize: options.groupSize });
  const selectedGroups = selectPlannedGroups(allGroups, { groups: options.groups, routes: options.routes });
  const plannedRoutes = selectedGroups.flatMap((g) => g.routes);

  if (options.listGroups || options.dryRun) {
    const payload = {
      schemaVersion: 2,
      mode: options.listGroups ? "list-groups" : "dry-run",
      pageCount: plannedRoutes.length,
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
  const safe = assertSafeDirs({
    repoDir: REPO_ROOT,
    outDir: options.outDir,
    uploadDir: options.uploadDir,
    refPath: options.v138Path,
  });

  // Verify v1.38 reference SHA-256 before launching Chromium.
  const v138Bytes = readFileSync(safe.refFile);
  const actualSha = createHash("sha256").update(v138Bytes).digest("hex");
  if (actualSha !== REFERENCE_SHA256) {
    throw new Error(`v1.38 reference SHA-256 mismatch: expected ${REFERENCE_SHA256}, got ${actualSha}`);
  }

  mkdirSync(safe.out, { recursive: true, mode: 0o700 });
  assertNoSymlinks(safe.out);

  const themeVersion = JSON.parse(readFileSync(path.join(REPO_ROOT, "theme.json"), "utf8")).version;
  const paletteHexes = loadApprovedPaletteHexes();
  const startedAt = Date.now();
  const deadline = startedAt + options.maxMinutes * 60_000;
  const remaining = () => Math.max(0, deadline - Date.now());
  let timedOut = false;
  const routeResults = [];

  const { chromium } = await import("@playwright/test");
  const { server, baseUrl } = await startUnifiedServer(options.distDir, safe.refFile);
  const browser = await chromium.launch();
  try {
    // Serial per route group; each site route is opened ONCE per viewport for BOTH core suite AND P5 page compare.
    for (const group of selectedGroups) {
      if (remaining() <= 0) { timedOut = true; break; }
      for (const route of group.routes) {
        if (remaining() <= 0) { timedOut = true; break; }
        const applicable = checksForRoute(route);
        const routeCoreFaults = [];
        const routeMetrics = {};
        const pageCaptures = [];

        try {
          for (const width of options.widths) {
            if (remaining() <= 0) { timedOut = true; break; }
            const profile = { width, dpr: 1, scale: 1, touch: width === 412 };
            const siteCtx = await withDeadline(
              browser.newContext({
                viewport: { width, height: 900 },
                deviceScaleFactor: 1,
                colorScheme: "dark",
                reducedMotion: "reduce",
              }),
              remaining(),
              `newContext(${route.id},w${width})`,
            );
            try {
              const sitePage = await siteCtx.newPage();
              sitePage.on("pageerror", (err) => {
                routeCoreFaults.push({ check: "regression-list", route: route.id, width, detail: `pageerror: ${err.message}` });
              });
              sitePage.on("console", (msg) => {
                if (msg.type() === "error") {
                  routeCoreFaults.push({ check: "regression-list", route: route.id, width, detail: `console.error: ${msg.text()}` });
                }
              });

              const response = await withDeadline(
                sitePage.goto(`${baseUrl}${route.fullPath}`, { waitUntil: "networkidle" }),
                remaining(),
                `goto(${route.fullPath},w${width})`,
              );
              if (!response || !response.ok()) {
                const status = response?.status() ?? "no-response";
                routeCoreFaults.push({ check: "regression-list", route: route.id, width, detail: `HTTP ${status} for ${route.fullPath}` });
                pageCaptures.push({ state: "page", profile, error: `HTTP ${status} for ${route.fullPath}` });
              } else {
                await withDeadline(sitePage.evaluate(() => document.fonts?.ready), remaining(), `fonts(${route.id},w${width})`);

                // 1. Core mockup suite probes on the ALREADY-LOADED site page.
                const probe = await runCoreSuiteProbes(sitePage, route, applicable, { themeVersion, paletteHexes, remaining });
                for (const f of probe.faults) routeCoreFaults.push({ ...f, width });
                routeMetrics[`w${width}`] = probe.metrics;

                // 2. P5 page compare capture on the EXACT SAME loaded site page vs v1.38 reference.
                if (route.status === "mapped" && route.v138Hash) {
                  const siteShot = await captureFullScrollablePng(sitePage, {
                    rootSelector: "main",
                    dpr: 1,
                    remaining,
                    withDeadline,
                    stitchVerticalPngs,
                    PNG,
                  });
                  const refCtx = await withDeadline(
                    browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, colorScheme: "dark", reducedMotion: "reduce" }),
                    remaining(),
                    `refContext(${route.id},w${width})`,
                  );
                  try {
                    const refPage = await refCtx.newPage();
                    await withDeadline(
                      refPage.goto(`${baseUrl}${V138_ROUTE_PATH}#${route.v138Hash}`, { waitUntil: "networkidle" }),
                      remaining(),
                      `refGoto(${route.v138Hash},w${width})`,
                    );
                    await withDeadline(refPage.evaluate(() => document.fonts?.ready), remaining(), `refFonts(${route.id},w${width})`);
                    const refShot = await captureFullScrollablePng(refPage, {
                      rootSelector: "main",
                      dpr: 1,
                      remaining,
                      withDeadline,
                      stitchVerticalPngs,
                      PNG,
                    });
                    const diff = diffImages(refShot.png, siteShot.png, { PNG });
                    const cap = {
                      state: "page",
                      profile,
                      v138Size: `${refShot.width}x${refShot.height}`,
                      kitSize: `${siteShot.width}x${siteShot.height}`,
                      v138Sha256: createHash("sha256").update(refShot.png).digest("hex"),
                      kitSha256: createHash("sha256").update(siteShot.png).digest("hex"),
                      changed: diff.changed,
                      total: diff.total,
                      maxChannelDelta: diff.maxChannelDelta,
                      valueDiffs: [],
                      rectDiffs: [],
                    };
                    if (diff.changed > 0) {
                      const pairDir = path.join(safe.out, "page-compare", `${route.id}-w${width}`);
                      mkdirSync(pairDir, { recursive: true, mode: 0o700 });
                      writeFileSync(path.join(pairDir, "v138.png"), refShot.png, { mode: 0o600 });
                      writeFileSync(path.join(pairDir, "site.png"), siteShot.png, { mode: 0o600 });
                      if (diff.diffPng) writeFileSync(path.join(pairDir, "diff.png"), diff.diffPng, { mode: 0o600 });
                    }
                    pageCaptures.push(cap);
                  } finally {
                    await withDeadline(refCtx.close(), CLEANUP_TIMEOUT_MS, "close(refCtx)").catch(() => {});
                  }
                }
              }
            } finally {
              await withDeadline(siteCtx.close(), CLEANUP_TIMEOUT_MS, "close(siteCtx)").catch(() => {});
            }
          }

          const routeAllow = loadAllowancesForRoute(options.allowPath, route);
          const pageCompare = timedOut
            ? { pass: false, status: "timed-out", problems: ["Timed out before completing all viewports"], stale: [], captures: pageCaptures, diagnostics: [] }
            : judgePageCaptures({ routeEntry: route, captures: pageCaptures, allow: routeAllow, statesRun: ["page"] });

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
        } catch (err) {
          const isTimeout = /timed out|deadline/i.test(String(err?.message ?? err));
          if (isTimeout) timedOut = true;
          routeResults.push({
            group: group.id,
            id: route.id,
            fullPath: route.fullPath,
            v138Hash: route.v138Hash,
            checksRun: applicable.map((c) => c.id),
            coreFaults: [...routeCoreFaults, { check: "regression-list", route: route.id, detail: String(err?.message ?? err) }],
            metrics: routeMetrics,
            pageCompare: {
              pass: false,
              status: isTimeout ? "timed-out" : "error",
              problems: [String(err?.message ?? err)],
              stale: [],
              captures: pageCaptures,
              diagnostics: [],
            },
          });
          if (isTimeout) break;
        }
      }
    }
  } finally {
    await withDeadline(browser.close(), CLEANUP_TIMEOUT_MS, "browser.close").catch(() => {});
    await withDeadline(new Promise((resolve) => server.close(resolve)), CLEANUP_TIMEOUT_MS, "server.close").catch(() => {});
  }

  const elapsedMs = Date.now() - startedAt;
  if (elapsedMs > options.maxMinutes * 60_000) timedOut = true;

  const summary = summarizeRcQuality({
    groups: selectedGroups,
    plannedRoutes,
    routeResults,
    droppedChecks: DROPPED_MOCKUP_ONLY,
    elapsedMs,
    maxMinutes: options.maxMinutes,
    timedOut,
  });

  // Always write reports (even on failure/timeout) before attempting staging.
  writeFileSync(path.join(safe.out, "rc-site-quality-summary.json"), JSON.stringify(summary, null, 2) + "\n", { mode: 0o600 });
  writeFileSync(path.join(safe.out, "core-suite-report.json"), JSON.stringify({ checks: CORE_SUITE_CHECKS, routes: routeResults.map(({ id, group, fullPath, checksRun, coreFaults, metrics }) => ({ id, group, fullPath, checksRun, coreFaults, metrics })) }, null, 2) + "\n", { mode: 0o600 });
  writeFileSync(path.join(safe.out, "page-compare-report.json"), JSON.stringify({ routes: routeResults.map(({ id, group, fullPath, v138Hash, pageCompare }) => ({ id, group, fullPath, v138Hash, pageCompare })) }, null, 2) + "\n", { mode: 0o600 });
  writeFileSync(path.join(safe.out, "dropped-mockup-checks.json"), JSON.stringify({ dropped: DROPPED_MOCKUP_ONLY }, null, 2) + "\n", { mode: 0o600 });

  let staged = null;
  if (safe.upload) {
    staged = stageRcQualityArtifacts({ outDir: safe.out, uploadDir: safe.upload, repoDir: REPO_ROOT, refPath: safe.refFile });
    if (process.env.GITHUB_OUTPUT && staged.files.length > 0) {
      appendFileSync(process.env.GITHUB_OUTPUT, "has_artifacts=true\n");
    }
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
      process.stdout.write(`RC site quality (${s.pass ? "PASS" : "FAIL"}): ${s.pagesPassed}/${s.plannedPageCount} pages across ${s.groupCount} groups in ${s.elapsedSeconds}s (cap ${s.maxMinutes}m, timedOut=${s.timedOut}); coreFaults=${s.coreFaults}, pageCompareFailures=${s.pageCompareFailures}, allowed=${s.allowedDifferences}, stale=${s.staleAllowances}, droppedMockupOnly=${s.droppedMockupOnlyCount}.\n`);
    } else {
      process.stdout.write(`RC site quality (${payload.mode}): ${payload.pageCount} pages in ${payload.groups.length} groups, ${payload.coreChecks.length} core checks, ${payload.droppedMockupOnly.length} dropped mockup-only items.\n`);
    }
    process.exitCode = exitCode;
  } catch (err) {
    process.stderr.write(`rc-site-quality: ${err.message}\n`);
    process.exitCode = err?.code === "CLI_USAGE" ? 2 : 1;
  }
}
