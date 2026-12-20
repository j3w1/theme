import fs from "node:fs/promises";
import path from "node:path";
import { parse } from "parse5";
import postcss from "postcss";
import valueParser from "postcss-value-parser";
import { repoRoot, stableJson, writeFileEnsured } from "../../scripts/lib/fs.mjs";
import { attribute } from "../../scripts/lib/markup.mjs";
import { UI_RULES } from "../../scripts/lib/ui-rules.mjs";
import { buildDetailedRoutes, renderPlaceholderMarkdown, SITE_BASE, SITE_URL } from "./routes.mjs";

const D1_COMPONENTS_JSON = path.join(repoRoot, "exports/ui/components.json");
const D1_COMPONENTS_DIR = path.join(repoRoot, "exports/ui/components");
const UI_PACKAGE_JSON = path.join(repoRoot, "packages/ui/package.json");
const DEFAULT_DIST_DIR = path.join(repoRoot, "dist");
const DEFAULT_THEME_DIR = path.join(repoRoot, "site/.vitepress/theme");

const SECTION_RULE = "=".repeat(80);
const EXTERNAL_SCHEME_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const HEX_COLOUR_RE = /^#[0-9a-f]{3,8}$/i;

const INERT_TAGS = new Set(["template", "script", "style", "noscript"]);
const INLINE_HTML_TAGS = new Set([
  "a", "abbr", "b", "bdi", "bdo", "button", "cite", "code", "data", "del", "dfn",
  "em", "i", "ins", "kbd", "label", "mark", "meter", "output", "progress", "q",
  "rp", "rt", "ruby", "s", "samp", "slot", "small", "span", "strong", "sub", "sup",
  "time", "u", "var", "wbr",
]);
const BADGE_CLASS_TOKENS = new Set(["badge", "j3-badge", "vpbadge", "tag", "pill", "chip"]);
const BADGE_TAG_NAMES = new Set(["badge", "vpbadge", "j3badge", "j3-badge"]);
const TEXT_VALUE_INPUT_TYPES = new Set([
  "text", "search", "url", "tel", "email", "submit", "button", "reset",
]);
const COLOUR_FUNCTIONS = new Set([
  "rgb", "rgba", "hsl", "hsla", "hwb", "lab", "lch", "oklab", "oklch", "color", "color-mix", "light-dark",
]);
const COLOUR_BEARING_IMAGE_FUNCTIONS = new Set([
  "linear-gradient", "radial-gradient", "conic-gradient",
  "repeating-linear-gradient", "repeating-radial-gradient", "repeating-conic-gradient",
  "drop-shadow",
]);
const COLOUR_ACCEPTING_CSS_PROP_RE =
  /^(?:--|(?:background|border|outline|column-rule|text-decoration|text-emphasis|-webkit-text-stroke)(?:-|$)|(?:color|box-shadow|text-shadow|fill|stroke|stop-color|flood-color|lighting-color|accent-color|caret-color|scrollbar-color|-webkit-text-fill-color|-webkit-tap-highlight-color)$)/i;

// Complete CSS Color Module Level 4 named colour keyword set (148 keywords).
// Excludes transparent, currentColor, inherit, initial, unset, revert, revert-layer, and none.
const CSS_NAMED_COLOURS = new Set([
  "aliceblue", "antiquewhite", "aqua", "aquamarine", "azure", "beige", "bisque", "black",
  "blanchedalmond", "blue", "blueviolet", "brown", "burlywood", "cadetblue", "chartreuse",
  "chocolate", "coral", "cornflowerblue", "cornsilk", "crimson", "cyan", "darkblue", "darkcyan",
  "darkgoldenrod", "darkgray", "darkgreen", "darkgrey", "darkkhaki", "darkmagenta",
  "darkolivegreen", "darkorange", "darkorchid", "darkred", "darksalmon", "darkseagreen",
  "darkslateblue", "darkslategray", "darkslategrey", "darkturquoise", "darkviolet", "deeppink",
  "deepskyblue", "dimgray", "dimgrey", "dodgerblue", "firebrick", "floralwhite", "forestgreen",
  "fuchsia", "gainsboro", "ghostwhite", "gold", "goldenrod", "gray", "green", "greenyellow",
  "grey", "honeydew", "hotpink", "indianred", "indigo", "ivory", "khaki", "lavender",
  "lavenderblush", "lawngreen", "lemonchiffon", "lightblue", "lightcoral", "lightcyan",
  "lightgoldenrodyellow", "lightgray", "lightgreen", "lightgrey", "lightpink", "lightsalmon",
  "lightseagreen", "lightskyblue", "lightslategray", "lightslategrey", "lightsteelblue",
  "lightyellow", "lime", "limegreen", "linen", "magenta", "maroon", "mediumaquamarine",
  "mediumblue", "mediumorchid", "mediumpurple", "mediumseagreen", "mediumslateblue",
  "mediumspringgreen", "mediumturquoise", "mediumvioletred", "midnightblue", "mintcream",
  "mistyrose", "moccasin", "navajowhite", "navy", "oldlace", "olive", "olivedrab", "orange",
  "orangered", "orchid", "palegoldenrod", "palegreen", "paleturquoise", "palevioletred",
  "papayawhip", "peachpuff", "peru", "pink", "plum", "powderblue", "purple", "rebeccapurple",
  "red", "rosybrown", "royalblue", "saddlebrown", "salmon", "sandybrown", "seagreen", "seashell",
  "sienna", "silver", "skyblue", "slateblue", "slategray", "slategrey", "snow", "springgreen",
  "steelblue", "tan", "teal", "thistle", "tomato", "turquoise", "violet", "wheat", "white",
  "whitesmoke", "yellow", "yellowgreen",
]);

const BANNED_TEXT_RULES = Object.freeze([
  { rule: "stale-version-4.0.0", pattern: /\bv?4\.0\.0\b/gi, label: "4.0.0 version mention" },
  { rule: "decision-number", pattern: /\bD-\d{3}\b/g, label: "internal decision number (D-###)" },
  { rule: "internal-mockup-version", pattern: /\bv1\.\d+\b/gi, label: "internal mockup version (v1.##)" },
  { rule: "internal-work-label", pattern: /\bC\d-\d{2}\b/g, label: "internal work-item label (C#-##)" },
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

function walkActiveMarkup(node, visit) {
  if (node.tagName && INERT_TAGS.has(node.tagName)) return;
  visit(node);
  for (const child of node.childNodes ?? []) {
    walkActiveMarkup(child, visit);
  }
}

/**
 * Walk a directory recursively without swallowing filesystem errors and reject symlinks.
 * @param {string} dir
 * @returns {Promise<{ files: string[], symlinks: string[] }>}
 */
async function walkDirectory(dir) {
  const rootStat = await fs.lstat(dir);
  if (rootStat.isSymbolicLink()) {
    throw new Error(`Directory must not be a symbolic link: ${dir}`);
  }
  if (!rootStat.isDirectory()) {
    throw new Error(`Path is not a directory: ${dir}`);
  }

  const files = [];
  const symlinks = [];
  const walk = async (current) => {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      const rel = toPosix(path.relative(dir, full));
      const stat = await fs.lstat(full);
      if (entry.isSymbolicLink() || stat.isSymbolicLink()) {
        symlinks.push(rel);
      } else if (stat.isDirectory()) {
        await walk(full);
      } else if (stat.isFile()) {
        files.push(rel);
      }
    }
  };

  await walk(dir);
  files.sort();
  symlinks.sort();
  return { files, symlinks };
}

function buildFrontmatter(route, packageName, version) {
  return [
    "---",
    `title: ${JSON.stringify(route.title)}`,
    `path: ${JSON.stringify(route.path)}`,
    `url: ${JSON.stringify(route.url)}`,
    `package: ${JSON.stringify(packageName)}`,
    `version: ${JSON.stringify(version)}`,
    "---",
  ].join("\n");
}

/**
 * Project D1 exports/ui/components.json top-level `version` to `package.version`
 * so public dist/components.json never advertises stale 4.0.0.
 */
function projectComponentsJson(rawJsonText, fallbackVersion) {
  const parsed = JSON.parse(rawJsonText);
  const projectedVersion = parsed?.package?.version ?? fallbackVersion;
  return Buffer.from(stableJson({ ...parsed, version: projectedVersion }), "utf8");
}

/**
 * Normalize D1 component markdown for public v5 site twins:
 * - Replace the legacy `Theme 4.0.0 · ...` header with the @j3w1/ui package version (A2).
 * - Preserve D1 body prose verbatim so checkDocsLint surfaces inherited D1 debt explicitly
 *   via inheritedD1Warnings rather than silently rewriting prose.
 */
function normalizeD1ComponentMarkdown(rawMarkdown, version) {
  return rawMarkdown
    .replaceAll("\r\n", "\n")
    .replace(/^Theme \d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)? · /m, `Theme ${version} · `)
    .trimEnd();
}

function normalizePlaceholderTwinMarkdown(rawMarkdown, { siteUrl, packageName, version, title }) {
  return rawMarkdown
    .replaceAll("\r\n", "\n")
    .replace(/^# [^\n]+/, `# ${packageName} ${version} — ${title}`)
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
  const rawComponentsJson = inputs.componentsExport
    ? stableJson(inputs.componentsExport)
    : await fs.readFile(D1_COMPONENTS_JSON, "utf8");
  const componentsJsonBytes = projectComponentsJson(rawComponentsJson, version);

  /** @type {Map<string, string>} */
  const twins = new Map();

  for (const route of orderedRoutes) {
    const frontmatter = buildFrontmatter(route, packageName, version);
    let body;
    if (route.kind === "component") {
      const d1File = path.join(D1_COMPONENTS_DIR, `${route.id}.md`);
      const rawComponentDoc = await fs.readFile(d1File, "utf8");
      body = normalizeD1ComponentMarkdown(rawComponentDoc, version);
    } else {
      const rawPlaceholder = renderPlaceholderMarkdown(route, { portEntries });
      body = normalizePlaceholderTwinMarkdown(rawPlaceholder, {
        siteUrl,
        packageName,
        version,
        title: route.title,
      });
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

  await fs.mkdir(distDir, { recursive: true });
  const { files: existingFiles, symlinks } = await walkDirectory(distDir);
  if (symlinks.length > 0) {
    throw new Error(`Refusing to emit agent files into distDir with symbolic links: ${symlinks.join(", ")}`);
  }

  // Prune any orphan .md files already in distDir before writing fresh twins.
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

let mdRendererPromise = null;

async function getMarkdownRenderer() {
  if (!mdRendererPromise) {
    mdRendererPromise = import("vitepress").then(({ createMarkdownRenderer }) =>
      createMarkdownRenderer(path.join(repoRoot, "site")),
    );
  }
  return mdRendererPromise;
}

function isMarkdownAlternateLink(node) {
  if (node.tagName !== "link") return false;
  const relTokens = (attribute(node, "rel") ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const type = (attribute(node, "type") ?? "").trim().toLowerCase();
  return relTokens.includes("alternate") && type === "text/markdown";
}

function collectMarkdownAlternateLinks(html) {
  const doc = parse(html);
  const headLinks = [];
  const misplacedLinks = [];
  let headNode = null;
  walkActiveMarkup(doc, (node) => {
    if (node.tagName === "head" && !headNode) headNode = node;
  });

  const walk = (node, insideHead) => {
    if (node.tagName && INERT_TAGS.has(node.tagName)) return;
    const nowInsideHead = insideHead || node === headNode;
    if (isMarkdownAlternateLink(node)) {
      const href = attribute(node, "href") ?? "";
      if (nowInsideHead) {
        headLinks.push(href);
      } else {
        misplacedLinks.push(href);
      }
    }
    for (const child of node.childNodes ?? []) {
      walk(child, nowInsideHead);
    }
  };

  walk(doc, false);
  return { headLinks, misplacedLinks };
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function pageUrlForHtml(relHtml, siteOrigin, siteBase) {
  if (relHtml === "index.html") {
    return `${siteOrigin}${siteBase}`;
  }
  if (relHtml.endsWith("/index.html")) {
    return `${siteOrigin}${siteBase}${relHtml.slice(0, -"index.html".length)}`;
  }
  return `${siteOrigin}${siteBase}${relHtml}`;
}

/**
 * Verify every canonical route has its exact .md twin, zero orphan .md files exist,
 * every canonical HTML page carries the exact matching alternate markdown link,
 * non-canonical HTML pages (such as 404.html) do not advertise broken alternate markdown links,
 * zero symlinks exist inside distDir,
 * and components.json, llms.txt & llms-full.txt match freshly generated outputs byte-for-byte.
 * @param {string} [distDir]
 * @param {{ inputs?: Record<string, unknown> }} [options]
 */
export async function checkAgentDrift(distDir = DEFAULT_DIST_DIR, options = {}) {
  const resolvedDist = path.resolve(distDir);
  const errors = [];

  let distWalk;
  try {
    distWalk = await walkDirectory(resolvedDist);
  } catch (error) {
    errors.push({ file: resolvedDist, rule: "missing-dist", message: error.message });
    return { ok: false, check: "agent-drift", errors, stats: { routesChecked: 0, twinsChecked: 0, orphansFound: 0 } };
  }

  for (const relSymlink of distWalk.symlinks) {
    errors.push({
      file: relSymlink,
      rule: "symlink-entry",
      message: `Symbolic link is not allowed in build output: ${relSymlink}`,
    });
  }

  const allDistFiles = distWalk.files;
  const allDistFileSet = new Set(allDistFiles);
  const symlinkSet = new Set(distWalk.symlinks);
  const hasSymlinkPath = (relPath) => {
    const parts = relPath.split("/");
    for (let i = 1; i <= parts.length; i += 1) {
      if (symlinkSet.has(parts.slice(0, i).join("/"))) return true;
    }
    return false;
  };

  const expected = await generateAgentFiles(options.inputs);
  const siteUrlObj = new URL(expected.siteUrl);
  const siteOrigin = siteUrlObj.origin;
  const siteBase = expected.siteBase;
  const siteBaseNoSlash = siteBase === "/" ? "" : siteBase.slice(0, -1);

  for (const route of expected.routes) {
    // 1. Check .md twin exists as a regular file in inventory and matches expected bytes byte-for-byte.
    if (!allDistFileSet.has(route.markdownPath)) {
      if (!hasSymlinkPath(route.markdownPath)) {
        errors.push({
          file: route.markdownPath,
          rule: "missing-twin",
          message: `Missing Markdown twin for route ${route.path}: ${route.markdownPath}`,
        });
      }
    } else {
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
      } catch (error) {
        errors.push({
          file: route.markdownPath,
          rule: "read-error",
          message: `Failed to read Markdown twin ${route.markdownPath}: ${error.message}`,
        });
      }
    }

    // 2. Check HTML page exists as a regular file and carries exact active <link rel="alternate" type="text/markdown" href="..."> in <head>.
    if (!allDistFileSet.has(route.outputHtml)) {
      if (!hasSymlinkPath(route.outputHtml)) {
        errors.push({
          file: route.outputHtml,
          rule: "missing-html",
          message: `Missing built HTML page for route ${route.path}: ${route.outputHtml}`,
        });
      }
    } else {
      const htmlFullPath = path.join(resolvedDist, route.outputHtml);
      try {
        const html = await fs.readFile(htmlFullPath, "utf8");
        const { headLinks, misplacedLinks } = collectMarkdownAlternateLinks(html);
        if (headLinks.length !== 1 || headLinks[0] !== route.markdownFullPath) {
          errors.push({
            file: route.outputHtml,
            rule: "alternate-link-mismatch",
            message: `Expected exactly one <link rel="alternate" type="text/markdown" href="${route.markdownFullPath}"> in <head>, found ${JSON.stringify(headLinks)}`,
          });
        }
        for (const rawHref of misplacedLinks) {
          errors.push({
            file: route.outputHtml,
            rule: "misplaced-alternate-link",
            message: `Alternate markdown link "${rawHref}" must be placed inside <head>, not document body`,
          });
        }
      } catch (error) {
        errors.push({
          file: route.outputHtml,
          rule: "read-error",
          message: `Failed to read built HTML page ${route.outputHtml}: ${error.message}`,
        });
      }
    }
  }

  // 3. Check for orphan .md files and broken/misplaced alternate markdown links on non-canonical HTML pages (e.g. 404.html).
  const canonicalHtmlSet = new Set(expected.routes.map((route) => route.outputHtml));
  let orphansFound = 0;

  for (const rel of allDistFiles) {
    if (rel.endsWith(".md") && !expected.twins.has(rel)) {
      orphansFound += 1;
      errors.push({
        file: rel,
        rule: "orphan-markdown",
        message: `Orphan Markdown file in dist not mapped to any canonical route: ${rel}`,
      });
    } else if (rel.endsWith(".html") && !canonicalHtmlSet.has(rel)) {
      const html = await fs.readFile(path.join(resolvedDist, rel), "utf8");
      const { headLinks, misplacedLinks } = collectMarkdownAlternateLinks(html);
      for (const rawHref of misplacedLinks) {
        errors.push({
          file: rel,
          rule: "misplaced-alternate-link",
          message: `Non-canonical HTML page has misplaced alternate markdown link "${rawHref}" outside <head>`,
        });
      }
      const pageUrl = pageUrlForHtml(rel, siteOrigin, siteBase);
      for (const rawHref of headLinks) {
        let targetRel = null;
        try {
          const resolved = new URL(rawHref.trim(), pageUrl);
          const withinBase =
            siteBase === "/" ||
            resolved.pathname === siteBaseNoSlash ||
            resolved.pathname.startsWith(siteBase);
          if (resolved.origin === siteOrigin && withinBase) {
            const decoded = safeDecode(resolved.pathname);
            const stripped =
              siteBase === "/"
                ? decoded.slice(1)
                : decoded === siteBaseNoSlash
                  ? ""
                  : decoded.slice(siteBase.length);
            const normalized = path.posix.normalize(stripped || ".");
            if (!normalized.startsWith("..") && normalized !== ".") {
              targetRel = normalized;
            }
          }
        } catch {
          targetRel = null;
        }
        if (!targetRel || !targetRel.endsWith(".md") || !allDistFileSet.has(targetRel)) {
          errors.push({
            file: rel,
            rule: "broken-alternate-link",
            message: `Non-canonical HTML page advertises missing alternate markdown link "${rawHref}"`,
          });
        }
      }
    }
  }

  // 4. Verify projected components.json, llms.txt, and llms-full.txt as regular files byte-for-byte.
  const rootArtifacts = [
    ["components.json", expected.componentsJsonBytes, "projected exports/ui/components.json (version -> package.version)"],
    ["llms.txt", Buffer.from(expected.llmsTxt, "utf8"), "generated llms.txt"],
    ["llms-full.txt", Buffer.from(expected.llmsFullTxt, "utf8"), "generated llms-full.txt"],
  ];

  for (const [relFile, expectedBytes, sourceLabel] of rootArtifacts) {
    if (!allDistFileSet.has(relFile)) {
      if (!hasSymlinkPath(relFile)) {
        errors.push({
          file: relFile,
          rule: "missing-root-artifact",
          message: `Missing site-root agent file: ${relFile}`,
        });
      }
      continue;
    }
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
    } catch (error) {
      errors.push({
        file: relFile,
        rule: "read-error",
        message: `Failed to read site-root agent file ${relFile}: ${error.message}`,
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

/**
 * Load verbatim D1 component lines (after Theme <version> header rewrite only)
 * keyed by component id -> Map<lineText, occurrences>.
 */
async function loadInheritedD1ComponentLines() {
  const uiPkg = JSON.parse(await fs.readFile(UI_PACKAGE_JSON, "utf8"));
  const entries = await fs.readdir(D1_COMPONENTS_DIR, { withFileTypes: true });
  /** @type {Map<string, Map<string, number>>} */
  const byComponent = new Map();

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const id = entry.name.slice(0, -3);
    const raw = await fs.readFile(path.join(D1_COMPONENTS_DIR, entry.name), "utf8");
    const normalized = normalizeD1ComponentMarkdown(raw, uiPkg.version);
    const lineCounts = new Map();
    for (const line of normalized.split("\n")) {
      lineCounts.set(line, (lineCounts.get(line) ?? 0) + 1);
    }
    byComponent.set(id, lineCounts);
  }

  return byComponent;
}

function cloneLineCountMap(sourceMap) {
  return sourceMap ? new Map(sourceMap) : null;
}

function stripFrontmatterForRender(markdown) {
  return markdown.replace(/^---\n[\s\S]*?\n---\n?/, "");
}

function isLlmsFullPageHeaderAt(lines, startIndex) {
  return (
    startIndex >= 0 &&
    startIndex + 4 < lines.length &&
    lines[startIndex] === SECTION_RULE &&
    /^PAGE: \/(?:.*\/)?$/.test(lines[startIndex + 1]) &&
    lines[startIndex + 2].startsWith("URL: ") &&
    lines[startIndex + 3].startsWith("MARKDOWN: ") &&
    lines[startIndex + 4] === SECTION_RULE
  );
}

function scanMarkdownWithInheritedD1(
  relFile,
  text,
  rules,
  { inheritedByComponent, mdRenderer, errors, inheritedD1Warnings },
) {
  // Removal trigger: scrub ui-metadata.mjs and bump theme.json to 5.0.0 at Job F (Job F release gate fails while inheritedD1Warnings.length > 0).
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  const componentMatch = /^components\/(j3[a-z0-9]+)\.md$/.exec(relFile);
  const isLlmsFull = relFile === "llms-full.txt";

  let activeCounts = componentMatch ? cloneLineCountMap(inheritedByComponent.get(componentMatch[1])) : null;
  /** @type {Map<string, Map<string, number>>} */
  const llmsComponentCounts = new Map();
  const seenErrorRules = new Set();

  /** @type {Array<{ startLine: number, lines: string[] }>} */
  const siteAuthoredSections = [];
  let currentSection = { startLine: 1, lines: [] };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    // Recognize ONLY the exact generated llms-full.txt 5-line page header framing
    // (SECTION_RULE / PAGE: ... / URL: ... / MARKDOWN: ... / SECTION_RULE)
    // so fenced code examples containing "PAGE: " never split sections.
    if (isLlmsFull && isLlmsFullPageHeaderAt(lines, i)) {
      if (currentSection.lines.length > 0) {
        siteAuthoredSections.push(currentSection);
      }
      const pageLine = lines[i + 1];
      const pageCompMatch = /^PAGE: \/components\/(j3[a-z0-9]+)\/$/.exec(pageLine);
      if (pageCompMatch) {
        const compId = pageCompMatch[1];
        if (!llmsComponentCounts.has(compId)) {
          llmsComponentCounts.set(compId, cloneLineCountMap(inheritedByComponent.get(compId)) ?? new Map());
        }
        activeCounts = llmsComponentCounts.get(compId);
      } else {
        activeCounts = null;
      }
      // Skip all 5 framing lines (opening rule, PAGE, URL, MARKDOWN, closing rule).
      i += 4;
      currentSection = { startLine: i + 2, lines: [] };
      continue;
    }

    const remainingInherited = activeCounts?.get(line) ?? 0;
    if (remainingInherited > 0) {
      activeCounts.set(line, remainingInherited - 1);
      currentSection.lines.push("");

      const warnedRulesForLine = new Set();
      for (const ruleDef of rules) {
        const matches = [...line.matchAll(ruleDef.pattern)];
        if (matches.length > 0) {
          warnedRulesForLine.add(ruleDef.rule);
          inheritedD1Warnings.push({
            file: relFile,
            line: i + 1,
            rule: ruleDef.rule,
            message: `Inherited D1 ${ruleDef.label} found (${JSON.stringify(matches[0][0].trim())})`,
          });
        }
      }
      // Also render the exact verbatim D1 line via VitePress's Markdown renderer so
      // Markdown-formatted D1 phrases (e.g. `With**out** Vue`) stay visible in inheritedD1Warnings.
      if (line.trim()) {
        try {
          const renderedD1 = mdRenderer.render(line, {});
          const renderedD1Findings = [];
          inspectHtmlForLint(relFile, renderedD1, renderedD1Findings);
          for (const finding of renderedD1Findings) {
            if (warnedRulesForLine.has(finding.rule)) continue;
            warnedRulesForLine.add(finding.rule);
            inheritedD1Warnings.push({
              file: relFile,
              line: i + 1,
              rule: finding.rule,
              message: `Inherited D1 ${finding.message}`,
            });
          }
        } catch (error) {
          errors.push({
            file: relFile,
            line: i + 1,
            rule: "markdown-render-error",
            message: `Failed to render Markdown line: ${error.message}`,
          });
        }
      }
      continue;
    }

    currentSection.lines.push(line);
  }
  if (currentSection.lines.length > 0) {
    siteAuthoredSections.push(currentSection);
  }

  for (const section of siteAuthoredSections) {
    const sectionRaw = section.lines.join("\n");
    const rawErrors = [];
    scanBannedRules(relFile, sectionRaw, rules, rawErrors);
    for (const err of rawErrors) {
      if (seenErrorRules.has(err.rule)) continue;
      seenErrorRules.add(err.rule);
      errors.push(err);
    }

    const bodyToRender = stripFrontmatterForRender(sectionRaw);
    if (!bodyToRender.trim()) continue;
    let renderedHtml;
    try {
      renderedHtml = mdRenderer.render(bodyToRender, {});
    } catch (error) {
      errors.push({
        file: relFile,
        line: section.startLine,
        rule: "markdown-render-error",
        message: `Failed to render Markdown content: ${error.message}`,
      });
      continue;
    }
    const renderedErrors = [];
    inspectHtmlForLint(relFile, renderedHtml, renderedErrors);
    for (const err of renderedErrors) {
      if (seenErrorRules.has(err.rule)) continue;
      seenErrorRules.add(err.rule);
      errors.push(err);
    }
  }
}

function extractElementText(node) {
  if (node.tagName === "script" || node.tagName === "style") return "";
  if (node.nodeName === "#text") return node.value ?? "";
  let out = "";
  for (const child of node.childNodes ?? []) {
    out += extractElementText(child);
  }
  return out;
}

function inspectHtmlForLint(relFile, html, errors) {
  const doc = parse(html);
  const textSegments = [];
  const attrSegments = [];
  let currentSegment = "";
  let hasBadgeNewClass = false;
  let hasDataNewAttr = false;
  let hasBadgeNewSemantic = false;

  const flushSegment = () => {
    if (currentSegment) {
      textSegments.push(currentSegment);
      currentSegment = "";
    }
  };

  const visit = (node) => {
    if (node.tagName === "script" || node.tagName === "style") return;
    if (node.nodeName === "#text") {
      if (node.value) currentSegment += node.value;
      return;
    }

    const isElement = Boolean(node.tagName);
    const isInline = isElement && INLINE_HTML_TAGS.has(node.tagName);

    if (isElement) {
      if (node.tagName === "br") {
        flushSegment();
        return;
      }
      if (!isInline) {
        flushSegment();
      }

      const classAttr = attribute(node, "class") ?? "";
      const classTokens = classAttr.trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (classTokens.includes("badge-new") || /\bbadge-new\b/i.test(classAttr)) {
        hasBadgeNewClass = true;
      }
      if (attribute(node, "data-new") !== undefined) {
        hasDataNewAttr = true;
      }
      const isBadgeElement =
        classTokens.some((token) => BADGE_CLASS_TOKENS.has(token)) ||
        BADGE_TAG_NAMES.has(node.tagName);
      if (isBadgeElement) {
        const badgeText = extractElementText(node).trim() || (attribute(node, "text") ?? "").trim();
        if (/^new$/i.test(badgeText)) {
          hasBadgeNewSemantic = true;
        }
      }

      for (const attrName of ["alt", "aria-label", "title", "placeholder"]) {
        const val = attribute(node, attrName);
        if (val) attrSegments.push(val);
      }
      if (node.tagName === "input") {
        const inputType = (attribute(node, "type") ?? "text").trim().toLowerCase();
        if (TEXT_VALUE_INPUT_TYPES.has(inputType)) {
          const val = attribute(node, "value");
          if (val) attrSegments.push(val);
        }
      }
      if (node.tagName === "optgroup" || node.tagName === "option") {
        const label = attribute(node, "label");
        if (label) attrSegments.push(label);
      }
      if (node.tagName === "meta" && (attribute(node, "name") ?? "").toLowerCase() === "description") {
        const desc = attribute(node, "content");
        if (desc) attrSegments.push(desc);
      }
    }

    for (const child of node.childNodes ?? []) {
      visit(child);
    }
    if (node.tagName === "template" && node.content) {
      flushSegment();
      visit(node.content);
      flushSegment();
    }

    if (isElement && !isInline) {
      flushSegment();
    }
  };

  visit(doc);
  flushSegment();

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
  if (hasBadgeNewSemantic) {
    errors.push({
      file: relFile,
      rule: "new-badge-semantic",
      message: "Banned 'New' badge element found in built HTML",
    });
  }

  const combined = [...textSegments, ...attrSegments].join("\n");
  scanBannedRules(relFile, combined, BANNED_TEXT_RULES, errors);
}

function findColourLiteralInNodes(nodes, checkNamedWords) {
  for (const node of nodes) {
    if (node.type === "comment" || node.type === "string") continue;
    if (node.type === "function") {
      const fn = node.value.toLowerCase();
      if (fn === "url") continue;
      if (COLOUR_FUNCTIONS.has(fn)) {
        return valueParser.stringify(node);
      }
      const childCheckNamed = checkNamedWords || COLOUR_BEARING_IMAGE_FUNCTIONS.has(fn);
      const nested = findColourLiteralInNodes(node.nodes ?? [], childCheckNamed);
      if (nested) return nested;
      continue;
    }
    if (node.type === "word") {
      if (HEX_COLOUR_RE.test(node.value)) {
        return node.value;
      }
      if (checkNamedWords && CSS_NAMED_COLOURS.has(node.value.toLowerCase())) {
        return node.value;
      }
    }
  }
  return null;
}

function findColourLiteralInCssValue(prop, value) {
  const checkNamedAtTop = COLOUR_ACCEPTING_CSS_PROP_RE.test(prop);
  const parsed = valueParser(value);
  return findColourLiteralInNodes(parsed.nodes, checkNamedAtTop);
}

function lintCssBlockForColourLiterals(cssText, displayFile, errors) {
  let root;
  try {
    root = postcss.parse(cssText, { from: displayFile });
  } catch (error) {
    errors.push({
      file: displayFile,
      rule: "css-parse-error",
      message: `Failed to parse CSS in theme source: ${error.message}`,
    });
    return;
  }

  let reported = false;
  root.walkDecls((decl) => {
    if (reported) return;
    const literal = findColourLiteralInCssValue(decl.prop, decl.value);
    if (literal) {
      reported = true;
      errors.push({
        file: displayFile,
        rule: "raw-colour-literal",
        message: `Raw colour literal found in VitePress theme declaration '${decl.prop}: ${decl.value}' (${JSON.stringify(literal)})`,
      });
    }
  });
}

function extractVueStyleBlocks(vueSource) {
  const blocks = [];
  const styleRe = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  let match;
  while ((match = styleRe.exec(vueSource)) !== null) {
    blocks.push(match[1]);
  }
  return blocks;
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
  // Removal trigger: scrub ui-metadata.mjs and bump theme.json to 5.0.0 at Job F (Job F release gate fails while inheritedD1Warnings.length > 0).
  const inheritedD1Warnings = [];

  let distWalk;
  try {
    distWalk = await walkDirectory(resolvedDist);
  } catch (error) {
    errors.push({ file: resolvedDist, rule: "missing-dist", message: error.message });
    return {
      ok: false,
      check: "docs-lint",
      errors,
      inheritedD1Warnings,
      inheritedD1WarningsCount: 0,
      stats: { htmlScanned: 0, markdownScanned: 0, themeFilesScanned: 0, inheritedD1WarningsCount: 0 },
    };
  }

  for (const relSymlink of distWalk.symlinks) {
    errors.push({
      file: relSymlink,
      rule: "symlink-entry",
      message: `Symbolic link is not allowed in build output: ${relSymlink}`,
    });
  }

  const inheritedByComponent = options.inheritedByComponent ?? (await loadInheritedD1ComponentLines());
  const mdRenderer = await getMarkdownRenderer();
  const markdownRules = [...BANNED_TEXT_RULES, ...BANNED_MARKDOWN_EXTRA_RULES];

  let htmlScanned = 0;
  let markdownScanned = 0;

  for (const rel of distWalk.files) {
    if (rel.endsWith(".html")) {
      htmlScanned += 1;
      try {
        const html = await fs.readFile(path.join(resolvedDist, rel), "utf8");
        inspectHtmlForLint(rel, html, errors);
      } catch (error) {
        errors.push({ file: rel, rule: "read-error", message: `Failed to read HTML file ${rel}: ${error.message}` });
      }
    } else if (rel.endsWith(".md") || rel === "llms.txt" || rel === "llms-full.txt") {
      markdownScanned += 1;
      try {
        const text = await fs.readFile(path.join(resolvedDist, rel), "utf8");
        scanMarkdownWithInheritedD1(rel, text, markdownRules, {
          inheritedByComponent,
          mdRenderer,
          errors,
          inheritedD1Warnings,
        });
      } catch (error) {
        errors.push({ file: rel, rule: "read-error", message: `Failed to read Markdown file ${rel}: ${error.message}` });
      }
    }
  }

  if (htmlScanned === 0) {
    errors.push({
      file: resolvedDist,
      rule: "empty-dist",
      message: `No HTML files found in build output directory: ${resolvedDist}`,
    });
  }
  if (markdownScanned === 0) {
    errors.push({
      file: resolvedDist,
      rule: "empty-dist",
      message: `No Markdown or llms agent files found in build output directory: ${resolvedDist}`,
    });
  }

  let themeFilesScanned = 0;
  let themeWalk = null;
  try {
    themeWalk = await walkDirectory(resolvedThemeDir);
  } catch (error) {
    errors.push({
      file: resolvedThemeDir,
      rule: "missing-theme-dir",
      message: `VitePress theme directory could not be read: ${error.message}`,
    });
  }

  if (themeWalk) {
    for (const relSymlink of themeWalk.symlinks) {
      errors.push({
        file: toPosix(path.relative(repoRoot, path.join(resolvedThemeDir, relSymlink))),
        rule: "symlink-entry",
        message: `Symbolic link is not allowed in VitePress theme directory: ${relSymlink}`,
      });
    }
    const styleSources = themeWalk.files.filter((rel) => rel.endsWith(".css") || rel.endsWith(".vue"));
    if (styleSources.length === 0) {
      errors.push({
        file: resolvedThemeDir,
        rule: "empty-theme-dir",
        message: `No .css or .vue files found in VitePress theme directory: ${resolvedThemeDir}`,
      });
    }
    for (const rel of styleSources) {
      themeFilesScanned += 1;
      const full = path.join(resolvedThemeDir, rel);
      const displayFile = toPosix(path.relative(repoRoot, full));
      const text = await fs.readFile(full, "utf8");
      if (rel.endsWith(".css")) {
        lintCssBlockForColourLiterals(text, displayFile, errors);
      } else if (rel.endsWith(".vue")) {
        for (const block of extractVueStyleBlocks(text)) {
          lintCssBlockForColourLiterals(block, displayFile, errors);
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    check: "docs-lint",
    errors,
    inheritedD1Warnings,
    inheritedD1WarningsCount: inheritedD1Warnings.length,
    stats: {
      htmlScanned,
      markdownScanned,
      themeFilesScanned,
      inheritedD1WarningsCount: inheritedD1Warnings.length,
    },
  };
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
 * Parse every built HTML page with parse5, collect all active id attributes per page
 * (ignoring inert <template>/<script>/<style>/<noscript> subtrees), and verify every
 * internal link and #fragment resolves via standard URL resolution against the page's
 * canonical published URL.
 * @param {string} [distDir]
 * @param {{ siteBase?: string, siteOrigin?: string, siteUrl?: string }} [options]
 */
export async function checkAnchors(distDir = DEFAULT_DIST_DIR, options = {}) {
  const resolvedDist = path.resolve(distDir);
  const defaultSiteUrl = new URL(SITE_URL);
  const rawBase = String(options.siteBase ?? SITE_BASE).replace(/^\/+|\/+$/g, "");
  const siteBase = rawBase ? `/${rawBase}/` : "/";
  const siteBaseNoSlash = rawBase ? `/${rawBase}` : "";
  const siteOrigin = options.siteOrigin
    ? new URL(options.siteOrigin).origin
    : options.siteUrl
      ? new URL(options.siteUrl).origin
      : defaultSiteUrl.origin;
  const errors = [];

  let distWalk;
  try {
    distWalk = await walkDirectory(resolvedDist);
  } catch (error) {
    errors.push({ file: resolvedDist, rule: "missing-dist", message: error.message });
    return { ok: false, check: "anchors", errors, stats: { pagesParsed: 0, linksChecked: 0 } };
  }

  for (const relSymlink of distWalk.symlinks) {
    errors.push({
      file: relSymlink,
      rule: "symlink-entry",
      message: `Symbolic link is not allowed in build output: ${relSymlink}`,
    });
  }

  const allFileList = distWalk.files;
  const allFiles = new Set(allFileList);
  const htmlFiles = allFileList.filter((rel) => rel.endsWith(".html"));

  if (htmlFiles.length === 0) {
    errors.push({
      file: resolvedDist,
      rule: "empty-dist",
      message: `No HTML files found in build output directory: ${resolvedDist}`,
    });
    return { ok: false, check: "anchors", errors, stats: { pagesParsed: 0, linksChecked: 0 } };
  }

  /** @type {Map<string, Set<string>>} */
  const idsByPage = new Map();
  /** @type {Map<string, string[]>} */
  const linksByPage = new Map();

  for (const relHtml of htmlFiles) {
    const html = await fs.readFile(path.join(resolvedDist, relHtml), "utf8");
    const doc = parse(html);
    const ids = new Set();
    const hrefs = [];

    walkActiveMarkup(doc, (node) => {
      const id = attribute(node, "id");
      if (id) ids.add(id);
      if (node.tagName === "a" || node.tagName === "area") {
        const href = attribute(node, "href");
        if (href !== undefined) hrefs.push(href);
      }
    });

    idsByPage.set(relHtml, ids);
    linksByPage.set(relHtml, hrefs);
  }

  const isWithinSiteBase = (pathname) =>
    siteBase === "/" || pathname === siteBaseNoSlash || pathname.startsWith(siteBase);

  let linksChecked = 0;

  for (const [sourceHtml, hrefs] of linksByPage) {
    const pageUrl = pageUrlForHtml(sourceHtml, siteOrigin, siteBase);

    for (const rawHref of hrefs) {
      const href = rawHref.trim();
      if (!href) continue;

      const hasExplicitOriginOrScheme = EXTERNAL_SCHEME_RE.test(href);
      let resolved;
      try {
        resolved = new URL(href, pageUrl);
      } catch {
        linksChecked += 1;
        errors.push({
          file: sourceHtml,
          rule: "invalid-url",
          message: `Malformed URL "${href}"`,
        });
        continue;
      }

      if (hasExplicitOriginOrScheme) {
        const isHttp = resolved.protocol === "http:" || resolved.protocol === "https:";
        if (!isHttp || resolved.origin !== siteOrigin) {
          continue;
        }
      }

      linksChecked += 1;

      if (!isWithinSiteBase(resolved.pathname)) {
        errors.push({
          file: sourceHtml,
          rule: "outside-site-base",
          message: `Internal link "${href}" escapes site base "${siteBase}" (resolved pathname: "${resolved.pathname}")`,
        });
        continue;
      }

      const decodedPathname = safeDecode(resolved.pathname);
      const stripped =
        siteBase === "/"
          ? decodedPathname.slice(1)
          : decodedPathname === siteBaseNoSlash
            ? ""
            : decodedPathname.slice(siteBase.length);
      const normalized = path.posix.normalize(stripped || ".");
      if (normalized.startsWith("..")) {
        errors.push({
          file: sourceHtml,
          rule: "broken-link",
          message: `Internal link "${href}" escapes dist root`,
        });
        continue;
      }
      const relativeTarget = normalized === "." ? "" : normalized;

      const resolvedFile = resolveDistTarget(relativeTarget, allFiles);
      if (!resolvedFile) {
        errors.push({
          file: sourceHtml,
          rule: "broken-link",
          message: `Broken internal link "${href}" (target not found in dist)`,
        });
        continue;
      }

      // Empty "#" (top-of-page navigation) is valid; non-empty "#fragment" must resolve to an active id.
      if (resolved.hash.length > 1) {
        const fragment = safeDecode(resolved.hash.slice(1));
        const targetIds = idsByPage.get(resolvedFile);
        if (!targetIds || !targetIds.has(fragment)) {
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
