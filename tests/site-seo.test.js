import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import http from "node:http";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import zlib from "node:zlib";
import { parse } from "parse5";
import { PNG } from "pngjs";
import { readJson, readText, repoRoot } from "../scripts/lib/fs.mjs";
import { attribute, walkMarkup } from "../scripts/lib/markup.mjs";
import { buildRouteTable } from "../site/lib/routes.mjs";
import { cleanupSharedSiteDist, getSharedSiteDist } from "./helpers/site-dist.mjs";

const EXPECTED_SAMPLED_ROUTES = [
  "/theme/",
  "/theme/introduction/",
  "/theme/components/",
  "/theme/components/j3button/",
  "/theme/tokens/",
  "/theme/app-themes/",
];

const REQUIRED_TOKEN_ROLES = [
  "color.v5.canvas",
  "color.v5.control",
  "color.v5.heading",
  "color.v5.text",
  "color.v5.active",
];

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

const textOf = (node) =>
  node.nodeName === "#text"
    ? node.value
    : (node.childNodes ?? []).map(textOf).join("");

function extractHeadMeta(html) {
  const doc = parse(html);
  const htmlEl = (doc.childNodes ?? []).find((n) => n.tagName === "html");
  const headEl = (htmlEl?.childNodes ?? []).find((n) => n.tagName === "head");
  let title = "";
  let canonical = null;
  const metaByName = new Map();
  const metaByProperty = new Map();
  const jsonLdBlocks = [];

  for (const node of headEl?.childNodes ?? []) {
    const tag = node.tagName;
    if (!tag || tag === "template" || tag === "style" || tag === "noscript") continue;
    if (tag === "title" && !title) {
      title = textOf(node).trim();
    } else if (tag === "link" && attribute(node, "rel") === "canonical") {
      canonical = attribute(node, "href") ?? null;
    } else if (tag === "meta") {
      const name = attribute(node, "name");
      const prop = attribute(node, "property");
      const content = attribute(node, "content");
      if (name && content !== undefined) metaByName.set(name, content);
      if (prop && content !== undefined) metaByProperty.set(prop, content);
    } else if (tag === "script" && attribute(node, "type") === "application/ld+json") {
      jsonLdBlocks.push(textOf(node).trim());
    }
  }

  return { title, canonical, metaByName, metaByProperty, jsonLdBlocks };
}

async function runSiteBuild(outDir, cacheDir) {
  const { withVitePressBuildLock } = await import("../site/lib/build-lock.mjs");
  const args = outDir
    ? ["exec", "vitepress", "build", "site", "--outDir", outDir, ...(cacheDir ? ["--cacheDir", cacheDir] : [])]
    : ["run", "site:build"];
  const res = await withVitePressBuildLock(() =>
    spawnSync("pnpm", args, {
      cwd: repoRoot,
      encoding: "utf8",
    }),
  );
  assert.equal(res.status, 0, `pnpm ${args.join(" ")} failed:\n${res.stdout}\n${res.stderr}`);
}

async function ensureBuiltSite() {
  return getSharedSiteDist();
}

test.after(async () => {
  await cleanupSharedSiteDist();
});

test("site/lib/seo.mjs has zero literal colour strings and resolves colours from exports/tokens.resolved.json", async () => {
  const seoSource = await readText("site/lib/seo.mjs");
  assert.doesNotMatch(
    seoSource,
    /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i,
    "site/lib/seo.mjs must contain zero literal hex/rgb/hsl colour strings",
  );
  assert.match(seoSource, /tokens\.resolved\.json/, "site/lib/seo.mjs must read exports/tokens.resolved.json");
  for (const role of REQUIRED_TOKEN_ROLES) {
    assert.ok(seoSource.includes(role), `site/lib/seo.mjs must reference approved token role ${role}`);
  }
});

test("site:build emits complete SEO metadata, deterministic 1200x630 social PNGs, sitemap.xml, robots.txt and JSON-LD", async () => {
  const { buildSeoReport, socialImageSlug, SOCIAL_IMAGE_WIDTH, SOCIAL_IMAGE_HEIGHT } = await import("../site/lib/seo.mjs");
  assert.equal(SOCIAL_IMAGE_WIDTH, 1200);
  assert.equal(SOCIAL_IMAGE_HEIGHT, 630);

  const routeTable = await buildRouteTable();

  const distDir = await ensureBuiltSite();

  const titles = new Set();
  const descriptions = new Set();
  const ogHashesFirst = new Map();

  for (const route of routeTable.routes) {
    const htmlPath = path.join(distDir, route.outputHtml);
    const html = await fs.readFile(htmlPath, "utf8");
    const head = extractHeadMeta(html);

    assert.ok(head.title.length > 0, `${route.outputHtml}: missing <title>`);
    assert.ok(!titles.has(head.title), `${route.outputHtml}: duplicate <title> "${head.title}"`);
    titles.add(head.title);

    const description = head.metaByName.get("description") ?? "";
    assert.ok(description.length > 0, `${route.outputHtml}: missing <meta name="description">`);
    assert.ok(!descriptions.has(description), `${route.outputHtml}: duplicate description "${description}"`);
    descriptions.add(description);

    assert.equal(head.canonical, route.url, `${route.outputHtml}: canonical URL mismatch`);

    const slug = socialImageSlug(route);
    const expectedOgImage = `${routeTable.site.url}og/${slug}.png`;

    assert.equal(
      head.metaByProperty.get("og:type"),
      route.kind === "home" ? "website" : "article",
      `${route.outputHtml}: unexpected og:type`,
    );
    assert.equal(head.metaByProperty.get("og:site_name"), "j3w1/theme", `${route.outputHtml}: og:site_name`);
    assert.equal(head.metaByProperty.get("og:title"), head.title, `${route.outputHtml}: og:title`);
    assert.equal(head.metaByProperty.get("og:description"), description, `${route.outputHtml}: og:description`);
    assert.equal(head.metaByProperty.get("og:url"), route.url, `${route.outputHtml}: og:url`);
    assert.equal(head.metaByProperty.get("og:image"), expectedOgImage, `${route.outputHtml}: og:image`);
    assert.equal(head.metaByProperty.get("og:image:width"), "1200", `${route.outputHtml}: og:image:width`);
    assert.equal(head.metaByProperty.get("og:image:height"), "630", `${route.outputHtml}: og:image:height`);
    assert.ok((head.metaByProperty.get("og:image:alt") ?? "").length > 0, `${route.outputHtml}: og:image:alt`);

    assert.equal(head.metaByName.get("twitter:card"), "summary_large_image", `${route.outputHtml}: twitter:card`);
    assert.equal(head.metaByName.get("twitter:title"), head.title, `${route.outputHtml}: twitter:title`);
    assert.equal(head.metaByName.get("twitter:description"), description, `${route.outputHtml}: twitter:description`);
    assert.equal(head.metaByName.get("twitter:image"), expectedOgImage, `${route.outputHtml}: twitter:image`);

    // JSON-LD checks (Schema.org @graph; breadcrumb belongs on WebPage, never TechArticle)
    assert.equal(head.jsonLdBlocks.length, 1, `${route.outputHtml}: expected exactly one JSON-LD script`);
    const ld = JSON.parse(head.jsonLdBlocks[0]);
    assert.equal(ld["@context"], "https://schema.org", `${route.outputHtml}: JSON-LD @context`);
    assert.ok(Array.isArray(ld["@graph"]) && ld["@graph"].length >= 2, `${route.outputHtml}: JSON-LD must emit @graph`);

    const byType = (type) => ld["@graph"].find((node) => node?.["@type"] === type);
    const webPage = byType("WebPage");
    const breadcrumbList = byType("BreadcrumbList");
    assert.ok(webPage, `${route.outputHtml}: JSON-LD @graph missing WebPage`);
    assert.ok(breadcrumbList, `${route.outputHtml}: JSON-LD @graph missing BreadcrumbList`);
    assert.equal(webPage["@id"], `${route.url}#webpage`, `${route.outputHtml}: WebPage @id`);
    assert.equal(webPage.url, route.url, `${route.outputHtml}: WebPage url`);
    assert.ok(typeof webPage.name === "string" && webPage.name.length > 0, `${route.outputHtml}: WebPage name`);
    assert.equal(webPage.description, description, `${route.outputHtml}: WebPage description`);
    assert.equal(
      webPage.breadcrumb?.["@id"],
      breadcrumbList["@id"],
      `${route.outputHtml}: WebPage.breadcrumb must reference BreadcrumbList @id`,
    );
    assert.ok(
      Array.isArray(breadcrumbList.itemListElement) &&
        breadcrumbList.itemListElement.length >= (route.kind === "home" ? 1 : 2),
      `${route.outputHtml}: JSON-LD BreadcrumbList item count`,
    );
    assert.equal(
      breadcrumbList.itemListElement.at(-1).item,
      route.url,
      `${route.outputHtml}: last breadcrumb must point to route.url`,
    );

    if (route.kind === "home") {
      const webSite = byType("WebSite");
      assert.ok(webSite, `${route.outputHtml}: home JSON-LD @graph missing WebSite`);
      assert.equal(webSite.url, route.url, `${route.outputHtml}: WebSite url`);
      assert.equal(webSite.description, description, `${route.outputHtml}: WebSite description`);
      assert.equal(byType("TechArticle"), undefined, `${route.outputHtml}: home must not emit TechArticle`);
    } else {
      const article = byType("TechArticle");
      assert.ok(article, `${route.outputHtml}: non-home JSON-LD @graph missing TechArticle`);
      assert.equal(article.url, route.url, `${route.outputHtml}: TechArticle url`);
      assert.equal(article.description, description, `${route.outputHtml}: TechArticle description`);
      assert.equal(
        article.mainEntityOfPage?.["@id"],
        `${route.url}#webpage`,
        `${route.outputHtml}: TechArticle.mainEntityOfPage must reference WebPage @id`,
      );
      assert.equal(article.isPartOf?.["@type"], "WebSite", `${route.outputHtml}: TechArticle isPartOf`);
      assert.equal(article.isPartOf?.url, routeTable.site.url, `${route.outputHtml}: TechArticle isPartOf.url`);
      assert.equal(
        Object.prototype.hasOwnProperty.call(article, "breadcrumb"),
        false,
        `${route.outputHtml}: TechArticle must NOT contain breadcrumb property`,
      );
    }

    // Social PNG checks
    const pngPath = path.join(distDir, "og", `${slug}.png`);
    const pngBytes = await fs.readFile(pngPath);
    const decoded = PNG.sync.read(pngBytes);
    assert.equal(decoded.width, 1200, `${pngPath}: expected 1200px width`);
    assert.equal(decoded.height, 630, `${pngPath}: expected 630px height`);
    ogHashesFirst.set(slug, sha256(pngBytes));
  }

  // Distinct images across routes
  assert.equal(
    new Set(ogHashesFirst.values()).size,
    routeTable.routes.length,
    "every canonical route should produce a distinct social card PNG",
  );

  // Sitemap checks
  const sitemapXml = await fs.readFile(path.join(distDir, "sitemap.xml"), "utf8");
  assert.match(sitemapXml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.doesNotMatch(sitemapXml, /<lastmod>/i, "sitemap.xml must not contain <lastmod> timestamps");
  const sitemapLocs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const expectedUrls = routeTable.routes.map((r) => r.url).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  assert.deepEqual(sitemapLocs, expectedUrls, "sitemap.xml URLs must match sorted canonical routes");

  // robots.txt checks
  const robotsTxt = await fs.readFile(path.join(distDir, "robots.txt"), "utf8");
  assert.match(robotsTxt, /^User-agent:\s*\*/m);
  assert.match(robotsTxt, /^Allow:\s*\/theme\/$/m);
  assert.match(robotsTxt, /^Sitemap:\s*https:\/\/j3w1\.github\.io\/theme\/sitemap\.xml$/m);

  // Determinism across builds (build into an isolated temp dir; never overwrite distDir)
  const secondRoot = await fs.mkdtemp(path.join(tmpdir(), "site-seo-determinism-"));
  const secondDir = path.join(secondRoot, "dist");
  const secondCache = path.join(secondRoot, "cache");
  try {
    await runSiteBuild(secondDir, secondCache);
    for (const [slug, expectedHash] of ogHashesFirst.entries()) {
      const secondBytes = await fs.readFile(path.join(secondDir, "og", `${slug}.png`));
      assert.equal(sha256(secondBytes), expectedHash, `social PNG ${slug}.png must be deterministic across builds`);
    }
    const secondSitemap = await fs.readFile(path.join(secondDir, "sitemap.xml"), "utf8");
    assert.equal(secondSitemap, sitemapXml, "sitemap.xml must be deterministic across builds");
  } finally {
    await fs.rm(secondRoot, { recursive: true, force: true });
  }

  // buildSeoReport clean pass
  const report = await buildSeoReport(distDir);
  assert.equal(report.ok, true, `buildSeoReport failed: ${JSON.stringify(report.errors)}`);
  assert.equal(report.errors.length, 0);
  assert.equal(report.counts.routes, routeTable.routes.length);
  assert.equal(report.counts.socialImages, routeTable.routes.length);
  assert.equal(report.counts.sitemapUrls, routeTable.routes.length);
});

test("buildSeoReport fails on injected duplicate title, missing canonical, or invalid JSON-LD", async (t) => {
  const { buildSeoReport } = await import("../site/lib/seo.mjs");
  const distDir = await ensureBuiltSite();

  const copyDist = async (label) => {
    const scratch = await fs.mkdtemp(path.join(tmpdir(), `seo-report-${label}-`));
    t.after(() => fs.rm(scratch, { recursive: true, force: true }));
    await fs.cp(distDir, scratch, { recursive: true });
    return scratch;
  };

  // 1. Duplicate title
  {
    const dir = await copyDist("dup-title");
    const target = path.join(dir, "principles", "index.html");
    const html = await fs.readFile(target, "utf8");
    const mutated = html.replace(/<title>[^<]+<\/title>/, "<title>Introduction | j3w1/theme</title>");
    await fs.writeFile(target, mutated, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /duplicate.*title/i.test(e)),
      `expected duplicate title error, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 2. Missing canonical
  {
    const dir = await copyDist("missing-canonical");
    const target = path.join(dir, "introduction", "index.html");
    const html = await fs.readFile(target, "utf8");
    const mutated = html.replace(/<link\b[^>]*rel="canonical"[^>]*>/i, "");
    await fs.writeFile(target, mutated, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /canonical/i.test(e)),
      `expected missing canonical error, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 3. Invalid JSON-LD
  {
    const dir = await copyDist("bad-jsonld");
    const target = path.join(dir, "tokens", "index.html");
    const html = await fs.readFile(target, "utf8");
    const mutated = html.replace(
      /(<script\b[^>]*type="application\/ld\+json"[^>]*>)[\s\S]*?(<\/script>)/i,
      "$1{not valid json$2",
    );
    await fs.writeFile(target, mutated, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /json-ld/i.test(e)),
      `expected invalid JSON-LD error, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 4. Extra HTML file outside canonical route table (a2.6)
  {
    const dir = await copyDist("extra-html");
    await fs.writeFile(
      path.join(dir, "review-probe.html"),
      "<!doctype html><html><head><title>Probe</title></head><body>probe</body></html>",
      "utf8",
    );
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /review-probe\.html/i.test(e)),
      `expected unexpected HTML file error for review-probe.html, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 5. Canonical link injected into 404.html (a2.6)
  {
    const dir = await copyDist("404-canonical");
    const target = path.join(dir, "404.html");
    const html = await fs.readFile(target, "utf8");
    const mutated = html.replace(
      "</head>",
      '  <link rel="canonical" href="https://j3w1.github.io/theme/404.html">\n  </head>',
    );
    await fs.writeFile(target, mutated, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /404\.html.*canonical/i.test(e)),
      `expected 404.html canonical error, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 6. Duplicate <title> within one page <head> (a2.7)
  {
    const dir = await copyDist("dup-head-title");
    const target = path.join(dir, "introduction", "index.html");
    const html = await fs.readFile(target, "utf8");
    const mutated = html.replace(
      "</title>",
      "</title>\n    <title>Duplicate Title | j3w1/theme</title>",
    );
    await fs.writeFile(target, mutated, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /introduction\/index\.html.*<title>/i.test(e)),
      `expected duplicate <title> error, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 7. Duplicate conflicting og:title within one page <head> (a2.7)
  {
    const dir = await copyDist("dup-og-title");
    const target = path.join(dir, "introduction", "index.html");
    const html = await fs.readFile(target, "utf8");
    const mutated = html.replace(
      /(<meta\b[^>]*property="og:title"[^>]*>)/i,
      '$1\n    <meta property="og:title" content="Conflicting OG Title">',
    );
    await fs.writeFile(target, mutated, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /introduction\/index\.html.*og:title/i.test(e)),
      `expected duplicate og:title error, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 8. Canonical moved inside inert <template> (a2.7)
  {
    const dir = await copyDist("template-canonical");
    const target = path.join(dir, "introduction", "index.html");
    const html = await fs.readFile(target, "utf8");
    const canonicalMatch = html.match(/<link\b[^>]*rel="canonical"[^>]*>/i);
    assert.ok(canonicalMatch, "expected canonical link in built HTML");
    const mutated = html
      .replace(canonicalMatch[0], "")
      .replace("</body>", `<template>${canonicalMatch[0]}</template></body>`);
    await fs.writeFile(target, mutated, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /introduction\/index\.html.*canonical/i.test(e)),
      `expected missing active canonical error when hidden in <template>, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 9. Malformed </url> in sitemap.xml (a2.8)
  {
    const dir = await copyDist("bad-sitemap");
    const target = path.join(dir, "sitemap.xml");
    const xml = await fs.readFile(target, "utf8");
    const mutated = xml.replace("</url>", "</ur>");
    await fs.writeFile(target, mutated, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /sitemap\.xml/i.test(e)),
      `expected malformed sitemap.xml error, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 10. Missing User-agent: group in robots.txt (a2.8)
  {
    const dir = await copyDist("bad-robots");
    const target = path.join(dir, "robots.txt");
    const robots = await fs.readFile(target, "utf8");
    const mutated = robots.replace(/^User-agent:.*\r?\n/m, "");
    await fs.writeFile(target, mutated, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /robots\.txt.*user-agent/i.test(e)),
      `expected missing User-agent error in robots.txt, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 11. breadcrumb placed directly on TechArticle in JSON-LD (a2.9)
  {
    const dir = await copyDist("article-breadcrumb");
    const target = path.join(dir, "introduction", "index.html");
    const html = await fs.readFile(target, "utf8");
    const scriptRe = /(<script\b[^>]*type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/i;
    const match = html.match(scriptRe);
    assert.ok(match, "expected JSON-LD script block");
    const ld = JSON.parse(match[2]);
    if (Array.isArray(ld["@graph"])) {
      const article = ld["@graph"].find((n) => n?.["@type"] === "TechArticle");
      assert.ok(article, "expected TechArticle in @graph");
      article.breadcrumb = { "@id": "https://j3w1.github.io/theme/introduction/#breadcrumb" };
    } else {
      ld["@type"] = "TechArticle";
      ld.breadcrumb = { "@type": "BreadcrumbList", itemListElement: [] };
    }
    const mutated = html.replace(scriptRe, `$1${JSON.stringify(ld)}$3`);
    await fs.writeFile(target, mutated, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /TechArticle.*breadcrumb/i.test(e)),
      `expected TechArticle breadcrumb rejection, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 12. Unmapped extra.html inside assets/ and og/ must be detected (a4.2)
  for (const nestedRel of ["assets/extra.html", "og/extra.html"]) {
    const dir = await copyDist(`nested-${nestedRel.replace("/", "-")}`);
    await fs.writeFile(
      path.join(dir, nestedRel),
      "<!doctype html><html><head><title>Extra</title></head><body><main>Extra</main></body></html>",
      "utf8",
    );
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => e.includes(nestedRel) && /unexpected HTML/i.test(e)),
      `expected unmapped HTML rejection for ${nestedRel}, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 13. Canonical link placed immediately after </head> (reparented by parse5) must be rejected (a4.3)
  {
    const dir = await copyDist("after-head-canonical");
    const target = path.join(dir, "introduction", "index.html");
    const html = await fs.readFile(target, "utf8");
    const canonicalMatch = html.match(/<link\b[^>]*rel="canonical"[^>]*>/i);
    assert.ok(canonicalMatch, "expected canonical link in introduction/index.html");
    const moved = html
      .replace(canonicalMatch[0], "")
      .replace("</head>", `</head>${canonicalMatch[0]}`);
    await fs.writeFile(target, moved, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /introduction\/index\.html:\d+:.*outside explicit <\/head>/i.test(e)),
      `expected line-scoped after-</head> canonical rejection, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 13b. Stray canonical placed inside <body> alongside a valid <head> canonical must be rejected with line number (a5.7)
  {
    const dir = await copyDist("body-canonical");
    const target = path.join(dir, "introduction", "index.html");
    const html = await fs.readFile(target, "utf8");
    const injected = html.replace("</body>", '<link rel="canonical" href="https://j3w1.github.io/theme/introduction/"></body>');
    await fs.writeFile(target, injected, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /introduction\/index\.html:\d+: unexpected <link rel="canonical"> inside <body>/i.test(e)),
      `expected line-scoped body canonical rejection, got: ${JSON.stringify(report.errors)}`,
    );
  }

  // 14. Structural multi-line XML sitemap parsing succeeds independently of byte-exact comparison (a4.4)
  {
    const { parseSitemapXml } = await import("../site/lib/seo.mjs");
    const dir = await copyDist("multiline-sitemap");
    const sitemapPath = path.join(dir, "sitemap.xml");
    const rawSitemap = await fs.readFile(sitemapPath, "utf8");
    const multilineSitemap = rawSitemap.replace(
      /<url><loc>([^<]+)<\/loc><\/url>/g,
      "<url>\n    <loc>$1</loc>\n  </url>",
    );
    const parsed = parseSitemapXml(multilineSitemap);
    assert.deepEqual(parsed.errors, [], `valid multi-line XML must parse with zero structural errors: ${JSON.stringify(parsed.errors)}`);
    assert.ok(parsed.urls.length >= 60, `expected full sitemap URL count, got ${parsed.urls.length}`);

    await fs.writeFile(sitemapPath, multilineSitemap, "utf8");
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false, "non-canonical formatting still fails byte-exact determinism check");
    assert.equal(report.counts.sitemapUrls, parsed.urls.length, "multi-line XML must preserve full URL count");
    assert.equal(
      report.errors.some((e) => /malformed|invalid XML/i.test(e)),
      false,
      `multi-line valid XML must not trigger malformed-XML errors: ${JSON.stringify(report.errors)}`,
    );
  }

  // 14b. Duplicate xmlns attribute, bare ampersand, out-of-range numeric entity (no RangeError), and unexpected extra <loc> URL (a5.2, a5.3, a5.5)
  {
    const { parseSitemapXml } = await import("../site/lib/seo.mjs");
    const dupAttr = parseSitemapXml(
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n',
    );
    assert.ok(dupAttr.errors.some((e) => /sitemap\.xml:2:.*duplicate XML attribute/i.test(e)), `expected duplicate attribute diagnostic, got: ${JSON.stringify(dupAttr.errors)}`);

    const bareAmp = parseSitemapXml(
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://j3w1.github.io/theme/?a=1&b=2</loc></url>\n</urlset>\n',
    );
    assert.ok(bareAmp.errors.some((e) => /sitemap\.xml:3:.*entity/i.test(e)), `expected bare-ampersand diagnostic at line 3, got: ${JSON.stringify(bareAmp.errors)}`);

    const dir = await copyDist("bad-entity-sitemap");
    const sitemapPath = path.join(dir, "sitemap.xml");
    await fs.writeFile(
      sitemapPath,
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://j3w1.github.io/theme/&#x110000;</loc></url>\n</urlset>\n',
      "utf8",
    );
    const entityReport = await buildSeoReport(dir);
    assert.equal(entityReport.ok, false);
    assert.ok(entityReport.errors.some((e) => /sitemap\.xml:3:.*invalid XML hex character reference/i.test(e)), `expected line-3 invalid entity diagnostic, got: ${JSON.stringify(entityReport.errors)}`);
    assert.ok(entityReport.errors.some((e) => /sitemap\.xml:1: content does not match deterministic/i.test(e)), "byte-exact check must still run after XML parse error");
    assert.equal(entityReport.errors.some((e) => /missing or unreadable/i.test(e)), false, "parse error must not be mislabeled as missing/unreadable");

    const extraDir = await copyDist("extra-url-sitemap");
    const extraPath = path.join(extraDir, "sitemap.xml");
    const rawSitemap = await fs.readFile(extraPath, "utf8");
    const withExtra = rawSitemap.replace("</urlset>", "  <url><loc>https://j3w1.github.io/theme/not-a-route/</loc></url>\n</urlset>");
    await fs.writeFile(extraPath, withExtra, "utf8");
    const extraReport = await buildSeoReport(extraDir);
    assert.equal(extraReport.ok, false);
    assert.ok(
      extraReport.errors.some((e) => /sitemap\.xml:\d+: unexpected <loc> URL outside canonical route table.*not-a-route/i.test(e)),
      `expected line-scoped unexpected <loc> URL diagnostic, got: ${JSON.stringify(extraReport.errors)}`,
    );
  }

  // 15. robots.txt moving Allow: /theme/ into another bot's User-agent group fails wildcard check, while blank/comment lines inside a group preserve membership (a4.5, a5.4, a5.5)
  {
    const dir = await copyDist("robots-wrong-group");
    const robotsPath = path.join(dir, "robots.txt");
    await fs.writeFile(
      robotsPath,
      [
        "User-agent: *",
        "Disallow: /private/",
        "",
        "User-agent: OtherBot",
        "Allow: /theme/",
        "Sitemap: https://j3w1.github.io/theme/sitemap.xml",
        "",
      ].join("\n"),
      "utf8",
    );
    const report = await buildSeoReport(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => /robots\.txt:\d+: missing "Allow: \/theme\/" inside User-agent: \* group/i.test(e)),
      `expected line-scoped missing wildcard Allow error when Allow is in another bot's group, got: ${JSON.stringify(report.errors)}`,
    );

    // Blank and comment-only lines between User-agent: * and Allow: /theme/ must NOT detach Allow from the wildcard group (a5.4)
    const commentDir = await copyDist("robots-comment-line");
    await fs.writeFile(
      path.join(commentDir, "robots.txt"),
      [
        "User-agent: *",
        "",
        "# Allow theme docs",
        "Allow: /theme/",
        "Sitemap: https://j3w1.github.io/theme/sitemap.xml",
        "",
      ].join("\n"),
      "utf8",
    );
    const commentReport = await buildSeoReport(commentDir);
    assert.equal(commentReport.ok, false, "non-canonical comment line still fails deterministic byte check");
    assert.equal(
      commentReport.errors.some((e) => /missing "Allow:/i.test(e)),
      false,
      `blank/comment line must not detach Allow from User-agent: *, got: ${JSON.stringify(commentReport.errors)}`,
    );
    assert.ok(
      commentReport.errors.some((e) => /robots\.txt:1: content does not match deterministic/i.test(e)),
      "deterministic byte check must still flag extra comment line",
    );
  }
});

test("acquireVitePressBuildLock never steals aged live-PID locks and verifies token on release (a2.5)", async (t) => {
  const { acquireVitePressBuildLock } = await import("../site/lib/seo.mjs");
  const scratch = await fs.mkdtemp(path.join(tmpdir(), "vp-lock-test-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  // 1. Aged lock (> 120s) owned by a live PID must NOT be stolen
  const agedLockDir = path.join(scratch, "aged-live.lock");
  await fs.mkdir(agedLockDir, { recursive: true });
  const agedOwnerFile = path.join(agedLockDir, "owner.json");
  const agedOwner = { pid: process.pid, token: "live-holder-token" };
  await fs.writeFile(agedOwnerFile, `${JSON.stringify(agedOwner)}\n`, "utf8");
  const tenMinutesAgo = new Date(Date.now() - 600_000);
  await fs.utimes(agedOwnerFile, tenMinutesAgo, tenMinutesAgo);
  await fs.utimes(agedLockDir, tenMinutesAgo, tenMinutesAgo);

  await assert.rejects(
    acquireVitePressBuildLock({ lockDir: agedLockDir, timeoutMs: 220, pollIntervalMs: 25 }),
    /Timed out waiting for VitePress build lock/,
    "aged lock held by live PID must not be stolen",
  );
  const preservedOwner = JSON.parse(await fs.readFile(agedOwnerFile, "utf8"));
  assert.deepEqual(preservedOwner, agedOwner, "live holder's owner.json must remain intact");

  // 2. Release with mismatched/replaced lock must NOT delete another holder's lock
  const tokenLockDir = path.join(scratch, "token-check.lock");
  const release = await acquireVitePressBuildLock({ lockDir: tokenLockDir, timeoutMs: 1000, pollIntervalMs: 25 });
  const initialEntries = await fs.readdir(tokenLockDir);
  assert.equal(initialEntries.length, 1);
  const ownFile = path.join(tokenLockDir, initialEntries[0]);
  const ownData = JSON.parse(await fs.readFile(ownFile, "utf8"));
  assert.equal(ownData.pid, process.pid);
  assert.ok(typeof ownData.token === "string" && ownData.token.length >= 16);

  // Simulate another live owner occupying lockDir with a distinct owner-<token>.json file.
  await fs.unlink(ownFile);
  const foreignFile = path.join(tokenLockDir, "owner-foreign-holder-token.json");
  const foreignOwner = { pid: process.pid, token: "foreign-holder-token" };
  await fs.writeFile(foreignFile, `${JSON.stringify(foreignOwner)}\n`, "utf8");
  release();

  const afterMismatch = JSON.parse(await fs.readFile(foreignFile, "utf8"));
  assert.deepEqual(afterMismatch, foreignOwner, "release with mismatched token must not delete foreign lock");

  // 3. Dead PID lock is reclaimed cleanly and competing stale recoverers keep mutual exclusion
  const deadLockDir = path.join(scratch, "dead-pid.lock");
  await fs.mkdir(deadLockDir, { recursive: true });
  await fs.writeFile(
    path.join(deadLockDir, "owner-dead-holder-token.json"),
    `${JSON.stringify({ pid: 999_999, token: "dead-holder-token" })}\n`,
    "utf8",
  );
  let activeHolders = 0;
  let maxConcurrent = 0;
  const runContender = async () => {
    const rel = await acquireVitePressBuildLock({
      lockDir: deadLockDir,
      timeoutMs: 2000,
      pollIntervalMs: 10,
      isPidAlive: (pid) => pid === process.pid,
    });
    activeHolders += 1;
    maxConcurrent = Math.max(maxConcurrent, activeHolders);
    await new Promise((r) => setTimeout(r, 40));
    activeHolders -= 1;
    rel();
  };
  await Promise.all([runContender(), runContender(), runContender()]);
  assert.equal(maxConcurrent, 1, "competing stale recoverers must maintain strict mutual exclusion");
  await assert.rejects(fs.stat(deadLockDir), { code: "ENOENT" });

  // 4. Interrupted legacy .owner.<token>.tmp file respects deadline (no spin-loop) and cleans up once stale (a4.1)
  const tmpLockDir = path.join(scratch, "legacy-tmp.lock");
  await fs.mkdir(tmpLockDir, { recursive: true });
  const tmpOwnerFile = path.join(tmpLockDir, ".owner.interrupted.tmp");
  await fs.writeFile(tmpOwnerFile, '{"pid": 1', "utf8");
  const startMs = Date.now();
  await assert.rejects(
    acquireVitePressBuildLock({
      lockDir: tmpLockDir,
      timeoutMs: 80,
      pollIntervalMs: 15,
      staleWithoutMetadataMs: 60_000,
    }),
    /Timed out waiting for VitePress build lock/,
    "fresh .owner.*.tmp must respect timeoutMs without spinning past deadline",
  );
  assert.ok(Date.now() - startMs < 1000, "deadline timeout must return promptly");

  const staleTime = new Date(Date.now() - 600_000);
  await fs.utimes(tmpOwnerFile, staleTime, staleTime);
  await fs.utimes(tmpLockDir, staleTime, staleTime);
  const relTmp = await acquireVitePressBuildLock({
    lockDir: tmpLockDir,
    timeoutMs: 1000,
    pollIntervalMs: 15,
    staleWithoutMetadataMs: 1000,
  });
  relTmp();
  await assert.rejects(fs.stat(tmpLockDir), { code: "ENOENT" });

  // 5. Waiter with pollIntervalMs > timeoutMs caps sleep and never acquires after deadline when live holder releases late (a5.1)
  const capLockDir = path.join(scratch, "deadline-cap.lock");
  const releaseLive = await acquireVitePressBuildLock({ lockDir: capLockDir, timeoutMs: 2000, pollIntervalMs: 10 });
  let fakeNow = 1000;
  const observedSleeps = [];
  try {
    await assert.rejects(
      acquireVitePressBuildLock({
        lockDir: capLockDir,
        timeoutMs: 35,
        pollIntervalMs: 150,
        now: () => fakeNow,
        sleep: async (ms) => {
          observedSleeps.push(ms);
          fakeNow += ms;
          // Holder releases right as the capped wait reaches the deadline; waiter must still time out rather than acquire.
          releaseLive();
        },
      }),
      /Timed out waiting for VitePress build lock/,
      "waiter with pollIntervalMs > timeoutMs must reject at deadline instead of acquiring after release",
    );
    assert.deepEqual(observedSleeps, [35], "sleep duration must be capped at remaining timeoutMs (35ms, not 150ms)");
    await assert.rejects(fs.stat(capLockDir), { code: "ENOENT" }, "timed-out waiter must not acquire released lock");
  } finally {
    releaseLive();
  }
});

test("lighthouserc.json is valid JSON with base-aware server, sampled canonical routes, filesystem upload, and calibrated budgets", async () => {
  const { SAMPLED_SPEED_ROUTES, SPEED_BUDGETS } = await import("../site/lib/seo.mjs");
  const lh = await readJson("lighthouserc.json");

  assert.equal(lh.ci?.collect?.staticDistDir, undefined, "staticDistDir must not be used for /theme/ base path");
  assert.equal(lh.ci?.collect?.startServerCommand, "node tests/browser/serve-dist.mjs 4185");
  assert.ok(
    typeof lh.ci?.collect?.startServerReadyPattern === "string" &&
      new RegExp(lh.ci.collect.startServerReadyPattern).test("serving dist at http://localhost:4185/theme/"),
    "startServerReadyPattern must match serve-dist.mjs stdout",
  );

  const urls = lh.ci?.collect?.url;
  assert.ok(Array.isArray(urls), "lighthouserc.json ci.collect.url must be an array");
  assert.deepEqual(
    urls,
    EXPECTED_SAMPLED_ROUTES.map((p) => `http://localhost:4185${p}`),
  );
  assert.deepEqual([...SAMPLED_SPEED_ROUTES], EXPECTED_SAMPLED_ROUTES);

  assert.deepEqual(lh.ci?.upload, {
    target: "filesystem",
    outputDir: ".cache/lhci",
  });

  const assertions = lh.ci?.assert?.assertions;
  assert.ok(assertions && typeof assertions === "object", "lighthouserc.json must define assertions");
  for (const key of [
    "categories:performance",
    "categories:accessibility",
    "categories:best-practices",
    "categories:seo",
    "first-contentful-paint",
    "largest-contentful-paint",
    "cumulative-layout-shift",
    "total-blocking-time",
    "resource-summary:document:size",
    "resource-summary:stylesheet:size",
    "resource-summary:script:size",
    "resource-summary:total:size",
  ]) {
    assert.ok(Array.isArray(assertions[key]), `lighthouserc.json missing assertion ${key}`);
  }

  assert.equal(assertions["categories:performance"][1].minScore, SPEED_BUDGETS.lighthouse.categories.performance);
  assert.equal(assertions["categories:accessibility"][1].minScore, SPEED_BUDGETS.lighthouse.categories.accessibility);
  assert.equal(assertions["categories:best-practices"][1].minScore, SPEED_BUDGETS.lighthouse.categories.bestPractices);
  assert.equal(assertions["categories:seo"][1].minScore, SPEED_BUDGETS.lighthouse.categories.seo);
  assert.equal(assertions["first-contentful-paint"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.metricsMs.firstContentfulPaint);
  assert.equal(assertions["largest-contentful-paint"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.metricsMs.largestContentfulPaint);
  assert.equal(assertions["cumulative-layout-shift"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.cumulativeLayoutShift);
  assert.equal(assertions["total-blocking-time"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.metricsMs.totalBlockingTime);
  assert.equal(assertions["resource-summary:document:size"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.transferBytes.document);
  assert.equal(assertions["resource-summary:stylesheet:size"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.transferBytes.stylesheet);
  assert.equal(assertions["resource-summary:script:size"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.transferBytes.script);
  assert.equal(assertions["resource-summary:total:size"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.transferBytes.total);
  assert.ok(SPEED_BUDGETS.observedFirstPack && typeof SPEED_BUDGETS.observedFirstPack === "object");
  const obs = SPEED_BUDGETS.observedFirstPack;
  assert.ok(obs.maxFcpMs > 0 && obs.maxFcpMs < SPEED_BUDGETS.lighthouse.metricsMs.firstContentfulPaint);
  assert.ok(obs.maxLcpMs > 0 && obs.maxLcpMs < SPEED_BUDGETS.lighthouse.metricsMs.largestContentfulPaint);
  assert.ok(obs.maxCls >= 0 && obs.maxCls <= SPEED_BUDGETS.lighthouse.cumulativeLayoutShift);
  assert.ok(obs.maxTbtMs >= 0 && obs.maxTbtMs < SPEED_BUDGETS.lighthouse.metricsMs.totalBlockingTime);
  assert.ok(obs.maxInteractionLatencyMs > 0 && obs.maxInteractionLatencyMs < SPEED_BUDGETS.lab.interactionLatencyBudgetMs);
  assert.ok(obs.maxTransferBytes.document > 0 && obs.maxTransferBytes.document < SPEED_BUDGETS.lighthouse.transferBytes.document);
  assert.ok(obs.maxTransferBytes.stylesheet > 0 && obs.maxTransferBytes.stylesheet < SPEED_BUDGETS.lighthouse.transferBytes.stylesheet);
  assert.ok(obs.maxTransferBytes.script > 0 && obs.maxTransferBytes.script < SPEED_BUDGETS.lighthouse.transferBytes.script);
  assert.ok(obs.maxTransferBytes.total > 0 && obs.maxTransferBytes.total < SPEED_BUDGETS.lighthouse.transferBytes.total);
});

test("only stylesheet, script and total sizes are report-only, in both budget files (A173)", async () => {
  const { SPEED_BUDGETS } = await import("../site/lib/seo.mjs");
  const { reportSizes } = await import("../scripts/site-speed.mjs");
  const { assertions } = (await readJson("lighthouserc.json")).ci.assert;
  const reportOnly = SPEED_BUDGETS.reportOnlySizes.map((kind) => `resource-summary:${kind}:size`);
  for (const [key, [level]] of Object.entries(assertions)) {
    assert.equal(level, reportOnly.includes(key) ? "warn" : "error", key);
  }
  assert.ok(SPEED_BUDGETS.reportOnlySizes.every((kind) => ["stylesheet", "script", "total"].includes(kind)));

  const rows = [{ css: 10 }, { css: 14 }];
  assert.deepEqual(reportSizes(rows, [["css", 12, (r) => r.css]], { css: 9 }), [
    { metric: "css", bytes: 14, budget: 12, overBudget: true, previous: 9, change: 5 },
  ]);
  assert.equal(reportSizes(rows, [["css", 12, (r) => r.css]])[0].change, null, "no recorded run has no change");
});

test("serveTree sends gzip only when asked, with the same decoded bytes, and stays plain without the option (A176)", async (t) => {
  const { gzipTextFiles, serveTree } = await import("../scripts/tooling/static-server.mjs");
  const root = await fs.mkdtemp(path.join(tmpdir(), "serve-gzip-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const files = {
    "index.html": ["text/html; charset=utf-8", Buffer.from("<p>gzip</p>".repeat(500))],
    "a.css": ["text/css; charset=utf-8", Buffer.from("a{color:red}".repeat(500))],
    "a.js": ["text/javascript; charset=utf-8", Buffer.from("let a;".repeat(500))],
    "a.png": ["image/png", Buffer.from([1, 2, 3, 4])],
  };
  for (const [name, [, bytes]] of Object.entries(files)) await fs.writeFile(path.join(root, name), bytes);

  const start = async (options) => {
    const server = serveTree({ root, base: "/theme/", ...options });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    t.after(() => server.close());
    return (name, accept) => new Promise((resolve, reject) => {
      http.get({
        host: "127.0.0.1",
        port: server.address().port,
        path: `/theme/${name}`,
        agent: false,
        headers: accept ? { "accept-encoding": accept } : {},
      }, async (res) => resolve({ headers: res.headers, body: Buffer.concat(await res.toArray()) })).once("error", reject);
    });
  };

  const packed = await start({ gzipped: await gzipTextFiles(root) });
  const plain = await start({});
  for (const [name, [type, bytes]] of Object.entries(files)) {
    const text = name !== "a.png";
    const asked = await packed(name, "br, gzip");
    assert.equal(asked.headers["content-type"], type);
    assert.equal(asked.headers["content-encoding"], text ? "gzip" : undefined, name);
    if (text) assert.ok(asked.body.length < bytes.length, `${name} must be smaller on the wire`);
    assert.deepEqual(text ? zlib.gunzipSync(asked.body) : asked.body, bytes, name);
    for (const res of [await packed(name), await packed(name, "gzip;q=0"), await plain(name, "gzip")]) {
      assert.equal(res.headers["content-encoding"], undefined, name);
      assert.deepEqual(res.body, bytes, name);
    }
  }
});

async function allocateFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

test("tests/browser/serve-dist.mjs serves all 6 lighthouserc.json /theme/ URLs and their CSS/JS/OG assets with HTTP 200 (a2.1)", async (t) => {
  const distDir = await ensureBuiltSite();
  const lh = await readJson("lighthouserc.json");
  const port = await allocateFreePort();
  const readyPattern = new RegExp(
    String(lh.ci?.collect?.startServerReadyPattern ?? "http://localhost:4185/theme/").replace(/4185/g, String(port)),
  );

  const serverProc = spawn(process.execPath, ["tests/browser/serve-dist.mjs", String(port)], {
    cwd: repoRoot,
    env: { ...process.env, J3W1_SITE_DIST: distDir },
    stdio: ["ignore", "pipe", "pipe"],
  });
  t.after(() => {
    if (!serverProc.killed) serverProc.kill("SIGTERM");
  });

  await new Promise((resolve, reject) => {
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for serve-dist.mjs ready output. stdout=${stdout} stderr=${stderr}`));
    }, 10_000);
    serverProc.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
      if (readyPattern.test(stdout)) {
        clearTimeout(timer);
        resolve();
      }
    });
    serverProc.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });
    serverProc.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`serve-dist.mjs exited prematurely (${code}). stdout=${stdout} stderr=${stderr}`));
    });
  });

  // Root outside /theme/ must 404
  const outside = await fetch(`http://localhost:${port}/`);
  assert.equal(outside.status, 404, "root / outside /theme/ must return 404");

  const checkedAssets = new Set();
  for (const rawUrl of lh.ci.collect.url) {
    const parsedUrl = new URL(rawUrl);
    const localUrl = `http://localhost:${port}${parsedUrl.pathname}`;
    const res = await fetch(localUrl);
    assert.equal(res.status, 200, `${localUrl} must return HTTP 200`);
    assert.match(res.headers.get("content-type") ?? "", /text\/html/i, `${localUrl} must return text/html`);

    const html = await res.text();
    const doc = parse(html);
    const assetPaths = new Set();
    walkMarkup(doc, (node) => {
      if (node.tagName === "link") {
        const rel = attribute(node, "rel") ?? "";
        const href = attribute(node, "href") ?? "";
        if ((/\bstylesheet\b|\bmodulepreload\b/i.test(rel)) && href.startsWith("/theme/")) {
          assetPaths.add(href);
        }
      } else if (node.tagName === "script") {
        const src = attribute(node, "src") ?? "";
        if (src.startsWith("/theme/")) {
          assetPaths.add(src);
        }
      } else if (node.tagName === "meta" && attribute(node, "property") === "og:image") {
        const ogUrl = attribute(node, "content") ?? "";
        if (ogUrl.startsWith("http")) {
          assetPaths.add(new URL(ogUrl).pathname);
        }
      }
    });

    assert.ok(assetPaths.size >= 3, `${localUrl} should reference CSS, JS, and OG assets`);
    for (const assetPath of assetPaths) {
      if (checkedAssets.has(assetPath)) continue;
      checkedAssets.add(assetPath);
      const assetRes = await fetch(`http://localhost:${port}${assetPath}`);
      assert.equal(assetRes.status, 200, `linked asset ${assetPath} (from ${parsedUrl.pathname}) must return HTTP 200`);
    }
  }
});

test("scripts/site-speed.mjs --budgets --json verifies built dist budgets deterministically and rejects malformed flags", async (t) => {
  const { parseArgs } = await import("../scripts/site-speed.mjs");
  assert.deepEqual(parseArgs(["--budgets", "--json"]), {
    mode: "budgets",
    asJson: true,
    outPath: null,
    distPath: null,
  });

  const distDir = await ensureBuiltSite();
  const scriptPath = path.join(repoRoot, "scripts/site-speed.mjs");
  const first = spawnSync(process.execPath, [scriptPath, "--budgets", "--dist", distDir, "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  const second = spawnSync(process.execPath, [scriptPath, "--budgets", "--dist", distDir, "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.ok(first.stdout, first.stderr);
  assert.equal(first.stdout, second.stdout, "site-speed --budgets --json must be byte-deterministic");
  assert.doesNotMatch(first.stdout, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/, "must not embed timestamps");
  assert.doesNotMatch(first.stdout, /\b[0-9a-f]{40}\b/i, "must not embed commit hashes");

  const parsed = JSON.parse(first.stdout);
  for (const size of parsed.sizes) {
    t.diagnostic(`${size.metric}: ${size.bytes}B, change ${size.change ?? "unknown"}B, limit ${size.budget ?? "none"}`);
  }
  /* What each part of a page over the HTML limit adds, so the next decision rests on numbers. */
  for (const { route, outputHtml, htmlGzipBytes } of parsed.measured.routes) {
    if (htmlGzipBytes <= parsed.budgets.gzipBytes.html) continue;
    const html = await fs.readFile(path.join(distDir, outputHtml), "utf8");
    const parts = [];
    const visit = (node) => {
      const at = node.sourceCodeLocation;
      const id = node.attrs?.find(({ name }) => name === "id")?.value;
      if (at && (["head", "header", "nav", "aside", "footer"].includes(node.tagName) || (node.tagName === "section" && id))) {
        const rest = html.slice(0, at.startOffset) + html.slice(at.endOffset);
        parts.push(`${node.tagName}${id ? `#${id}` : ""} ${htmlGzipBytes - zlib.gzipSync(rest, { level: 9 }).length}`);
        return;
      }
      for (const child of node.childNodes ?? []) visit(child);
    };
    const page = parse(html, { sourceCodeLocationInfo: true });
    visit(page);
    // The icons are spread over the parts above, so they are counted together as well.
    const icons = [];
    const collect = (node) => {
      if (node.tagName === "svg" && node.sourceCodeLocation) icons.push(node.sourceCodeLocation);
      else for (const child of node.childNodes ?? []) collect(child);
    };
    collect(page);
    const plain = icons.reduceRight((text, at) => text.slice(0, at.startOffset) + text.slice(at.endOffset), html);
    parts.push(`all ${icons.length} icons ${htmlGzipBytes - zlib.gzipSync(plain, { level: 9 }).length}`);
    t.diagnostic(`${route}: ${htmlGzipBytes} B of HTML; without a part it loses, in B: ${parts.join(", ")}`);
  }
  assert.equal(parsed.ok, true, `budget violations: ${JSON.stringify(parsed.violations)}`);
  // After the sizes above, so a page over its limit still reports them.
  assert.deepEqual([first.status, second.status], [0, 0], first.stderr || second.stderr);
  assert.deepEqual(parsed.sampledRoutes, EXPECTED_SAMPLED_ROUTES);
  assert.deepEqual(parsed.fieldINP, { status: "not_measured", value: null });
  assert.equal(parsed.measured.routes.length, EXPECTED_SAMPLED_ROUTES.length);
  for (const r of parsed.measured.routes) {
    assert.ok(r.htmlGzipBytes > 0 && r.htmlGzipBytes <= parsed.budgets.gzipBytes.html);
    assert.ok(r.cssGzipBytes > 0 && r.cssGzipBytes <= parsed.budgets.gzipBytes.css);
    assert.ok(r.jsGzipBytes > 0 && r.jsGzipBytes <= parsed.budgets.gzipBytes.js);
    assert.ok(r.totalGzipBytes > 0 && r.totalGzipBytes <= parsed.budgets.gzipBytes.total);
  }

  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-speed-cli-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));

  for (const badArgs of [
    [],
    ["--unknown"],
    ["--budgets", "--measure"],
    ["--budgets", "--out"],
    ["--budgets", "--out", "--json"],
    ["--budgets", "--out", "a.json", "--out", "b.json"],
    ["--budgets", "--dist"],
    ["--budgets", "positional"],
  ]) {
    const res = spawnSync(process.execPath, [scriptPath, ...badArgs], {
      cwd: scratch,
      encoding: "utf8",
    });
    assert.notEqual(res.status, 0, `expected non-zero exit for args: ${badArgs.join(" ")}`);
  }
  assert.deepEqual(await fs.readdir(scratch), [], "malformed CLI invocations must not write any files");

  const outFile = path.join(scratch, "nested", "speed-budgets.json");
  const good = spawnSync(
    process.execPath,
    [scriptPath, "--budgets", "--dist", distDir, "--out", outFile, "--json"],
    { cwd: scratch, encoding: "utf8" },
  );
  assert.equal(good.status, 0, good.stderr);
  assert.equal(await fs.readFile(outFile, "utf8"), good.stdout);
});

test("scripts/site-speed.mjs always closes HTTP server when browser.close() rejects and preserves primary error (a2.4)", async () => {
  const { measureInteractionLatency } = await import("../scripts/site-speed.mjs");
  const distDir = await ensureBuiltSite();

  // Case 1: browser.close() rejects after route loop -> server still closes, close error surfaces
  {
    let capturedOrigin = null;
    const closeError = new Error("injected browser.close() failure");
    const fakeLaunch = async () => ({
      newContext: async () => ({
        newPage: async () => ({
          addInitScript: async () => {},
          goto: async (url) => {
            capturedOrigin = new URL(url).origin;
            const res = await fetch(url);
            assert.equal(res.status, 200, "loopback HTTP server must be live before close");
            return { status: () => res.status };
          },
          waitForFunction: async () => {},
          evaluate: async () => ({
            fcpMs: 10,
            lcpMs: 12,
            cls: 0,
            tbtMs: 0,
            transferBytes: { document: 4000, stylesheet: 33000, script: 98000, total: 136000 },
            navCandidate: null,
          }),
          locator: () => ({
            first: () => ({ click: async () => {} }),
          }),
        }),
        close: async () => {},
      }),
      close: async () => {
        throw closeError;
      },
    });

    await assert.rejects(
      measureInteractionLatency({ distDir, routes: ["/theme/"], launchBrowser: fakeLaunch }),
      (err) => err === closeError,
      "browser.close() rejection must surface when no primary error occurred",
    );
    assert.ok(capturedOrigin, "test must have hit the real loopback HTTP listener");
    await assert.rejects(
      fetch(`${capturedOrigin}/theme/`),
      "loopback HTTP server must be closed after browser.close() rejects",
    );
  }

  // Case 2: primary measurement error AND browser.close() rejection -> primary error preserved AND server still closes
  {
    let capturedOrigin = null;
    const primaryError = new Error("primary measurement failure");
    const closeError = new Error("secondary browser.close() failure");
    const fakeLaunch = async () => ({
      newContext: async () => ({
        newPage: async () => ({
          addInitScript: async () => {},
          goto: async (url) => {
            capturedOrigin = new URL(url).origin;
            const res = await fetch(url);
            assert.equal(res.status, 200);
            throw primaryError;
          },
        }),
        close: async () => {},
      }),
      close: async () => {
        throw closeError;
      },
    });

    await assert.rejects(
      measureInteractionLatency({ distDir, routes: ["/theme/"], launchBrowser: fakeLaunch }),
      (err) => err === primaryError,
      "primary measurement error must be preserved even when browser.close() also rejects",
    );
    assert.ok(capturedOrigin, "test must have hit the real loopback HTTP listener");
    await assert.rejects(
      fetch(`${capturedOrigin}/theme/`),
      "loopback HTTP server must be closed when both measurement and browser.close() throw",
    );
  }
});

test("scripts/ci/select.mjs routes D2-04 SEO/speed files to core-only proofs", async () => {
  const { plan } = await import("../scripts/ci/select.mjs");
  const registry = await readJson("scripts/ci/proofs.json");
  const result = plan({
    registry,
    event: "pull_request",
    paths: [
      "lighthouserc.json",
      "scripts/site-speed.mjs",
      "site/lib/seo.mjs",
      "site/.vitepress/config.mts",
      "tests/site-seo.test.js",
      "tests/browser/site-speed.spec.js",
    ],
  });
  assert.deepEqual(result.ports, []);
  assert.equal(result.windows, false);
});

test("the j3w1 mark is every icon of the built site, and each page links the files", async () => {
  const distDir = await ensureBuiltSite();
  const linked = async (page) => {
    const links = [];
    walkMarkup(parse(await fs.readFile(path.join(distDir, page), "utf8")), (node) => {
      if (node.tagName === "link" && /icon/.test(attribute(node, "rel") ?? "")) links.push([attribute(node, "href"), attribute(node, "sizes")]);
    });
    return links;
  };
  const files = {
    "favicon.ico": [16, 24, 32, 48, 64, 128, 256].map((size) => `${size}x${size}`).join(" "),
    "favicon.svg": "any",
    "icon-32.png": "32x32",
    "icon-192.png": "192x192",
    "icon-512.png": "512x512",
    "apple-touch-icon.png": "180x180",
  };
  for (const page of ["index.html", "components/j3badge/index.html", "404.html"]) {
    assert.deepEqual(Object.fromEntries(await linked(page)), Object.fromEntries(Object.entries(files).map(([name, sizes]) => [`/theme/${name}`, sizes])), page);
  }

  const mark = await fs.readFile(path.join(repoRoot, "packages/ui/src/icons/j3w1-mark.svg"));
  assert.ok(mark.equals(await fs.readFile(path.join(distDir, "favicon.svg"))), "favicon.svg is the kit's mark");

  // The mark touches the top and bottom edge and has no margin beyond its own shape.
  const check = (bytes, size, opaque) => {
    const png = PNG.sync.read(bytes);
    assert.deepEqual([png.width, png.height], [size, size]);
    const row = (y) => Array.from({ length: size }, (_, x) => png.data.subarray((y * size + x) * 4, (y * size + x) * 4 + 4));
    const ink = ([r, , , a]) => a > 0 && r > 0;
    assert.ok(row(0).some(ink) && row(size - 1).some(ink), `${size} px: the mark fills the height`);
    const alphas = new Set(png.data.filter((_, i) => i % 4 === 3));
    if (opaque) assert.deepEqual([...alphas], [255], "the Apple icon is opaque");
    else assert.equal(png.data[3], 0, `${size} px: the background is transparent`);
  };
  const read = (name) => fs.readFile(path.join(distDir, name));
  for (const size of [32, 192, 512]) check(await read(`icon-${size}.png`), size, false);
  check(await read("apple-touch-icon.png"), 180, true);
  const large = PNG.sync.read(await read("icon-512.png"));
  const pixel = (x, y) => [...large.data.subarray((y * 512 + x) * 4, (y * 512 + x) * 4 + 4)];
  assert.deepEqual(pixel(154, 31), [0xe5, 0x39, 0x35, 255], "the j's dot is red");
  assert.equal(pixel(180, 30)[3], 0, "the j's dot is hollow");
  assert.deepEqual(pixel(449, 419), [0x98, 0x04, 0x0e, 255], "the letters are dark red");
  const ico = await read("favicon.ico");
  assert.deepEqual([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)], [0, 1, 7]);
  [16, 24, 32, 48, 64, 128, 256].forEach((size, i) => {
    const at = 6 + 16 * i;
    assert.equal(ico[at] || 256, size);
    check(ico.subarray(ico.readUInt32LE(at + 12), ico.readUInt32LE(at + 12) + ico.readUInt32LE(at + 8)), size, false);
  });
});
