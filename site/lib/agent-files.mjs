import fs from "node:fs/promises";
import path from "node:path";
import { parse } from "parse5";
import postcss from "postcss";
import valueParser from "postcss-value-parser";
import { repoRoot, stableJson, writeFileEnsured } from "../../scripts/lib/fs.mjs";
import { attribute } from "../../scripts/lib/markup.mjs";
import { loadPageText, PAGE_TEXT_PATH } from "../../scripts/lib/ui-page-text.mjs";
import { buildDetailedRoutes, renderRouteMarkdown, SITE_BASE, SITE_URL } from "./routes.mjs";

const D1_COMPONENTS_JSON = path.join(repoRoot, "exports/ui/components.json");
const D1_COMPONENTS_DIR = path.join(repoRoot, "exports/ui/components");
const UI_PACKAGE_JSON = path.join(repoRoot, "packages/ui/package.json");
const DEFAULT_DIST_DIR = path.join(repoRoot, "dist");
/** The site's theme and the page frame it takes from the package. */
const THEME_DIRS = ["site/.vitepress/theme", "packages/ui/src/docs"].map((dir) => path.join(repoRoot, dir));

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
  { rule: "decision-number", pattern: /\bD-[0-2]\d{2}\b|\bdecisions? \d+\b/gi, label: "internal decision number (D-###)" },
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

function displayPath(fullPath) {
  const rel = path.relative(repoRoot, fullPath);
  if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) {
    return toPosix(rel);
  }
  return toPosix(fullPath);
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

function buildLlmsIndex({ packageName, version }) {
  const tag = `v${version}`;
  const blob = `https://github.com/j3w1/theme/blob/${tag}`;
  const tree = `https://github.com/j3w1/theme/tree/${tag}`;
  const raw = `https://raw.githubusercontent.com/j3w1/theme/${tag}`;
  return [
    `# ${packageName} ${version} — j3w1/theme`,
    "",
    "> This docs site is for people. Agent instructions, briefs and contracts live in the repository at the released tag.",
    "",
    `- [Releases](https://github.com/j3w1/theme/releases): choose the newest published stable release first`,
    `- [Consumer guide](${blob}/agents/consume.md): reading protocol, rules, lock format and report checklist`,
    `- [Repository index (exports/llms.txt)](${raw}/exports/llms.txt): full link index at ${tag}`,
    `- [Manifest (theme.json)](${raw}/theme.json): versions, profiles and export paths`,
    `- [Component catalogue (components.json)](${raw}/exports/ui/components.json): props, slots, events, methods and tokens`,
    `- [Component briefs](${tree}/exports/ui/briefs): keyboard and accessibility briefs per component`,
    `- [Component contracts](${tree}/exports/ui/contracts): JSON contract per component`,
    `- [Resolved tokens](${raw}/exports/tokens.resolved.json): every profile with aliases resolved`,
    `- [Token CSS](${raw}/exports/tokens.css): custom properties`,
    `- [Contributor instructions](${blob}/AGENTS.md): rules for changing the theme repository`,
    "",
  ].join("\n");
}

/**
 * Deterministically generate all site agent files from canonical routes and D1 outputs.
 * @param {Record<string, unknown>} [inputs]
 * @param {{ collectSourceErrors?: boolean }} [options]
 */
export async function generateAgentFiles(inputs = {}, options = {}) {
  const collectSourceErrors = Boolean(options.collectSourceErrors);
  const d1ComponentsDir = inputs.d1ComponentsDir ? path.resolve(String(inputs.d1ComponentsDir)) : D1_COMPONENTS_DIR;
  const d1ComponentsJson = inputs.d1ComponentsJson ? path.resolve(String(inputs.d1ComponentsJson)) : D1_COMPONENTS_JSON;
  const details = await buildDetailedRoutes(inputs);
  const { version, packageName, siteBase, siteUrl, pageText, shippedIds, portEntries, galleryEntries, orderedRoutes } = details;
  const rawComponentsJson = inputs.componentsExport
    ? stableJson(inputs.componentsExport)
    : await fs.readFile(d1ComponentsJson, "utf8");
  const componentsJsonBytes = projectComponentsJson(rawComponentsJson, version);

  /** @type {Map<string, string>} */
  const twins = new Map();
  /** @type {Array<{ file: string, line: number, rule: string, message: string }>} */
  const sourceErrors = [];
  /** @type {Set<string>} */
  const missingRoutes = new Set();

  for (const route of orderedRoutes) {
    const frontmatter = buildFrontmatter(route, packageName, version);
    let body;
    if (route.kind === "component") {
      const d1File = path.join(d1ComponentsDir, `${route.id}.md`);
      let rawComponentDoc;
      try {
        rawComponentDoc = await fs.readFile(d1File, "utf8");
      } catch (error) {
        if (!collectSourceErrors) throw error;
        const sourceDisplay = displayPath(d1File);
        sourceErrors.push({
          file: sourceDisplay,
          line: 1,
          rule: "missing-source",
          message: `Failed to read D1 component source ${sourceDisplay}: ${error.message}`,
        });
        missingRoutes.add(route.markdownPath);
        continue;
      }
      body = normalizeD1ComponentMarkdown(rawComponentDoc, version);
    } else {
      const rawPageMarkdown = renderRouteMarkdown(route, { pageText, portEntries, galleryEntries, shippedIds });
      body = normalizePlaceholderTwinMarkdown(rawPageMarkdown, {
        siteUrl,
        packageName,
        version,
        title: route.title,
      });
    }
    twins.set(route.markdownPath, `${frontmatter}\n\n${body}\n`);
  }

  const llmsTxt = buildLlmsIndex({ packageName, version });

  return {
    version,
    packageName,
    siteBase,
    siteUrl,
    routes: orderedRoutes,
    twins,
    llmsTxt,
    componentsJsonBytes,
    sourceErrors,
    missingRoutes,
  };
}

/**
 * Emit all Markdown twins, llms.txt, and components.json into distDir.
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

  // Prune any orphan .md files or retired site llms-full.txt already in distDir before writing fresh twins.
  for (const rel of existingFiles) {
    if ((rel.endsWith(".md") && !generated.twins.has(rel)) || rel === "llms-full.txt") {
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

function nodeLine(node, baseLine = 1) {
  const loc = node?.sourceCodeLocation;
  const rawLine = loc?.startLine ?? loc?.startTag?.startLine ?? 1;
  return baseLine + rawLine - 1;
}

function attrLine(node, attrName, baseLine = 1) {
  const loc = node?.sourceCodeLocation;
  const rawLine = loc?.attrs?.[attrName]?.startLine ?? loc?.startLine ?? loc?.startTag?.startLine ?? 1;
  return baseLine + rawLine - 1;
}

function lineNumberAtIndex(text, index, baseLine = 1) {
  let line = baseLine;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function matchStartOffset(match) {
  const base = match.index ?? 0;
  const raw = match[0] ?? "";
  if (raw.startsWith("\r\n")) return base + 2;
  if (raw.startsWith("\n") || raw.startsWith("\r")) return base + 1;
  return base;
}

function collectMarkdownAlternateLinks(html) {
  const doc = parse(html, { sourceCodeLocationInfo: true });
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
      const line = nodeLine(node, 1);
      if (nowInsideHead) {
        headLinks.push({ href, line });
      } else {
        misplacedLinks.push({ href, line });
      }
    }
    for (const child of node.childNodes ?? []) {
      walk(child, nowInsideHead);
    }
  };

  walk(doc, false);
  const headLine = headNode ? nodeLine(headNode, 1) : 1;
  return { headLinks, misplacedLinks, headLine };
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
    errors.push({ file: resolvedDist, line: 1, rule: "missing-dist", message: error.message });
    return { ok: false, check: "agent-drift", errors, stats: { routesChecked: 0, twinsChecked: 0, orphansFound: 0 } };
  }

  for (const relSymlink of distWalk.symlinks) {
    errors.push({
      file: relSymlink,
      line: 1,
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

  let expected;
  try {
    expected = await generateAgentFiles(options.inputs, { collectSourceErrors: true });
  } catch (error) {
    const errFile = error?.path ? displayPath(error.path) : displayPath(D1_COMPONENTS_JSON);
    errors.push({
      file: errFile,
      line: 1,
      rule: "missing-source",
      message: `Failed to generate expected agent files from ${errFile}: ${error.message}`,
    });
    return { ok: false, check: "agent-drift", errors, stats: { routesChecked: 0, twinsChecked: 0, orphansFound: 0 } };
  }

  for (const sourceErr of expected.sourceErrors) {
    errors.push(sourceErr);
  }

  const siteUrlObj = new URL(expected.siteUrl);
  const siteOrigin = siteUrlObj.origin;
  const siteBase = expected.siteBase;
  const siteBaseNoSlash = siteBase === "/" ? "" : siteBase.slice(0, -1);
  const expectedRouteMarkdownPaths = new Set(expected.routes.map((route) => route.markdownPath));

  for (const route of expected.routes) {
    // 1. Check .md twin exists as a regular file in inventory and matches expected bytes byte-for-byte.
    if (!allDistFileSet.has(route.markdownPath)) {
      if (!hasSymlinkPath(route.markdownPath)) {
        errors.push({
          file: route.markdownPath,
          line: 1,
          rule: "missing-twin",
          message: `Missing Markdown twin for route ${route.path}: ${route.markdownPath}`,
        });
      }
    } else if (!expected.missingRoutes.has(route.markdownPath)) {
      const twinFullPath = path.join(resolvedDist, route.markdownPath);
      const expectedTwinBytes = Buffer.from(expected.twins.get(route.markdownPath) ?? "", "utf8");
      try {
        const actualTwinBytes = await fs.readFile(twinFullPath);
        if (!actualTwinBytes.equals(expectedTwinBytes)) {
          errors.push({
            file: route.markdownPath,
            line: 1,
            rule: "twin-drift",
            message: `Markdown twin does not match generated output: ${route.markdownPath}`,
          });
        }
      } catch (error) {
        errors.push({
          file: route.markdownPath,
          line: 1,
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
          line: 1,
          rule: "missing-html",
          message: `Missing built HTML page for route ${route.path}: ${route.outputHtml}`,
        });
      }
    } else {
      const htmlFullPath = path.join(resolvedDist, route.outputHtml);
      try {
        const html = await fs.readFile(htmlFullPath, "utf8");
        const { headLinks, misplacedLinks, headLine } = collectMarkdownAlternateLinks(html);
        const headHrefs = headLinks.map((link) => link.href);
        if (headLinks.length !== 1 || headHrefs[0] !== route.markdownFullPath) {
          errors.push({
            file: route.outputHtml,
            line: headLinks[0]?.line ?? headLine,
            rule: "alternate-link-mismatch",
            message: `Expected exactly one <link rel="alternate" type="text/markdown" href="${route.markdownFullPath}"> in <head>, found ${JSON.stringify(headHrefs)}`,
          });
        }
        for (const link of misplacedLinks) {
          errors.push({
            file: route.outputHtml,
            line: link.line,
            rule: "misplaced-alternate-link",
            message: `Alternate markdown link "${link.href}" must be placed inside <head>, not document body`,
          });
        }
      } catch (error) {
        errors.push({
          file: route.outputHtml,
          line: 1,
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
    if (rel.endsWith(".md") && !expectedRouteMarkdownPaths.has(rel)) {
      orphansFound += 1;
      errors.push({
        file: rel,
        line: 1,
        rule: "orphan-markdown",
        message: `Orphan Markdown file in dist not mapped to any canonical route: ${rel}`,
      });
    } else if (rel.endsWith(".html") && !canonicalHtmlSet.has(rel)) {
      let html;
      try {
        html = await fs.readFile(path.join(resolvedDist, rel), "utf8");
      } catch (error) {
        errors.push({
          file: rel,
          line: 1,
          rule: "read-error",
          message: `Failed to read non-canonical HTML page ${rel}: ${error.message}`,
        });
        continue;
      }
      const { headLinks, misplacedLinks } = collectMarkdownAlternateLinks(html);
      for (const link of misplacedLinks) {
        errors.push({
          file: rel,
          line: link.line,
          rule: "misplaced-alternate-link",
          message: `Non-canonical HTML page has misplaced alternate markdown link "${link.href}" outside <head>`,
        });
      }
      const pageUrl = pageUrlForHtml(rel, siteOrigin, siteBase);
      for (const link of headLinks) {
        const rawHref = link.href;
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
            line: link.line,
            rule: "broken-alternate-link",
            message: `Non-canonical HTML page advertises missing alternate markdown link "${rawHref}"`,
          });
        }
      }
    }
  }

  // 4. Verify projected components.json and llms.txt as regular files byte-for-byte,
  //    and refuse retired site-root llms-full.txt.
  if (allDistFileSet.has("llms-full.txt")) {
    errors.push({
      file: "llms-full.txt",
      line: 1,
      rule: "retired-root-artifact",
      message: "llms-full.txt must not be published on the docs site; agent detail stays in repository files",
    });
  }
  const rootArtifacts = [
    ["components.json", expected.componentsJsonBytes, "projected exports/ui/components.json (version -> package.version)", true],
    ["llms.txt", Buffer.from(expected.llmsTxt, "utf8"), "generated llms.txt", true],
  ];

  for (const [relFile, expectedBytes, sourceLabel, compareBytes] of rootArtifacts) {
    if (!allDistFileSet.has(relFile)) {
      if (!hasSymlinkPath(relFile)) {
        errors.push({
          file: relFile,
          line: 1,
          rule: "missing-root-artifact",
          message: `Missing site-root agent file: ${relFile}`,
        });
      }
      continue;
    }
    if (!compareBytes) continue;
    const full = path.join(resolvedDist, relFile);
    try {
      const actualBytes = await fs.readFile(full);
      if (!actualBytes.equals(expectedBytes)) {
        errors.push({
          file: relFile,
          line: 1,
          rule: "root-artifact-drift",
          message: `${relFile} does not match ${sourceLabel} byte-for-byte`,
        });
      }
    } catch (error) {
      errors.push({
        file: relFile,
        line: 1,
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

function scanBannedRules(relFile, text, rules, errors, baseLine = 1) {
  for (const { rule, pattern, label } of rules) {
    const matches = [...text.matchAll(pattern)];
    if (matches.length > 0) {
      const first = matches[0];
      const sample = first[0].trim();
      const line = lineNumberAtIndex(text, matchStartOffset(first), baseLine);
      errors.push({
        file: relFile,
        line,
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

function updateFenceState(line, openFence) {
  if (!openFence) {
    const openMatch = /^[ ]{0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (!openMatch) return null;
    const marker = openMatch[1];
    const info = openMatch[2];
    if (marker[0] === "`" && info.includes("`")) return null;
    return { char: marker[0], length: marker.length };
  }
  const closeMatch = /^[ ]{0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
  if (closeMatch && closeMatch[1][0] === openFence.char && closeMatch[1].length >= openFence.length) {
    return null;
  }
  return openFence;
}

function splitFrontmatter(sectionLines) {
  let idx = 0;
  while (idx < sectionLines.length && sectionLines[idx].trim() === "") idx += 1;
  if (idx < sectionLines.length && sectionLines[idx] === "---") {
    for (let end = idx + 1; end < sectionLines.length; end += 1) {
      if (sectionLines[end] === "---") {
        return {
          frontmatterLines: sectionLines.slice(0, end + 1),
          bodyLines: sectionLines.slice(end + 1),
          bodyOffset: end + 1,
        };
      }
    }
  }
  return {
    frontmatterLines: [],
    bodyLines: sectionLines,
    bodyOffset: 0,
  };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function locateDuplicateHeadingIdLine(bodyLines, errorMessage, bodyStartLine) {
  const match = /User defined "id" attribute "([^"]+)" is not unique/.exec(String(errorMessage ?? ""));
  if (!match) return bodyStartLine;
  const escapedId = escapeRegExp(match[1]);
  const attrIdRe = new RegExp(`\\{[^}]*#${escapedId}(?=[\\s}.#]|\\})`);
  const headingMatches = [];
  const fallbackMatches = [];
  let openFence = null;
  for (let k = 0; k < bodyLines.length; k += 1) {
    const line = bodyLines[k];
    const nextFence = updateFenceState(line, openFence);
    if (openFence || nextFence) {
      openFence = nextFence;
      continue;
    }
    const withoutCode = line.replace(/`[^`]*`/g, "");
    if (!attrIdRe.test(withoutCode)) continue;
    const isAtxHeading = /^[ ]{0,3}#{1,6}[ \t]/.test(withoutCode);
    const nextLine = bodyLines[k + 1] ?? "";
    const isSetextHeading = k + 1 < bodyLines.length && /^[ ]{0,3}(?:=+|-+)[ \t]*$/.test(nextLine);
    if (isAtxHeading || isSetextHeading) {
      headingMatches.push(bodyStartLine + k);
    }
    fallbackMatches.push(bodyStartLine + k);
  }
  if (headingMatches.length >= 2) return headingMatches[1];
  if (fallbackMatches.length >= 2) return fallbackMatches[1];
  return headingMatches[0] ?? fallbackMatches[0] ?? bodyStartLine;
}

function isBlockInherited(map, bodyLines, isInheritedLine) {
  if (!map) return false;
  const start = Math.max(0, map[0]);
  const end = Math.min(bodyLines.length, map[1]);
  let sawContent = false;
  for (let k = start; k < end; k += 1) {
    if (bodyLines[k].trim() === "") continue;
    sawContent = true;
    if (!isInheritedLine[k]) return false;
  }
  return sawContent;
}

function findMatchingCloseIndex(tokens, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < tokens.length; i += 1) {
    depth += tokens[i].nesting;
    if (depth === 0) return i;
  }
  return openIndex;
}

function extractRenderableUnits(tokens, mdRenderer, env) {
  /** @type {Array<{ html: string, map: [number, number] | null, lineOffset: number }>} */
  const units = [];
  /** @type {Array<[number, number] | null>} */
  const ancestorMaps = [];
  const currentAncestorMap = () => {
    for (let j = ancestorMaps.length - 1; j >= 0; j -= 1) {
      if (ancestorMaps[j]) return ancestorMaps[j];
    }
    return null;
  };

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok.type === "paragraph_open" || tok.type === "heading_open") {
      const closeIdx = findMatchingCloseIndex(tokens, i);
      const slice = tokens.slice(i, closeIdx + 1);
      const html = mdRenderer.renderer.render(slice, mdRenderer.options, env);
      units.push({ html, map: tok.map ?? currentAncestorMap(), lineOffset: 0 });
      i = closeIdx;
    } else if (tok.type === "tr_open") {
      const closeIdx = findMatchingCloseIndex(tokens, i);
      const slice = tokens.slice(i, closeIdx + 1);
      const innerHtml = mdRenderer.renderer.render(slice, mdRenderer.options, env);
      units.push({
        html: `<table><tbody>${innerHtml}</tbody></table>`,
        map: tok.map ?? currentAncestorMap(),
        lineOffset: 0,
      });
      i = closeIdx;
    } else if (tok.nesting === 0) {
      const html = mdRenderer.renderer.render([tok], mdRenderer.options, env);
      const isFence = tok.type === "fence";
      units.push({ html, map: tok.map ?? currentAncestorMap(), lineOffset: isFence ? 1 : 0 });
    } else if (tok.nesting === 1) {
      const map = tok.map ?? currentAncestorMap();
      ancestorMaps.push(map);
      const openHtml = mdRenderer.renderer.render([tok], mdRenderer.options, env);
      if (openHtml && openHtml.trim()) {
        const openMap = tok.map ? [tok.map[0], tok.map[0] + 1] : map;
        units.push({ html: openHtml, map: openMap, lineOffset: 0 });
      }
    } else if (tok.nesting === -1) {
      ancestorMaps.pop();
    }
  }

  return units;
}

function scanMarkdownWithInheritedD1(
  relFile,
  text,
  rules,
  { inheritedByComponent, mdRenderer, errors, inheritedD1Warnings },
) {
  // Listed apart so the report names the source; scripts/site-check.mjs fails while there is one.
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  const componentMatch = /^components\/(j3[a-z0-9]+)\.md$/.exec(relFile);

  /** @type {Map<string, Map<string, number>>} */
  const componentCountsCache = new Map();
  const getComponentCounts = (compId) => {
    if (!compId) return null;
    if (!componentCountsCache.has(compId)) {
      componentCountsCache.set(compId, cloneLineCountMap(inheritedByComponent.get(compId)) ?? new Map());
    }
    return componentCountsCache.get(compId);
  };

  /** @type {Array<{ startLine: number, componentId: string | null, lines: string[] }>} */
  const sections = lines.length > 0
    ? [{
        startLine: 1,
        componentId: componentMatch ? componentMatch[1] : null,
        lines,
      }]
    : [];

  const seenErrorRules = new Set();
  const seenWarningKeys = new Set();
  const recordSiteError = (err) => {
    if (seenErrorRules.has(err.rule)) return;
    seenErrorRules.add(err.rule);
    errors.push(err);
  };
  const recordInheritedWarning = (warn) => {
    const key = `${warn.file}:${warn.line}:${warn.rule}`;
    if (seenWarningKeys.has(key)) return;
    seenWarningKeys.add(key);
    inheritedD1Warnings.push(warn);
  };

  for (const section of sections) {
    const { frontmatterLines, bodyLines, bodyOffset } = splitFrontmatter(section.lines);
    const bodyStartLine = section.startLine + bodyOffset;

    // 1. Frontmatter is always site-authored.
    if (frontmatterLines.length > 0) {
      const fmErrors = [];
      scanBannedRules(relFile, frontmatterLines.join("\n"), rules, fmErrors, section.startLine);
      for (const err of fmErrors) recordSiteError(err);
    }

    // 2. Attribute each body line to verbatim inherited D1 vs site-authored.
    const activeCounts = getComponentCounts(section.componentId);
    const isInheritedLine = new Array(bodyLines.length).fill(false);
    if (activeCounts) {
      for (let k = 0; k < bodyLines.length; k += 1) {
        const line = bodyLines[k];
        const remaining = activeCounts.get(line) ?? 0;
        if (remaining > 0) {
          activeCounts.set(line, remaining - 1);
          isInheritedLine[k] = true;
        }
      }
    }

    // 3. Scan raw non-fenced lines for Markdown-only constructs (`> New`, `badge-new`, `data-new`)
    // and plain-text matches with exact line attribution.
    let rawFence = null;
    for (let k = 0; k < bodyLines.length; k += 1) {
      const line = bodyLines[k];
      const wasInFence = rawFence !== null;
      const nextFence = updateFenceState(line, rawFence);
      const inFence = wasInFence || nextFence !== null;
      rawFence = nextFence;
      if (inFence) continue;

      const lineNo = bodyStartLine + k;
      const lineMatches = [];
      scanBannedRules(relFile, line, rules, lineMatches, lineNo);
      for (const finding of lineMatches) {
        if (isInheritedLine[k]) {
          recordInheritedWarning({
            file: relFile,
            line: lineNo,
            rule: finding.rule,
            message: `Inherited D1 ${finding.message.replace(/^Banned /, "")}`,
          });
        } else {
          recordSiteError(finding);
        }
      }
    }

    // 4. Parse and render the COMPLETE section body with VitePress's Markdown renderer so
    // wrapped phrases, fenced code blocks, and duplicate explicit heading IDs are evaluated
    // in full Markdown context, then attribute each rendered unit via token.map (a6.1).
    const bodyText = bodyLines.join("\n");
    if (!bodyText.trim()) continue;

    const env = {};
    let tokens;
    try {
      tokens = mdRenderer.parse(bodyText, env);
    } catch (error) {
      const errLine = locateDuplicateHeadingIdLine(bodyLines, error.message, bodyStartLine);
      errors.push({
        file: relFile,
        line: errLine,
        rule: "markdown-render-error",
        message: `Failed to render Markdown content: ${error.message}`,
      });
      continue;
    }

    const units = extractRenderableUnits(tokens, mdRenderer, env);
    const seenSectionRules = new Set();

    for (const unit of units) {
      const unitStartLine = unit.map ? bodyStartLine + unit.map[0] + unit.lineOffset : bodyStartLine;
      const unitMaxLine = unit.map
        ? Math.max(unitStartLine, bodyStartLine + Math.max(unit.map[0], unit.map[1] - 1))
        : bodyStartLine + Math.max(0, bodyLines.length - 1);
      const unitFindings = [];
      inspectHtmlForLint(relFile, unit.html, unitFindings, unitStartLine);
      if (unitFindings.length === 0) continue;

      const inherited = isBlockInherited(unit.map, bodyLines, isInheritedLine);
      for (const finding of unitFindings) {
        const clampedLine = Math.min(unitMaxLine, Math.max(unitStartLine, finding.line));
        seenSectionRules.add(finding.rule);
        if (inherited && finding.rule !== HIDDEN_RULE) {
          recordInheritedWarning({
            file: relFile,
            line: clampedLine,
            rule: finding.rule,
            message: `Inherited D1 ${finding.message}`,
          });
        } else {
          recordSiteError({
            ...finding,
            line: clampedLine,
          });
        }
      }
    }

    // Also inspect full rendered body HTML for cross-block raw HTML wrappers (e.g. blank lines inside <div class="badge">).
    let fullHtml;
    try {
      fullHtml = mdRenderer.renderer.render(tokens, mdRenderer.options, env);
    } catch (error) {
      errors.push({
        file: relFile,
        line: bodyStartLine,
        rule: "markdown-render-error",
        message: `Failed to render Markdown content: ${error.message}`,
      });
      continue;
    }
    const fullFindings = [];
    inspectHtmlForLint(relFile, fullHtml, fullFindings, bodyStartLine);
    const wholeBodyInherited = isBlockInherited([0, bodyLines.length], bodyLines, isInheritedLine);
    for (const finding of fullFindings) {
      if (seenSectionRules.has(finding.rule)) continue;
      if (wholeBodyInherited && finding.rule !== HIDDEN_RULE) {
        recordInheritedWarning({
          file: relFile,
          line: bodyStartLine,
          rule: finding.rule,
          message: `Inherited D1 ${finding.message}`,
        });
      } else {
        recordSiteError({
          ...finding,
          line: bodyStartLine,
        });
      }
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

function lineForChunkOffset(chunks, offset) {
  let cursor = 0;
  for (const chunk of chunks) {
    const end = cursor + chunk.text.length;
    if (offset < end || (offset === end && chunk === chunks[chunks.length - 1])) {
      return lineNumberAtIndex(chunk.text, Math.max(0, offset - cursor), chunk.startLine);
    }
    cursor = end;
  }
  return chunks[0]?.startLine ?? 1;
}

/* Always an error, also in text taken over from the component sources. */
const HIDDEN_RULE = "normative-in-details";

function inspectHtmlForLint(relFile, html, errors, baseLine = 1) {
  const doc = parse(html, { sourceCodeLocationInfo: true });
  /** @type {Array<{ text: string, chunks: Array<{ text: string, startLine: number }> }>} */
  const segments = [];
  /** @type {Array<{ text: string, startLine: number }>} */
  let currentChunks = [];
  let badgeNewClassLine = null;
  let dataNewAttrLine = null;
  let badgeNewSemanticLine = null;
  let hiddenInDetails = null;

  /* Headings and tables carry the rules, so none may sit inside <details>.
     Only the outer box's own <summary> is visible while it is closed. */
  const findHidden = (node, visible) => {
    if (node === visible) return null;
    if (/^(?:h[1-6]|table)$/.test(node.tagName ?? "")) return node;
    if (node.tagName && /^(?:heading|table|grid)$/i.test((attribute(node, "role") ?? "").trim())) return node;
    for (const child of node.childNodes ?? []) {
      const found = findHidden(child, visible);
      if (found) return found;
    }
    return null;
  };

  const flushSegment = () => {
    if (currentChunks.length > 0) {
      segments.push({
        text: currentChunks.map((chunk) => chunk.text).join(""),
        chunks: currentChunks,
      });
      currentChunks = [];
    }
  };

  const pushAttrSegment = (val, line) => {
    segments.push({
      text: val,
      chunks: [{ text: val, startLine: line }],
    });
  };

  const visit = (node) => {
    if (node.tagName === "script" || node.tagName === "style") return;
    if (node.nodeName === "#text") {
      if (node.value) {
        currentChunks.push({ text: node.value, startLine: nodeLine(node, baseLine) });
      }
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

      if (node.tagName === "details") {
        hiddenInDetails ??= findHidden(node, (node.childNodes ?? []).find((child) => child.tagName === "summary"));
      }

      const classAttr = attribute(node, "class") ?? "";
      const classTokens = classAttr.trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (classTokens.includes("badge-new") || /\bbadge-new\b/i.test(classAttr)) {
        if (badgeNewClassLine === null) badgeNewClassLine = attrLine(node, "class", baseLine);
      }
      if (attribute(node, "data-new") !== undefined) {
        if (dataNewAttrLine === null) dataNewAttrLine = attrLine(node, "data-new", baseLine);
      }
      const isBadgeElement =
        classTokens.some((token) => BADGE_CLASS_TOKENS.has(token)) ||
        BADGE_TAG_NAMES.has(node.tagName);
      if (isBadgeElement) {
        const badgeText = extractElementText(node).trim() || (attribute(node, "text") ?? "").trim();
        if (/^new$/i.test(badgeText)) {
          if (badgeNewSemanticLine === null) badgeNewSemanticLine = nodeLine(node, baseLine);
        }
      }

      for (const attrName of ["alt", "aria-label", "title", "placeholder"]) {
        const val = attribute(node, attrName);
        if (val) pushAttrSegment(val, attrLine(node, attrName, baseLine));
      }
      if (node.tagName === "input") {
        const inputType = (attribute(node, "type") ?? "text").trim().toLowerCase();
        if (TEXT_VALUE_INPUT_TYPES.has(inputType)) {
          const val = attribute(node, "value");
          if (val) pushAttrSegment(val, attrLine(node, "value", baseLine));
        }
      }
      if (node.tagName === "optgroup" || node.tagName === "option") {
        const label = attribute(node, "label");
        if (label) pushAttrSegment(label, attrLine(node, "label", baseLine));
      }
      if (node.tagName === "meta" && (attribute(node, "name") ?? "").toLowerCase() === "description") {
        const desc = attribute(node, "content");
        if (desc) pushAttrSegment(desc, attrLine(node, "content", baseLine));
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

  if (hiddenInDetails !== null) {
    errors.push({
      file: relFile,
      line: nodeLine(hiddenInDetails, baseLine),
      rule: HIDDEN_RULE,
      message: `A <${hiddenInDetails.tagName}> sits inside <details>; headings and tables must stay visible`,
    });
  }
  if (badgeNewClassLine !== null) {
    errors.push({
      file: relFile,
      line: badgeNewClassLine,
      rule: "new-badge-class",
      message: "Banned 'badge-new' class found in built HTML",
    });
  }
  if (dataNewAttrLine !== null) {
    errors.push({
      file: relFile,
      line: dataNewAttrLine,
      rule: "new-badge-attr",
      message: "Banned 'data-new' attribute found in built HTML",
    });
  }
  if (badgeNewSemanticLine !== null) {
    errors.push({
      file: relFile,
      line: badgeNewSemanticLine,
      rule: "new-badge-semantic",
      message: "Banned 'New' badge element found in built HTML",
    });
  }

  for (const { rule, pattern, label } of BANNED_TEXT_RULES) {
    for (const segment of segments) {
      const matches = [...segment.text.matchAll(pattern)];
      if (matches.length > 0) {
        const first = matches[0];
        const sample = first[0].trim();
        const line = lineForChunkOffset(segment.chunks, matchStartOffset(first));
        errors.push({
          file: relFile,
          line,
          rule,
          message: `Banned ${label} found (${JSON.stringify(sample)})`,
        });
        break;
      }
    }
  }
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

function isColourPropertyInitialValue(decl) {
  if (decl.prop.toLowerCase() !== "initial-value") return false;
  const parent = decl.parent;
  if (!parent || parent.type !== "atrule" || parent.name.toLowerCase() !== "property") {
    return false;
  }
  let syntaxValue = null;
  for (const sibling of parent.nodes ?? []) {
    if (sibling.type === "decl" && sibling.prop.toLowerCase() === "syntax") {
      syntaxValue = sibling.value;
    }
  }
  return syntaxValue !== null && /<color>/i.test(syntaxValue);
}

function findColourLiteralInCssValue(prop, value, decl = null) {
  const checkNamedAtTop =
    COLOUR_ACCEPTING_CSS_PROP_RE.test(prop) ||
    (decl ? isColourPropertyInitialValue(decl) : false);
  const parsed = valueParser(value);
  return findColourLiteralInNodes(parsed.nodes, checkNamedAtTop);
}

function lintCssBlockForColourLiterals(cssText, displayFile, errors, baseLine = 1) {
  let root;
  try {
    root = postcss.parse(cssText, { from: displayFile });
  } catch (error) {
    errors.push({
      file: displayFile,
      line: baseLine + (error?.line ?? 1) - 1,
      rule: "css-parse-error",
      message: `Failed to parse CSS in theme source: ${error.message}`,
    });
    return;
  }

  let reported = false;
  root.walkDecls((decl) => {
    if (reported) return;
    const literal = findColourLiteralInCssValue(decl.prop, decl.value, decl);
    if (literal) {
      reported = true;
      errors.push({
        file: displayFile,
        line: baseLine + (decl.source?.start?.line ?? 1) - 1,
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
    const openEnd = match.index + match[0].indexOf(">") + 1;
    blocks.push({
      css: match[1],
      baseLine: lineNumberAtIndex(vueSource, openEnd, 1),
    });
  }
  return blocks;
}

export const PAGE_TEXT_WORD_LIMITS = Object.freeze({
  purpose: 25,
  usage: 30,
  onPhones: 30,
  doAndDont: 25,
  anatomy: 30,
  a11yNote: 30,
  a11yKey: 20,
  pageDescription: 25,
  pageLead: 30,
  pageParagraph: 40,
  pageBullet: 25,
});

const COMPONENT_API_BINDING_RE = /\b(?:v-model(?::[a-zA-Z0-9_-]+)?|update:[a-zA-Z0-9_-]+)\b/i;
const COMPONENT_AGENT_FILE_RE = /\b(?:llms\.txt|components\.json|exports\/ui\/(?:briefs|contracts))\b/i;
const COMPONENT_PIXEL_SIZE_RE = /\b\d+(?:\.\d+)?\s*px\b/i;
const AGENT_PROSE_RE = /\b(?:coding agents?|AI agents?|an agent|for agents|LLMs?)\b/i;
const LLMS_FULL_RE = /\bllms-full\.txt\b/i;

function wordCount(text) {
  return String(text ?? "").trim().split(/\s+/).filter(Boolean).length;
}

function stripMarkdownLinkTargets(text) {
  return String(text ?? "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
}

/**
 * Enforce content.writing length limits and human-only wording on page-text.json with no exception list.
 * @param {any} pageText
 * @param {Array<{ file: string, line: number, rule: string, message: string }>} errors
 */
export function lintPageTextWriting(pageText, errors) {
  const checkLength = (where, text, maxWords) => {
    const count = wordCount(text);
    if (count > maxWords) {
      errors.push({
        file: PAGE_TEXT_PATH,
        line: 1,
        rule: "writing-too-long",
        message: `${where} has ${count} words (max ${maxWords})`,
      });
    }
  };
  const checkHumanOnly = (where, text, { isComponent }) => {
    const raw = String(text ?? "");
    const prose = stripMarkdownLinkTargets(raw);
    if (LLMS_FULL_RE.test(raw)) {
      errors.push({
        file: PAGE_TEXT_PATH,
        line: 1,
        rule: "writing-for-agents",
        message: `${where} references retired site file llms-full.txt`,
      });
    }
    const agentMatch = AGENT_PROSE_RE.exec(prose);
    if (agentMatch) {
      errors.push({
        file: PAGE_TEXT_PATH,
        line: 1,
        rule: "writing-for-agents",
        message: `${where} contains agent-directed wording (${JSON.stringify(agentMatch[0])})`,
      });
    }
    if (isComponent) {
      const apiMatch = COMPONENT_API_BINDING_RE.exec(raw);
      if (apiMatch) {
        errors.push({
          file: PAGE_TEXT_PATH,
          line: 1,
          rule: "writing-prop-list",
          message: `${where} names API binding ${JSON.stringify(apiMatch[0])}; keep API detail in the table and briefs`,
        });
      }
      const fileMatch = COMPONENT_AGENT_FILE_RE.exec(raw);
      if (fileMatch) {
        errors.push({
          file: PAGE_TEXT_PATH,
          line: 1,
          rule: "writing-for-agents",
          message: `${where} references agent file ${JSON.stringify(fileMatch[0])}`,
        });
      }
      const pxMatch = COMPONENT_PIXEL_SIZE_RE.exec(raw);
      if (pxMatch) {
        errors.push({
          file: PAGE_TEXT_PATH,
          line: 1,
          rule: "writing-pixel-size",
          message: `${where} states pixel size ${JSON.stringify(pxMatch[0])}; keep measurements in specs and briefs`,
        });
      }
    }
  };

  for (const [id, comp] of Object.entries(pageText?.components ?? {})) {
    const prefix = `components.${id}`;
    checkLength(`${prefix}.purpose`, comp.purpose, PAGE_TEXT_WORD_LIMITS.purpose);
    checkHumanOnly(`${prefix}.purpose`, comp.purpose, { isComponent: true });

    checkLength(`${prefix}.usage`, comp.usage, PAGE_TEXT_WORD_LIMITS.usage);
    checkHumanOnly(`${prefix}.usage`, comp.usage, { isComponent: true });

    checkLength(`${prefix}.onPhones`, comp.onPhones, PAGE_TEXT_WORD_LIMITS.onPhones);
    checkHumanOnly(`${prefix}.onPhones`, comp.onPhones, { isComponent: true });

    for (const kind of ["do", "dont"]) {
      (comp.doAndDont?.[kind] ?? []).forEach((item, idx) => {
        checkLength(`${prefix}.doAndDont.${kind}[${idx}]`, item, PAGE_TEXT_WORD_LIMITS.doAndDont);
        checkHumanOnly(`${prefix}.doAndDont.${kind}[${idx}]`, item, { isComponent: true });
      });
    }
    if (comp.anatomy?.note) {
      checkLength(`${prefix}.anatomy.note`, comp.anatomy.note, PAGE_TEXT_WORD_LIMITS.anatomy);
      checkHumanOnly(`${prefix}.anatomy.note`, comp.anatomy.note, { isComponent: true });
    }
    (comp.anatomy?.parts ?? []).forEach((part, idx) => {
      checkLength(`${prefix}.anatomy.parts[${idx}]`, part, PAGE_TEXT_WORD_LIMITS.anatomy);
      checkHumanOnly(`${prefix}.anatomy.parts[${idx}]`, part, { isComponent: true });
    });
    (comp.a11y?.notes ?? []).forEach((note, idx) => {
      checkLength(`${prefix}.a11y.notes[${idx}]`, note, PAGE_TEXT_WORD_LIMITS.a11yNote);
      checkHumanOnly(`${prefix}.a11y.notes[${idx}]`, note, { isComponent: true });
    });
    (comp.a11y?.keys ?? []).forEach(([, desc], idx) => {
      checkLength(`${prefix}.a11y.keys[${idx}]`, desc, PAGE_TEXT_WORD_LIMITS.a11yKey);
      checkHumanOnly(`${prefix}.a11y.keys[${idx}]`, desc, { isComponent: true });
    });
    (comp.usageNote?.paragraphs ?? []).forEach((para, idx) => {
      checkLength(`${prefix}.usageNote.paragraphs[${idx}]`, para, PAGE_TEXT_WORD_LIMITS.usage);
      checkHumanOnly(`${prefix}.usageNote.paragraphs[${idx}]`, para, { isComponent: true });
    });
  }

  for (const [id, page] of Object.entries(pageText?.pages ?? {})) {
    const prefix = `pages.${id}`;
    checkLength(`${prefix}.description`, page.description, PAGE_TEXT_WORD_LIMITS.pageDescription);
    checkHumanOnly(`${prefix}.description`, page.description, { isComponent: false });
    if (page.lead) {
      checkLength(`${prefix}.lead`, page.lead, PAGE_TEXT_WORD_LIMITS.pageLead);
      checkHumanOnly(`${prefix}.lead`, page.lead, { isComponent: false });
    }
    for (const section of page.sections ?? []) {
      (section.paragraphs ?? []).forEach((para, idx) => {
        checkLength(`${prefix}#${section.id}.paragraphs[${idx}]`, para, PAGE_TEXT_WORD_LIMITS.pageParagraph);
        checkHumanOnly(`${prefix}#${section.id}.paragraphs[${idx}]`, para, { isComponent: false });
      });
      (section.bullets ?? []).forEach((bullet, idx) => {
        checkLength(`${prefix}#${section.id}.bullets[${idx}]`, bullet, PAGE_TEXT_WORD_LIMITS.pageBullet);
        checkHumanOnly(`${prefix}#${section.id}.bullets[${idx}]`, bullet, { isComponent: false });
      });
    }
  }
}

/**
 * Scan all built HTML, Markdown twins, llms.txt, page-text.json, and the theme's own sources
 * for banned or stale content (content.current-only) and page-text writing limits (content.writing).
 * @param {string} [distDir]
 * @param {{ themeDir?: string, pageText?: unknown, inheritedByComponent?: Map<string, Map<string, number>> }} [options]
 */
export async function checkDocsLint(distDir = DEFAULT_DIST_DIR, options = {}) {
  const resolvedDist = path.resolve(distDir);
  const themeDirs = options.themeDir ? [path.resolve(options.themeDir)] : THEME_DIRS;
  const errors = [];
  // Listed apart so the report names the source; scripts/site-check.mjs fails while there is one.
  const inheritedD1Warnings = [];

  let distWalk;
  try {
    distWalk = await walkDirectory(resolvedDist);
  } catch (error) {
    errors.push({ file: resolvedDist, line: 1, rule: "missing-dist", message: error.message });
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
      line: 1,
      rule: "symlink-entry",
      message: `Symbolic link is not allowed in build output: ${relSymlink}`,
    });
  }

  let inheritedByComponent;
  if (options.inheritedByComponent) {
    inheritedByComponent = options.inheritedByComponent;
  } else {
    try {
      inheritedByComponent = await loadInheritedD1ComponentLines();
    } catch (error) {
      const errPath = error?.path ? displayPath(error.path) : displayPath(D1_COMPONENTS_DIR);
      errors.push({
        file: errPath,
        line: 1,
        rule: "missing-source",
        message: `Failed to load D1 component sources: ${error.message}`,
      });
      inheritedByComponent = new Map();
    }
  }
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
        errors.push({ file: rel, line: 1, rule: "read-error", message: `Failed to read HTML file ${rel}: ${error.message}` });
      }
    } else if (rel.endsWith(".md") || rel === "llms.txt") {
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
        errors.push({ file: rel, line: 1, rule: "read-error", message: `Failed to read Markdown file ${rel}: ${error.message}` });
      }
    }
  }

  if (htmlScanned === 0) {
    errors.push({
      file: resolvedDist,
      line: 1,
      rule: "empty-dist",
      message: `No HTML files found in build output directory: ${resolvedDist}`,
    });
  }
  if (markdownScanned === 0) {
    errors.push({
      file: resolvedDist,
      line: 1,
      rule: "empty-dist",
      message: `No Markdown or llms agent files found in build output directory: ${resolvedDist}`,
    });
  }

  let themeFilesScanned = 0;
  for (const resolvedThemeDir of themeDirs) {
    let themeWalk = null;
    try {
      themeWalk = await walkDirectory(resolvedThemeDir);
    } catch (error) {
      errors.push({
        file: resolvedThemeDir,
        line: 1,
        rule: "missing-theme-dir",
        message: `VitePress theme directory could not be read: ${error.message}`,
      });
    }

    if (themeWalk) {
      for (const relSymlink of themeWalk.symlinks) {
        errors.push({
          file: toPosix(path.relative(repoRoot, path.join(resolvedThemeDir, relSymlink))),
          line: 1,
          rule: "symlink-entry",
          message: `Symbolic link is not allowed in VitePress theme directory: ${relSymlink}`,
        });
      }
      const styleSources = themeWalk.files.filter((rel) => rel.endsWith(".css") || rel.endsWith(".vue"));
      if (styleSources.length === 0) {
        errors.push({
          file: resolvedThemeDir,
          line: 1,
          rule: "empty-theme-dir",
          message: `No .css or .vue files found in VitePress theme directory: ${resolvedThemeDir}`,
        });
      }
      for (const rel of styleSources) {
        themeFilesScanned += 1;
        const full = path.join(resolvedThemeDir, rel);
        const displayFile = toPosix(path.relative(repoRoot, full));
        let text;
        try {
          text = await fs.readFile(full, "utf8");
        } catch (error) {
          errors.push({
            file: displayFile,
            line: 1,
            rule: "read-error",
            message: `Failed to read VitePress theme file ${displayFile}: ${error.message}`,
          });
          continue;
        }
        if (rel.endsWith(".css")) {
          lintCssBlockForColourLiterals(text, displayFile, errors, 1);
        } else if (rel.endsWith(".vue")) {
          for (const block of extractVueStyleBlocks(text)) {
            lintCssBlockForColourLiterals(block.css, displayFile, errors, block.baseLine);
          }
        }
      }
    }
  }

  try {
    const pageText = options.pageText ?? await loadPageText();
    lintPageTextWriting(pageText, errors);
  } catch (error) {
    errors.push({
      file: PAGE_TEXT_PATH,
      line: 1,
      rule: "read-error",
      message: `Failed to load ${PAGE_TEXT_PATH} for content.writing lint: ${error.message}`,
    });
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
    errors.push({ file: resolvedDist, line: 1, rule: "missing-dist", message: error.message });
    return { ok: false, check: "anchors", errors, stats: { pagesParsed: 0, linksChecked: 0 } };
  }

  for (const relSymlink of distWalk.symlinks) {
    errors.push({
      file: relSymlink,
      line: 1,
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
      line: 1,
      rule: "empty-dist",
      message: `No HTML files found in build output directory: ${resolvedDist}`,
    });
    return { ok: false, check: "anchors", errors, stats: { pagesParsed: 0, linksChecked: 0 } };
  }

  /** @type {Map<string, Set<string>>} */
  const idsByPage = new Map();
  /** @type {Map<string, Array<{ href: string, line: number }>>} */
  const linksByPage = new Map();

  for (const relHtml of htmlFiles) {
    let html;
    try {
      html = await fs.readFile(path.join(resolvedDist, relHtml), "utf8");
    } catch (error) {
      errors.push({
        file: relHtml,
        line: 1,
        rule: "read-error",
        message: `Failed to read HTML file ${relHtml}: ${error.message}`,
      });
      continue;
    }
    const doc = parse(html, { sourceCodeLocationInfo: true });
    const ids = new Set();
    const hrefs = [];

    walkActiveMarkup(doc, (node) => {
      const id = attribute(node, "id");
      if (id) ids.add(id);
      if (node.tagName === "a" || node.tagName === "area") {
        const href = attribute(node, "href");
        if (href !== undefined) {
          hrefs.push({ href, line: attrLine(node, "href", 1) });
        }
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

    for (const { href: rawHref, line } of hrefs) {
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
          line,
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
          line,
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
          line,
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
          line,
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
            line,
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
