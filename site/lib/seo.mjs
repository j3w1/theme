import crypto from "node:crypto";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";
import { PNG } from "pngjs";
import { attribute } from "../../scripts/lib/markup.mjs";
import { drawMark, emitIcons, loadMark } from "./mark.mjs";
import { buildRouteTable, SITE_BASE, SITE_URL } from "./routes.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const VALIDATED_PNG_DIMENSIONS = new Map();

export const SITE_NAME = "j3w1/theme";
export const SOCIAL_IMAGE_WIDTH = 1200;
export const SOCIAL_IMAGE_HEIGHT = 630;

export const SAMPLED_SPEED_ROUTES = Object.freeze([
  "/theme/",
  "/theme/introduction/",
  "/theme/components/",
  "/theme/components/j3button/",
  "/theme/tokens/",
  "/theme/app-themes/",
]);

export const SPEED_BUDGETS = Object.freeze({
  schemaVersion: 1,
  calibrationBasis: "vitepress-first-pack",
  // Sizes printed but not gated; lighthouserc.json marks the same kinds "warn". The release gate refuses a v* tag
  // unless this is empty. The limits below are the 5.0.0 sizes plus 10% (A173, docs/release.md).
  reportOnlySizes: Object.freeze([]),
  observedFirstPack: Object.freeze({
    maxFcpMs: 236,
    maxLcpMs: 236,
    maxCls: 0,
    maxTbtMs: 5,
    maxInteractionLatencyMs: 89.6,
    maxTransferBytes: Object.freeze({
      document: 7896,
      stylesheet: 33466,
      script: 126375,
      total: 165655,
    }),
  }),
  gzipBytes: Object.freeze({
    html: 17408, // bumped 16 -> 17 KiB (next KiB only) for listing J3Handoff (issue 1183) on /theme/components/ (16395 B)
    css: 111616,
    js: 488448,
    total: 617472,
    socialImage: 65536,
  }),
  lighthouse: Object.freeze({
    categories: Object.freeze({
      performance: 0.9,
      accessibility: 0.95,
      bestPractices: 0.9,
      seo: 0.95,
    }),
    metricsMs: Object.freeze({
      firstContentfulPaint: 1000,
      largestContentfulPaint: 1500,
      totalBlockingTime: 150,
    }),
    cumulativeLayoutShift: 0.05,
    transferBytes: Object.freeze({
      document: 24576,
      stylesheet: 112640,
      script: 848896,
      total: 1501184,
    }),
  }),
  lab: Object.freeze({
    interactionLatencyBudgetMs: 200,
  }),
});

const SOCIAL_TOKEN_ROLES = Object.freeze({
  canvas: "color.v5.canvas",
  chrome: "color.v5.canvas",
  borderControl: "color.v5.control",
  textHeading: "color.v5.heading",
  textDefault: "color.v5.text",
  borderActive: "color.v5.active",
});

const KIND_ACCENT_INDEX = Object.freeze({
  home: 0,
  doc: 1,
  "components-index": 2,
  component: 3,
  "app-themes-index": 4,
  "app-theme": 5,
  gallery: 2,
});

// Compact 5x7 uppercase/ASCII bitmap glyphs for deterministic social card labels.
const FONT_5X7 = Object.freeze({
  " ": [0, 0, 0, 0, 0, 0, 0],
  "-": [0, 0, 0, 31, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 12, 12],
  "/": [1, 2, 2, 4, 8, 8, 16],
  ":": [0, 12, 12, 0, 12, 12, 0],
  "&": [12, 18, 20, 8, 21, 18, 13],
  "@": [14, 17, 23, 21, 23, 16, 14],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31],
  "3": [30, 1, 1, 14, 1, 1, 30],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [28, 18, 17, 17, 17, 18, 28],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
});

let cachedPalettePromise = null;
let cachedRouteContextPromise = null;

function tokenToChannels(token, roleName) {
  const value = token?.value;
  if (!value || !Array.isArray(value.components) || value.components.length < 3) {
    throw new Error(`Missing sRGB components for token role: ${roleName}`);
  }
  const [r, g, b] = value.components;
  const alpha = typeof value.alpha === "number" ? value.alpha : 1;
  return [
    Math.max(0, Math.min(255, Math.round(r * 255))),
    Math.max(0, Math.min(255, Math.round(g * 255))),
    Math.max(0, Math.min(255, Math.round(b * 255))),
    Math.max(0, Math.min(255, Math.round(alpha * 255))),
  ];
}

export async function loadSocialPalette() {
  if (!cachedPalettePromise) {
    cachedPalettePromise = (async () => {
      const tokensPath = path.join(rootDir, "exports", "tokens.resolved.json");
      const resolved = JSON.parse(await fs.readFile(tokensPath, "utf8"));
      const profileId = resolved.defaultProfile || "default";
      const tokens = resolved.profiles?.[profileId]?.tokens;
      if (!tokens) {
        throw new Error(`Missing default profile "${profileId}" in exports/tokens.resolved.json`);
      }
      const palette = {};
      for (const [key, role] of Object.entries(SOCIAL_TOKEN_ROLES)) {
        palette[key] = tokenToChannels(tokens[role], role);
      }
      return Object.freeze(palette);
    })();
  }
  return cachedPalettePromise;
}

async function loadRouteContext() {
  if (!cachedRouteContextPromise) {
    cachedRouteContextPromise = (async () => {
      const routeTable = await buildRouteTable();
      const byOutputHtml = new Map();
      const byPath = new Map();
      const slugs = new Set();
      for (const route of routeTable.routes) {
        byOutputHtml.set(route.outputHtml, route);
        byPath.set(route.path, route);
        const slug = socialImageSlug(route);
        if (slugs.has(slug)) {
          throw new Error(`Duplicate social image slug "${slug}" for route ${route.path}`);
        }
        slugs.add(slug);
      }
      return { routeTable, byOutputHtml, byPath };
    })();
  }
  return cachedRouteContextPromise;
}

export function socialImageSlug(route) {
  const normalized = String(route?.path ?? "/").replace(/^\/+|\/+$/g, "");
  if (!normalized) return "home";
  const slug = normalized.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase();
  if (!slug) {
    throw new Error(`Cannot derive social image slug for route path: ${route?.path}`);
  }
  return slug;
}

export function socialImageUrl(route, siteUrl = SITE_URL) {
  const base = siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`;
  return `${base}og/${socialImageSlug(route)}.png`;
}

export function formatPageTitle(title, siteName = SITE_NAME) {
  const clean = String(title ?? "").trim();
  if (!clean || clean === siteName) return siteName;
  return `${clean} | ${siteName}`;
}

function fillRect(png, x, y, width, height, channels) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(png.width, Math.floor(x + width));
  const y1 = Math.min(png.height, Math.floor(y + height));
  const [r, g, b, a] = channels;
  const data = png.data;
  const rowStride = png.width << 2;
  for (let py = y0; py < y1; py += 1) {
    let idx = py * rowStride + (x0 << 2);
    for (let px = x0; px < x1; px += 1) {
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
      idx += 4;
    }
  }
}

function strokeRect(png, x, y, width, height, thickness, channels) {
  fillRect(png, x, y, width, thickness, channels);
  fillRect(png, x, y + height - thickness, width, thickness, channels);
  fillRect(png, x, y, thickness, height, channels);
  fillRect(png, x + width - thickness, y, thickness, height, channels);
}

function drawBitmapText(png, text, startX, startY, scale, channels, maxWidth) {
  const upper = String(text ?? "").toUpperCase();
  const advance = 6 * scale;
  let cursorX = startX;
  for (const ch of upper) {
    if (maxWidth && cursorX + 5 * scale > startX + maxWidth) break;
    const glyph = FONT_5X7[ch] ?? FONT_5X7[" "];
    for (let row = 0; row < 7; row += 1) {
      const bits = glyph[row];
      for (let col = 0; col < 5; col += 1) {
        if ((bits >> (4 - col)) & 1) {
          fillRect(png, cursorX + col * scale, startY + row * scale, scale, scale, channels);
        }
      }
    }
    cursorX += advance;
  }
}

export function renderSocialCardPng(route, palette, mark) {
  const png = new PNG({ width: SOCIAL_IMAGE_WIDTH, height: SOCIAL_IMAGE_HEIGHT });
  const digest = crypto
    .createHash("sha256")
    .update(`${route.kind}:${route.path}:${route.title}:${route.group ?? ""}`)
    .digest();

  // Base canvas
  fillRect(png, 0, 0, SOCIAL_IMAGE_WIDTH, SOCIAL_IMAGE_HEIGHT, palette.canvas);

  // Outer chrome card with square 2px border
  const margin = 48;
  const cardX = margin;
  const cardY = margin;
  const cardW = SOCIAL_IMAGE_WIDTH - margin * 2;
  const cardH = SOCIAL_IMAGE_HEIGHT - margin * 2;
  fillRect(png, cardX, cardY, cardW, cardH, palette.chrome);
  strokeRect(png, cardX, cardY, cardW, cardH, 2, palette.borderControl);

  // Top header rail with kind-specific accent placement
  const headerH = 72;
  fillRect(png, cardX, cardY + headerH, cardW, 2, palette.borderControl);
  const kindSlot = KIND_ACCENT_INDEX[route.kind] ?? 1;
  const accentW = 180;
  const accentX = cardX + 2 + ((kindSlot * 148) % (cardW - accentW - 4));
  fillRect(png, accentX, cardY + 2, accentW, 6, palette.borderActive);

  // Left vertical spine accent
  fillRect(png, cardX + 2, cardY + headerH + 2, 6, cardH - headerH - 4, palette.borderActive);

  // Brand and kind label in header
  drawMark(png, mark, cardX + 28, cardY + 16, 44);
  drawBitmapText(png, SITE_NAME, cardX + 84, cardY + 24, 4, palette.textHeading, 480);
  const kindBadge = String(route.kind || "doc").replace(/-/g, " ");
  drawBitmapText(png, kindBadge, cardX + cardW - 340, cardY + 28, 3, palette.textDefault, 312);

  // Route title and canonical path
  drawBitmapText(png, route.title, cardX + 36, cardY + 136, 7, palette.textHeading, cardW - 72);
  drawBitmapText(png, route.group || "THEME", cardX + 36, cardY + 224, 4, palette.textDefault, cardW - 72);
  drawBitmapText(png, route.fullPath || `${SITE_BASE}`, cardX + 36, cardY + 282, 3, palette.textDefault, cardW - 72);

  // Footer separator
  const footerY = cardY + cardH - 136;
  fillRect(png, cardX + 8, footerY, cardW - 10, 2, palette.borderControl);

  // Deterministic fingerprint bars derived from route digest (visually distinct per route)
  const barCount = 24;
  const barGap = 8;
  const barW = 14;
  const totalBarsW = barCount * barW + (barCount - 1) * barGap;
  const barsStartX = cardX + cardW - totalBarsW - 36;
  const barsBaseY = cardY + cardH - 28;
  const maxBarH = 84;
  for (let i = 0; i < barCount; i += 1) {
    const byteVal = digest[i % digest.length];
    const barH = 14 + Math.floor((byteVal / 255) * (maxBarH - 14));
    const bx = barsStartX + i * (barW + barGap);
    const by = barsBaseY - barH;
    const tone =
      i % 6 === kindSlot
        ? palette.borderActive
        : byteVal > 170
          ? palette.textHeading
          : byteVal > 90
            ? palette.textDefault
            : palette.borderControl;
    fillRect(png, bx, by, barW, barH, tone);
  }

  // Version tag in bottom-left footer
  drawBitmapText(png, `V${route.version || "5"}`, cardX + 36, footerY + 46, 4, palette.textHeading, 460);

  return PNG.sync.write(png, {
    colorType: 2,
    bitDepth: 8,
    deflateLevel: 6,
    deflateStrategy: 0,
    filterType: 2,
  });
}

function buildBreadcrumbs(route, byPath, siteUrl) {
  const items = [
    {
      "@type": "ListItem",
      position: 1,
      name: SITE_NAME,
      item: siteUrl,
    },
  ];
  if (route.kind !== "home") {
    if (route.kind === "component" || route.kind === "gallery") {
      const compIndex = byPath.get("/components/");
      items.push({
        "@type": "ListItem",
        position: 2,
        name: compIndex?.title || "Components",
        item: compIndex?.url || `${siteUrl}components/`,
      });
    } else if (route.kind === "app-theme") {
      const appIndex = byPath.get("/app-themes/");
      items.push({
        "@type": "ListItem",
        position: 2,
        name: appIndex?.title || "App themes",
        item: appIndex?.url || `${siteUrl}app-themes/`,
      });
    }
    items.push({
      "@type": "ListItem",
      position: items.length + 1,
      name: route.title,
      item: route.url,
    });
  }
  return {
    "@type": "BreadcrumbList",
    "@id": `${route.url}#breadcrumb`,
    itemListElement: items,
  };
}

export function buildJsonLd(route, { siteUrl = SITE_URL, pageTitle, pageDescription, ogImageUrl, byPath = new Map() }) {
  const description = pageDescription || route.description;
  const image = ogImageUrl || socialImageUrl(route, siteUrl);
  const websiteId = `${siteUrl}#website`;
  const webPageId = `${route.url}#webpage`;
  const breadcrumbNode = buildBreadcrumbs(route, byPath, siteUrl);

  if (route.kind === "home") {
    const homeName = pageTitle || SITE_NAME;
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": websiteId,
          name: homeName,
          url: route.url,
          description,
          image,
          inLanguage: "en",
          version: route.version,
        },
        {
          "@type": "WebPage",
          "@id": webPageId,
          url: route.url,
          name: homeName,
          description,
          image,
          inLanguage: "en",
          isPartOf: { "@id": websiteId },
          breadcrumb: { "@id": breadcrumbNode["@id"] },
        },
        breadcrumbNode,
      ],
    };
  }

  const webSiteRef = {
    "@type": "WebSite",
    "@id": websiteId,
    name: SITE_NAME,
    url: siteUrl,
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": webPageId,
        url: route.url,
        name: route.title,
        description,
        image,
        inLanguage: "en",
        isPartOf: webSiteRef,
        breadcrumb: { "@id": breadcrumbNode["@id"] },
      },
      breadcrumbNode,
      {
        "@type": "TechArticle",
        "@id": `${route.url}#article`,
        url: route.url,
        name: route.title,
        headline: route.title,
        description,
        image,
        inLanguage: "en",
        mainEntityOfPage: { "@id": webPageId },
        isPartOf: webSiteRef,
      },
    ],
  };
}

/**
 * VitePress `transformHead` hook implementation.
 * @param {import("vitepress").TransformContext} ctx
 * @returns {Promise<import("vitepress").HeadConfig[]>}
 */
export async function buildHeadForPage(ctx) {
  const { routeTable, byOutputHtml, byPath } = await loadRouteContext();
  const rawPage = String(ctx?.page ?? ctx?.pageData?.relativePath ?? "").replace(/\\/g, "/").replace(/^\/+/, "");
  const outputHtmlKey = rawPage.endsWith(".md") ? `${rawPage.slice(0, -3)}.html` : rawPage;
  const route = byOutputHtml.get(outputHtmlKey) ?? byOutputHtml.get(rawPage);
  if (!route) {
    return [];
  }

  const frontmatter = ctx?.pageData?.frontmatter ?? {};
  const rawTitle = typeof frontmatter.title === "string" && frontmatter.title.trim()
    ? frontmatter.title.trim()
    : route.title;
  const pageTitle = typeof ctx?.title === "string" && ctx.title.trim()
    ? ctx.title.trim()
    : formatPageTitle(rawTitle);
  const pageDescription = typeof frontmatter.description === "string" && frontmatter.description.trim()
    ? frontmatter.description.trim()
    : typeof ctx?.description === "string" && ctx.description.trim()
      ? ctx.description.trim()
      : route.description;

  const ogType = route.kind === "home" ? "website" : "article";
  const ogImage = socialImageUrl(route, routeTable.site.url);
  const ogImageAlt = route.title === SITE_NAME
    ? `${SITE_NAME} — ${pageDescription}`
    : `${route.title} — ${SITE_NAME}`;
  const jsonLd = buildJsonLd(route, {
    siteUrl: routeTable.site.url,
    pageTitle,
    pageDescription,
    ogImageUrl: ogImage,
    byPath,
  });
  const serializedJsonLd = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

  return [
    ["link", { rel: "canonical", href: route.url }],
    ["meta", { property: "og:type", content: ogType }],
    ["meta", { property: "og:site_name", content: SITE_NAME }],
    ["meta", { property: "og:title", content: pageTitle }],
    ["meta", { property: "og:description", content: pageDescription }],
    ["meta", { property: "og:url", content: route.url }],
    ["meta", { property: "og:image", content: ogImage }],
    ["meta", { property: "og:image:width", content: String(SOCIAL_IMAGE_WIDTH) }],
    ["meta", { property: "og:image:height", content: String(SOCIAL_IMAGE_HEIGHT) }],
    ["meta", { property: "og:image:alt", content: ogImageAlt }],
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
    ["meta", { name: "twitter:title", content: pageTitle }],
    ["meta", { name: "twitter:description", content: pageDescription }],
    ["meta", { name: "twitter:image", content: ogImage }],
    ["script", { type: "application/ld+json" }, serializedJsonLd],
  ];
}

function escapeXml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function renderSitemapXml(routes) {
  const sortedUrls = [...routes]
    .map((route) => route.url)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sortedUrls.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`),
    "</urlset>",
    "",
  ];
  return lines.join("\n");
}

export function renderRobotsTxt(siteBase = SITE_BASE, siteUrl = SITE_URL) {
  const base = siteBase.endsWith("/") ? siteBase : `${siteBase}/`;
  const urlBase = siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`;
  return [
    "User-agent: *",
    `Allow: ${base}`,
    `Sitemap: ${urlBase}sitemap.xml`,
    "",
  ].join("\n");
}

function defaultIsPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    if (err?.code === "ESRCH") return false;
    if (err?.code === "EPERM") return true;
    return true;
  }
}

function parseLockOwner(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      Number.isInteger(parsed.pid) &&
      parsed.pid > 0 &&
      typeof parsed.token === "string" &&
      parsed.token.length > 0
    ) {
      return { pid: parsed.pid, token: parsed.token };
    }
  } catch {
    // Missing or unreadable metadata.
  }
  return null;
}

const OWNER_FILE_RE = /^owner-(.+)\.json$/;
const LEGACY_TMP_OWNER_RE = /^\.owner\.[^/]+\.tmp$/;

/**
 * Serializes concurrent `vitepress build` runs in the same worktree so they
 * cannot race on VitePress's shared `site/.vitepress/.temp` directory.
 *
 * Uses atomic directory publication (`rename(stageDir, lockDir)` where
 * `stageDir` already contains `owner-<token>.json`). On POSIX, renaming onto a
 * non-empty `lockDir` atomically fails with ENOTEMPTY/EEXIST, while dead-owner
 * recovery only unlinks the dead owner's exact `owner-<deadToken>.json` entry
 * and calls non-recursive `rmdir(lockDir)` so competing recoverers can never
 * remove a replacement live holder's lock.
 *
 * @param {{ lockDir?: string, timeoutMs?: number, pollIntervalMs?: number, staleWithoutMetadataMs?: number, isPidAlive?: (pid: number) => boolean, now?: () => number, sleep?: (ms: number) => Promise<void> }} [options]
 * @returns {Promise<() => void>}
 */
export async function acquireVitePressBuildLock(options = {}) {
  const {
    lockDir = path.join(rootDir, ".cache", "vitepress-build.lock"),
    timeoutMs = 60_000,
    pollIntervalMs = 75,
    staleWithoutMetadataMs = 120_000,
    isPidAlive = defaultIsPidAlive,
    now = Date.now,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  } = options;
  const token = crypto.randomUUID();
  const ownerFileName = `owner-${token}.json`;
  const stageDir = `${lockDir}.stage-${process.pid}-${token}`;
  await fs.mkdir(path.dirname(lockDir), { recursive: true });
  await fs.mkdir(stageDir);
  try {
    await fs.writeFile(
      path.join(stageDir, ownerFileName),
      `${JSON.stringify({ pid: process.pid, token })}\n`,
      "utf8",
    );
  } catch (err) {
    await fs.rm(stageDir, { recursive: true, force: true }).catch(() => {});
    throw err;
  }

  const deadline = now() + timeoutMs;
  try {
    while (true) {
      if (now() >= deadline) {
        throw new Error(`Timed out waiting for VitePress build lock: ${lockDir}`);
      }
      try {
        await fs.rename(stageDir, lockDir);
        break;
      } catch (error) {
        const code = error?.code;
        if (code !== "EEXIST" && code !== "ENOTEMPTY" && code !== "EPERM" && code !== "EACCES") {
          throw error;
        }

        let entries = [];
        let removedLockDir = false;
        try {
          entries = await fs.readdir(lockDir);
        } catch (readDirErr) {
          if (readDirErr?.code === "ENOENT") {
            removedLockDir = true;
          } else {
            throw readDirErr;
          }
        }

        if (!removedLockDir) {
          const ownerFiles = entries.filter(
            (name) => name === "owner.json" || OWNER_FILE_RE.test(name) || LEGACY_TMP_OWNER_RE.test(name),
          );
          if (ownerFiles.length > 0) {
            let removedAnyDead = false;
            for (const entryName of ownerFiles) {
              const entryPath = path.join(lockDir, entryName);
              if (LEGACY_TMP_OWNER_RE.test(entryName)) {
                try {
                  const stat = await fs.stat(entryPath);
                  if (Date.now() - stat.mtimeMs > staleWithoutMetadataMs) {
                    await fs.unlink(entryPath).catch(() => {});
                    removedAnyDead = true;
                  }
                } catch {
                  // Already removed.
                }
                continue;
              }
              let raw;
              try {
                raw = await fs.readFile(entryPath, "utf8");
              } catch {
                continue;
              }
              const owner = parseLockOwner(raw);
              if (owner) {
                // NEVER reclaim a lock while its recorded PID is alive, regardless of mtime/age.
                if (!isPidAlive(owner.pid)) {
                  await fs.unlink(entryPath).catch(() => {});
                  removedAnyDead = true;
                }
              } else {
                try {
                  const stat = await fs.stat(entryPath);
                  if (Date.now() - stat.mtimeMs > staleWithoutMetadataMs) {
                    await fs.unlink(entryPath).catch(() => {});
                    removedAnyDead = true;
                  }
                } catch {
                  // Already removed.
                }
              }
            }
            if (removedAnyDead) {
              try {
                await fs.rmdir(lockDir);
                removedLockDir = true;
              } catch (rmdirErr) {
                if (rmdirErr?.code === "ENOENT") removedLockDir = true;
              }
            }
          } else if (entries.length === 0) {
            // Empty lockDir without owner metadata: non-recursive rmdir only succeeds if still empty.
            try {
              const stat = await fs.stat(lockDir);
              if (Date.now() - stat.mtimeMs > staleWithoutMetadataMs) {
                try {
                  await fs.rmdir(lockDir);
                  removedLockDir = true;
                } catch (rmdirErr) {
                  if (rmdirErr?.code === "ENOENT") removedLockDir = true;
                }
              }
            } catch (statErr) {
              if (statErr?.code === "ENOENT") removedLockDir = true;
            }
          }
        }

        const remaining = deadline - now();
        if (remaining <= 0) {
          throw new Error(`Timed out waiting for VitePress build lock: ${lockDir}`);
        }
        if (removedLockDir) {
          continue;
        }
        await sleep(Math.min(pollIntervalMs, remaining));
        if (now() >= deadline) {
          throw new Error(`Timed out waiting for VitePress build lock: ${lockDir}`);
        }
      }
    }
  } catch (err) {
    await fs.rm(stageDir, { recursive: true, force: true }).catch(() => {});
    throw err;
  }

  let released = false;
  const ownEntryPath = path.join(lockDir, ownerFileName);
  const releaseSync = () => {
    if (released) return;
    released = true;
    process.off("exit", releaseSync);
    try {
      fsSync.unlinkSync(ownEntryPath);
    } catch {
      // Already removed or not owned.
    }
    try {
      fsSync.rmdirSync(lockDir);
    } catch {
      // Non-empty (replacement lock already acquired) or already removed; never delete blindly.
    }
  };
  process.once("exit", releaseSync);
  return releaseSync;
}

/**
 * VitePress `buildEnd` hook implementation: writes the icon files, deterministic social PNGs,
 * `sitemap.xml`, and `robots.txt` into `outDir`.
 * @param {string} outDir
 */
export async function emitSeoArtifacts(outDir) {
  const [{ routeTable }, palette, mark] = await Promise.all([
    loadRouteContext(),
    loadSocialPalette(),
    loadMark(),
  ]);
  await emitIcons(outDir, mark, palette.canvas);

  const ogDir = path.join(outDir, "og");
  await fs.mkdir(ogDir, { recursive: true });

  for (const route of routeTable.routes) {
    const slug = socialImageSlug(route);
    const pngBytes = renderSocialCardPng(route, palette, mark);
    await fs.writeFile(path.join(ogDir, `${slug}.png`), pngBytes);
  }

  await fs.writeFile(path.join(outDir, "sitemap.xml"), renderSitemapXml(routeTable.routes), "utf8");
  await fs.writeFile(
    path.join(outDir, "robots.txt"),
    renderRobotsTxt(routeTable.site.base, routeTable.site.url),
    "utf8",
  );
}

const textOf = (node) =>
  node.nodeName === "#text"
    ? node.value
    : (node.childNodes ?? []).map(textOf).join("");

const INERT_OR_RAW_TAGS = new Set(["template", "style", "noscript"]);

function hasRelToken(node, token) {
  const rel = attribute(node, "rel");
  if (!rel) return false;
  return rel.trim().toLowerCase().split(/\s+/).includes(token);
}

function pushMapArray(map, key, value) {
  let list = map.get(key);
  if (!list) {
    list = [];
    map.set(key, list);
  }
  list.push(value);
}

function findDirectChildByTag(node, tagName) {
  for (const child of node?.childNodes ?? []) {
    if (child.tagName === tagName) return child;
  }
  return null;
}

function collectActiveCanonicalLinks(node, out) {
  if (!node || INERT_OR_RAW_TAGS.has(node.tagName) || node.tagName === "script") return;
  if (node.tagName === "link" && hasRelToken(node, "canonical")) {
    out.push({
      href: attribute(node, "href") ?? "",
      line: node.sourceCodeLocation?.startLine ?? null,
    });
  }
  for (const child of node.childNodes ?? []) {
    collectActiveCanonicalLinks(child, out);
  }
}

function extractHtmlSeo(html) {
  const doc = parse(html, { sourceCodeLocationInfo: true });
  const htmlEl = findDirectChildByTag(doc, "html");
  const headEl = findDirectChildByTag(htmlEl, "head");
  const bodyEl = findDirectChildByTag(htmlEl, "body");
  const headEndOffset = headEl?.sourceCodeLocation?.endTag?.startOffset;

  const titles = [];
  const canonicals = [];
  const misplacedHeadTags = [];
  const metaByName = new Map();
  const metaByProperty = new Map();
  const jsonLdScripts = [];

  // Traverse ONLY direct active <head> children whose source location lies strictly inside the explicit </head> boundary.
  for (const node of headEl?.childNodes ?? []) {
    const tag = node.tagName;
    if (!tag || INERT_OR_RAW_TAGS.has(tag)) continue;
    const startOffset = node.sourceCodeLocation?.startOffset;
    const startLine = node.sourceCodeLocation?.startLine ?? null;
    const isReparentedAfterHead =
      typeof headEndOffset === "number" &&
      typeof startOffset === "number" &&
      startOffset >= headEndOffset;

    if (tag === "title") {
      if (isReparentedAfterHead) {
        misplacedHeadTags.push({ line: startLine, message: "<title> placed outside explicit </head>" });
      } else {
        titles.push(textOf(node).trim());
      }
    } else if (tag === "link" && hasRelToken(node, "canonical")) {
      if (isReparentedAfterHead) {
        misplacedHeadTags.push({ line: startLine, message: '<link rel="canonical"> placed outside explicit </head>' });
      } else {
        canonicals.push(attribute(node, "href") ?? "");
      }
    } else if (tag === "meta") {
      const rawName = attribute(node, "name");
      const rawProp = attribute(node, "property");
      const content = attribute(node, "content") ?? "";
      if (isReparentedAfterHead) {
        if (rawName || rawProp) {
          misplacedHeadTags.push({
            line: startLine,
            message: `<meta ${rawName ? `name="${rawName}"` : `property="${rawProp}"`}> placed outside explicit </head>`,
          });
        }
      } else {
        if (rawName) pushMapArray(metaByName, rawName.trim().toLowerCase(), content);
        if (rawProp) pushMapArray(metaByProperty, rawProp.trim().toLowerCase(), content);
      }
    } else if (tag === "script") {
      const type = (attribute(node, "type") ?? "").trim().toLowerCase();
      if (type === "application/ld+json") {
        if (isReparentedAfterHead) {
          misplacedHeadTags.push({
            line: startLine,
            message: '<script type="application/ld+json"> placed outside explicit </head>',
          });
        } else {
          jsonLdScripts.push(textOf(node).trim());
        }
      }
    }
  }

  const bodyCanonicals = [];
  if (bodyEl) collectActiveCanonicalLinks(bodyEl, bodyCanonicals);

  return { titles, canonicals, bodyCanonicals, misplacedHeadTags, metaByName, metaByProperty, jsonLdScripts };
}

async function listDistHtmlFiles(distDir) {
  const htmlFiles = [];
  const walk = async (dir, relPrefix) => {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await walk(path.join(dir, entry.name), rel);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".html")) {
        htmlFiles.push(rel);
      }
    }
  };
  await walk(distDir, "");
  return htmlFiles.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

const ALLOWED_JSONLD_TYPES = new Set(["WebSite", "WebPage", "BreadcrumbList", "TechArticle"]);

function validateJsonLdGraph(ld, route, description, siteUrl, errors) {
  if (!ld || typeof ld !== "object" || Array.isArray(ld)) {
    errors.push(`${route.outputHtml}: JSON-LD root must be an object`);
    return null;
  }
  if (ld["@context"] !== "https://schema.org") {
    errors.push(`${route.outputHtml}: JSON-LD @context must be https://schema.org`);
  }
  if (ld["@type"] === "TechArticle" && Object.prototype.hasOwnProperty.call(ld, "breadcrumb")) {
    errors.push(`${route.outputHtml}: JSON-LD TechArticle must not contain breadcrumb property`);
  }

  const graph = ld["@graph"];
  if (!Array.isArray(graph) || graph.length < 2) {
    errors.push(`${route.outputHtml}: JSON-LD must emit a @graph array with WebPage and BreadcrumbList nodes`);
    return ld["@type"] ?? null;
  }

  const nodesByType = new Map();
  for (const node of graph) {
    const type = node?.["@type"];
    if (typeof type !== "string" || !ALLOWED_JSONLD_TYPES.has(type)) {
      errors.push(`${route.outputHtml}: JSON-LD @graph contains unsupported @type ${JSON.stringify(type)}`);
      continue;
    }
    if (type === "TechArticle" && Object.prototype.hasOwnProperty.call(node, "breadcrumb")) {
      errors.push(`${route.outputHtml}: JSON-LD TechArticle must not contain breadcrumb property`);
    }
    pushMapArray(nodesByType, type, node);
  }

  for (const [type, list] of nodesByType.entries()) {
    if (list.length > 1) {
      errors.push(`${route.outputHtml}: JSON-LD @graph has duplicate ${type} nodes (${list.length})`);
    }
  }

  const webPage = nodesByType.get("WebPage")?.[0] ?? null;
  const breadcrumb = nodesByType.get("BreadcrumbList")?.[0] ?? null;
  const webSite = nodesByType.get("WebSite")?.[0] ?? null;
  const techArticle = nodesByType.get("TechArticle")?.[0] ?? null;
  const expectedWebPageId = `${route.url}#webpage`;
  const expectedBreadcrumbId = `${route.url}#breadcrumb`;

  if (!webPage) {
    errors.push(`${route.outputHtml}: JSON-LD @graph missing WebPage node`);
  } else {
    if (webPage["@id"] !== expectedWebPageId) {
      errors.push(`${route.outputHtml}: JSON-LD WebPage @id mismatch (expected ${expectedWebPageId}, got ${JSON.stringify(webPage["@id"])})`);
    }
    if (webPage.url !== route.url) {
      errors.push(`${route.outputHtml}: JSON-LD WebPage url mismatch (expected ${route.url}, got ${JSON.stringify(webPage.url)})`);
    }
    if (typeof webPage.name !== "string" || !webPage.name.trim()) {
      errors.push(`${route.outputHtml}: JSON-LD WebPage missing name`);
    }
    if (webPage.description !== description) {
      errors.push(`${route.outputHtml}: JSON-LD WebPage description mismatch`);
    }
    const pageCrumbRef = webPage.breadcrumb?.["@id"];
    const hasValidInlineCrumb =
      webPage.breadcrumb?.["@type"] === "BreadcrumbList" &&
      Array.isArray(webPage.breadcrumb?.itemListElement);
    if (pageCrumbRef !== expectedBreadcrumbId && !hasValidInlineCrumb) {
      errors.push(`${route.outputHtml}: JSON-LD WebPage breadcrumb must reference ${expectedBreadcrumbId}`);
    }
  }

  if (!breadcrumb) {
    errors.push(`${route.outputHtml}: JSON-LD @graph missing BreadcrumbList node`);
  } else {
    if (breadcrumb["@id"] !== expectedBreadcrumbId) {
      errors.push(`${route.outputHtml}: JSON-LD BreadcrumbList @id mismatch (expected ${expectedBreadcrumbId}, got ${JSON.stringify(breadcrumb["@id"])})`);
    }
    const crumbs = breadcrumb.itemListElement;
    const minCrumbs = route.kind === "home" ? 1 : 2;
    if (!Array.isArray(crumbs) || crumbs.length < minCrumbs) {
      errors.push(`${route.outputHtml}: JSON-LD BreadcrumbList must have at least ${minCrumbs} item(s)`);
    } else {
      for (let i = 0; i < crumbs.length; i += 1) {
        if (crumbs[i]?.["@type"] !== "ListItem" || crumbs[i]?.position !== i + 1) {
          errors.push(`${route.outputHtml}: JSON-LD BreadcrumbList item ${i + 1} has invalid ListItem/position`);
        }
      }
      if (crumbs[0]?.item !== siteUrl) {
        errors.push(`${route.outputHtml}: JSON-LD BreadcrumbList first item must match ${siteUrl}`);
      }
      if (crumbs.at(-1)?.item !== route.url) {
        errors.push(`${route.outputHtml}: JSON-LD BreadcrumbList last item must match ${route.url}`);
      }
    }
  }

  if (route.kind === "home") {
    if (!webSite) {
      errors.push(`${route.outputHtml}: home JSON-LD @graph must include WebSite node`);
    } else {
      if (webSite.url !== route.url) {
        errors.push(`${route.outputHtml}: JSON-LD WebSite url mismatch (expected ${route.url}, got ${JSON.stringify(webSite.url)})`);
      }
      if (typeof webSite.name !== "string" || !webSite.name.trim()) {
        errors.push(`${route.outputHtml}: JSON-LD WebSite missing name`);
      }
      if (webSite.description !== description) {
        errors.push(`${route.outputHtml}: JSON-LD WebSite description mismatch`);
      }
    }
    if (techArticle) {
      errors.push(`${route.outputHtml}: home JSON-LD @graph must not include TechArticle node`);
    }
    return "WebSite";
  }

  if (!techArticle) {
    errors.push(`${route.outputHtml}: non-home JSON-LD @graph must include TechArticle node`);
  } else {
    if (techArticle.url !== route.url) {
      errors.push(`${route.outputHtml}: JSON-LD TechArticle url mismatch (expected ${route.url}, got ${JSON.stringify(techArticle.url)})`);
    }
    if (typeof techArticle.name !== "string" || !techArticle.name.trim()) {
      errors.push(`${route.outputHtml}: JSON-LD TechArticle missing name`);
    }
    if (typeof techArticle.headline !== "string" || !techArticle.headline.trim()) {
      errors.push(`${route.outputHtml}: JSON-LD TechArticle missing headline`);
    }
    if (techArticle.description !== description) {
      errors.push(`${route.outputHtml}: JSON-LD TechArticle description mismatch`);
    }
    if (techArticle.mainEntityOfPage?.["@id"] !== expectedWebPageId) {
      errors.push(
        `${route.outputHtml}: JSON-LD TechArticle mainEntityOfPage must reference ${expectedWebPageId}`,
      );
    }
    if (techArticle.isPartOf?.["@type"] !== "WebSite" || techArticle.isPartOf?.url !== siteUrl) {
      errors.push(`${route.outputHtml}: JSON-LD TechArticle isPartOf must reference WebSite ${siteUrl}`);
    }
  }
  return "TechArticle";
}

function lineNumberAt(text, offset) {
  let line = 1;
  for (let i = 0; i < offset && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function isValidXmlCodePoint(cp) {
  if (!Number.isInteger(cp)) return false;
  if (cp === 0x9 || cp === 0xa || cp === 0xd) return true;
  if (cp >= 0x20 && cp <= 0xd7ff) return true;
  if (cp >= 0xe000 && cp <= 0xfffd) return true;
  if (cp >= 0x10000 && cp <= 0x10ffff) return true;
  return false;
}

function decodeXmlEntitiesStrict(text) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const amp = text.indexOf("&", i);
    if (amp === -1) {
      out += text.slice(i);
      break;
    }
    out += text.slice(i, amp);
    const semi = text.indexOf(";", amp + 1);
    if (semi === -1) {
      return { ok: false, value: "", error: "unterminated XML entity reference" };
    }
    const entity = text.slice(amp + 1, semi);
    if (entity === "amp") out += "&";
    else if (entity === "lt") out += "<";
    else if (entity === "gt") out += ">";
    else if (entity === "quot") out += '"';
    else if (entity === "apos") out += "'";
    else if (/^#[0-9]+$/.test(entity)) {
      const cp = Number.parseInt(entity.slice(1), 10);
      if (!isValidXmlCodePoint(cp)) {
        return { ok: false, value: "", error: `invalid XML numeric character reference &#${entity.slice(1)};` };
      }
      out += String.fromCodePoint(cp);
    } else if (/^#x[0-9a-fA-F]+$/.test(entity)) {
      const cp = Number.parseInt(entity.slice(2), 16);
      if (!isValidXmlCodePoint(cp)) {
        return { ok: false, value: "", error: `invalid XML hex character reference &${entity};` };
      }
      out += String.fromCodePoint(cp);
    } else {
      return { ok: false, value: "", error: `unsupported or malformed XML entity reference &${entity};` };
    }
    i = semi + 1;
  }
  return { ok: true, value: out, error: null };
}

function parseXmlAttributes(rawAttrs) {
  const attrs = Object.create(null);
  const trimmed = rawAttrs.trim();
  if (!trimmed) return { ok: true, attrs, error: null };
  const attrRe = /([A-Za-z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let lastIndex = 0;
  let match;
  while ((match = attrRe.exec(trimmed)) !== null) {
    const gap = trimmed.slice(lastIndex, match.index);
    if (gap.trim().length > 0) return { ok: false, attrs, error: "malformed XML attribute syntax" };
    const name = match[1];
    if (Object.hasOwn(attrs, name)) {
      return { ok: false, attrs, error: `duplicate XML attribute "${name}"` };
    }
    const decoded = decodeXmlEntitiesStrict(match[2] ?? match[3] ?? "");
    if (!decoded.ok) {
      return { ok: false, attrs, error: `invalid entity in attribute "${name}": ${decoded.error}` };
    }
    attrs[name] = decoded.value;
    lastIndex = attrRe.lastIndex;
  }
  if (trimmed.slice(lastIndex).trim().length > 0) {
    return { ok: false, attrs, error: "malformed XML attribute syntax" };
  }
  return { ok: true, attrs, error: null };
}

/**
 * Structurally parse a sitemap.xml document into a validated element tree and decoded URL list.
 * Independent of formatting/indentation so multi-line valid XML parses cleanly while malformed XML fails
 * with line-scoped diagnostics (never throwing on bad character references).
 * @param {string} xml
 * @returns {{ urls: string[], urlEntries: Array<{ url: string, line: number }>, errors: string[] }}
 */
export function parseSitemapXml(xml) {
  const errors = [];
  const urls = [];
  const urlEntries = [];
  const fullText = String(xml ?? "");
  let offset = 0;
  if (fullText.startsWith("\uFEFF")) offset += 1;
  while (offset < fullText.length && /\s/.test(fullText[offset])) offset += 1;

  if (fullText.startsWith("<?xml", offset)) {
    const declEnd = fullText.indexOf("?>", offset + 5);
    const declLine = lineNumberAt(fullText, offset);
    if (declEnd === -1) {
      errors.push(`sitemap.xml:${declLine}: unterminated XML declaration`);
      return { urls, urlEntries, errors };
    }
    const declBody = fullText.slice(offset + 5, declEnd);
    const parsedDecl = parseXmlAttributes(declBody);
    if (!parsedDecl.ok || parsedDecl.attrs.version !== "1.0") {
      errors.push(`sitemap.xml:${declLine}: invalid XML declaration${parsedDecl.error ? ` (${parsedDecl.error})` : ""}`);
    }
    offset = declEnd + 2;
  }

  const rootNodes = [];
  const stack = [];
  const tokenRe = /<!--[\s\S]*?-->|<\/([A-Za-z_:][\w:.-]*)\s*>|<([A-Za-z_:][\w:.-]*)(\s[^<>]*?)?(\/?)>|([^<]+)/g;
  tokenRe.lastIndex = offset;
  let pos = offset;
  let match;
  while ((match = tokenRe.exec(fullText)) !== null) {
    if (match.index !== pos) {
      errors.push(`sitemap.xml:${lineNumberAt(fullText, pos)}: malformed XML syntax`);
      return { urls, urlEntries, errors };
    }
    const tokenLine = lineNumberAt(fullText, match.index);
    pos = tokenRe.lastIndex;
    const [full, closeName, openName, rawAttrs, selfClose, text] = match;
    if (full.startsWith("<!--")) continue;
    if (text !== undefined) {
      if (stack.length === 0) {
        if (text.trim().length > 0) {
          errors.push(`sitemap.xml:${tokenLine}: unexpected text outside root element`);
          return { urls, urlEntries, errors };
        }
      } else {
        stack.at(-1).text += text;
      }
      continue;
    }
    if (closeName) {
      const current = stack.pop();
      if (!current || current.name !== closeName) {
        errors.push(`sitemap.xml:${tokenLine}: mismatched closing tag </${closeName}>`);
        return { urls, urlEntries, errors };
      }
      continue;
    }
    if (openName) {
      const parsedAttrs = parseXmlAttributes(rawAttrs ?? "");
      if (!parsedAttrs.ok) {
        errors.push(`sitemap.xml:${tokenLine}: invalid attributes on <${openName}> (${parsedAttrs.error})`);
        return { urls, urlEntries, errors };
      }
      const node = { name: openName, attrs: parsedAttrs.attrs, children: [], text: "", line: tokenLine };
      if (stack.length === 0) {
        rootNodes.push(node);
      } else {
        stack.at(-1).children.push(node);
      }
      if (!selfClose) stack.push(node);
    }
  }

  if (pos !== fullText.length || stack.length > 0) {
    errors.push(`sitemap.xml:${lineNumberAt(fullText, pos)}: unclosed or truncated XML document`);
    return { urls, urlEntries, errors };
  }
  if (rootNodes.length !== 1 || rootNodes[0].name !== "urlset") {
    errors.push(`sitemap.xml:${rootNodes[0]?.line ?? 1}: root element must be a single <urlset>`);
    return { urls, urlEntries, errors };
  }
  const urlset = rootNodes[0];
  if (urlset.attrs.xmlns !== "http://www.sitemaps.org/schemas/sitemap/0.9") {
    errors.push(`sitemap.xml:${urlset.line}: <urlset> must declare xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"`);
  }
  if (urlset.text.trim().length > 0) {
    errors.push(`sitemap.xml:${urlset.line}: unexpected text inside <urlset>`);
  }

  for (const child of urlset.children) {
    if (child.name !== "url") {
      errors.push(`sitemap.xml:${child.line}: unexpected <${child.name}> inside <urlset>`);
      continue;
    }
    if (child.text.trim().length > 0) {
      errors.push(`sitemap.xml:${child.line}: unexpected text inside <url>`);
    }
    let locCount = 0;
    for (const field of child.children) {
      if (field.name === "lastmod") {
        errors.push(`sitemap.xml:${field.line}: must not contain <lastmod> timestamps`);
      } else if (field.name === "loc") {
        locCount += 1;
        if (field.children.length > 0) {
          errors.push(`sitemap.xml:${field.line}: <loc> must contain text only`);
        } else {
          const decoded = decodeXmlEntitiesStrict(field.text.trim());
          if (!decoded.ok) {
            errors.push(`sitemap.xml:${field.line}: invalid XML entity in <loc> (${decoded.error})`);
          } else if (!decoded.value) {
            errors.push(`sitemap.xml:${field.line}: empty <loc> element`);
          } else {
            urls.push(decoded.value);
            urlEntries.push({ url: decoded.value, line: field.line });
          }
        }
      } else {
        errors.push(`sitemap.xml:${field.line}: unexpected <${field.name}> inside <url>`);
      }
    }
    if (locCount !== 1) {
      errors.push(`sitemap.xml:${child.line}: each <url> must contain exactly one <loc> (found ${locCount})`);
    }
  }

  return { urls, urlEntries, errors };
}

/**
 * Parse robots.txt into RFC 9309 User-agent groups and document-level Sitemap directives.
 * Empty and comment-only lines are skipped without detaching subsequent directives from the active group.
 * @param {string} text
 * @returns {{ groups: Array<{ userAgents: string[], allows: Array<{ path: string, line: number }>, disallows: Array<{ path: string, line: number }>, line: number }>, sitemaps: Array<{ url: string, line: number }>, ungroupedDirectives: Array<{ directive: string, line: number }> }}
 */
export function parseRobotsTxt(text) {
  const groups = [];
  const sitemaps = [];
  const ungroupedDirectives = [];
  let currentGroup = null;
  let seenRuleInGroup = false;

  const rawLines = String(text ?? "").split(/\r?\n/);
  for (let i = 0; i < rawLines.length; i += 1) {
    const lineNum = i + 1;
    const withoutComment = rawLines[i].replace(/#.*$/, "").trim();
    if (!withoutComment) {
      continue;
    }
    const colon = withoutComment.indexOf(":");
    if (colon === -1) continue;
    const field = withoutComment.slice(0, colon).trim().toLowerCase();
    const value = withoutComment.slice(colon + 1).trim();

    if (field === "sitemap") {
      sitemaps.push({ url: value, line: lineNum });
      continue;
    }
    if (field === "user-agent") {
      if (!currentGroup || seenRuleInGroup) {
        currentGroup = { userAgents: [], allows: [], disallows: [], line: lineNum };
        groups.push(currentGroup);
        seenRuleInGroup = false;
      }
      currentGroup.userAgents.push(value);
      continue;
    }
    if (field === "allow" || field === "disallow") {
      if (!currentGroup) {
        ungroupedDirectives.push({ directive: `${field}: ${value}`, line: lineNum });
      } else {
        seenRuleInGroup = true;
        if (field === "allow") currentGroup.allows.push({ path: value, line: lineNum });
        else currentGroup.disallows.push({ path: value, line: lineNum });
      }
    }
  }

  return { groups, sitemaps, ungroupedDirectives };
}

export async function buildSeoReport(distDir) {
  const { routeTable } = await loadRouteContext();
  const errors = [];
  const seenTitles = new Map();
  const seenDescriptions = new Map();
  const routeSummaries = [];
  let validSocialImages = 0;

  // Enumerate all built HTML files and fail closed on any unexpected HTML page outside canonical routes and 404.html (a2.6).
  const expectedHtmlFiles = new Set([
    ...routeTable.routes.map((r) => r.outputHtml),
    "404.html",
  ]);
  try {
    const discoveredHtmlFiles = await listDistHtmlFiles(distDir);
    for (const relHtml of discoveredHtmlFiles) {
      if (!expectedHtmlFiles.has(relHtml)) {
        errors.push(`${relHtml}: unexpected HTML file outside canonical route table`);
      }
    }
  } catch (error) {
    errors.push(`dist: unable to enumerate HTML files (${error.message})`);
  }

  // Explicitly validate 404.html as a non-canonical page (a2.6).
  try {
    const notFoundHtml = await fs.readFile(path.join(distDir, "404.html"), "utf8");
    const notFoundSeo = extractHtmlSeo(notFoundHtml);
    if (
      notFoundSeo.canonicals.length > 0 ||
      notFoundSeo.bodyCanonicals.length > 0 ||
      notFoundSeo.misplacedHeadTags.some((item) => item.message.includes("canonical"))
    ) {
      const line =
        notFoundSeo.bodyCanonicals[0]?.line ??
        notFoundSeo.misplacedHeadTags.find((item) => item.message.includes("canonical"))?.line ??
        null;
      const loc = line ? `404.html:${line}` : "404.html";
      errors.push(`${loc}: non-canonical 404 page must not emit <link rel="canonical">`);
    }
  } catch (error) {
    errors.push(`404.html: missing or unreadable (${error.message})`);
  }

  for (const route of routeTable.routes) {
    const htmlPath = path.join(distDir, route.outputHtml);
    let html;
    try {
      html = await fs.readFile(htmlPath, "utf8");
    } catch {
      errors.push(`${route.outputHtml}: missing built HTML file`);
      continue;
    }

    const head = extractHtmlSeo(html);
    const title = head.titles.length === 1 ? head.titles[0] : "";
    const descriptionValues = head.metaByName.get("description") ?? [];
    const description = descriptionValues.length === 1 ? descriptionValues[0] : "";
    const slug = socialImageSlug(route);
    const expectedOgImage = socialImageUrl(route, routeTable.site.url);
    const expectedOgType = route.kind === "home" ? "website" : "article";

    for (const misplaced of head.misplacedHeadTags) {
      const loc = misplaced.line ? `${route.outputHtml}:${misplaced.line}` : route.outputHtml;
      errors.push(`${loc}: ${misplaced.message}`);
    }
    for (const bodyCanonical of head.bodyCanonicals) {
      const loc = bodyCanonical.line ? `${route.outputHtml}:${bodyCanonical.line}` : route.outputHtml;
      errors.push(`${loc}: unexpected <link rel="canonical"> inside <body>`);
    }

    if (head.titles.length !== 1) {
      errors.push(`${route.outputHtml}: expected exactly 1 <title> in <head>, found ${head.titles.length}`);
    } else if (!title) {
      errors.push(`${route.outputHtml}: missing <title>`);
    } else if (seenTitles.has(title)) {
      errors.push(`${route.outputHtml}: duplicate <title> "${title}" (also on ${seenTitles.get(title)})`);
    } else {
      seenTitles.set(title, route.outputHtml);
    }

    if (descriptionValues.length !== 1) {
      errors.push(
        `${route.outputHtml}: expected exactly 1 <meta name="description"> in <head>, found ${descriptionValues.length}`,
      );
    } else if (!description) {
      errors.push(`${route.outputHtml}: missing <meta name="description">`);
    } else if (seenDescriptions.has(description)) {
      errors.push(
        `${route.outputHtml}: duplicate description "${description}" (also on ${seenDescriptions.get(description)})`,
      );
    } else {
      seenDescriptions.set(description, route.outputHtml);
    }

    if (head.canonicals.length !== 1 || head.canonicals[0] !== route.url) {
      errors.push(
        `${route.outputHtml}: canonical link mismatch (expected 1 active <head> link for ${route.url}, got ${JSON.stringify(head.canonicals)})`,
      );
    }

    const expectedOg = {
      "og:type": expectedOgType,
      "og:site_name": SITE_NAME,
      "og:title": title,
      "og:description": description,
      "og:url": route.url,
      "og:image": expectedOgImage,
      "og:image:width": String(SOCIAL_IMAGE_WIDTH),
      "og:image:height": String(SOCIAL_IMAGE_HEIGHT),
    };
    for (const [prop, expected] of Object.entries(expectedOg)) {
      const values = head.metaByProperty.get(prop) ?? [];
      if (values.length !== 1) {
        errors.push(`${route.outputHtml}: expected exactly 1 ${prop} in <head>, found ${values.length}`);
      } else if (values[0] !== expected) {
        errors.push(`${route.outputHtml}: ${prop} mismatch (expected ${JSON.stringify(expected)}, got ${JSON.stringify(values[0])})`);
      }
    }
    const ogAltValues = head.metaByProperty.get("og:image:alt") ?? [];
    if (ogAltValues.length !== 1 || !ogAltValues[0].trim()) {
      errors.push(`${route.outputHtml}: expected exactly 1 non-empty og:image:alt in <head>, found ${ogAltValues.length}`);
    }

    const expectedTwitter = {
      "twitter:card": "summary_large_image",
      "twitter:title": title,
      "twitter:description": description,
      "twitter:image": expectedOgImage,
    };
    for (const [name, expected] of Object.entries(expectedTwitter)) {
      const values = head.metaByName.get(name) ?? [];
      if (values.length !== 1) {
        errors.push(`${route.outputHtml}: expected exactly 1 ${name} in <head>, found ${values.length}`);
      } else if (values[0] !== expected) {
        errors.push(`${route.outputHtml}: ${name} mismatch (expected ${JSON.stringify(expected)}, got ${JSON.stringify(values[0])})`);
      }
    }

    // Validate JSON-LD @graph
    let jsonLdType = null;
    if (head.jsonLdScripts.length !== 1) {
      errors.push(`${route.outputHtml}: expected 1 JSON-LD script block in <head>, found ${head.jsonLdScripts.length}`);
    } else {
      try {
        const ld = JSON.parse(head.jsonLdScripts[0]);
        jsonLdType = validateJsonLdGraph(ld, route, description, routeTable.site.url, errors);
      } catch (error) {
        errors.push(`${route.outputHtml}: invalid JSON-LD (${error.message})`);
      }
    }

    // Validate social card PNG
    const pngRelPath = `og/${slug}.png`;
    try {
      const bytes = await fs.readFile(path.join(distDir, pngRelPath));
      const hash = crypto.createHash("sha256").update(bytes).digest("hex");
      let dims = VALIDATED_PNG_DIMENSIONS.get(hash);
      if (!dims) {
        const parsed = PNG.sync.read(bytes);
        dims = { width: parsed.width, height: parsed.height };
        VALIDATED_PNG_DIMENSIONS.set(hash, dims);
      }
      if (dims.width !== SOCIAL_IMAGE_WIDTH || dims.height !== SOCIAL_IMAGE_HEIGHT) {
        errors.push(`${pngRelPath}: expected ${SOCIAL_IMAGE_WIDTH}x${SOCIAL_IMAGE_HEIGHT}, got ${dims.width}x${dims.height}`);
      } else {
        validSocialImages += 1;
      }
    } catch (error) {
      errors.push(`${pngRelPath}: missing or unreadable PNG (${error.message})`);
    }

    routeSummaries.push({
      id: route.id,
      path: route.path,
      title,
      canonical: head.canonicals[0] ?? null,
      ogImage: expectedOgImage,
      jsonLdType,
    });
  }

  // Validate sitemap.xml structurally AND against deterministic canonical output (a2.8, a4.4, a5.2, a5.3, a5.5)
  let sitemapUrls = [];
  let sitemapRaw = null;
  try {
    sitemapRaw = await fs.readFile(path.join(distDir, "sitemap.xml"), "utf8");
  } catch (error) {
    errors.push(`sitemap.xml: missing or unreadable (${error.message})`);
  }
  if (sitemapRaw !== null) {
    const expectedSitemap = renderSitemapXml(routeTable.routes);
    const parsedSitemap = parseSitemapXml(sitemapRaw);
    sitemapUrls = parsedSitemap.urls;
    for (const err of parsedSitemap.errors) {
      errors.push(err);
    }
    if (parsedSitemap.errors.length === 0) {
      const expectedUrls = routeTable.routes
        .map((route) => route.url)
        .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      const expectedSet = new Set(expectedUrls);
      const seenUrls = new Set();
      for (const entry of parsedSitemap.urlEntries) {
        if (!expectedSet.has(entry.url)) {
          errors.push(`sitemap.xml:${entry.line}: unexpected <loc> URL outside canonical route table (${entry.url})`);
        }
        if (seenUrls.has(entry.url)) {
          errors.push(`sitemap.xml:${entry.line}: duplicate <loc> URL (${entry.url})`);
        }
        seenUrls.add(entry.url);
      }
      for (const expectedUrl of expectedUrls) {
        if (!seenUrls.has(expectedUrl)) {
          errors.push(`sitemap.xml:1: missing canonical URL ${expectedUrl}`);
        }
      }
    }
    if (sitemapRaw !== expectedSitemap) {
      errors.push("sitemap.xml:1: content does not match deterministic canonical sitemap output");
    }
  }

  // Validate robots.txt per User-agent group AND against deterministic canonical output (a2.8, a4.5, a5.4, a5.5)
  let robotsRaw = null;
  try {
    robotsRaw = await fs.readFile(path.join(distDir, "robots.txt"), "utf8");
  } catch (error) {
    errors.push(`robots.txt: missing or unreadable (${error.message})`);
  }
  if (robotsRaw !== null) {
    const expectedRobots = renderRobotsTxt(routeTable.site.base, routeTable.site.url);
    const parsedRobots = parseRobotsTxt(robotsRaw);
    for (const ungrouped of parsedRobots.ungroupedDirectives) {
      errors.push(`robots.txt:${ungrouped.line}: directive outside User-agent group (${ungrouped.directive})`);
    }
    const wildcardGroups = parsedRobots.groups.filter((group) => group.userAgents.includes("*"));
    if (wildcardGroups.length === 0) {
      errors.push('robots.txt:1: missing "User-agent: *" group');
    } else if (!wildcardGroups.some((group) => group.allows.some((a) => a.path === routeTable.site.base))) {
      errors.push(
        `robots.txt:${wildcardGroups[0].line}: missing "Allow: ${routeTable.site.base}" inside User-agent: * group`,
      );
    }
    if (!parsedRobots.sitemaps.some((s) => s.url === `${routeTable.site.url}sitemap.xml`)) {
      errors.push(`robots.txt:1: missing "Sitemap: ${routeTable.site.url}sitemap.xml"`);
    }
    if (robotsRaw !== expectedRobots) {
      errors.push("robots.txt:1: content does not match deterministic canonical robots.txt output");
    }
  }

  return {
    schemaVersion: 1,
    ok: errors.length === 0,
    counts: {
      routes: routeTable.routes.length,
      socialImages: validSocialImages,
      sitemapUrls: sitemapUrls.length,
      errors: errors.length,
    },
    errors,
    routes: routeSummaries,
  };
}
