#!/usr/bin/env node
// Theme 5.0 RC site quality runner (#368, ADDENDA A61.2-3).
// Opens each canonical site route ONCE per viewport on an isolated candidate server
// (separate loopback origin from the private v1.38 reference server, with off-origin
// requests blocked in both browser contexts) for BOTH:
//   1. Adapted A61.2 core mockup suite (15 checks with real DOM/style assertions).
//   2. P5 page compare against docs-site-v1.38.html #<v138Hash> (reusing
//      captureFullScrollablePng, diffImages, buildMappedPageCapture, and judgePageCaptures).
// Runs serial per route group with per-operation deadlines (--max-minutes) and
// writes partial/failed reports plus verified out-of-repo staged artifacts even on error.

import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PNG } from "pngjs";
import { buildPageMap } from "../../site/lib/page-map.mjs";
import { judgePageCaptures, stitchVerticalPngs, takeOffFrame, validateFrameList, withDeadline } from "../../site/lib/page-check.mjs";
import {
  captureFullScrollablePng, diffImages, drawLateBlocks, KIT_MOTION_CSS_INLINE, measurePageLandmarks, prepare, readBreadcrumb, readReleaseTexts,
  requireSteady, SITE_BREADCRUMB, steadyPage, V138_BREADCRUMB, watchRequests, writeReleaseTexts,
} from "../tooling/page-check.mjs";
import { PAGE_BROWSER_ARGS } from "../tooling/parity-lib.mjs";
import { assertVisualBrowser, assertVisualEnvironment, visualClock, visualOptions } from "./visual.mjs";
import {
  assertNoSymlinks,
  assertSafeDirs,
  buildMappedPageCapture,
  checksForRoute,
  coarseDiff,
  CORE_SUITE_CHECKS,
  DROPPED_MOCKUP_ONLY,
  idleFaults,
  WHOLE_PAGE_CHECKS,
  loadApprovedTokenHexes,
  loadRouteAllowanceIndex,
  parseRcQualityArgs,
  partitionRouteGroups,
  readRegularNoFollow,
  REFERENCE_SHA256,
  repeatPicture,
  REPO_ROOT,
  publicPageCompare,
  publicProbe,
  ROLE_INKS,
  selectPlannedGroups,
  shardGroups,
  stageRcQualityArtifacts,
  summarizeRcQuality,
  viewNameOf,
  writeExclusiveNoFollow,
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

// Page messages may quote markup, which staging refuses in a report.
const plainText = (text) => String(text).replaceAll("<", "‹");
/** A report as JSON text. No string in it, page excerpts and error messages included, can hold markup. */
export const reportJson = (value) => JSON.stringify(value, (_key, v) => (typeof v === "string" ? plainText(v) : v), 2) + "\n";

// The accepted page differences, the same files as the page compare of the parity run.
const PAGE_ALLOW_DIR = "tests/page-allow";
const PAGE_FRAME_FILE = `${PAGE_ALLOW_DIR}/_frame.json`;
const V138_ROUTE_PATH = "/__parity/v138/index.html";
const CLEANUP_TIMEOUT_MS = 5_000;

function listenLoopback(server, remaining) {
  return withDeadline(
    new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", () => {
        server.off("error", reject);
        const { port } = server.address();
        resolve(`http://127.0.0.1:${port}`);
      });
    }),
    remaining(),
    "http.listen",
  );
}

function serveFontFile(reqPath, fontsRoot, res) {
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
}

async function startCandidateServer(distDir, remaining) {
  const distRoot = path.resolve(distDir);
  const fontsRoot = path.join(REPO_ROOT, "fonts");
  const server = http.createServer((req, res) => {
    try {
      const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);
      if (reqPath.startsWith("/__parity/fonts/")) {
        serveFontFile(reqPath, fontsRoot, res);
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
    } catch {
      res.writeHead(400);
      res.end("Bad request");
    }
  });
  const baseUrl = await listenLoopback(server, remaining);
  return { server, baseUrl };
}

async function startReferenceServer(v138Bytes, remaining) {
  const fontsRoot = path.join(REPO_ROOT, "fonts");
  const server = http.createServer((req, res) => {
    try {
      const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);
      if (reqPath === V138_ROUTE_PATH) {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(v138Bytes);
        return;
      }
      if (reqPath.startsWith("/__parity/v138/dist/theme-5.0.0-v1.38/fonts/") || reqPath.startsWith("/__parity/fonts/")) {
        serveFontFile(reqPath, fontsRoot, res);
        return;
      }
      res.writeHead(404);
      res.end("Not found");
    } catch {
      res.writeHead(400);
      res.end("Bad request");
    }
  });
  const baseUrl = await listenLoopback(server, remaining);
  return { server, baseUrl };
}

async function restrictContextOrigin(ctx, allowedOrigin, remaining) {
  await withDeadline(
    ctx.route("**/*", (route) => {
      const url = new URL(route.request().url());
      return url.origin === allowedOrigin
        ? route.continue()
        : route.abort("blockedbyclient");
    }),
    remaining(),
    "ctx.route(origin-lock)",
  );
  await withDeadline(
    ctx.routeWebSocket("**/*", (socket) => socket.close()),
    remaining(),
    "ctx.routeWebSocket",
  );
}

// Findings for which v1.38's own values are recorded too: its design may be the reason.
const COMPARED_FAULTS = Object.freeze(["white-mass", "body-colour", "prose", "overflow"]);

// Run all applicable A61.2 core-suite assertions on the ALREADY-LOADED site page.
// These components show themselves only after a press, so the states check presses the page's example buttons for them.
export const OPENS_ON_PRESS = Object.freeze(["j3commandpalette", "j3routeprogress", "j3dialog", "j3confirmdialog", "j3drawer", "j3shortcutsdialog", "j3lightbox"]);

export async function runCoreSuiteProbes(page, route, applicableChecks, { themeVersion, paletteHexes, remaining }) {
  // A graph draws its cards at their given places first and fits the map a step later. One that needs no fit keeps this
  // first transform, so the wait has a limit.
  await withDeadline(
    page.waitForFunction(() => [...document.querySelectorAll(".j3-graph-plane")].every((el) => el.style.transform !== "translate(0px, 0px) scale(1)"), null, { timeout: 3000, polling: 50 }).catch(() => {}),
    remaining(),
    `graph-fit(${route.id})`,
  );
  const checkList = applicableChecks.map((c) => c.id);
  return withDeadline(
    page.evaluate(({ routeId, checks, expectedVersion, approvedHexes, bodyInks, headingInk, linkInk, opensOnPress }) => {
      const faults = [];
      const metrics = {};
      // A check counts as run only once it has found something to check on this page.
      const exercised = new Set();
      const has = (id) => checks.includes(id);
      const paletteSet = new Set(approvedHexes);
      const bodySet = new Set(bodyInks);

      const parseRgb = (cssColor) => {
        const s = String(cssColor || "").trim();
        if (!s || s === "transparent" || s === "none") return null;
        const m = s.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
        if (!m) return { unparsed: s };
        if (m[4] === "0") return null;
        return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) };
      };
      const toHex = ({ r, g, b }) => `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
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
      // The kit's screen-reader text: an absolute box of 1 px, or one clipped to nothing. It is never drawn.
      const undrawn = (el) => {
        if (!el.checkVisibility()) return true;
        for (let box = el; box && box !== document.body; box = box.parentElement) {
          const s = getComputedStyle(box);
          if (!/absolute|fixed/.test(s.position)) continue;
          if (s.clipPath === "inset(50%)" || (s.overflowX !== "visible" && box.offsetWidth <= 1 && box.offsetHeight <= 1)) return true;
        }
        return false;
      };
      // A wrapped line's trailing space may hang past the edge, so an overflow is confirmed on the words themselves.
      const wordEdges = (node) => {
        let left = Infinity; let right = -Infinity;
        for (const word of node.textContent.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          for (const r of range.getClientRects()) {
            if (r.width <= 0.5) continue;
            left = Math.min(left, r.left); right = Math.max(right, r.right);
          }
        }
        return { left, right };
      };
      const intersect = (a, b) => {
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        return w > 0 && h > 0 ? { w, h } : null;
      };

      const mainEl = document.querySelector("main") || document.body;

      // Collect visible text runs via Range.getClientRects() for overflow and overlay-collision.
      const textRuns = [];
      if (has("overflow") || has("overlay-collision")) {
        const walker = document.createTreeWalker(mainEl, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const text = (node.textContent || "").trim();
          if (!text) continue;
          const el = node.parentElement;
          if (!el || !visible(el) || undrawn(el)) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const rects = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
          if (!rects.length) continue;
          for (const r of rects) {
            textRuns.push({
              el,
              node,
              rect: { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height },
            });
          }
        }
      }

      // 1. white-mass: at most 3 consecutive light rows and at most 35% light characters in any 240x240 px window, over the
      // whole page. A port of v1.38's white-mass-check.mjs with the kit's class names (colour.white-mass in spec/rules).
      if (has("white-mass")) {
        const ROW = "tr, li, [role=row], [role=option], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=treeitem], [role=tab], a, button, summary, label, dt, dd, th, td, p, h1, h2, h3, h4, h5, h6, figcaption, legend, pre";
        // Named emphasis: it counts in a window's total, not in its light share. The row rule counts it like any other text.
        const ALWAYS = [
          "h1, h2, h3, h4, h5, h6, figcaption, .j3-ex-caption, .j3-plot-title",
          ".j3-money, .j3-stat-value, .j3-select-value, .j3-node-chip-line--title",
          // A terminal's command, path, progress label and bold text (A484).
          ".j3-terminal-t-cmd, .j3-terminal-t-path, .j3-terminal-t-hi, .j3-terminal-t-bold, .j3-terminal-t-select",
          ".j3-sidebar-nav-caption, .j3-ex-group",
          // The title a component or a shown document draws for itself, and a ring's one total (A474).
          ".j3-budget-title > strong, .j3-price-chart-title, .j3-image-viewer-title, .j3-text-viewer-title, .j3-sheet-viewer-title, .j3-doc-viewer-title",
          ".j3-doc-viewer-sheet-head > strong, .j3-budget-ring-pct",
          "[aria-current]:not([aria-current=false]), [aria-selected=true], [aria-checked=true], [aria-pressed=true]",
        ].join(", ");
        // The one name per row, while its row also holds text that is not light.
        const NAME = ".j3-wizard-body strong, .j3-chat-row-name, .j3-list-row strong, .j3-ex-cell-name, .j3-alert-title, .j3-banner-title, .j3-toast-title, .j3-error-state-title, .j3-lightbox-name, .j3-remote-frame-title, .j3-doc-card-title, .j3-asset-name, .j3-file-input-text strong, .j3-file-input-row .j3-file-input-name, .j3-milestone-track-stop > strong, .j3-ledger-title, .j3-reconcile-title, .j3-message-bubble-file > strong, .docs-theme-card > strong";
        const NAME_ROW = ".j3-wizard-step, .j3-chat-row, .j3-data-row, .j3-list-row, .j3-alert, .j3-banner, .j3-toast, .j3-error-state, .j3-lightbox-caption, .j3-remote-frame, .j3-doc-card, .j3-asset-row, .j3-file-input-drop, .j3-file-input-row, .j3-milestone-track-row, .j3-ledger-row, .j3-reconcile-side, .j3-message-bubble, .docs-theme-card, tr, li";
        const channels = (el) => (getComputedStyle(el).color.match(/^rgba?\(([^)]+)\)$/)?.[1] ?? "").split(",").map(Number);
        const lightInk = (el, opacity = 1) => {
          const [r, g, b, a = 1] = channels(el).map((n, k) => (k < 3 ? n * opacity : n));
          return Math.min(r, g, b) * a >= 205 && (Math.max(r, g, b) - Math.min(r, g, b)) * a <= 32;
        };
        const opacityOf = (el) => {
          let o = 1;
          for (let x = el; x; x = x.parentElement) o *= Number(getComputedStyle(x).opacity);
          return o;
        };
        const emphasis = (el) => {
          if (el.closest(ALWAYS)) return true;
          const name = el.closest(NAME);
          const row = name && (name.closest(NAME_ROW) ?? name.parentElement);
          if (!row) return false;
          const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
          while (walk.nextNode()) {
            const other = walk.currentNode.parentElement;
            if (walk.currentNode.textContent.trim() && !name.contains(other) && visible(other) && !lightInk(other)) return true;
          }
          return false;
        };
        const frags = [];
        const scrolls = (el, s) => (/auto|scroll/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) || (/auto|scroll/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1);
        // Where an element's text lies in the page, and which boxes cut it off. A pane as tall as the page is no such box.
        const placed = (el) => {
          const at = { dx: window.scrollX, dy: window.scrollY, clips: [] };
          for (let box = el; box && box !== document.documentElement; box = box.parentElement) {
            const s = getComputedStyle(box);
            if (box === el || (s.overflowX === "visible" && s.overflowY === "visible")) continue;
            if (scrolls(box, s) && box.clientHeight >= window.innerHeight * 0.6) { at.dx += box.scrollLeft; at.dy += box.scrollTop; }
            else at.clips.push(box.getBoundingClientRect());
          }
          return at;
        };
        const inside = (q, clips) => clips.every((c) => q.right > c.left + 1 && q.left < c.right - 1 && q.bottom > c.top + 1 && q.top < c.bottom - 1);
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode;
          const el = node.parentElement;
          const text = node.textContent.replace(/\s+/g, "");
          if (!text || !el || el.closest("svg, script, style, template") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || undrawn(el)) continue;
          if (getComputedStyle(el).color === "rgba(0, 0, 0, 0)") continue;
          const { dx, dy, clips } = placed(el);
          const range = document.createRange();
          range.selectNodeContents(node);
          const rects = [...range.getClientRects()].filter((q) => q.width >= 2 && q.height >= 4 && inside(q, clips));
          if (!rects.length) continue;
          const total = rects.reduce((sum, q) => sum + q.width, 0);
          const light = lightInk(el, opacityOf(el));
          const named = light && emphasis(el);
          for (const q of rects) {
            frags.push({ x: q.left + dx, y: q.top + dy, w: q.width, h: q.height, c: (text.length * q.width) / total, light, named, row: el.closest(ROW) ?? el, text: text.slice(0, 40) });
          }
        }
        // A field's value is no text node. It is primary data, so it counts like named emphasis.
        for (const field of document.querySelectorAll("input:not([type=hidden]), textarea")) {
          const text = field.value.replace(/\s+/g, "");
          if (!text || !field.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || undrawn(field)) continue;
          const q = field.getBoundingClientRect();
          const { dx, dy, clips } = placed(field);
          if (q.width < 2 || q.height < 4 || !inside(q, clips)) continue;
          const s = getComputedStyle(field);
          // As v1.38's check measures it: one line of text, where the text starts (A474).
          const px = (value) => parseFloat(value) || 0;
          const pen = document.createElement("canvas").getContext("2d");
          pen.font = s.font;
          const advance = pen.measureText(text).width / text.length || px(s.fontSize) * 0.6;
          const line = px(s.lineHeight) || px(s.fontSize) * 1.5;
          const room = Math.max(1, field.clientWidth - px(s.paddingLeft) - px(s.paddingRight));
          const c = Math.min(text.length, Math.ceil(room / advance) * Math.max(1, Math.floor(field.clientHeight / line)));
          const w = Math.min(room, c * advance);
          const inset = s.textAlign === "center" ? (room - w) / 2 : s.textAlign === "right" ? room - w : 0;
          const top = field.localName === "textarea" ? px(s.paddingTop) + field.clientTop : Math.max(0, (q.height - line) / 2);
          frags.push({ x: q.left + dx + px(s.paddingLeft) + field.clientLeft + inset, y: q.top + dy + top, w, h: Math.min(line, q.height), c, light: lightInk(field, opacityOf(field)), named: true, row: field, text: "field value" });
        }
        if (frags.length) exercised.add("white-mass");

        const lines = [];
        for (const f of frags) {
          const cy = f.y + f.h / 2;
          let line = lines.find((l) => l.row === f.row && Math.abs(l.cy - cy) <= Math.max(4, f.h * 0.35));
          if (!line) lines.push((line = { row: f.row, cy, x0: f.x, x1: f.x + f.w, y0: f.y, y1: f.y + f.h, c: 0, lightChars: 0, text: f.text }));
          line.x0 = Math.min(line.x0, f.x); line.x1 = Math.max(line.x1, f.x + f.w);
          line.y0 = Math.min(line.y0, f.y); line.y1 = Math.max(line.y1, f.y + f.h);
          line.c += f.c;
          if (f.light) line.lightChars += f.c;
        }
        for (const l of lines) l.light = l.c >= 2 && l.lightChars / l.c >= 0.6;
        lines.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
        const below = (l) => {
          let best = null;
          for (const m of lines) {
            if (m === l || m.y0 < l.y1 - 2) continue;
            if (Math.min(l.x1, m.x1) - Math.max(l.x0, m.x0) < 0.5 * Math.min(l.x1 - l.x0, m.x1 - m.x0)) continue;
            if (m.y0 - l.y1 > Math.max(l.y1 - l.y0, m.y1 - m.y0)) continue;
            if (!best || m.y0 < best.y0) best = m;
          }
          return best;
        };
        const seen = new Set();
        let longest = [];
        for (const first of lines) {
          if (!first.light || seen.has(first)) continue;
          const run = [];
          for (let l = first; l?.light; l = below(l)) { run.push(l); seen.add(l); }
          if (run.length > longest.length) longest = run;
        }
        metrics.maxConsecutiveLightRows = longest.length;
        if (longest.length > 3) {
          faults.push({ check: "white-mass", route: routeId, detail: `${longest.length} consecutive light visual rows (> 3): ${JSON.stringify(longest.slice(0, 5).map((l) => l.text))}` });
        }

        let worst = { share: 0, x: 0, y: 0 };
        const share = (x, y) => {
          let total = 0;
          let lightChars = 0;
          for (const f of frags) {
            const ov = intersect({ left: x, top: y, right: x + 240, bottom: y + 240 }, { left: f.x, top: f.y, right: f.x + f.w, bottom: f.y + f.h });
            if (!ov) continue;
            const part = (f.c * ov.w * ov.h) / (f.w * f.h);
            total += part;
            if (f.light && !f.named) lightChars += part;
          }
          return total >= 40 ? lightChars / total : 0;
        };
        const edge = (pick, get) => pick(...frags.map(get));
        if (frags.some((f) => f.light && !f.named)) {
          const right = edge(Math.max, (f) => f.x + f.w);
          const bottom = edge(Math.max, (f) => f.y + f.h);
          for (let y = Math.floor(edge(Math.min, (f) => f.y) / 40) * 40; y < bottom; y += 40) {
            for (let x = Math.floor(edge(Math.min, (f) => f.x) / 40) * 40; x < right; x += 40) {
              const part = share(x, y);
              if (part > worst.share) worst = { share: part, x, y };
            }
          }
        }
        metrics.maxLightWindowShare = Number(worst.share.toFixed(3));
        if (worst.share > 0.35) {
          const texts = frags.filter((f) => f.light && !f.named && f.x < worst.x + 240 && f.x + f.w > worst.x && f.y < worst.y + 240 && f.y + f.h > worst.y).map((f) => f.text);
          faults.push({ check: "white-mass", route: routeId, detail: `240x240 window light share ${(worst.share * 100).toFixed(1)}% (> 35%) at ${worst.x},${worst.y}: ${JSON.stringify([...new Set(texts)].slice(0, 6))}` });
        }
      }

      // 2. body-colour: text over 40 characters uses a body ink; every other text uses an approved, non-white token colour.
      if (has("body-colour")) {
        const offPalette = [];
        const SYNTAX = "pre, code, .j3-code-editor, .j3-terminal, .j3-diff-view, .j3-log-viewer, .j3-json-viewer";
        const BLOCK = "p, li, dd, dt, blockquote, td, th, article, section, aside, ul, ol";
        for (const el of mainEl.querySelectorAll("*")) {
          // A graph region takes the colour its app gave it: that is content, as in AGENTS.md.
          if (el.closest("svg, script, style, option, .j3-graph-region--has-color") || !visible(el)) continue;
          const isField = el.matches("input:not([type=hidden]), textarea, select");
          const ownText = isField
            ? String(el.value || "").trim()
            : [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
          if (!ownText) continue;
          exercised.add("body-colour");
          const rgb = parseRgb(getComputedStyle(el).color);
          if (!rgb) continue;
          const hex = rgb.unparsed ?? toHex(rgb);
          // A shown document's letterhead is the title it draws for itself (A480).
          const heading = Boolean(el.closest("h1, h2, h3, h4, h5, h6, .j3-doc-viewer-sheet-head > strong"));
          // As in the mockup check, a state colour must sit on the text element itself; a wrapper never exempts prose.
          const state = !el.matches(BLOCK) && el.matches("[role=alert], [role=status], [data-state], .j3-status, .j3-status *");
          const long = ownText.length > 40 && !isField && !heading && !state && !el.closest(SYNTAX);
          const link = el.closest("a[href]") && hex === linkInk;
          // Short text may take a mix of tokens, which computes to color(): the cents of an amount. The terminal draws its inverse in black.
          const short = paletteSet.has(hex) || hex.startsWith("color(srgb ");
          const inverse = hex === "#000000" && el.closest(".j3-terminal") && parseRgb(getComputedStyle(el).backgroundColor);
          const ok = long ? bodySet.has(hex) || link : Boolean(inverse) || (short && hex !== "#ffffff" && hex !== "#000000");
          if (!ok) offPalette.push({ tag: el.tagName.toLowerCase(), hex, text: ownText.slice(0, 30) });
        }
        metrics.offPaletteTextCount = offPalette.length;
        if (offPalette.length) {
          faults.push({ check: "body-colour", route: routeId, detail: `Text colour not permitted for its role: ${JSON.stringify(offPalette.slice(0, 3))}` });
        }
      }

      // 3. overflow: viewport horizontal overflow AND framed/clipped element text overflow > 1 px.
      if (has("overflow")) {
        exercised.add("overflow");
        const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
        metrics.horizontalOverflowPx = docOverflow;
        if (docOverflow > 1) {
          faults.push({ check: "overflow", route: routeId, detail: `Document horizontal overflow ${docOverflow}px` });
        }
        const clippedOverflow = [];
        const px = (v) => parseFloat(v) || 0;
        for (const run of textRuns) {
          if (run.el.closest("svg")) continue;
          let absolute = false;
          for (let box = run.el; box && box !== document.body; box = box.parentElement) {
            const s = getComputedStyle(box);
            // It draws no box, so it has no edge to pass.
            if (s.display === "contents") continue;
            if (/auto|scroll/.test(s.overflowX) && box.scrollWidth > box.clientWidth + 1) break;
            if (s.overflowX !== "visible" && s.textOverflow === "ellipsis") break;
            const left = px(s.borderLeftWidth); const right = px(s.borderRightWidth);
            const inlineWrap = s.display === "inline" && box.getClientRects().length > 1;
            if ((left > 0 || right > 0 || s.overflowX !== "visible") && !inlineWrap) {
              const br = box.getBoundingClientRect();
              const k = box.offsetWidth ? br.width / box.offsetWidth : 1;
              // Absolutely placed text is not laid out in the content box, so only the border bounds it.
              const minX = br.left + (left + (absolute ? 0 : px(s.paddingLeft))) * k;
              const maxX = br.right - (right + (absolute ? 0 : px(s.paddingRight))) * k;
              const past = ({ left: l, right: r }) => Math.max(r - maxX, minX - l);
              const over = past(run.rect) > 1 ? past(wordEdges(run.node)) : 0;
              if (over > 1) {
                clippedOverflow.push({ tag: box.tagName.toLowerCase(), box: String(box.getAttribute("class") ?? "").slice(0, 60), overflowPx: Number(over.toFixed(1)) });
                break;
              }
            }
            if (/absolute|fixed/.test(s.position)) absolute = true;
          }
        }
        metrics.boxOverflowCount = clippedOverflow.length;
        if (clippedOverflow.length) {
          faults.push({ check: "overflow", route: routeId, detail: `Text overflows framed/clipped box: ${JSON.stringify(clippedOverflow.slice(0, 3))}` });
        }
      }

      // 4. overlay-collision: controls whose own OR ancestor element is fixed/sticky/absolute must not overlap visible main text >= 2x2 px.
      if (has("overlay-collision")) {
        const collisions = [];
        const hasFloatingAncestor = (el) => {
          let cur = el;
          while (cur && cur !== document.body) {
            const pos = getComputedStyle(cur).position;
            if (pos === "fixed" || pos === "sticky" || pos === "absolute") return true;
            cur = cur.parentElement;
          }
          return false;
        };
        // As in the mockup check: a stretched row button without fill, border, icon or text of its own covers nothing.
        const paints = (el) => {
          const s = getComputedStyle(el);
          return parseRgb(s.backgroundColor) !== null || s.backgroundImage !== "none" || parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== "none" ||
            Boolean(el.querySelector("svg, img")) || Boolean(el.textContent.trim());
        };
        const cut = (el, rect) => {
          const out = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
          for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) {
            const s = getComputedStyle(box);
            if (s.overflowX === "visible" && s.overflowY === "visible") continue;
            if (box.clientHeight >= window.innerHeight * 0.6) continue;
            const q = box.getBoundingClientRect();
            out.left = Math.max(out.left, q.left); out.top = Math.max(out.top, q.top);
            out.right = Math.min(out.right, q.right); out.bottom = Math.min(out.bottom, q.bottom);
          }
          return out;
        };
        const floaters = [...document.querySelectorAll("button, a[href]")].filter((el) => {
          // A skip link is clipped to nothing until it has the focus.
          if (!visible(el) || undrawn(el)) return false;
          if (el.closest("[popover]:popover-open, dialog[open], [role='dialog'], [role='menu'], [role='listbox']")) return false;
          return hasFloatingAncestor(el) && paints(el);
        });
        if (floaters.length) exercised.add("overlay-collision");
        // A reported pair counts only when it stays after a scroll (A486): text whose own scroller does not hold the control
        // is measured at that scroller's end, any other pair with the control in the middle of the window.
        const over = (f, el, rects) => {
          const box = cut(f, f.getBoundingClientRect());
          for (const r of rects) {
            const ov = intersect(box, cut(el, r));
            if (ov && ov.w >= 2 && ov.h >= 2) return { ov, box, words: r };
          }
          return null;
        };
        const wordsOf = (node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          return [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
        };
        const scrollerOf = (el) => {
          for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) {
            if (/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight + 1) return box;
          }
          return null;
        };
        const afterScroll = (el, scroll, measure) => {
          const kept = [];
          for (let box = el; box; box = box.parentElement) kept.push([box, box.scrollLeft, box.scrollTop]);
          scroll();
          const out = measure();
          for (const [box, left, top] of kept) box.scrollTo({ left, top, behavior: "instant" });
          return out;
        };
        const edges = (r) => [r.left, r.top, r.right, r.bottom].map(Math.round);
        for (const f of floaters) {
          const fr = cut(f, f.getBoundingClientRect());
          const clearAtEnd = new Set();
          for (const run of textRuns) {
            if (f.contains(run.el) || run.el.contains(f)) continue;
            // A counter placed on the button it counts for: both sit in one small floating box.
            const badge = run.el.parentElement === f.parentElement && /absolute/.test(getComputedStyle(run.el).position) ? f.parentElement : null;
            if (badge && /absolute|fixed|sticky/.test(getComputedStyle(badge).position)) continue;
            const ov = intersect(fr, cut(run.el, run.rect));
            if (!ov || ov.w < 2 || ov.h < 2) continue;
            const list = scrollerOf(run.el);
            let still;
            if (list && !list.contains(f)) {
              if (clearAtEnd.has(list)) continue;
              // Not only this text: nothing in the list may stay under the control at its end.
              const inList = textRuns.filter((t) => list.contains(t.el) && !f.contains(t.el) && !t.el.contains(f));
              still = afterScroll(run.el, () => list.scrollTo({ top: list.scrollHeight, behavior: "instant" }), () => {
                for (const t of inList) {
                  const hit = over(f, t.el, wordsOf(t.node));
                  if (hit) return { ...hit, text: t.node.textContent };
                }
                return null;
              });
              if (!still) clearAtEnd.add(list);
            } else {
              still = afterScroll(f, () => f.scrollIntoView({ block: "center", behavior: "instant" }), () => {
                const hit = over(f, run.el, wordsOf(run.node));
                return hit && { ...hit, text: run.node.textContent };
              });
            }
            if (!still) continue;
            collisions.push({ floater: String(f.getAttribute("class") || f.tagName.toLowerCase()).slice(0, 50), text: still.text.trim().slice(0, 24), w: Number(still.ov.w.toFixed(1)), h: Number(still.ov.h.toFixed(1)), control: edges(still.box), words: edges(still.words) });
            break;
          }
        }
        metrics.overlayCollisionCount = collisions.length;
        if (collisions.length) {
          faults.push({ check: "overlay-collision", route: routeId, detail: `Floating control overlaps text: ${JSON.stringify(collisions.slice(0, 3))}` });
        }
      }

      // 5 scroll-all, 6 gutter-hit, 12 motion popups and 13 copy need real input: see runInteractionProbes().

      // 7. states: the page renders a visible specimen of its OWN component inside an example frame.
      if (has("states") && !opensOnPress) {
        exercised.add("states");
        const isOwn = (el) =>
          el.dataset.j3Cmp?.toLowerCase() === routeId || [...el.classList].some((c) => c.replaceAll("-", "") === routeId);
        const scope = routeId === "j3exampleframe" ? "" : ".j3-example-frame ";
        const own = [...mainEl.querySelectorAll(`${scope}[data-j3-cmp], ${scope}[class*='j3-']`)]
          // The frame's own toolbar and source panel hold a J3Button, J3Icon and J3Code on every page.
          // J3DocsSearch's root is display: contents, so its button stands for it.
          .filter((el) => (visible(el) || (getComputedStyle(el).display === "contents" && [...el.children].some(visible))) && isOwn(el) && (routeId === "j3exampleframe" || !el.closest(".j3-example-frame-bar, .j3-example-frame-code")));
        metrics.liveSpecimens = own.length;
        if (own.length === 0) {
          faults.push({ check: "states", route: routeId, detail: `No visible ${routeId} specimen inside an example frame` });
        }
      }

      // 8. prose: J3Prose paragraphs keep the 12-18 px reading scale and a body ink; components nested in prose keep their own.
      if (has("prose")) {
        const proseFaults = [];
        for (const p of mainEl.querySelectorAll(".j3-prose p")) {
          const owner = p.parentElement.closest("[data-j3-cmp], .j3-example-frame, .j3-prose");
          if (!visible(p) || !owner?.classList.contains("j3-prose")) continue;
          exercised.add("prose");
          const s = getComputedStyle(p);
          const px = parseFloat(s.fontSize);
          const rgb = parseRgb(s.color);
          const hex = rgb && (rgb.unparsed ?? toHex(rgb));
          if (px < 12 || px > 18) proseFaults.push({ kind: "size", px, p: `${p.parentElement.tagName.toLowerCase()}.${p.parentElement.className} > p.${p.className}`.slice(0, 90) });
          if (!bodySet.has(hex)) proseFaults.push({ kind: "ink", hex });
        }
        metrics.proseFaults = proseFaults.length;
        if (proseFaults.length) {
          faults.push({ check: "prose", route: routeId, detail: `Prose scale/ink fault: ${JSON.stringify(proseFaults.slice(0, 3))}` });
        }
      }

      // 9. chip: visible .j3-chip text stays on token colours and the current breadcrumb uses the light heading ink.
      if (has("chip")) {
        const chipFaults = [];
        const inkOf = (el) => {
          const rgb = parseRgb(getComputedStyle(el).color);
          return rgb && (rgb.unparsed ?? toHex(rgb));
        };
        for (const chip of [...mainEl.querySelectorAll(".j3-chip")].filter(visible)) {
          exercised.add("chip");
          if (!paletteSet.has(inkOf(chip))) chipFaults.push({ kind: "chip-ink", hex: inkOf(chip) });
        }
        for (const crumb of [...document.querySelectorAll(".j3-breadcrumbs-current")].filter(visible)) {
          exercised.add("chip");
          if (inkOf(crumb) !== headingInk) chipFaults.push({ kind: "crumb-ink", hex: inkOf(crumb) });
        }
        metrics.chipFaults = chipFaults.length;
        if (chipFaults.length) {
          faults.push({ check: "chip", route: routeId, detail: `Chip/breadcrumb ink fault: ${JSON.stringify(chipFaults.slice(0, 3))}` });
        }
      }

      // 10. colour-share: no saturated blue (hue 190-250 deg, s >= 0.35) in any chart or graph paint (exempting #8ac4ff and status parts).
      if (has("colour-share")) {
        const badBlue = [];
        const STATUS = ".j3-node-chip, .j3-platform-mark, .j3-status, .j3-badge, .j3-chip, [data-state], button";
        for (const root of document.querySelectorAll(".j3-chart, .j3-plot, .j3-price-chart, .j3-stack-bar, .j3-gauge, .j3-graph")) {
          if (!visible(root)) continue;
          exercised.add("colour-share");
          for (const el of root.querySelectorAll("*")) {
            const status = el.closest(STATUS);
            if ((status && root.contains(status) && status !== root) || !visible(el)) continue;
            const s = getComputedStyle(el);
            const svg = el.namespaceURI === "http://www.w3.org/2000/svg";
            for (const prop of svg ? ["fill", "stroke"] : ["backgroundColor"]) {
              const rgb = parseRgb(s[prop]);
              if (!rgb || rgb.unparsed || toHex(rgb) === "#8ac4ff") continue;
              const { h, s: sat } = rgbToHue(rgb);
              if (h >= 190 && h <= 250 && sat >= 0.35) badBlue.push({ prop, hex: toHex(rgb), h });
            }
          }
        }
        metrics.badBlueCount = badBlue.length;
        if (badBlue.length) {
          faults.push({ check: "colour-share", route: routeId, detail: `Forbidden blue in chart/graph series: ${JSON.stringify(badBlue.slice(0, 3))}` });
        }
      }

      // 11. graph: J3Graph renders nodes and no edge runs through a node box, sampled along the whole edge (R07).
      if (has("graph")) {
        const graphs = [...document.querySelectorAll(".j3-graph")].filter(visible);
        metrics.graphs = graphs.length;
        if (graphs.length) exercised.add("graph");
        for (const g of graphs) {
          // The card as the reader sees it: its button can be larger, to be easy to press.
          const boxes = [...g.querySelectorAll(".j3-node-chip")].filter(visible).map((n) => (n.querySelector(".j3-node-chip-body") ?? n).getBoundingClientRect());
          if (boxes.length === 0) {
            faults.push({ check: "graph", route: routeId, detail: "Visible .j3-graph has zero rendered nodes" });
          }
          for (const edge of g.querySelectorAll("path.j3-graph-edge")) {
            const len = edge.getTotalLength();
            const ctm = edge.getScreenCTM();
            if (!(len > 0) || !ctm) continue;
            let crosses = false;
            for (let at = 0; at <= len && !crosses; at += 2) {
              const pt = edge.getPointAtLength(at);
              const x = ctm.a * pt.x + ctm.c * pt.y + ctm.e;
              const y = ctm.b * pt.x + ctm.d * pt.y + ctm.f;
              // A line may end on its card's 1 px border; the hundredth is the rounding of the matrix.
              crosses = boxes.some((b) => x > b.left + 1.01 && x < b.right - 1.01 && y > b.top + 1.01 && y < b.bottom - 1.01);
            }
            if (crosses) faults.push({ check: "graph", route: routeId, detail: `Graph edge ${edge.dataset.link ?? ""} crosses a node box (R07)` });
          }
        }
      }

      // 14. stamp: no v1.38-bad stamp, and every place that shows the release shows the package's version.
      if (has("stamp")) {
        if ((document.body?.textContent || "").includes("v1.38-bad")) {
          faults.push({ check: "stamp", route: routeId, detail: "Stale v1.38-bad stamp found in rendered page" });
        }
        for (const el of document.querySelectorAll(".docs-version .j3-menu-trigger-label, .docs-side-foot, .docs-footer-meta > span")) {
          const text = el.textContent.trim();
          if (!visible(el) || text.startsWith("Last updated")) continue;
          exercised.add("stamp");
          const v = /\d+\.\d+\.\d+(-[\w.]+)?/.exec(text)?.[0] ?? "(none)";
          if (v !== expectedVersion) {
            faults.push({ check: "stamp", route: routeId, detail: `Version stamp ${v} !== expected ${expectedVersion}` });
          }
        }
      }

      // 15. regression-list: no retired --j3-v4-* custom properties in active stylesheets.
      if (has("regression-list")) {
        exercised.add("regression-list");
        const retired = [];
        for (const sheet of document.styleSheets) {
          let rules;
          try { rules = sheet.cssRules; } catch { continue; }
          for (const rule of rules) {
            if (rule.cssText && /--j3-v4-/.test(rule.cssText)) retired.push(rule.cssText.slice(0, 60));
          }
        }
        if (retired.length) {
          faults.push({ check: "regression-list", route: routeId, detail: `Retired 4.0 custom property in stylesheet: ${retired[0]}` });
        }
      }

      return { faults, metrics, exercised: [...exercised] };
    }, { routeId: route.id, checks: checkList, expectedVersion: themeVersion, approvedHexes: paletteHexes, opensOnPress: OPENS_ON_PRESS.includes(route.id), ...ROLE_INKS }),
    remaining(),
    `core-suite(${route.id})`,
  );
}

// Longest transition or animation on the visible matches of a selector, their descendants and pseudo-elements.
function measureLongMotion(page, selector, remaining, limitMs = 50) {
  return withDeadline(
    page.evaluate(({ sel, limitMs }) => {
      const roots = [...document.querySelectorAll(sel)].filter((el) => el.checkVisibility({ visibilityProperty: true }));
      const long = [];
      for (const el of roots.flatMap((root) => [root, ...root.querySelectorAll("*")])) {
        for (const pseudo of [null, "::before", "::after"]) {
          const s = getComputedStyle(el, pseudo);
          for (const part of `${s.transitionDuration},${s.animationName === "none" ? "0s" : s.animationDuration}`.split(",")) {
            const ms = parseFloat(part) * (part.trim().endsWith("ms") ? 1 : 1000);
            if (ms > limitMs) long.push({ tag: el.tagName.toLowerCase() + (pseudo ?? ""), cls: String(el.getAttribute("class") ?? "").slice(0, 40), dur: part.trim() });
          }
        }
      }
      return { found: roots.length, long };
    }, { sel: selector, limitMs }),
    remaining(),
    "measure-motion",
  );
}

// Popups the motion routes open: [how, trigger, popup].
export const MOTION_POPUPS = Object.freeze({
  j3select: ["click", ".j3-select-trigger:enabled", ".j3-popover-panel"],
  j3menu: ["click", ".j3-menu button:enabled", ".j3-popover-panel"],
  j3tooltip: ["hover", ".j3-tooltip", ".j3-tooltip-tip"],
  j3dialog: ["click", ".j3-example-frame button:enabled:not(.j3-example-frame-bar *, .j3-example-frame-code *)", ".j3-dialog:not(.j3-dialog--inline)"],
});
export const MOTION_ROOTS = ".j3-switch, .j3-checkbox, .j3-radio, .j3-select, .j3-menu, .j3-disclosure, .j3-tooltip, .j3-dialog";
const MAX_SCROLLERS = 12;

// The checks that need a real wheel, pointer or click. They change the page, so they run after the P5 capture.
export async function runInteractionProbes(page, route, applicableChecks, { remaining }) {
  const has = (id) => applicableChecks.some((c) => c.id === id);
  const faults = [];
  const metrics = {};
  const exercised = new Set();
  const notExercised = [];
  const fault = (check, detail) => faults.push({ check, route: route.id, detail });
  const run = (fn, arg) => withDeadline(page.evaluate(fn, arg), remaining(), `interaction(${route.id})`);
  const until = (fn, arg) =>
    withDeadline(page.waitForFunction(fn, arg, { timeout: 1000, polling: 50 }).then(() => true, () => false), remaining(), `interaction-wait(${route.id})`);
  const wheel = async (at, dx, dy) => {
    await withDeadline(page.mouse.move(at.x, at.y), remaining(), "mouse.move");
    await withDeadline(page.mouse.wheel(dx, dy), remaining(), "mouse.wheel");
  };

  // 5. scroll-all: a wheel over each scroller moves it on both of its axes, and at its end the page moves on.
  if (has("scroll-all")) {
    const total = await run(() => {
      let n = 0;
      for (const el of (document.querySelector("main") ?? document.body).querySelectorAll("*")) {
        const s = getComputedStyle(el);
        if (!/auto|scroll/.test(`${s.overflowX} ${s.overflowY}`) || el.offsetHeight < 40 || el.offsetWidth < 60) continue;
        if (!el.checkVisibility({ visibilityProperty: true }) || el.closest("dialog, [popover], [inert], [aria-hidden=true]")) continue;
        if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) el.dataset.rcScroll = String(n++);
      }
      return n;
    });
    metrics.scrollers = total;
    if (total > MAX_SCROLLERS) notExercised.push({ check: "scroll-all", detail: `${total - MAX_SCROLLERS} of ${total} scrollers over the per-page cap` });
    for (let i = 0; i < Math.min(total, MAX_SCROLLERS); i += 1) {
      for (const axis of ["y", "x"]) {
        const start = (atEnd) =>
          run(({ i: index, axis: a, atEnd: toEnd }) => {
            const el = document.querySelector(`[data-rc-scroll="${index}"]`);
            const s = getComputedStyle(el);
            const max = a === "y" ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
            if (max <= 1 || !/auto|scroll/.test(a === "y" ? s.overflowY : s.overflowX)) return null;
            el.scrollIntoView({ block: "center" });
            // Everything outside this scroller that a wheel can move, and how far it can still go each way.
            const outer = [document.scrollingElement];
            for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) {
              if (/auto|scroll/.test(getComputedStyle(box).overflowY)) outer.push(box);
            }
            const up = outer.reduce((sum, box) => sum + box.scrollTop, 0);
            const down = outer.reduce((sum, box) => sum + box.scrollHeight - box.clientHeight, 0) - up;
            const dir = down > 120 ? 1 : up > 120 ? -1 : 0;
            el[a === "y" ? "scrollTop" : "scrollLeft"] = toEnd && dir >= 0 ? max : 0;
            const r = el.getBoundingClientRect();
            const x = r.left + Math.min(r.width / 2, 200);
            const top = Math.max(r.top, 0);
            const height = Math.min(r.bottom, innerHeight) - top;
            // Point at a spot this scroller owns: a scroller inside it would take the wheel first.
            const owns = (at) => document.elementFromPoint(x, at)?.closest("[data-rc-scroll]") === el;
            const spots = [Math.min(height / 2, 40), height / 2, height - 12].map((d) => top + d);
            const y = spots.find(owns) ?? spots[0];
            return { x, y, max, name: `${String(el.className || el.tagName).slice(0, 40)} in ${el.closest("[data-j3-cmp]:not([data-j3-cmp=J3ScrollArea])")?.dataset.j3Cmp ?? "the page"} (${el.getAttribute("aria-label") ?? "no name"}, ${max} px)`, own: owns(y), dir, outerTop: up };
          }, { i, axis, atEnd });
        const at = await start(false);
        if (!at) continue;
        if (!at.own) {
          notExercised.push({ check: "scroll-all", detail: `${at.name}: covered, or filled by another scroller` });
          continue;
        }
        exercised.add("scroll-all");
        await wheel(at, axis === "x" ? 100 : 0, axis === "y" ? 100 : 0);
        const moved = await until(({ i: index, axis: a, min }) => {
          const el = document.querySelector(`[data-rc-scroll="${index}"]`);
          return el[a === "y" ? "scrollTop" : "scrollLeft"] >= min;
        }, { i, axis, min: Math.min(10, Math.floor(at.max)) });
        if (!moved) fault("scroll-all", `${at.name}: a wheel did not scroll the ${axis} axis`);
        const end = axis === "y" ? await start(true) : null;
        if (!end) continue;
        if (!end.own || !end.dir) {
          notExercised.push({ check: "scroll-all", detail: `${end.name}: no room to test the hand-off at its end` });
          continue;
        }
        const handsOn = () => until(({ i: index, from }) => {
          let top = document.scrollingElement.scrollTop;
          for (let box = document.querySelector(`[data-rc-scroll="${index}"]`).parentElement; box && box !== document.body; box = box.parentElement) {
            if (/auto|scroll/.test(getComputedStyle(box).overflowY)) top += box.scrollTop;
          }
          return Math.abs(top - from) >= 20;
        }, { i, from: end.outerTop });
        await wheel(end, 0, end.dir * 200);
        // The browser keeps a running wheel movement on the box it began in. After that second without one, a new movement starts.
        let handedOn = await handsOn();
        if (!handedOn) {
          await wheel(end, 0, end.dir * 200);
          handedOn = await handsOn();
        }
        if (!handedOn) {
          // Where each box stands, from the scroller outwards: position, range and what a wheel does past the end.
          const boxes = await run((index) => {
            const list = [];
            for (let box = document.querySelector(`[data-rc-scroll="${index}"]`); box; box = box.parentElement) {
              const style = getComputedStyle(box);
              if (/auto|scroll/.test(style.overflowY)) list.push([+box.scrollTop.toFixed(2), box.scrollHeight - box.clientHeight, style.overscrollBehaviorY]);
            }
            return list;
          }, i);
          fault("scroll-all", `${end.name}: traps the wheel at its end; wheel ${end.dir * 200}, outer from ${end.outerTop}, boxes ${JSON.stringify(boxes)}`);
        }
      }
    }
  }

  // 6. gutter-hit: hovering a scroll area shows its vertical gutter, nothing covers it and no control reaches into it.
  if (has("gutter-hit")) {
    const count = await run(() => {
      const gutters = [...document.querySelectorAll(".j3-scroll-area-gutter:not(.j3-scroll-area-gutter--across)")];
      return gutters.filter((g) => !g.closest("[inert]") && g.checkVisibility({ visibilityProperty: true })).map((g, i) => (g.dataset.rcGutter = String(i))).length;
    });
    metrics.gutters = count;
    if (count > MAX_SCROLLERS) notExercised.push({ check: "gutter-hit", detail: `${count - MAX_SCROLLERS} of ${count} gutters over the per-page cap` });
    for (let i = 0; i < Math.min(count, MAX_SCROLLERS); i += 1) {
      const at = await run((index) => {
        const g = document.querySelector(`[data-rc-gutter="${index}"]`);
        if (!g) return null;
        const host = g.parentElement;
        const view = host.classList.contains("j3-scroll-overlay") ? host.previousElementSibling : host.querySelector(":scope > .j3-scroll-area-viewport");
        if (!view) return null;
        view.dataset.rcView = String(index);
        view.scrollIntoView({ block: "center" });
        const r = view.getBoundingClientRect();
        return r.width < 24 || r.height < 24 ? null : { x: r.left + Math.min(24, r.width / 4), y: (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2 };
      }, i);
      if (!at) continue;
      exercised.add("gutter-hit");
      await withDeadline(page.mouse.move(at.x, at.y), remaining(), "mouse.move");
      if (!(await until((index) => document.querySelector(`[data-rc-gutter="${index}"]`)?.classList.contains("j3-scroll-area-gutter--shown"), i))) {
        fault("gutter-hit", "Hovering the area did not show its gutter");
        continue;
      }
      const found = await run((index) => {
        const g = document.querySelector(`[data-rc-gutter="${index}"]`);
        const view = document.querySelector(`[data-rc-view="${index}"]`);
        const gr = g.getBoundingClientRect();
        const top = Math.max(gr.top, 0);
        const bottom = Math.min(gr.bottom, innerHeight);
        const reserve = [];
        const cover = [];
        for (const ctrl of view.querySelectorAll("a[href], button, input, select, textarea, summary, [role=option], [role=menuitem], [role=treeitem]")) {
          const r = ctrl.getBoundingClientRect();
          if (!r.width || !ctrl.checkVisibility({ visibilityProperty: true }) || Math.min(r.bottom, bottom) - Math.max(r.top, top) < 2) continue;
          let clipped = false;
          for (let box = ctrl.parentElement; box && box !== view; box = box.parentElement) {
            if (getComputedStyle(box).overflowX !== "visible" && box.getBoundingClientRect().right <= gr.left + 0.5) clipped = true;
          }
          if (!clipped && r.right > gr.left + 0.5 && r.left < gr.right) reserve.push(ctrl.tagName.toLowerCase());
        }
        // The gutter's end inside a rounded frame: the frame clips it, nothing covers it (A486).
        const cornerCuts = (x, y) => {
          for (let box = g.parentElement; box && box !== document.body; box = box.parentElement) {
            const s = getComputedStyle(box);
            if (s.overflowX === "visible" && s.overflowY === "visible") continue;
            const b = box.getBoundingClientRect();
            for (const [v, h] of [["Top", "Left"], ["Top", "Right"], ["Bottom", "Left"], ["Bottom", "Right"]]) {
              const [rh, rv = rh] = s[`border${v}${h}Radius`].split(" ");
              const size = (value, whole, border) => (value.endsWith("%") ? (parseFloat(value) / 100) * whole : parseFloat(value)) - parseFloat(border);
              const rx = size(rh, b.width, s[`border${h}Width`]);
              const ry = size(rv, b.height, s[`border${v}Width`]);
              if (!(rx > 0 && ry > 0)) continue;
              const dx = h === "Left" ? b.left + parseFloat(s.borderLeftWidth) + rx - x : x - (b.right - parseFloat(s.borderRightWidth) - rx);
              const dy = v === "Top" ? b.top + parseFloat(s.borderTopWidth) + ry - y : y - (b.bottom - parseFloat(s.borderBottomWidth) - ry);
              if (dx > 0 && dy > 0 && (dx / rx) ** 2 + (dy / ry) ** 2 > 1) return true;
            }
          }
          return false;
        };
        for (let y = top + 2; y < bottom - 1; y += 4) {
          for (const x of [gr.left + 0.5, gr.left + gr.width / 2, gr.right - 1]) {
            if (cornerCuts(x, y)) continue;
            const hit = document.elementFromPoint(x, y);
            if (hit && !g.contains(hit)) cover.push(`${hit.tagName.toLowerCase()} at ${Math.round(x)},${Math.round(y)}`);
          }
        }
        return { reserve: reserve.slice(0, 3), cover: cover.slice(0, 3) };
      }, i);
      if (found.reserve.length) fault("gutter-hit", `Controls reach into the scroll gutter: ${found.reserve.join(", ")}`);
      if (found.cover.length) fault("gutter-hit", `Scroll gutter covered by ${found.cover.join("; ")}`);
    }
  }

  // 12. motion: under reduced motion no listed component, or popup it opens, runs longer than 50 ms.
  if (has("motion")) {
    const report = (where, { found, long }) => {
      if (found) exercised.add("motion");
      if (long.length) fault("motion", `Long duration under prefers-reduced-motion (${where}): ${JSON.stringify(long.slice(0, 3))}`);
      return found;
    };
    report("at rest", await measureLongMotion(page, MOTION_ROOTS, remaining));
    const popup = MOTION_POPUPS[route.id];
    if (popup) {
      const [how, trigger, panel] = popup;
      const target = page.locator(`main ${trigger}`).filter({ visible: true }).first();
      const opened = (await withDeadline(target.count(), remaining(), "popup-trigger")) > 0 &&
        (await withDeadline(target[how]({ timeout: 1000 }).then(() => page.locator(panel).filter({ visible: true }).first().waitFor({ timeout: 1500 })).then(() => true, () => false), remaining(), "popup-open"));
      if (!opened || !report("popup", await measureLongMotion(page, panel, remaining))) {
        notExercised.push({ check: "motion", detail: `${route.id}: its popup did not open` });
      }
      await withDeadline(page.keyboard.press("Escape"), remaining(), "popup-close");
    }
    if ((await measureLongMotion(page, "[aria-busy=true]", remaining)).found === 0) {
      notExercised.push({ check: "motion", detail: "No busy state on this page" });
    }
  }

  // 13. copy: enabled copy buttons take keyboard focus, one press is announced once, one live region per mounted app.
  if (has("copy")) {
    const button = page.locator(".j3-copy-button button:enabled").filter({ visible: true }).first();
    if ((await withDeadline(button.count(), remaining(), "copy-button")) > 0) {
      exercised.add("copy");
      const unfocusable = await run(() => [...document.querySelectorAll(".j3-copy-button button:enabled")].filter((b) => b.tabIndex < 0).length);
      if (unfocusable) fault("copy", `${unfocusable} enabled copy buttons are not focusable`);
      // A scroll during the copy drops its message, as in v1.38, so the button is brought into view first.
      await withDeadline(button.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {}), remaining(), "copy-into-view");
      await run(() => new Promise((done) => setTimeout(done, 200)));
      // Every region that says it, whenever that is: a busy page speaks late, and a message may not stay.
      await run(() => {
        const said = (window.rcSaid = new Set());
        const listen = () => { for (const el of document.querySelectorAll(".j3-live-status")) if (/Copied/.test(el.textContent || "")) said.add(el); };
        new MutationObserver(listen).observe(document.body, { subtree: true, childList: true, characterData: true });
      });
      await withDeadline(button.click({ timeout: 2000 }).catch((err) => fault("copy", `Copy button could not be pressed: ${String(err.message).split("\n")[0]}`)), remaining(), "copy-click");
      for (let i = 0; i < 3 && !(await until(() => window.rcSaid.size > 0)); i += 1);
      const said = await run(() => window.rcSaid.size);
      if (said !== 1) {
        const heard = await run(() => [...document.querySelectorAll(".j3-live-status")].map((el) => el.textContent.slice(0, 40)));
        const pressed = await withDeadline(button.evaluate((el) => `${el.textContent.trim().slice(0, 40)} (${el.closest("[data-j3-cmp]")?.dataset.j3Cmp ?? "no component"})`, null, { timeout: 1000 }).catch(() => "gone"), remaining(), "copy-pressed");
        fault("copy", `One copy was announced by ${said} live regions; they say ${JSON.stringify(heard)}; the button now reads ${JSON.stringify(pressed)}`);
      }
      const { regions, apps } = await run(() => ({
        regions: document.querySelectorAll(".j3-live-status").length,
        apps: [...document.querySelectorAll("[data-v-app]")].filter((x) => x.__vue_app__).length,
      }));
      if (apps > 0 && regions > apps) fault("copy", `${regions} copy live regions for ${apps} mounted Vue apps`);
    }
  }

  // 7. states, for a component that only a press shows: one of the page's first example buttons must open it.
  if (has("states") && OPENS_ON_PRESS.includes(route.id)) {
    exercised.add("states");
    const buttons = page.locator("main .j3-example-frame button:enabled:not(.j3-example-frame-bar *, .j3-example-frame-code *)").filter({ visible: true });
    const count = Math.min(3, await withDeadline(buttons.count(), remaining(), "opener-count"));
    let shown = false;
    for (let i = 0; i < count && !shown; i += 1) {
      await withDeadline(buttons.nth(i).click({ timeout: 1000 }).catch(() => {}), remaining(), "opener-click");
      shown = await until((id) => [...document.querySelectorAll("[data-j3-cmp], [class*='j3-']")].some((el) =>
        (el.dataset.j3Cmp?.toLowerCase() === id || [...el.classList].some((c) => c.replaceAll("-", "") === id)) &&
        !el.closest("header") && el.checkVisibility({ visibilityProperty: true, opacityProperty: true })), route.id);
      if (!shown) await withDeadline(page.keyboard.press("Escape"), remaining(), "opener-close");
    }
    if (!shown) fault("states", `None of the ${count} example buttons pressed showed ${route.id}`);
  }
  return { faults, metrics, exercised: [...exercised], notExercised };
}

// #368: with reduced motion nothing on a page runs longer than 0.01 s.
const PAGE_MOTION_MS = 10;
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const REFLOW_STEPS = Object.freeze([
  { name: "360 px", width: 360, textScale: 1 },
  { name: "320 px", width: 320, textScale: 1 },
  { name: "360 px with 200% text", width: 360, textScale: 2 },
]);

// The whole-page checks. They resize the page and its text, so they get a page that nothing else uses.
export async function runWholePageProbes(page, route, applicableChecks, { remaining }) {
  const has = (id) => applicableChecks.some((c) => c.id === id);
  const faults = [];
  const metrics = {};
  const exercised = new Set();
  const fault = (check, detail) => faults.push({ check, route: route.id, detail });

  if (has("axe")) {
    const { default: AxeBuilder } = await import("@axe-core/playwright");
    const result = await withDeadline(new AxeBuilder({ page }).withTags(AXE_TAGS).analyze(), remaining(), `axe(${route.id})`);
    if (result.passes.length + result.violations.length > 0) exercised.add("axe");
    // Two controls keep a name that differs from what they draw (A485): Aa and ab are symbols, and a chat row's name says
    // its parts in words.
    const names = result.violations.find((v) => v.id === "label-content-name-mismatch");
    if (names) {
      const kept = await page.evaluate((targets) => targets.map((t) => !(t.length === 1 && typeof t[0] === "string" &&
        document.querySelector(t[0])?.matches(".j3-editor-search-mode, .j3-chat-row-hit"))), names.nodes.map((n) => n.target));
      names.nodes = names.nodes.filter((_, i) => kept[i]);
    }
    const violations = result.violations.filter((v) => v.nodes.length);
    metrics.axeViolations = violations.length;
    for (const v of violations) {
      fault("axe", `${v.id} on ${v.nodes.length} elements: ${v.help}; first ${JSON.stringify(v.nodes.slice(0, 3).map((n) => n.target.join(" ")))}`);
    }
  }

  if (has("page-motion")) {
    const { found, long } = await measureLongMotion(page, "body", remaining, PAGE_MOTION_MS);
    if (found) exercised.add("page-motion");
    if (long.length) fault("page-motion", `${long.length} transitions or animations > ${PAGE_MOTION_MS} ms under reduced motion: ${JSON.stringify(long.slice(0, 3))}`);
  }

  if (has("reflow")) {
    const height = page.viewportSize()?.height ?? 900;
    for (const { name, width, textScale } of REFLOW_STEPS) {
      await withDeadline(page.setViewportSize({ width, height }), remaining(), "reflow-size");
      const wide = await withDeadline(
        page.evaluate(async (scale) => {
          const root = document.documentElement;
          root.style.fontSize = "";
          if (scale !== 1) root.style.fontSize = `${parseFloat(getComputedStyle(root).fontSize) * scale}px`;
          // Two frames for resize observers, then what they changed.
          for (let i = 0; i < 4; i++) await new Promise((done) => requestAnimationFrame(done));
          const out = [];
          const boxes = [];
          const past = root.scrollWidth - window.innerWidth;
          if (past > 1) out.push({ box: "window", px: past });
          // The article scrolls in its own column, which hides its width from the window.
          const start = document.querySelector("main h1") ?? document.querySelector("main");
          for (let box = start?.parentElement; box && box !== root; box = box.parentElement) {
            const px = box.scrollWidth - box.clientWidth;
            // overflow: clip cannot scroll. What it cuts off here lies outside the article's own column.
            if (px > 1 && !/visible|clip/.test(getComputedStyle(box).overflowX)) boxes.push(box), out.push({ box: String(box.getAttribute("class") || box.tagName.toLowerCase()).slice(0, 60), px });
          }
          // The innermost elements that reach furthest, so that a report names the cause.
          // Anything a smaller box cuts off or scrolls by itself widens nothing.
          const cutOff = (el) => {
            for (let box = el.parentElement; box && box !== root && !boxes.includes(box); box = box.parentElement) {
              if (getComputedStyle(box).overflowX !== "visible" && box.getBoundingClientRect().right <= window.innerWidth + 1) return true;
            }
            return false;
          };
          const reach = out.length ? [...document.body.querySelectorAll("*")].filter((el) => !cutOff(el)).map((el) => ({ el, right: el.getBoundingClientRect().right })).filter((x) => x.right > window.innerWidth + 1) : [];
          const by = reach.filter((x) => !reach.some((y) => y !== x && x.el.contains(y.el) && y.right >= x.right - 1)).sort((a, b) => b.right - a.right).slice(0, 2)
            .map(({ el, right }) => `${el.tagName.toLowerCase()}.${String(el.getAttribute("class") ?? "").slice(0, 60)} to ${Math.round(right)}`);
          return { found: Boolean(start), out, by };
        }, textScale),
        remaining(),
        `reflow(${route.id},${name})`,
      );
      if (wide.found) exercised.add("reflow");
      if (wide.out.length) fault("reflow", `Scrolls sideways at ${name}: ${JSON.stringify(wide.out.slice(0, 3))}; reaching out: ${JSON.stringify(wide.by)}`);
    }
  }
  return { faults, metrics, exercised: [...exercised] };
}

export async function runRcSiteQuality(options) {
  if (options.privateImages && options.uploadDir) {
    throw new Error("Private image captures cannot be staged for upload");
  }
  const pageMap = await buildPageMap();
  const allGroups = partitionRouteGroups(pageMap.routes, { groupSize: options.groupSize });
  const selectedGroups = shardGroups(selectPlannedGroups(allGroups, { groups: options.groups, routes: options.routes }), options.shard);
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
      wholePageChecks: WHOLE_PAGE_CHECKS,
      droppedMockupOnly: DROPPED_MOCKUP_ONLY,
    };
    return { exitCode: 0, payload };
  }
  if (options.shard && plannedRoutes.length === 0) {
    return { exitCode: 0, payload: { mode: "empty-shard", pageCount: 0, groups: [], coreChecks: CORE_SUITE_CHECKS, droppedMockupOnly: DROPPED_MOCKUP_ONLY } };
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
  if (existsSync(safe.out) && readdirSync(safe.out).length > 0) {
    throw new Error(`--out directory (${safe.out}) must be empty before running.`);
  }
  mkdirSync(safe.out, { recursive: true, mode: 0o700 });
  assertNoSymlinks(safe.out);

  const allowanceIndex = loadRouteAllowanceIndex(options.allowPath ?? PAGE_ALLOW_DIR, pageMap.routes, { repoDir: REPO_ROOT });
  const frameEntries = validateFrameList(JSON.parse(readFileSync(path.join(REPO_ROOT, PAGE_FRAME_FILE), "utf8")), { file: PAGE_FRAME_FILE });
  const startedAt = Date.now();
  const deadline = startedAt + options.maxMinutes * 60_000;
  const remaining = () => Math.max(0, deadline - Date.now());
  let timedOut = false;
  let repeatedViews = 0;
  const routeResults = [];

  let siteSrv = null;
  let refSrv = null;
  let browser = null;
  let startupError = null;

  try {
    const v138Bytes = readRegularNoFollow(safe.refFile);
    const actualSha = createHash("sha256").update(v138Bytes).digest("hex");
    if (actualSha !== REFERENCE_SHA256) {
      throw new Error(`v1.38 reference SHA-256 mismatch: expected ${REFERENCE_SHA256}, got ${actualSha}`);
    }
    const themeVersion = JSON.parse(readFileSync(path.join(REPO_ROOT, "packages", "ui", "package.json"), "utf8")).version;
    const paletteHexes = loadApprovedTokenHexes(REPO_ROOT);
    const fontManifest = JSON.parse(readFileSync(path.join(REPO_ROOT, "fonts", "manifest.json"), "utf8"));
    const fontFamilies = fontManifest.families.map(({ family }) => family);

    const { chromium } = await import("@playwright/test");
    siteSrv = await startCandidateServer(options.distDir, remaining);
    refSrv = await startReferenceServer(v138Bytes, remaining);
    const launch = () => chromium.launch({ args: PAGE_BROWSER_ARGS });
    browser = await withDeadline(launch(), remaining(), "chromium.launch");
    assertVisualBrowser(browser);
    const { browserName: _browserName, headless: _headless, ...contextOptions } = visualOptions;

    const openSitePage = async (siteCtx, route, width, faults) => {
      const sitePage = await withDeadline(siteCtx.newPage(), remaining(), `sitePage(${route.id},w${width})`);
      await withDeadline(sitePage.clock.setFixedTime(visualClock), remaining(), "site-clock");
      sitePage.on("pageerror", (err) => {
        faults.push({ check: "regression-list", route: route.id, width, detail: `pageerror: ${err.message}` });
      });
      sitePage.on("console", (msg) => {
        if (msg.type() === "error") {
          faults.push({ check: "regression-list", route: route.id, width, detail: `console.error: ${msg.text()}` });
        }
      });
      return sitePage;
    };
    /** Opens the route and, if it answered, waits until the page is drawn in full. */
    const gotoSitePage = async (sitePage, route, width) => {
      const response = await withDeadline(
        sitePage.goto(`${siteSrv.baseUrl}${route.fullPath}`, { waitUntil: "networkidle" }),
        remaining(),
        `goto(${route.fullPath},w${width})`,
      );
      if (response?.ok()) {
        await withDeadline(sitePage.evaluate(() => document.fonts?.ready), remaining(), `fonts(${route.id},w${width})`);
        await drawLateBlocks(sitePage, remaining, withDeadline);
      }
      return response;
    };

    /**
     * One attempt of a view: the loaded site page against v1.38 in a context of its own. The first attempt and every repeat
     * (A537) take their pictures here, so they cannot differ in how.
     */
    const compareView = async ({ from, sitePage, siteRequestsClean, route, width, profile, ctxOpts, afterSite = async () => {}, afterReference = async () => {} }) => {
      const siteRoot = "main, #main";
      // P5's preparation: reduced motion, fixed environment and settled animations. The site loads the kit fonts itself.
      const motionTag = await withDeadline(sitePage.addStyleTag({ content: KIT_MOTION_CSS_INLINE }), remaining(), "site-motion-css");
      await withDeadline(assertVisualEnvironment(sitePage, visualOptions), remaining(), "site-env");
      await prepare(sitePage, 1, remaining, withDeadline);
      const siteSteady = await steadyPage(sitePage, siteRoot, remaining, withDeadline);
      const siteLandmarks = await measurePageLandmarks(sitePage, siteRoot, fontFamilies, remaining, withDeadline);
      const siteTrail = await withDeadline(sitePage.evaluate(readBreadcrumb, SITE_BREADCRUMB), remaining(), "site-breadcrumb");
      const releaseTexts = await withDeadline(sitePage.evaluate(readReleaseTexts), remaining(), "site-release-texts");
      if (!siteLandmarks.found) throw new Error(`Missing site content landmark for ${route.fullPath}`);
      const siteShot = await captureFullScrollablePng(sitePage, {
        rootSelector: siteRoot,
        dpr: 1,
        remaining,
        withDeadline,
        stitchVerticalPngs,
        PNG,
      });
      requireSteady(siteShot, siteSteady);
      siteRequestsClean("site");
      // P5's override would hide a long transition from the motion check.
      await withDeadline(motionTag.evaluate((el) => el.remove()), remaining(), "site-motion-css-off");
      await afterSite();
      if (!siteShot.belowFoldCovered || siteShot.coverageError) {
        return { capture: { state: "page", profile, error: siteShot.coverageError || "Site capture truncated below fold" } };
      }
      const refCtx = await withDeadline(from.newContext(ctxOpts), remaining(), `refCtx(${route.id},w${width})`);
      try {
        const refRoot = `main[data-page="${route.v138Hash}"]`;
        await restrictContextOrigin(refCtx, refSrv.baseUrl, remaining);
        const refRequestsClean = watchRequests(refCtx, []);
        const refPage = await withDeadline(refCtx.newPage(), remaining(), `refPage(${route.id},w${width})`);
        await withDeadline(refPage.clock.setFixedTime(visualClock), remaining(), "ref-clock");
        await withDeadline(
          refPage.goto(`${refSrv.baseUrl}${V138_ROUTE_PATH}#${route.v138Hash}`, { waitUntil: "networkidle" }),
          remaining(),
          `refGoto(${route.v138Hash},w${width})`,
        );
        await withDeadline(
          refPage.locator(refRoot).waitFor({ state: "visible" }),
          remaining(),
          `refVisible(${route.v138Hash},w${width})`,
        );
        await withDeadline(assertVisualEnvironment(refPage, visualOptions), remaining(), "ref-env");
        const written = await withDeadline(refPage.evaluate(writeReleaseTexts, releaseTexts), remaining(), "ref-release-texts");
        await prepare(refPage, 1, remaining, withDeadline);
        const refSteady = await steadyPage(refPage, refRoot, remaining, withDeadline);
        const refLandmarks = await measurePageLandmarks(refPage, refRoot, fontFamilies, remaining, withDeadline);
        const refTrail = await withDeadline(refPage.evaluate(readBreadcrumb, V138_BREADCRUMB), remaining(), "ref-breadcrumb");
        if (!refLandmarks.found) throw new Error(`Missing v1.38 content landmark for ${route.v138Hash}`);
        // v1.38 hides its sidebar's scroll thumb 1 s after the page opened; ours is hidden by now.
        await withDeadline(refPage.waitForTimeout(1300), remaining(), "ref-sidebar-thumb");
        const refShot = await captureFullScrollablePng(refPage, {
          rootSelector: refRoot,
          dpr: 1,
          remaining,
          withDeadline,
          stitchVerticalPngs,
          PNG,
        });
        requireSteady(refShot, refSteady);
        refRequestsClean("v1.38");
        await afterReference(refPage);
        if (!refShot.belowFoldCovered || refShot.coverageError) {
          return { capture: { state: "page", profile, error: refShot.coverageError || "v1.38 capture truncated below fold" } };
        }
        const rest = takeOffFrame(refShot.png, siteShot.png, frameEntries, profile, {
          page: route.id,
          boxes: { v138: refTrail, site: siteTrail },
        });
        const diff = diffImages(rest.v138, rest.site, { PNG });
        const cap = buildMappedPageCapture({
          profile,
          v138Values: refLandmarks.values,
          siteValues: siteLandmarks.values,
          v138Rects: refLandmarks.rects,
          siteRects: siteLandmarks.rects,
          diff,
          v138Sha256: rest.v138Sha256,
          kitSha256: rest.kitSha256,
          v138Coverage: refShot,
          siteCoverage: siteShot,
        });
        if (rest.checks.length) cap.frame = rest.checks;
        cap.releaseTexts = written;
        // The exact diff shows v1.38's letters, so it stays in a private run.
        const pictures = diff.changed === 0 ? {} : {
          ...(options.privateImages ? { "v138.png": refShot.png } : {}),
          "site.png": siteShot.png,
          "diff.png": options.privateImages ? diff.png : coarseDiff(diff.png, { PNG }),
        };
        return { capture: cap, pictures };
      } finally {
        await withDeadline(refCtx.close(), CLEANUP_TIMEOUT_MS, "close(refCtx)").catch(() => {});
      }
    };

    /** The same view again in a fresh browser: only the two pictures, none of the other checks. */
    const repeatView = async ({ route, width, profile, ctxOpts, faults }) => {
      const from = await withDeadline(launch(), remaining(), "chromium.launch(repeat)");
      try {
        assertVisualBrowser(from);
        const siteCtx = await withDeadline(from.newContext(ctxOpts), remaining(), `repeatCtx(${route.id},w${width})`);
        await restrictContextOrigin(siteCtx, siteSrv.baseUrl, remaining);
        const siteRequestsClean = watchRequests(siteCtx, []);
        const sitePage = await openSitePage(siteCtx, route, width, faults);
        const response = await gotoSitePage(sitePage, route, width);
        if (!response?.ok()) return { capture: { state: "page", profile, error: `HTTP ${response?.status() ?? "no-response"} for ${route.fullPath}` } };
        return await compareView({ from, sitePage, siteRequestsClean, route, width, profile, ctxOpts });
      } finally {
        await withDeadline(from.close(), CLEANUP_TIMEOUT_MS, "close(repeat)").catch(() => {});
      }
    };

    for (const group of selectedGroups) {
      if (remaining() <= 0) { timedOut = true; break; }
      for (const route of group.routes) {
        if (remaining() <= 0) { timedOut = true; break; }
        const applicable = checksForRoute(route);
        const routeCoreFaults = [];
        const routeMetrics = {};
        const pageCaptures = [];
        const exercised = new Set();
        const notExercised = [];
        const checksRun = () => applicable.map((c) => c.id).filter((id) => exercised.has(id));
        const checksIdle = () => [
          ...applicable.filter((c) => !exercised.has(c.id)).map((c) => ({ check: c.id, detail: "Nothing to check on this page" })),
          ...notExercised,
        ];

        try {
          // A phone's width is compared with a mouse and with touch: v1.38 lays its page out differently for each (A465).
          const views = options.widths.flatMap((width) => (width === 412 ? [{ width, isTouch: false }, { width, isTouch: true }] : [{ width, isTouch: false }]));
          for (const view of views) {
            const { width, isTouch } = view;
            if (remaining() <= 0) { timedOut = true; break; }
            const profile = { width, dpr: 1, scale: 1, touch: isTouch };
            const viewName = viewNameOf(profile);
            const ctxOpts = {
              ...contextOptions,
              viewport: { width, height: isTouch ? 915 : 900 },
              hasTouch: isTouch,
              isMobile: isTouch,
              serviceWorkers: "block",
            };
            const siteCtx = await withDeadline(browser.newContext(ctxOpts), remaining(), `siteCtx(${route.id},w${width})`);
            try {
              await restrictContextOrigin(siteCtx, siteSrv.baseUrl, remaining);
              const siteRequestsClean = watchRequests(siteCtx, []);
              const sitePage = await openSitePage(siteCtx, route, width, routeCoreFaults);
              const response = await gotoSitePage(sitePage, route, width);
              if (!response || !response.ok()) {
                const status = response?.status() ?? "no-response";
                routeCoreFaults.push({ check: "regression-list", route: route.id, width, detail: `HTTP ${status} for ${route.fullPath}` });
                pageCaptures.push({ state: "page", profile, error: `HTTP ${status} for ${route.fullPath}` });
              } else {
                // 1. Core mockup suite probes on the ALREADY-LOADED site page.
                const probe = await runCoreSuiteProbes(sitePage, route, applicable, { themeVersion, paletteHexes, remaining });
                for (const f of probe.faults) routeCoreFaults.push({ ...f, width });
                for (const id of probe.exercised) exercised.add(id);
                routeMetrics[viewName] = probe.metrics;
                // The interaction checks change the page, so they run once per route, after its first capture.
                const interact = async () => {
                  if (view !== views[0]) return;
                  // Time runs again from the same moment: with a fixed clock Vue calls only the first listener of an event.
                  await withDeadline(sitePage.clock.setSystemTime(visualClock), remaining(), "site-clock-runs");
                  await withDeadline(siteCtx.grantPermissions(["clipboard-read", "clipboard-write"]), remaining(), "clipboard");
                  const acted = await runInteractionProbes(sitePage, route, applicable, { remaining });
                  for (const f of acted.faults) routeCoreFaults.push({ ...f, width });
                  for (const id of acted.exercised) exercised.add(id);
                  for (const item of acted.notExercised) notExercised.push({ ...item, width });
                  Object.assign(routeMetrics[viewName], acted.metrics);
                };
                if (route.status !== "mapped" || !route.v138Hash) await interact();
                if (view === views[0]) {
                  const fresh = await withDeadline(siteCtx.newPage(), remaining(), `freshPage(${route.id})`);
                  await withDeadline(fresh.goto(`${siteSrv.baseUrl}${route.fullPath}`, { waitUntil: "networkidle" }), remaining(), `fresh-goto(${route.fullPath})`);
                  await withDeadline(fresh.evaluate(() => document.fonts.ready.then(() => true)), remaining(), `fresh-fonts(${route.id})`);
                  await drawLateBlocks(fresh, remaining, withDeadline);
                  const whole = await runWholePageProbes(fresh, route, applicable, { remaining });
                  for (const f of whole.faults) routeCoreFaults.push({ ...f, width });
                  for (const id of whole.exercised) exercised.add(id);
                  Object.assign(routeMetrics[viewName], whole.metrics);
                  await withDeadline(fresh.close(), remaining(), `fresh-close(${route.id})`);
                }

                // 2. P5 page compare capture on the EXACT SAME loaded site page vs isolated v1.38 reference server.
                if (route.status === "mapped" && route.v138Hash) {
                  const first = await compareView({
                    from: browser, sitePage, siteRequestsClean, route, width, profile, ctxOpts,
                    afterSite: interact,
                    // What v1.38 itself gives for a finding that may come from its design, so that a person can rule on it.
                    afterReference: async (refPage) => {
                      const asked = COMPARED_FAULTS.filter((id) => routeCoreFaults.some((f) => f.check === id && f.width === width));
                      if (!asked.length) return;
                      const own = await runCoreSuiteProbes(refPage, route, asked.map((id) => ({ id })), { themeVersion, paletteHexes, remaining });
                      routeMetrics[viewName].v138 = { asked, ...publicProbe(own) };
                    },
                  });
                  const { capture, pictures = {} } = await repeatPicture({
                    route,
                    first,
                    allow: allowanceIndex.get(route.id) ?? [],
                    repeatedBefore: repeatedViews,
                    again: () => repeatView({ route, width, profile, ctxOpts, faults: routeCoreFaults }),
                  });
                  if (capture.attempts) repeatedViews += 1;
                  if (Object.keys(pictures).length) {
                    const pairDir = path.join(safe.out, "page-compare", `${route.id}-${viewName}`);
                    mkdirSync(pairDir, { recursive: true, mode: 0o700 });
                    for (const [name, bytes] of Object.entries(pictures)) writeExclusiveNoFollow(path.join(pairDir, name), bytes, 0o600);
                  }
                  pageCaptures.push(capture);
                }
              }
            } finally {
              await withDeadline(siteCtx.close(), CLEANUP_TIMEOUT_MS, "close(siteCtx)").catch(() => {});
            }
          }

          if (!timedOut) routeCoreFaults.push(...idleFaults(route, exercised));
          const routeAllow = allowanceIndex.get(route.id) ?? [];
          const pageCompare = timedOut
            ? { pass: false, status: "timed-out", problems: ["Timed out before completing all viewports"], stale: [], captures: pageCaptures, diagnostics: [] }
            : judgePageCaptures({ routeEntry: route, captures: pageCaptures, allow: routeAllow, statesRun: ["page"] });

          routeResults.push({
            group: group.id,
            id: route.id,
            fullPath: route.fullPath,
            v138Hash: route.v138Hash,
            checksRun: checksRun(),
            notExercised: checksIdle(),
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
            checksRun: checksRun(),
            notExercised: checksIdle(),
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
  } catch (err) {
    startupError = String(err?.message ?? err);
    if (/timed out|deadline/i.test(startupError)) timedOut = true;
  } finally {
    if (browser) await withDeadline(browser.close(), CLEANUP_TIMEOUT_MS, "browser.close").catch(() => {});
    if (siteSrv) await withDeadline(new Promise((resolve) => siteSrv.server.close(resolve)), CLEANUP_TIMEOUT_MS, "siteSrv.close").catch(() => {});
    if (refSrv) await withDeadline(new Promise((resolve) => refSrv.server.close(resolve)), CLEANUP_TIMEOUT_MS, "refSrv.close").catch(() => {});
  }

  const elapsedMs = Date.now() - startedAt;
  if (elapsedMs > options.maxMinutes * 60_000) timedOut = true;

  const summary = {
    ...summarizeRcQuality({
      groups: selectedGroups,
      plannedRoutes,
      routeResults,
      droppedChecks: DROPPED_MOCKUP_ONLY,
      elapsedMs,
      maxMinutes: options.maxMinutes,
      timedOut,
    }),
    ...(startupError ? { startupError, pass: false } : {}),
  };

  // Always write reports exclusively into the fresh outDir before staging.
  writeExclusiveNoFollow(path.join(safe.out, "rc-site-quality-summary.json"), Buffer.from(reportJson(summary)), 0o600);
  writeExclusiveNoFollow(path.join(safe.out, "core-suite-report.json"), Buffer.from(reportJson({ checks: [...CORE_SUITE_CHECKS, ...WHOLE_PAGE_CHECKS], routes: routeResults.map(({ id, group, fullPath, checksRun, notExercised, coreFaults, metrics }) => ({ id, group, fullPath, checksRun, notExercised, coreFaults, metrics })) })), 0o600);
  writeExclusiveNoFollow(path.join(safe.out, "page-compare-report.json"), Buffer.from(reportJson({ routes: routeResults.map(({ id, group, fullPath, v138Hash, pageCompare }) => ({ id, group, fullPath, v138Hash, pageCompare: options.privateImages ? pageCompare : publicPageCompare(pageCompare) })) })), 0o600);
  writeExclusiveNoFollow(path.join(safe.out, "dropped-mockup-checks.json"), Buffer.from(reportJson({ dropped: DROPPED_MOCKUP_ONLY })), 0o600);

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
      process.stdout.write(`RC site quality (${s.pass ? "PASS" : "FAIL"}): ${s.pagesPassed}/${s.plannedPageCount} pages across ${s.groupCount} groups in ${s.elapsedSeconds}s (cap ${s.maxMinutes}m, timedOut=${s.timedOut}); coreFaults=${s.coreFaults}, pageCompareFailures=${s.pageCompareFailures}, allowed=${s.allowedDifferences}, stale=${s.staleAllowances}, repeatedViews=${s.repeatedViews.length}, droppedMockupOnly=${s.droppedMockupOnlyCount}.\n`);
    } else {
      process.stdout.write(`RC site quality (${payload.mode}): ${payload.pageCount} pages in ${payload.groups.length} groups, ${payload.coreChecks.length} core checks, ${payload.droppedMockupOnly.length} dropped mockup-only items.\n`);
    }
    process.exitCode = exitCode;
  } catch (err) {
    process.stderr.write(`rc-site-quality: ${err.message}\n`);
    process.exitCode = err?.code === "CLI_USAGE" ? 2 : 1;
  }
}
