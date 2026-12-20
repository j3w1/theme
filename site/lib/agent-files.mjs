import fs from "node:fs/promises";
import path from "node:path";
import { parse } from "parse5";
import { repoRoot, writeFileEnsured } from "../../scripts/lib/fs.mjs";
import { attribute, hasClass, walkMarkup } from "../../scripts/lib/markup.mjs";
import { UI_RULES } from "../../scripts/lib/ui-rules.mjs";
import { buildDetailedRoutes, renderPlaceholderMarkdown, SITE_BASE } from "./routes.mjs";

const D1_COMPONENTS_JSON = path.join(repoRoot, "exports/ui/components.json");
const D1_COMPONENTS_DIR = path.join(repoRoot, "exports/ui/components");
const DEFAULT_DIST_DIR = path.join(repoRoot, "dist");
const DEFAULT_THEME_DIR = path.join(repoRoot, "site/.vitepress/theme");

const SECTION_RULE = "=".repeat(80);
const COLOUR_LITERAL_RE = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;
const EXTERNAL_SCHEME_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

const BANNED_TEXT_RULES = Object.freeze([
  { rule: "stale-version-4.0.0", pattern: /\b4\.0\.0\b/g, label: "4.0.0 version mention" },
  { rule: "decision-number", pattern: /\bD-\d{3}\b/g, label: "internal decision number (D-###)" },
  { rule: "new-badge-marker", pattern: /\[NEW\]/gi, label: "[NEW] badge marker" },
  { rule: "new-badge-callout", pattern: /(?:^|[\r\n])\s*>\s*New\b/g, label: "'> New' badge callout" },
  { rule: "without-vue", pattern: /\bWithout\s+Vue\b/gi, label: "stale 'Without Vue' reference" },
  { rule: "figma", pattern: /\bFigma\b/gi, label: "stale 'Figma' reference" },
]);

const BANNED_MARKDOWN_EXTRA_RULES = Object.freeze([
  { rule: "new-badge-class", pattern: /\bbadge-new\b/gi, label: "'badge-new' marker" },
  { rule: "new-badge-attr", pattern: /\bdata-new\b/gi, label: "'data-new' attribute" },
]);

function toPosix(filePath) {
  return filePath.split(path.sep).join("/");
}

async function listDirFiles(dir) {
  const results = [];
  const walk = async (current) => {
    let entries;
    try {
      entries = await fs.readdir(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile()) {
        results.push(toPosix(path.relative(dir, full)));
      }
    }
  };
  await walk(dir);
  return results.sort();
}

function buildFrontmatter(route, version) {
  return [
    "---",
    `title: ${JSON.stringify(route.title)}`,
    `path: ${JSON.stringify(route.path)}`,
    `url: ${JSON.stringify(route.url)}`,
    `version: ${JSON.stringify(version)}`,
    "---",
  ].join("\n");
}

/**
 * Normalize D1 component markdown for public v5 site twins:
 * - Replace the legacy `Theme 4.0.0 · ...` header with the @j3w1/ui package version (A2).
 * - Strip internal decision-number parentheticals (`D-###`) from public docs prose.
 */
function normalizeD1ComponentMarkdown(rawMarkdown, version) {
  return rawMarkdown
    .replaceAll("\r\n", "\n")
    .replace(/^Theme \d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)? · /m, `Theme ${version} · `)
    .replace(/,\s*D-\d{3}\b/g, "")
    .replace(/\(\s*D-\d{3}\s*,\s*/g, "(")
    .replace(/\s*\(D-\d{3}\)/g, "")
    .trimEnd();
}

function normalizePlaceholderTwinMarkdown(rawMarkdown, siteUrl) {
  return rawMarkdown
    .replaceAll("\r\n", "\n")
    .replace(/^(#{1,6}\s+.+?)\s+\{#[a-z][a-z0-9-]*\}$/gm, "$1")
    .replace(/\]\(\/(?!\/)([^)]*)\)/g, `](${siteUrl}$1)`)
    .trimEnd();
}

function buildLlmsIndex({ packageName, version, siteUrl, orderedRoutes }) {
  const lines = [
    `# ${packageName} ${version} — j3w1/theme`,
    "",
    "> Compact, dark Vue 3.5 UI kit: components, design tokens and app themes.",
    "",
    UI_RULES,
    "",
    "## Machine-readable files",
    "",
    `- [Complete site documentation (llms-full.txt)](${siteUrl}llms-full.txt): every canonical page twin concatenated in sidebar reading order`,
    `- [Component catalogue (components.json)](${siteUrl}components.json): structured props, slots, events, methods and tokens for every shipped component`,
    "",
  ];

  let activeSection = null;
  for (const route of orderedRoutes) {
    const sectionName = route.kind === "component" ? "Components" : route.group;
    if (sectionName !== activeSection) {
      if (activeSection !== null) lines.push("");
      lines.push(`## ${sectionName}`, "");
      activeSection = sectionName;
    }
    const detail =
      route.kind === "component"
        ? `${route.group}${route.subgroup ? ` > ${route.subgroup}` : ""} — ${route.description}`
        : route.description;
    lines.push(`- [${route.title}](${route.markdownUrl}): ${detail}`);
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

function buildLlmsFull({ packageName, version, orderedRoutes, twins }) {
  const chunks = [
    [
      `# ${packageName} ${version} — Complete Site Documentation`,
      "",
      "> Every canonical documentation page, shipped component reference and app-theme guide concatenated in canonical sidebar reading order.",
    ].join("\n"),
  ];

  for (const route of orderedRoutes) {
    const twinContent = twins.get(route.markdownPath);
    if (typeof twinContent !== "string") {
      throw new Error(`Missing generated twin for route ${route.path}`);
    }
    chunks.push(
      [
        SECTION_RULE,
        `PAGE: ${route.path}`,
        `URL: ${route.url}`,
        `MARKDOWN: ${route.markdownUrl}`,
        SECTION_RULE,
        "",
        twinContent.trimEnd(),
      ].join("\n"),
    );
  }

  return `${chunks.join("\n\n")}\n`;
}

/**
 * Deterministically generate all site agent files from canonical routes and D1 outputs.
 * @param {Record<string, unknown>} [inputs]
 */
export async function generateAgentFiles(inputs = {}) {
  const details = await buildDetailedRoutes(inputs);
  const { version, packageName, siteBase, siteUrl, portEntries, orderedRoutes } = details;
  const componentsJsonBytes = await fs.readFile(D1_COMPONENTS_JSON);

  /** @type {Map<string, string>} */
  const twins = new Map();

  for (const route of orderedRoutes) {
    const frontmatter = buildFrontmatter(route, version);
    let body;
    if (route.kind === "component") {
      const d1File = path.join(D1_COMPONENTS_DIR, `${route.id}.md`);
      const rawComponentDoc = await fs.readFile(d1File, "utf8");
      body = normalizeD1ComponentMarkdown(rawComponentDoc, version);
    } else {
      const rawPlaceholder = renderPlaceholderMarkdown(route, { portEntries });
      body = normalizePlaceholderTwinMarkdown(rawPlaceholder, siteUrl);
    }
    twins.set(route.markdownPath, `${frontmatter}\n\n${body}\n`);
  }

  const llmsTxt = buildLlmsIndex({ packageName, version, siteUrl, orderedRoutes });
  const llmsFullTxt = buildLlmsFull({ packageName, version, orderedRoutes, twins });

  return {
    version,
    packageName,
    siteBase,
    siteUrl,
    routes: orderedRoutes,
    twins,
    llmsTxt,
    llmsFullTxt,
    componentsJsonBytes,
  };
}

/**
 * Emit all Markdown twins, llms.txt, llms-full.txt, and components.json into distDir.
 * @param {{ distDir?: string, inputs?: Record<string, unknown> }} [options]
 */
export async function emitAgentFiles(options = {}) {
  const distDir = path.resolve(options.distDir ?? DEFAULT_DIST_DIR);
  const generated = await generateAgentFiles(options.inputs);

  // Prune any orphan .md files already in distDir before writing fresh twins.
  const existingFiles = await listDirFiles(distDir);
  for (const rel of existingFiles) {
    if (rel.endsWith(".md") && !generated.twins.has(rel)) {
      await fs.unlink(path.join(distDir, rel));
    }
  }

  const writtenFiles = [];
  for (const [markdownPath, content] of generated.twins) {
    await writeFileEnsured(path.join(distDir, markdownPath), content);
    writtenFiles.push(markdownPath);
  }

  await writeFileEnsured(path.join(distDir, "components.json"), generated.componentsJsonBytes);
  writtenFiles.push("components.json");

  await writeFileEnsured(path.join(distDir, "llms.txt"), generated.llmsTxt);
  writtenFiles.push("llms.txt");

  await writeFileEnsured(path.join(distDir, "llms-full.txt"), generated.llmsFullTxt);
  writtenFiles.push("llms-full.txt");

  return {
    distDir,
    twinCount: generated.twins.size,
    files: writtenFiles.sort(),
  };
}

/** @type {Promise<Map<string, { markdownFullPath: string }>> | null} */
let cachedRouteByHtml = null;

async function getRouteByHtmlMap() {
  if (!cachedRouteByHtml) {
    cachedRouteByHtml = buildDetailedRoutes().then(
      ({ orderedRoutes }) => new Map(orderedRoutes.map((route) => [route.outputHtml, route])),
    );
  }
  return cachedRouteByHtml;
}

/**
 * VitePress transformHead hook: emits `<link rel="alternate" type="text/markdown" href="/theme/<markdownPath>">`
 * for every canonical route.
 * @param {{ page?: string }} context
 * @returns {Promise<Array<[string, Record<string, string>]>>}
 */
export async function agentFilesTransformHead(context) {
  const rawPage = String(context?.page ?? "").replaceAll("\\", "/");
  if (!rawPage) return [];
  const normalizedHtml = rawPage.endsWith(".md") ? `${rawPage.slice(0, -3)}.html` : rawPage;
  const map = await getRouteByHtmlMap();
  const route = map.get(normalizedHtml);
  if (!route) return [];
  return [["link", { rel: "alternate", type: "text/markdown", href: route.markdownFullPath }]];
}

function collectHeadMarkdownLinks(html) {
  const doc = parse(html);
  const links = [];
  let headNode = null;
  walkMarkup(doc, (node) => {
    if (node.tagName === "head" && !headNode) headNode = node;
  });
  walkMarkup(headNode ?? doc, (node) => {
    if (node.tagName !== "link") return;
    const relTokens = (attribute(node, "rel") ?? "")
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    const type = (attribute(node, "type") ?? "").trim().toLowerCase();
    if (relTokens.includes("alternate") && type === "text/markdown") {
      links.push(attribute(node, "href") ?? "");
    }
  });
  return links;
}

/**
 * Verify every canonical route has its exact .md twin, zero orphan .md files exist,
 * every canonical HTML page carries the exact matching alternate markdown link,
 * and components.json, llms.txt & llms-full.txt match freshly generated outputs byte-for-byte.
 * @param {string} [distDir]
 * @param {{ inputs?: Record<string, unknown> }} [options]
 */
export async function checkAgentDrift(distDir = DEFAULT_DIST_DIR, options = {}) {
  const resolvedDist = path.resolve(distDir);
  const errors = [];

  try {
    const stat = await fs.stat(resolvedDist);
    if (!stat.isDirectory()) {
      errors.push({ file: resolvedDist, rule: "missing-dist", message: `Build output is not a directory: ${resolvedDist}` });
      return { ok: false, check: "agent-drift", errors, stats: { routesChecked: 0, twinsChecked: 0, orphansFound: 0 } };
    }
  } catch {
    errors.push({ file: resolvedDist, rule: "missing-dist", message: `Build output directory does not exist: ${resolvedDist}` });
    return { ok: false, check: "agent-drift", errors, stats: { routesChecked: 0, twinsChecked: 0, orphansFound: 0 } };
  }

  const expected = await generateAgentFiles(options.inputs);

  for (const route of expected.routes) {
    // 1. Check .md twin exists and matches expected bytes byte-for-byte.
    const twinFullPath = path.join(resolvedDist, route.markdownPath);
    const expectedTwinBytes = Buffer.from(expected.twins.get(route.markdownPath) ?? "", "utf8");
    try {
      const actualTwinBytes = await fs.readFile(twinFullPath);
      if (!actualTwinBytes.equals(expectedTwinBytes)) {
        errors.push({
          file: route.markdownPath,
          rule: "twin-drift",
          message: `Markdown twin does not match generated output: ${route.markdownPath}`,
        });
      }
    } catch {
      errors.push({
        file: route.markdownPath,
        rule: "missing-twin",
        message: `Missing Markdown twin for route ${route.path}: ${route.markdownPath}`,
      });
    }

    // 2. Check HTML page exists and carries exact <link rel="alternate" type="text/markdown" href="..."> in <head>.
    const htmlFullPath = path.join(resolvedDist, route.outputHtml);
    try {
      const html = await fs.readFile(htmlFullPath, "utf8");
      const altLinks = collectHeadMarkdownLinks(html);
      if (altLinks.length !== 1 || altLinks[0] !== route.markdownFullPath) {
        errors.push({
          file: route.outputHtml,
          rule: "alternate-link-mismatch",
          message: `Expected exactly one <link rel="alternate" type="text/markdown" href="${route.markdownFullPath}">, found ${JSON.stringify(altLinks)}`,
        });
      }
    } catch {
      errors.push({
        file: route.outputHtml,
        rule: "missing-html",
        message: `Missing built HTML page for route ${route.path}: ${route.outputHtml}`,
      });
    }
  }

  // 3. Check for orphan .md files anywhere in distDir.
  const allDistFiles = await listDirFiles(resolvedDist);
  let orphansFound = 0;
  for (const rel of allDistFiles) {
    if (rel.endsWith(".md") && !expected.twins.has(rel)) {
      orphansFound += 1;
      errors.push({
        file: rel,
        rule: "orphan-markdown",
        message: `Orphan Markdown file in dist not mapped to any canonical route: ${rel}`,
      });
    }
  }

  // 4. Verify components.json, llms.txt, and llms-full.txt byte-for-byte.
  const rootArtifacts = [
    ["components.json", expected.componentsJsonBytes, "exports/ui/components.json"],
    ["llms.txt", Buffer.from(expected.llmsTxt, "utf8"), "generated llms.txt"],
    ["llms-full.txt", Buffer.from(expected.llmsFullTxt, "utf8"), "generated llms-full.txt"],
  ];

  for (const [relFile, expectedBytes, sourceLabel] of rootArtifacts) {
    const full = path.join(resolvedDist, relFile);
    try {
      const actualBytes = await fs.readFile(full);
      if (!actualBytes.equals(expectedBytes)) {
        errors.push({
          file: relFile,
          rule: "root-artifact-drift",
          message: `${relFile} does not match ${sourceLabel} byte-for-byte`,
        });
      }
    } catch {
      errors.push({
        file: relFile,
        rule: "missing-root-artifact",
        message: `Missing site-root agent file: ${relFile}`,
      });
    }
  }

  return {
    ok: errors.length === 0,
    check: "agent-drift",
    errors,
    stats: {
      routesChecked: expected.routes.length,
      twinsChecked: expected.twins.size,
      orphansFound,
    },
  };
}

function scanBannedRules(relFile, text, rules, errors) {
  for (const { rule, pattern, label } of rules) {
    const matches = [...text.matchAll(pattern)];
    if (matches.length > 0) {
      const sample = matches[0][0].trim();
      errors.push({
        file: relFile,
        rule,
        message: `Banned ${label} found (${JSON.stringify(sample)})`,
      });
    }
  }
}

function inspectHtmlForLint(relFile, html, errors) {
  const doc = parse(html);
  const textParts = [];
  let hasBadgeNewClass = false;
  let hasDataNewAttr = false;

  const visit = (node) => {
    if (node.tagName === "script" || node.tagName === "style") return;
    if (node.nodeName === "#text") {
      if (node.value) textParts.push(node.value);
      return;
    }
    if (node.tagName) {
      if (hasClass(node, "badge-new") || /\bbadge-new\b/i.test(attribute(node, "class") ?? "")) {
        hasBadgeNewClass = true;
      }
      if (attribute(node, "data-new") !== undefined) {
        hasDataNewAttr = true;
      }
      if (node.tagName === "meta" && (attribute(node, "name") ?? "").toLowerCase() === "description") {
        const desc = attribute(node, "content");
        if (desc) textParts.push(desc);
      }
    }
    for (const child of node.childNodes ?? []) {
      visit(child);
    }
    if (node.tagName === "template" && node.content) {
      visit(node.content);
    }
  };

  visit(doc);

  if (hasBadgeNewClass) {
    errors.push({
      file: relFile,
      rule: "new-badge-class",
      message: "Banned 'badge-new' class found in built HTML",
    });
  }
  if (hasDataNewAttr) {
    errors.push({
      file: relFile,
      rule: "new-badge-attr",
      message: "Banned 'data-new' attribute found in built HTML",
    });
  }

  scanBannedRules(relFile, textParts.join("\n"), BANNED_TEXT_RULES, errors);
}

/**
 * Scan all built HTML, Markdown twins, llms.txt/llms-full.txt, and site/.vitepress/theme/*
 * for banned or stale content (content.current-only).
 * @param {string} [distDir]
 * @param {{ themeDir?: string }} [options]
 */
export async function checkDocsLint(distDir = DEFAULT_DIST_DIR, options = {}) {
  const resolvedDist = path.resolve(distDir);
  const resolvedThemeDir = path.resolve(options.themeDir ?? DEFAULT_THEME_DIR);
  const errors = [];

  try {
    const stat = await fs.stat(resolvedDist);
    if (!stat.isDirectory()) {
      errors.push({ file: resolvedDist, rule: "missing-dist", message: `Build output is not a directory: ${resolvedDist}` });
      return { ok: false, check: "docs-lint", errors, stats: { htmlScanned: 0, markdownScanned: 0, themeFilesScanned: 0 } };
    }
  } catch {
    errors.push({ file: resolvedDist, rule: "missing-dist", message: `Build output directory does not exist: ${resolvedDist}` });
    return { ok: false, check: "docs-lint", errors, stats: { htmlScanned: 0, markdownScanned: 0, themeFilesScanned: 0 } };
  }

  const distFiles = await listDirFiles(resolvedDist);
  let htmlScanned = 0;
  let markdownScanned = 0;

  for (const rel of distFiles) {
    if (rel.endsWith(".html")) {
      htmlScanned += 1;
      const html = await fs.readFile(path.join(resolvedDist, rel), "utf8");
      inspectHtmlForLint(rel, html, errors);
    } else if (rel.endsWith(".md") || rel === "llms.txt" || rel === "llms-full.txt") {
      markdownScanned += 1;
      const text = await fs.readFile(path.join(resolvedDist, rel), "utf8");
      scanBannedRules(rel, text, [...BANNED_TEXT_RULES, ...BANNED_MARKDOWN_EXTRA_RULES], errors);
    }
  }

  const themeFiles = await listDirFiles(resolvedThemeDir);
  let themeFilesScanned = 0;
  for (const rel of themeFiles) {
    themeFilesScanned += 1;
    const text = await fs.readFile(path.join(resolvedThemeDir, rel), "utf8");
    const match = text.match(COLOUR_LITERAL_RE);
    if (match) {
      errors.push({
        file: toPosix(path.relative(repoRoot, path.join(resolvedThemeDir, rel))),
        rule: "raw-colour-literal",
        message: `Raw colour literal found in VitePress theme source (${JSON.stringify(match[0])})`,
      });
    }
  }

  return {
    ok: errors.length === 0,
    check: "docs-lint",
    errors,
    stats: {
      htmlScanned,
      markdownScanned,
      themeFilesScanned,
    },
  };
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function resolveDistTarget(relPath, allFiles) {
  const cleaned = relPath.replace(/^\/+/, "");
  if (!cleaned || cleaned === ".") {
    return allFiles.has("index.html") ? "index.html" : null;
  }
  if (cleaned.endsWith("/")) {
    const candidate = `${cleaned}index.html`;
    return allFiles.has(candidate) ? candidate : null;
  }
  if (allFiles.has(cleaned)) return cleaned;
  if (allFiles.has(`${cleaned}/index.html`)) return `${cleaned}/index.html`;
  if (allFiles.has(`${cleaned}.html`)) return `${cleaned}.html`;
  return null;
}

/**
 * Parse every built HTML page with parse5, collect all id attributes per page,
 * and verify every internal link and #fragment resolves to an existing page and id.
 * @param {string} [distDir]
 * @param {{ siteBase?: string }} [options]
 */
export async function checkAnchors(distDir = DEFAULT_DIST_DIR, options = {}) {
  const resolvedDist = path.resolve(distDir);
  const rawBase = String(options.siteBase ?? SITE_BASE).replace(/^\/+|\/+$/g, "");
  const siteBase = rawBase ? `/${rawBase}/` : "/";
  const siteBaseNoSlash = rawBase ? `/${rawBase}` : "";
  const errors = [];

  try {
    const stat = await fs.stat(resolvedDist);
    if (!stat.isDirectory()) {
      errors.push({ file: resolvedDist, rule: "missing-dist", message: `Build output is not a directory: ${resolvedDist}` });
      return { ok: false, check: "anchors", errors, stats: { pagesParsed: 0, linksChecked: 0 } };
    }
  } catch {
    errors.push({ file: resolvedDist, rule: "missing-dist", message: `Build output directory does not exist: ${resolvedDist}` });
    return { ok: false, check: "anchors", errors, stats: { pagesParsed: 0, linksChecked: 0 } };
  }

  const allFileList = await listDirFiles(resolvedDist);
  const allFiles = new Set(allFileList);
  const htmlFiles = allFileList.filter((rel) => rel.endsWith(".html"));

  /** @type {Map<string, Set<string>>} */
  const idsByPage = new Map();
  /** @type {Map<string, string[]>} */
  const linksByPage = new Map();

  for (const relHtml of htmlFiles) {
    const html = await fs.readFile(path.join(resolvedDist, relHtml), "utf8");
    const doc = parse(html);
    const ids = new Set();
    const hrefs = [];

    walkMarkup(doc, (node) => {
      const id = attribute(node, "id");
      if (id) ids.add(id);
      if (node.tagName === "a") {
        const href = attribute(node, "href");
        if (href !== undefined) hrefs.push(href);
      }
    });

    idsByPage.set(relHtml, ids);
    linksByPage.set(relHtml, hrefs);
  }

  let linksChecked = 0;

  for (const [sourceHtml, hrefs] of linksByPage) {
    const sourceIds = idsByPage.get(sourceHtml) ?? new Set();
    const sourceDir = path.posix.dirname(sourceHtml);

    for (const rawHref of hrefs) {
      const href = rawHref.trim();
      if (!href || EXTERNAL_SCHEME_RE.test(href)) continue;
      linksChecked += 1;

      if (href.startsWith("#")) {
        const fragment = safeDecode(href.slice(1));
        if (!fragment) {
          errors.push({
            file: sourceHtml,
            rule: "empty-fragment",
            message: `Empty fragment link "${href}"`,
          });
        } else if (!sourceIds.has(fragment)) {
          errors.push({
            file: sourceHtml,
            rule: "missing-anchor",
            message: `Unresolved fragment "${href}" on ${sourceHtml}`,
          });
        }
        continue;
      }

      const hashIndex = href.indexOf("#");
      const beforeHash = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
      const rawFragment = hashIndex >= 0 ? href.slice(hashIndex + 1) : null;
      const queryIndex = beforeHash.indexOf("?");
      const rawPathname = queryIndex >= 0 ? beforeHash.slice(0, queryIndex) : beforeHash;
      const pathname = safeDecode(rawPathname);

      let relativeTarget;
      if (pathname.startsWith("/")) {
        if (siteBase !== "/" && pathname !== siteBaseNoSlash && !pathname.startsWith(siteBase)) {
          errors.push({
            file: sourceHtml,
            rule: "outside-site-base",
            message: `Internal link "${href}" escapes site base "${siteBase}"`,
          });
          continue;
        }
        const stripped =
          siteBase === "/"
            ? pathname.slice(1)
            : pathname === siteBaseNoSlash
              ? ""
              : pathname.slice(siteBase.length);
        const normalized = path.posix.normalize(stripped || ".");
        if (normalized.startsWith("..")) {
          errors.push({
            file: sourceHtml,
            rule: "broken-link",
            message: `Internal link "${href}" escapes dist root`,
          });
          continue;
        }
        relativeTarget = normalized === "." ? "" : normalized;
      } else {
        const joined = path.posix.normalize(path.posix.join(sourceDir === "." ? "" : sourceDir, pathname));
        if (joined.startsWith("..")) {
          errors.push({
            file: sourceHtml,
            rule: "broken-link",
            message: `Relative link "${href}" escapes dist root`,
          });
          continue;
        }
        relativeTarget = joined === "." ? "" : joined;
      }

      const resolvedFile = resolveDistTarget(relativeTarget, allFiles);
      if (!resolvedFile) {
        errors.push({
          file: sourceHtml,
          rule: "broken-link",
          message: `Broken internal link "${href}" (target not found in dist)`,
        });
        continue;
      }

      if (rawFragment !== null) {
        const fragment = safeDecode(rawFragment);
        const targetIds = idsByPage.get(resolvedFile);
        if (!fragment || !targetIds || !targetIds.has(fragment)) {
          errors.push({
            file: sourceHtml,
            rule: "missing-anchor",
            message: `Unresolved anchor "#${fragment}" in link "${href}" (target: ${resolvedFile})`,
          });
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    check: "anchors",
    errors,
    stats: {
      pagesParsed: htmlFiles.length,
      linksChecked,
    },
  };
}
