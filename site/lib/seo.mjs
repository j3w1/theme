import crypto from "node:crypto";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";
import { PNG } from "pngjs";
import { attribute, walkMarkup } from "../../scripts/lib/markup.mjs";
import { buildRouteTable, SITE_BASE, SITE_URL } from "./routes.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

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
  gzipBytes: Object.freeze({
    html: 16384,
    css: 32768,
    js: 98304,
    total: 131072,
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
      firstContentfulPaint: 1800,
      largestContentfulPaint: 2500,
      totalBlockingTime: 200,
    }),
    cumulativeLayoutShift: 0.05,
    transferBytes: Object.freeze({
      document: 32768,
      stylesheet: 131072,
      script: 262144,
      total: 524288,
    }),
  }),
  lab: Object.freeze({
    interactionLatencyBudgetMs: 200,
  }),
});

const SOCIAL_TOKEN_ROLES = Object.freeze({
  canvas: "color.surface.canvas",
  chrome: "color.surface.chrome",
  borderControl: "color.border.control",
  textHeading: "color.text.heading",
  textDefault: "color.text.default",
  borderActive: "color.border.active",
});

const KIND_ACCENT_INDEX = Object.freeze({
  home: 0,
  doc: 1,
  "components-index": 2,
  component: 3,
  "app-themes-index": 4,
  "app-theme": 5,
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

export function renderSocialCardPng(route, palette) {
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
  drawBitmapText(png, SITE_NAME, cardX + 28, cardY + 24, 4, palette.textHeading, 480);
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
  if (route.kind === "component") {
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
  return {
    "@type": "BreadcrumbList",
    itemListElement: items,
  };
}

export function buildJsonLd(route, { siteUrl = SITE_URL, pageTitle, pageDescription, ogImageUrl, byPath = new Map() }) {
  const description = pageDescription || route.description;
  const image = ogImageUrl || socialImageUrl(route, siteUrl);

  if (route.kind === "home") {
    return {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: pageTitle || SITE_NAME,
      url: route.url,
      description,
      image,
      inLanguage: "en",
      version: route.version,
    };
  }

  const pageType =
    route.kind === "components-index" || route.kind === "app-themes-index"
      ? "WebPage"
      : "TechArticle";

  return {
    "@context": "https://schema.org",
    "@type": pageType,
    url: route.url,
    name: route.title,
    headline: route.title,
    description,
    image,
    inLanguage: "en",
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: siteUrl,
    },
    breadcrumb: buildBreadcrumbs(route, byPath, siteUrl),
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

/**
 * Serializes concurrent `vitepress build` runs in the same worktree so they
 * cannot race on VitePress's shared `site/.vitepress/.temp` directory.
 * @returns {Promise<() => void>}
 */
export async function acquireVitePressBuildLock() {
  const lockDir = path.join(rootDir, ".cache", "vitepress-build.lock");
  const pidFile = path.join(lockDir, "pid");
  await fs.mkdir(path.dirname(lockDir), { recursive: true });

  const deadline = Date.now() + 60_000;
  while (true) {
    try {
      await fs.mkdir(lockDir);
      await fs.writeFile(pidFile, `${process.pid}\n`, "utf8");
      break;
    } catch (error) {
      if (error?.code !== "EEXIST") throw error;
      let stale = false;
      try {
        const ownerPid = Number.parseInt(await fs.readFile(pidFile, "utf8"), 10);
        if (Number.isInteger(ownerPid) && ownerPid > 0) {
          try {
            process.kill(ownerPid, 0);
          } catch (killErr) {
            if (killErr?.code === "ESRCH") stale = true;
          }
        }
        const stat = await fs.stat(lockDir);
        if (Date.now() - stat.mtimeMs > 120_000) stale = true;
      } catch {
        // Lock owner is mid-create or just released.
      }
      if (stale) {
        await fs.rm(lockDir, { recursive: true, force: true });
        continue;
      }
      if (Date.now() >= deadline) {
        throw new Error(`Timed out waiting for VitePress build lock: ${lockDir}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 75));
    }
  }

  let released = false;
  const releaseSync = () => {
    if (released) return;
    released = true;
    try {
      fsSync.rmSync(lockDir, { recursive: true, force: true });
    } catch {
      // Best-effort cleanup on exit.
    }
  };
  process.once("exit", releaseSync);
  return releaseSync;
}

/**
 * VitePress `buildEnd` hook implementation: writes deterministic social PNGs,
 * `sitemap.xml`, and `robots.txt` into `outDir`.
 * @param {string} outDir
 */
export async function emitSeoArtifacts(outDir) {
  const [{ routeTable }, palette] = await Promise.all([
    loadRouteContext(),
    loadSocialPalette(),
  ]);

  const ogDir = path.join(outDir, "og");
  await fs.mkdir(ogDir, { recursive: true });

  for (const route of routeTable.routes) {
    const slug = socialImageSlug(route);
    const pngBytes = renderSocialCardPng(route, palette);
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

function extractHtmlSeo(html) {
  const doc = parse(html);
  let title = "";
  const canonicals = [];
  const metaByName = new Map();
  const metaByProperty = new Map();
  const jsonLdScripts = [];

  walkMarkup(doc, (node) => {
    if (node.tagName === "title" && !title) {
      title = textOf(node).trim();
    } else if (node.tagName === "link" && attribute(node, "rel") === "canonical") {
      canonicals.push(attribute(node, "href") ?? "");
    } else if (node.tagName === "meta") {
      const name = attribute(node, "name");
      const prop = attribute(node, "property");
      const content = attribute(node, "content");
      if (name && content !== undefined) metaByName.set(name, content);
      if (prop && content !== undefined) metaByProperty.set(prop, content);
    } else if (node.tagName === "script" && attribute(node, "type") === "application/ld+json") {
      jsonLdScripts.push(textOf(node).trim());
    }
  });

  return { title, canonicals, metaByName, metaByProperty, jsonLdScripts };
}

export async function buildSeoReport(distDir) {
  const { routeTable } = await loadRouteContext();
  const errors = [];
  const seenTitles = new Map();
  const seenDescriptions = new Map();
  const routeSummaries = [];
  let validSocialImages = 0;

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
    const description = head.metaByName.get("description") ?? "";
    const slug = socialImageSlug(route);
    const expectedOgImage = socialImageUrl(route, routeTable.site.url);
    const expectedOgType = route.kind === "home" ? "website" : "article";

    if (!head.title) {
      errors.push(`${route.outputHtml}: missing <title>`);
    } else if (seenTitles.has(head.title)) {
      errors.push(`${route.outputHtml}: duplicate <title> "${head.title}" (also on ${seenTitles.get(head.title)})`);
    } else {
      seenTitles.set(head.title, route.outputHtml);
    }

    if (!description) {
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
        `${route.outputHtml}: canonical link mismatch (expected ${route.url}, got ${JSON.stringify(head.canonicals)})`,
      );
    }

    const expectedOg = {
      "og:type": expectedOgType,
      "og:site_name": SITE_NAME,
      "og:title": head.title,
      "og:description": description,
      "og:url": route.url,
      "og:image": expectedOgImage,
      "og:image:width": String(SOCIAL_IMAGE_WIDTH),
      "og:image:height": String(SOCIAL_IMAGE_HEIGHT),
    };
    for (const [prop, expected] of Object.entries(expectedOg)) {
      const actual = head.metaByProperty.get(prop);
      if (actual !== expected) {
        errors.push(`${route.outputHtml}: ${prop} mismatch (expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)})`);
      }
    }
    if (!head.metaByProperty.get("og:image:alt")) {
      errors.push(`${route.outputHtml}: missing og:image:alt`);
    }

    const expectedTwitter = {
      "twitter:card": "summary_large_image",
      "twitter:title": head.title,
      "twitter:description": description,
      "twitter:image": expectedOgImage,
    };
    for (const [name, expected] of Object.entries(expectedTwitter)) {
      const actual = head.metaByName.get(name);
      if (actual !== expected) {
        errors.push(`${route.outputHtml}: ${name} mismatch (expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)})`);
      }
    }

    // Validate JSON-LD
    let jsonLdType = null;
    if (head.jsonLdScripts.length !== 1) {
      errors.push(`${route.outputHtml}: expected 1 JSON-LD script block, found ${head.jsonLdScripts.length}`);
    } else {
      try {
        const ld = JSON.parse(head.jsonLdScripts[0]);
        jsonLdType = ld?.["@type"] ?? null;
        if (ld?.["@context"] !== "https://schema.org") {
          errors.push(`${route.outputHtml}: JSON-LD @context must be https://schema.org`);
        }
        if (ld?.url !== route.url) {
          errors.push(`${route.outputHtml}: JSON-LD url mismatch (expected ${route.url}, got ${JSON.stringify(ld?.url)})`);
        }
        if (typeof ld?.name !== "string" || !ld.name.trim()) {
          errors.push(`${route.outputHtml}: JSON-LD missing name`);
        }
        if (ld?.description !== description) {
          errors.push(`${route.outputHtml}: JSON-LD description mismatch`);
        }
        if (route.kind === "home") {
          if (ld?.["@type"] !== "WebSite") {
            errors.push(`${route.outputHtml}: home JSON-LD @type must be WebSite`);
          }
        } else {
          if (ld?.["@type"] !== "TechArticle" && ld?.["@type"] !== "WebPage") {
            errors.push(`${route.outputHtml}: JSON-LD @type must be TechArticle or WebPage, got ${JSON.stringify(ld?.["@type"])}`);
          }
          if (ld?.isPartOf?.["@type"] !== "WebSite" || ld?.isPartOf?.url !== routeTable.site.url) {
            errors.push(`${route.outputHtml}: JSON-LD isPartOf must reference WebSite ${routeTable.site.url}`);
          }
          const crumbs = ld?.breadcrumb?.itemListElement;
          if (ld?.breadcrumb?.["@type"] !== "BreadcrumbList" || !Array.isArray(crumbs) || crumbs.length < 2) {
            errors.push(`${route.outputHtml}: JSON-LD missing valid BreadcrumbList`);
          } else if (crumbs.at(-1)?.item !== route.url) {
            errors.push(`${route.outputHtml}: JSON-LD BreadcrumbList last item must match ${route.url}`);
          }
        }
      } catch (error) {
        errors.push(`${route.outputHtml}: invalid JSON-LD (${error.message})`);
      }
    }

    // Validate social card PNG
    const pngRelPath = `og/${slug}.png`;
    try {
      const bytes = await fs.readFile(path.join(distDir, pngRelPath));
      const decoded = PNG.sync.read(bytes);
      if (decoded.width !== SOCIAL_IMAGE_WIDTH || decoded.height !== SOCIAL_IMAGE_HEIGHT) {
        errors.push(`${pngRelPath}: expected ${SOCIAL_IMAGE_WIDTH}x${SOCIAL_IMAGE_HEIGHT}, got ${decoded.width}x${decoded.height}`);
      } else {
        validSocialImages += 1;
      }
    } catch (error) {
      errors.push(`${pngRelPath}: missing or unreadable PNG (${error.message})`);
    }

    routeSummaries.push({
      id: route.id,
      path: route.path,
      title: head.title,
      canonical: head.canonicals[0] ?? null,
      ogImage: expectedOgImage,
      jsonLdType,
    });
  }

  // Validate sitemap.xml
  let sitemapUrls = [];
  try {
    const sitemap = await fs.readFile(path.join(distDir, "sitemap.xml"), "utf8");
    if (!sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) {
      errors.push("sitemap.xml: invalid XML declaration or urlset root");
    }
    if (/<lastmod>/i.test(sitemap)) {
      errors.push("sitemap.xml: must not contain <lastmod> timestamps");
    }
    if (!sitemap.trimEnd().endsWith("</urlset>")) {
      errors.push("sitemap.xml: missing closing </urlset>");
    }
    sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const expectedUrls = routeTable.routes
      .map((r) => r.url)
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    if (
      sitemapUrls.length !== expectedUrls.length ||
      sitemapUrls.some((url, idx) => url !== expectedUrls[idx])
    ) {
      errors.push("sitemap.xml: URL list does not match sorted canonical route table");
    }
  } catch (error) {
    errors.push(`sitemap.xml: missing or unreadable (${error.message})`);
  }

  // Validate robots.txt
  try {
    const robots = await fs.readFile(path.join(distDir, "robots.txt"), "utf8");
    const expectedAllow = `Allow: ${routeTable.site.base}`;
    const expectedSitemap = `Sitemap: ${routeTable.site.url}sitemap.xml`;
    if (!robots.split(/\r?\n/).includes(expectedAllow)) {
      errors.push(`robots.txt: missing "${expectedAllow}"`);
    }
    if (!robots.split(/\r?\n/).includes(expectedSitemap)) {
      errors.push(`robots.txt: missing "${expectedSitemap}"`);
    }
  } catch (error) {
    errors.push(`robots.txt: missing or unreadable (${error.message})`);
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
