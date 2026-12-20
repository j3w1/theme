import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { parse } from "parse5";
import { PNG } from "pngjs";
import { readJson, readText, repoRoot } from "../scripts/lib/fs.mjs";
import { attribute, walkMarkup } from "../scripts/lib/markup.mjs";
import { buildRouteTable } from "../site/lib/routes.mjs";

const EXPECTED_SAMPLED_ROUTES = [
  "/theme/",
  "/theme/introduction/",
  "/theme/components/",
  "/theme/components/j3button/",
  "/theme/tokens/",
  "/theme/app-themes/",
];

const REQUIRED_TOKEN_ROLES = [
  "color.surface.canvas",
  "color.surface.chrome",
  "color.border.control",
  "color.text.heading",
  "color.text.default",
  "color.border.active",
];

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

const textOf = (node) =>
  node.nodeName === "#text"
    ? node.value
    : (node.childNodes ?? []).map(textOf).join("");

function extractHeadMeta(html) {
  const doc = parse(html);
  let title = "";
  let canonical = null;
  const metaByName = new Map();
  const metaByProperty = new Map();
  const jsonLdBlocks = [];

  walkMarkup(doc, (node) => {
    if (node.tagName === "title" && !title) {
      title = textOf(node).trim();
    } else if (node.tagName === "link" && attribute(node, "rel") === "canonical") {
      canonical = attribute(node, "href") ?? null;
    } else if (node.tagName === "meta") {
      const name = attribute(node, "name");
      const prop = attribute(node, "property");
      const content = attribute(node, "content");
      if (name && content !== undefined) metaByName.set(name, content);
      if (prop && content !== undefined) metaByProperty.set(prop, content);
    } else if (node.tagName === "script" && attribute(node, "type") === "application/ld+json") {
      jsonLdBlocks.push(textOf(node).trim());
    }
  });

  return { title, canonical, metaByName, metaByProperty, jsonLdBlocks };
}

async function runSiteBuild(outDir) {
  const args = outDir
    ? ["exec", "vitepress", "build", "site", "--outDir", outDir]
    : ["run", "site:build"];
  const res = spawnSync("pnpm", args, {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.equal(res.status, 0, `pnpm ${args.join(" ")} failed:\n${res.stdout}\n${res.stderr}`);
}

let sharedOutDir = null;
async function ensureBuiltSite() {
  if (!sharedOutDir) {
    sharedOutDir = await fs.mkdtemp(path.join(tmpdir(), "site-seo-dist-"));
    await runSiteBuild(sharedOutDir);
  }
  return sharedOutDir;
}

test.after(async () => {
  if (sharedOutDir) {
    await fs.rm(sharedOutDir, { recursive: true, force: true });
    sharedOutDir = null;
  }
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

    // JSON-LD checks
    assert.equal(head.jsonLdBlocks.length, 1, `${route.outputHtml}: expected exactly one JSON-LD script`);
    const ld = JSON.parse(head.jsonLdBlocks[0]);
    assert.equal(ld["@context"], "https://schema.org", `${route.outputHtml}: JSON-LD @context`);
    assert.equal(ld.url, route.url, `${route.outputHtml}: JSON-LD url`);
    assert.ok(typeof ld.name === "string" && ld.name.length > 0, `${route.outputHtml}: JSON-LD name`);
    assert.equal(ld.description, description, `${route.outputHtml}: JSON-LD description`);
    if (route.kind === "home") {
      assert.equal(ld["@type"], "WebSite", `${route.outputHtml}: home JSON-LD @type must be WebSite`);
    } else {
      assert.ok(
        ld["@type"] === "TechArticle" || ld["@type"] === "WebPage",
        `${route.outputHtml}: expected TechArticle or WebPage JSON-LD @type, got ${ld["@type"]}`,
      );
      assert.equal(ld.isPartOf?.["@type"], "WebSite", `${route.outputHtml}: JSON-LD isPartOf`);
      assert.equal(ld.isPartOf?.url, routeTable.site.url, `${route.outputHtml}: JSON-LD isPartOf.url`);
      assert.equal(ld.breadcrumb?.["@type"], "BreadcrumbList", `${route.outputHtml}: JSON-LD BreadcrumbList`);
      assert.ok(
        Array.isArray(ld.breadcrumb?.itemListElement) && ld.breadcrumb.itemListElement.length >= 2,
        `${route.outputHtml}: JSON-LD BreadcrumbList must have >= 2 items`,
      );
      const lastCrumb = ld.breadcrumb.itemListElement.at(-1);
      assert.equal(lastCrumb.item, route.url, `${route.outputHtml}: last breadcrumb must point to route.url`);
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

  // Determinism across builds
  await runSiteBuild(distDir);
  for (const [slug, expectedHash] of ogHashesFirst.entries()) {
    const secondBytes = await fs.readFile(path.join(distDir, "og", `${slug}.png`));
    assert.equal(sha256(secondBytes), expectedHash, `social PNG ${slug}.png must be deterministic across builds`);
  }
  const secondSitemap = await fs.readFile(path.join(distDir, "sitemap.xml"), "utf8");
  assert.equal(secondSitemap, sitemapXml, "sitemap.xml must be deterministic across builds");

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
});

test("lighthouserc.json is valid JSON with sampled canonical routes and calibrated budgets", async () => {
  const { SAMPLED_SPEED_ROUTES, SPEED_BUDGETS } = await import("../site/lib/seo.mjs");
  const lh = await readJson("lighthouserc.json");

  assert.equal(lh.ci?.collect?.staticDistDir, "./dist");
  const urls = lh.ci?.collect?.url;
  assert.ok(Array.isArray(urls), "lighthouserc.json ci.collect.url must be an array");
  const urlPaths = urls.map((u) => (u.startsWith("http") ? new URL(u).pathname : u));
  assert.deepEqual(urlPaths, EXPECTED_SAMPLED_ROUTES);
  assert.deepEqual([...SAMPLED_SPEED_ROUTES], EXPECTED_SAMPLED_ROUTES);

  const assertions = lh.ci?.assert?.assertions;
  assert.ok(assertions && typeof assertions === "object", "lighthouserc.json must define assertions");
  for (const key of [
    "categories:performance",
    "categories:accessibility",
    "categories:best-practices",
    "categories:seo",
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
  assert.equal(assertions["resource-summary:document:size"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.transferBytes.document);
  assert.equal(assertions["resource-summary:stylesheet:size"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.transferBytes.stylesheet);
  assert.equal(assertions["resource-summary:script:size"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.transferBytes.script);
  assert.equal(assertions["resource-summary:total:size"][1].maxNumericValue, SPEED_BUDGETS.lighthouse.transferBytes.total);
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
  assert.equal(first.status, 0, first.stderr);
  const second = spawnSync(process.execPath, [scriptPath, "--budgets", "--dist", distDir, "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.equal(second.status, 0, second.stderr);
  assert.equal(first.stdout, second.stdout, "site-speed --budgets --json must be byte-deterministic");
  assert.doesNotMatch(first.stdout, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/, "must not embed timestamps");
  assert.doesNotMatch(first.stdout, /\b[0-9a-f]{40}\b/i, "must not embed commit hashes");

  const parsed = JSON.parse(first.stdout);
  assert.equal(parsed.ok, true, `budget violations: ${JSON.stringify(parsed.violations)}`);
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
    ],
  });
  assert.deepEqual(result.ports, []);
  assert.equal(result.windows, false);
});
