/* Single typed source reader and deterministic renderer for Theme 5.0 page text
   (D2-07, #373). Reads packages/ui/src/metadata/page-text.json (all 153 components
   and all doc/index/gallery/app-theme pages) for both D1 metadata exports
   (scripts/lib/ui-metadata.mjs -> components.json, pages.json, contracts, twins, llms)
   and the VitePress site (site/lib/routes.mjs, site/pages/[route].paths.mjs,
   site/lib/agent-files.mjs). */

import { z } from "zod";
import { anchorFor } from "./anchors.mjs";
import { contrastHex } from "./contrast.mjs";
import { readJson, readText } from "./fs.mjs";
import { NO_BUILD_SNIPPET, SHORT_START, UI_VERSION, VUE_VERSION } from "./ui-rules.mjs";
import navigation from "../../packages/ui/src/metadata/navigation.json" with { type: "json" };

/** The first page of each part of the site, on the home page. Its text there is one bullet each, in this order. */
export const HOME_STARTS = Object.freeze([
  { id: "install", label: "Getting started" },
  { id: "colour", label: "Foundations" },
  { id: "components", label: "Components" },
  { id: "forms", label: "Patterns" },
  { id: "app-themes", label: "App themes" },
  { id: "playground", label: "Playground" },
]);

export const PAGE_TEXT_PATH = "packages/ui/src/metadata/page-text.json";
const CHANGELOG_PATH = "CHANGELOG.md";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)(?:-[0-9A-Za-z.-]+)?$/;
const RELEASE_HEADING_RE = /^## \[([^\]]+)\](?:\s+-\s+(\d{4})-(\d{2})-(\d{2}))?\s*$/;
const REF_LINK_RE = /^\[[^\]]+\]:\s+\S+/;

const FORBIDDEN_PATTERNS = [
  { label: "4.0.0 version", re: /\bv?4\.0\.0\b/i },
  { label: "4.x migration wording", re: /moving from 4|\b4\.x\b/i },
  { label: "internal decision id", re: /\bD-\d{3}\b/ },
  { label: "internal mockup version", re: /\bv1\.\d+\b/i },
  { label: "internal work-item label", re: /\bC\d-\d{2}\b/ },
  { label: "[NEW] marker", re: /\[NEW\]/i },
  { label: "Without Vue", re: /\bWithout\s+Vue\b/i },
  { label: "Figma", re: /\bFigma\b/i },
  { label: "ISO timestamp literal", re: /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/ },
];

export const componentPageTextFieldsSchema = (zod = z) => {
  const text = zod.string().min(1);
  return {
    purpose: text,
    usage: text,
    onPhones: text,
    doAndDont: zod.object({
      do: zod.array(text),
      dont: zod.array(text),
    }).strict(),
    // Numbered parts, or one note instead of them. Parts may mark **words** and `code`.
    anatomy: zod.object({
      parts: zod.array(text),
      note: text.nullable(),
    }).strict(),
    // v1.38's small heading above the main example, for the components that have one.
    exampleTitle: text.optional(),
    examplesTitle: text,
    states: zod.array(text).min(1),
    related: zod.array(zod.string().regex(/^[a-z0-9-]+$/)),
    change: text.nullable(),
    a11y: zod.object({
      keys: zod.array(zod.tuple([text, text])),
      notes: zod.array(text),
    }).strict(),
    // For the few components that need it: a titled note after the import, and a second table under API.
    usageNote: zod.object({ title: text, paragraphs: zod.array(text).min(1) }).strict().optional(),
    // CSS variables a parent may set. Only the contract and the Markdown show it; the page does not (A344).
    stylingHooks: text.optional(),
    apiContract: zod.object({ title: text, rows: zod.array(zod.tuple([text, text])).min(1) }).strict().optional(),
  };
};

export const componentPageTextSchema = (zod = z) =>
  zod.object({
    id: zod.string().regex(/^j3[a-z0-9]+$/),
    name: zod.string().regex(/^J3[A-Za-z0-9]+$/),
    group: zod.string().min(1),
    ...componentPageTextFieldsSchema(zod),
  }).strict();

export const docPageSectionSchema = (zod = z) =>
  zod.object({
    id: zod.string().regex(/^[a-z0-9-]+$/),
    title: zod.string().min(1),
    paragraphs: zod.array(zod.string().min(1)),
    bullets: zod.array(zod.string().min(1)),
    // Tables shown under the text. Every row has one cell per column.
    tables: zod.array(zod.object({
      label: zod.string().min(1),
      columns: zod.array(zod.string().min(1)).min(2),
      rows: zod.array(zod.array(zod.string().min(1))).min(1),
    }).strict()).min(1).optional(),
    // A code sample the page shows. The Markdown twin prints it after the tables.
    code: zod.object({
      lang: zod.string().regex(/^[a-z]+$/),
      label: zod.string().min(1),
      text: zod.string().min(1),
    }).strict().optional(),
  }).strict();

export const docPageTextSchema = (zod = z) =>
  zod.object({
    id: zod.string().regex(/^[a-z0-9-]+$/),
    title: zod.string().min(1),
    // What search engines and lists of pages show.
    description: zod.string().min(1),
    // The sentence under the page's title, where it is not the description.
    lead: zod.string().min(1).optional(),
    sections: zod.array(docPageSectionSchema(zod)).min(1),
    related: zod.array(zod.string().regex(/^[a-z0-9-]+$/)),
  }).strict();

export const pageTextSchema = (zod = z) =>
  zod.object({
    schemaVersion: zod.literal(1),
    components: zod.record(zod.string().regex(/^j3[a-z0-9]+$/), componentPageTextSchema(zod)),
    pages: zod.record(zod.string().regex(/^[a-z0-9-]+$/), docPageTextSchema(zod)),
  }).strict();

function assertCleanStrings(value, where) {
  if (typeof value === "string") {
    for (const { label, re } of FORBIDDEN_PATTERNS) {
      if (re.test(value)) {
        throw new Error(`page-text.json ${where} contains forbidden ${label}: ${JSON.stringify(value.slice(0, 80))}`);
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertCleanStrings(item, `${where}[${idx}]`));
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertCleanStrings(v, `${where}.${k}`);
    }
  }
}

export function validatePageText(raw) {
  const parsed = pageTextSchema(z).parse(raw);
  const compIds = Object.keys(parsed.components);
  const pageIds = Object.keys(parsed.pages);

  const sortedCompIds = [...compIds].sort();
  if (compIds.some((id, i) => id !== sortedCompIds[i])) {
    throw new Error("page-text.json components keys must be sorted alphabetically");
  }
  const sortedPageIds = [...pageIds].sort();
  if (pageIds.some((id, i) => id !== sortedPageIds[i])) {
    throw new Error("page-text.json pages keys must be sorted alphabetically");
  }

  const allIds = new Set([...compIds, ...pageIds]);
  for (const [key, comp] of Object.entries(parsed.components)) {
    if (comp.id !== key) throw new Error(`page-text.json component key ${key} mismatches id ${comp.id}`);
    if (comp.name.toLowerCase() !== key) {
      throw new Error(`page-text.json component ${key} mismatches name ${comp.name}`);
    }
    if ((comp.anatomy.parts.length > 0) === (comp.anatomy.note !== null)) {
      throw new Error(`page-text.json component ${key} needs either anatomy parts or an anatomy note`);
    }
    for (const rel of comp.related) {
      if (!allIds.has(rel)) {
        throw new Error(`page-text.json component ${key} references unknown related id ${rel}`);
      }
    }
  }
  for (const [key, page] of Object.entries(parsed.pages)) {
    if (page.id !== key) throw new Error(`page-text.json page key ${key} mismatches id ${page.id}`);
    if (page.lead === page.description) throw new Error(`page-text.json page ${key} repeats its description as its lead`);
    for (const { id, tables = [] } of page.sections) {
      for (const { label, columns, rows } of tables) {
        if (rows.some((row) => row.length !== columns.length)) {
          throw new Error(`page-text.json page ${key}#${id} table ${label} has a row without one cell per column`);
        }
      }
    }
    for (const rel of page.related) {
      if (!allIds.has(rel)) {
        throw new Error(`page-text.json page ${key} references unknown related id ${rel}`);
      }
    }
  }

  assertCleanStrings(parsed, "root");
  return parsed;
}

/* A table cell, or a colour in a code sample, may name a value that lives elsewhere, so the text never repeats it:
   {color.v5.syntax-tag} is the token's colour, {color.v5.syntax-tag:ratio} its contrast on black, and {ports/warp}
   the files that port ships. */
const VALUE_CELL = /^\{([^{}]+)\}$/;
const CODE_COLOUR = /\{(color\.[a-z0-9.-]+)\}/g;
const INLINE_TOKENS = /\{(uiVersion|vueVersion|noBuildSnippet)\}/g;

async function fillValueCells(pageText) {
  const { defaultProfile, profiles } = await readJson("exports/tokens.resolved.json");
  const { tokens } = profiles[defaultProfile];
  const tokenValue = (name) => {
    const [path, measure] = name.split(":");
    if (!Object.hasOwn(tokens, path) || ![undefined, "ratio"].includes(measure)) {
      throw new Error(`page-text.json names the unknown value {${name}}`);
    }
    const { css } = tokens[path];
    return measure ? `${contrastHex(css, "#000000").toFixed(2)}:1` : css;
  };
  const inlineValues = {
    uiVersion: UI_VERSION,
    vueVersion: VUE_VERSION,
    noBuildSnippet: NO_BUILD_SNIPPET,
  };
  const fillInline = (text) => text.replace(INLINE_TOKENS, (_, key) => inlineValues[key]);
  const valueOf = async (name) => {
    if (!name.startsWith("ports/")) return tokenValue(name);
    const { files } = await readJson(`${name}/port.json`);
    return files.map(({ path }) => `\`${name}/${path}\``).join(", ");
  };
  for (const { sections } of Object.values(pageText.pages)) {
    for (const section of sections) {
      section.paragraphs = section.paragraphs.flatMap((p) => (p === "{shortStart}" ? SHORT_START.split("\n") : [fillInline(p)]));
      section.bullets = section.bullets.map(fillInline);
      if (section.code) {
        section.code.text = fillInline(section.code.text).replace(CODE_COLOUR, (_, name) => tokenValue(name));
      }
      for (const { rows } of section.tables ?? []) {
        for (const row of rows) {
          for (const [index, cell] of row.entries()) {
            const name = VALUE_CELL.exec(cell)?.[1];
            if (name && !Object.hasOwn(inlineValues, name)) row[index] = await valueOf(name);
            else row[index] = fillInline(cell);
          }
        }
      }
    }
  }
  return pageText;
}

function isAfterFiveZero(version) {
  const match = SEMVER_RE.exec(version);
  if (!match) return false;
  const [, major, minor, patch] = match.map(Number);
  return major > 5 || (major === 5 && (minor > 0 || patch > 0));
}

function formatReleaseDate(year, month, day) {
  const monthName = MONTHS[Number(month) - 1];
  if (!monthName) return null;
  return `${monthName} ${Number(day)}, ${year}`;
}

function sanitizeChangelogProse(text) {
  const withoutLinks = text.replace(/(`[^`]*`)|\[(`[^`]+`|[^\]]+)\]\([^)]+\)/g, (_, code, label) =>
    code ?? label,
  );
  return withoutLinks
    .split(/(`[^`]*`)/g)
    .map((part, idx) =>
      idx % 2 === 1
        ? part
        : part
            .replace(/\s*\((?:D-\d{3}(?:\s*,\s*D-\d{3})*)\)/g, "")
            .replace(/(?<=\([^)]*),\s*D-\d{3}\b/g, "")
            .replace(/(?<=\()D-\d{3},\s*/g, ""),
    )
    .join("")
    .replace(/\*\*([^*]+)\*\*/g, (_, inner) => `**${inner.replaceAll("`", "")}**`)
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Parse every release strictly after 5.0.0 from CHANGELOG.md into doc-page sections
 * (newest first) for `/changelog/` and `exports/ui/pages.json`.
 */
export function parseChangelogReleases(markdown) {
  const lines = String(markdown ?? "").replaceAll("\r\n", "\n").split("\n");
  const releases = [];
  let current = null;

  for (const line of lines) {
    const heading = RELEASE_HEADING_RE.exec(line);
    if (heading) {
      if (current) releases.push(current);
      const [, version, year, month, day] = heading;
      current = {
        version,
        date: year ? formatReleaseDate(year, month, day) : null,
        lines: [],
      };
      continue;
    }
    if (current) current.lines.push(line);
  }
  if (current) releases.push(current);

  const sections = [];
  const seenIds = new Set();
  for (const release of releases) {
    if (!isAfterFiveZero(release.version)) continue;

    const paragraphs = [];
    const bullets = [];
    const rows = [];
    let kind = null;
    let openBlock = null;

    const flush = () => {
      if (!openBlock) return;
      const cleaned = sanitizeChangelogProse(openBlock.text);
      if (cleaned) {
        if (openBlock.type === "paragraph") {
          paragraphs.push(cleaned);
        } else if (openBlock.kind) {
          rows.push([openBlock.kind, cleaned]);
        } else {
          bullets.push(cleaned);
        }
      }
      openBlock = null;
    };

    for (const rawLine of release.lines) {
      const trimmed = rawLine.trim();
      if (!trimmed || REF_LINK_RE.test(trimmed)) {
        flush();
        continue;
      }
      const subheading = /^###\s+(.+?)\s*$/.exec(trimmed);
      if (subheading) {
        flush();
        kind = sanitizeChangelogProse(subheading[1]);
        continue;
      }
      const topBullet = /^[-*]\s+(.+)$/.exec(rawLine);
      if (topBullet) {
        flush();
        openBlock = { type: "bullet", kind, text: topBullet[1].trim() };
        continue;
      }
      const nestedBullet = /^\s+[-*]\s+(.+)$/.exec(rawLine);
      if (nestedBullet && openBlock?.type === "bullet") {
        const sep = /[:.!?]$/.test(openBlock.text) ? " " : "; ";
        openBlock.text += `${sep}${nestedBullet[1].trim()}`;
        continue;
      }
      if (openBlock) {
        openBlock.text += ` ${trimmed}`;
      } else {
        openBlock = { type: "paragraph", kind: null, text: trimmed };
      }
    }
    flush();

    if (!paragraphs.length && !bullets.length && !rows.length) continue;

    const id = anchorFor.siteSection(`v${release.version}`);
    if (seenIds.has(id)) {
      throw new Error(`CHANGELOG.md repeats release section ${id}`);
    }
    seenIds.add(id);

    sections.push({
      id,
      title: release.date ? `${release.version} · ${release.date}` : release.version,
      paragraphs,
      bullets,
      ...(rows.length
        ? {
            tables: [
              {
                label: `Version ${release.version}`,
                columns: ["Type", `Version ${release.version}`],
                rows,
              },
            ],
          }
        : {}),
    });
  }

  return sections;
}

export async function loadPageText(file = PAGE_TEXT_PATH) {
  // {n} stands for the number of components that ship, {n-2} for the rest of them after two that a sentence names,
  // {pages} for every page of the site, and {version} for the package version.
  const [source, uiPkg, changelog] = await Promise.all([
    readJson(file),
    readJson("packages/ui/package.json"),
    readText(CHANGELOG_PATH),
  ]);
  const counts = {
    "{n}": navigation.length,
    "{n-2}": navigation.length - 2,
    "{pages}": Object.keys(source.components).length + Object.keys(source.pages).length,
    "{version}": uiPkg.version,
  };
  let text = JSON.stringify(source);
  for (const [mark, count] of Object.entries(counts)) text = text.replaceAll(mark, String(count));
  const loaded = await fillValueCells(JSON.parse(text));
  if (loaded.pages?.changelog) {
    const existingIds = new Set(loaded.pages.changelog.sections.map(({ id }) => id));
    const releases = parseChangelogReleases(changelog).filter(({ id }) => !existingIds.has(id));
    if (releases.length) {
      loaded.pages.changelog.sections = [...releases, ...loaded.pages.changelog.sections];
    }
  }
  return validatePageText(loaded);
}

export function getComponentPageText(pageText, id) {
  const key = String(id ?? "").toLowerCase();
  if (!Object.hasOwn(pageText.components, key)) {
    throw new Error(`Missing page-text.json entry for component ${id}`);
  }
  const { purpose, usage, onPhones, doAndDont, anatomy, exampleTitle, examplesTitle, states, related, change, a11y, usageNote, stylingHooks, apiContract } = pageText.components[key];
  return {
    purpose, usage, onPhones, doAndDont, anatomy, examplesTitle, states, related, change, a11y,
    ...(exampleTitle && { exampleTitle }),
    ...(usageNote && { usageNote }),
    ...(stylingHooks && { stylingHooks }),
    ...(apiContract && { apiContract }),
  };
}

export const A11Y_FALLBACK_NOTE = "Interactive children keep their keyboard controls and focus indicators.";

/**
 * Format component meta description per A148: exact approved purpose line +
 * " <Name> for Vue 3.5 in @j3w1/ui." when the combined text stays under 155 characters.
 */
export function formatComponentMetaDescription(purpose, name) {
  const base = String(purpose ?? "").trim();
  const suffix = `${name} for Vue 3.5 in @j3w1/ui.`;
  if (!base) return suffix;
  const combined = `${base} ${suffix}`;
  return combined.length < 155 ? combined : base;
}

export function getDocPageText(pageText, id) {
  const key = String(id ?? "");
  if (!Object.hasOwn(pageText.pages, key)) {
    throw new Error(`Missing page-text.json entry for page ${id}`);
  }
  return pageText.pages[key];
}

/** The sentence a page shows under its title. */
export const docPageLead = (doc) => doc.lead ?? doc.description;

export function routePathForId(id) {
  if (id === "home") return "/";
  if (id.startsWith("j3")) return `/components/${id}/`;
  if (id.startsWith("app-") && id !== "app-themes") return `/app-themes/${id.slice(4)}/`;
  return `/${id}/`;
}

export function labelForId(pageText, id) {
  if (Object.hasOwn(pageText.components, id)) return pageText.components[id].name;
  if (Object.hasOwn(pageText.pages, id)) return pageText.pages[id].title;
  return id;
}

/** The component a gallery section shows, or null for a section of the combined scene. */
export function componentForGallerySection(pageText, sectionId) {
  return Object.values(pageText.components).find(({ id }) => anchorFor.gallerySample(id) === sectionId) ?? null;
}

function formatRelatedItem(id, { pageText, shippedIds, siteUrl }) {
  const label = labelForId(pageText, id);
  const isDocPage = Object.hasOwn(pageText.pages, id);
  const isShippedComponent = shippedIds ? shippedIds.has(id) : false;
  if (isDocPage || isShippedComponent) {
    const relPath = routePathForId(id);
    const href = siteUrl ? `${siteUrl.replace(/\/$/, "")}${relPath}` : relPath;
    return `- [${label}](${href})`;
  }
  return `- ${label}`;
}

/**
 * Deterministic Markdown sections for a component twin (exports/ui/components/<id>.md).
 * Returns { usageLines, statesLines, relatedLines, changeLines } so scripts/lib/ui-metadata.mjs
 * inserts them cleanly without duplicating formatting logic.
 */
export function renderComponentTwinText(item, { pageText, shippedIds, siteUrl } = {}) {
  const usageLines = ["## Usage", "", item.usage, ""];
  if (item.usageNote) {
    usageLines.push(`### ${item.usageNote.title}`, "", ...item.usageNote.paragraphs.flatMap((paragraph) => [paragraph, ""]));
  }
  if (item.stylingHooks) usageLines.push("### Styling hooks", "", item.stylingHooks, "");
  if (item.doAndDont.do.length || item.doAndDont.dont.length) {
    usageLines.push("### Do and don't", "");
    for (const entry of item.doAndDont.do) usageLines.push(`- Do: ${entry}`);
    for (const entry of item.doAndDont.dont) usageLines.push(`- Don't: ${entry}`);
    usageLines.push("");
  }
  usageLines.push("### On phones", "", item.onPhones, "");
  usageLines.push("### Anatomy", "");
  if (item.anatomy.note) usageLines.push(item.anatomy.note, "");
  else usageLines.push(...item.anatomy.parts.map((part, i) => `${i + 1}. ${part}`), "");

  const statesLines = [
    "## States",
    "",
    ...item.states.map((state) => `- ${state}`),
    "",
  ];

  const relatedLines = item.related.length
    ? [
        "## Related",
        "",
        ...item.related.map((relId) =>
          pageText ? formatRelatedItem(relId, { pageText, shippedIds, siteUrl }) : `- ${relId}`,
        ),
        "",
      ]
    : [];

  const changeLines = item.change
    ? ["## Change note", "", item.change, ""]
    : [];

  const a11yKeys = Array.isArray(item.a11y?.keys) ? item.a11y.keys : [];
  const a11yNotes = Array.isArray(item.a11y?.notes) ? item.a11y.notes : [];
  const a11yLines = ["## Accessibility", ""];
  if (a11yKeys.length) {
    for (const [key, desc] of a11yKeys) a11yLines.push(`- \`${key}\` — ${desc}`);
    a11yLines.push("");
  } else if (!a11yNotes.length) {
    a11yLines.push(A11Y_FALLBACK_NOTE, "");
  }
  for (const note of a11yNotes) a11yLines.push(note, "");

  return { usageLines, statesLines, a11yLines, relatedLines, changeLines };
}

function escapeVitePressProse(text) {
  // Preserve inline backtick code spans; escape raw HTML-like tags and Vue mustache
  // delimiters outside code spans so VitePress never treats prose as Vue elements.
  return String(text)
    .split(/(`[^`]*`)/g)
    .map((part, idx) =>
      idx % 2 === 1
        ? part
        : part
            .replace(/<([/?!]?[A-Za-z][^>]*)>/g, "&lt;$1&gt;")
            .replace(/\{\{/g, "&#123;&#123;")
            .replace(/\}\}/g, "&#125;&#125;"),
    )
    .join("");
}

const tableRow = (cells) => `| ${cells.map((cell) => escapeVitePressProse(cell).replaceAll("|", "\\|")).join(" | ")} |`;

/**
 * Deterministic Markdown renderer for any VitePress route (doc, index, app-theme, or component)
 * reading exclusively from page-text.json (zero duplicated text in site/).
 */
export function renderRouteMarkdown(route, { pageText, portEntries = [], galleryEntries = [], shippedIds = null } = {}) {
  if (!pageText) {
    throw new Error("renderRouteMarkdown requires pageText from loadPageText()");
  }

  if (route.kind === "component") {
    const comp = getComponentPageText(pageText, route.id);
    const { usageLines, statesLines, a11yLines, relatedLines, changeLines } = renderComponentTwinText(comp, {
      pageText,
      shippedIds,
    });
    const lines = [
      `# ${route.title}`,
      "",
      escapeVitePressProse(comp.purpose),
      "",
      "## Example {#example}",
      "",
      `Import \`${route.title}\` from \`${route.importPath || "@j3w1/ui"}\`.`,
      "",
      "## Usage {#usage}",
      "",
      ...usageLines.slice(2).map(escapeVitePressProse),
      "## Examples {#examples}",
      "",
      `Use \`${route.title}\` with the props documented in the API reference below.`,
      "",
      "## States {#states}",
      "",
      ...statesLines.slice(2).map(escapeVitePressProse),
      "## Accessibility {#accessibility}",
      "",
      ...a11yLines.slice(2).map(escapeVitePressProse),
      "## API {#api}",
      "",
      `See \`exports/ui/contracts/${route.id}.json\` for the typed prop, slot, event, and method contract.`,
      "",
      "## Related {#related}",
      "",
      ...(relatedLines.length ? relatedLines.slice(2) : ["- [Components](/components/)", ""]),
      ...changeLines.map(escapeVitePressProse),
    ];
    return `${lines.join("\n").trimEnd()}\n`;
  }

  const doc = getDocPageText(pageText, route.id);
  const sectionById = Object.fromEntries(doc.sections.map((s) => [s.id, s]));
  const lines = [
    `# ${doc.title}`,
    "",
    escapeVitePressProse(docPageLead(doc)),
    "",
  ];

  for (const entry of route.sections) {
    lines.push(`## ${entry.title} {#${entry.id}}`, "");
    const content = Object.hasOwn(sectionById, entry.id) ? sectionById[entry.id] : null;
    const startsHere = route.id === "home" && entry.id === "start-here";
    if (content) {
      for (const p of content.paragraphs) {
        lines.push(escapeVitePressProse(p), "");
      }
      if (content.bullets.length && !startsHere) {
        for (const b of content.bullets) lines.push(`- ${escapeVitePressProse(b)}`);
        lines.push("");
      }
      for (const { columns, rows } of content.tables ?? []) {
        lines.push(tableRow(columns), tableRow(columns.map(() => "---")), ...rows.map(tableRow), "");
      }
      if (content.code) lines.push(`\`\`\`${content.code.lang}`, content.code.text, "```", "");
    }
    if (startsHere) {
      HOME_STARTS.forEach(({ id, label }, index) => lines.push(`- [${label}](${routePathForId(id)}) · ${escapeVitePressProse(content.bullets[index])}`));
      lines.push("");
    } else if (route.id === "introduction" && entry.id === "principles") {
      for (const { id, title } of getDocPageText(pageText, "principles").sections) {
        lines.push(`- [${title}](/principles/#${id})`);
      }
      lines.push("");
    } else if (route.id === "app-themes" && entry.id === "all-apps") {
      for (const portRoute of portEntries) {
        lines.push(`- [${portRoute.title}](${portRoute.path})`);
      }
      lines.push("");
    } else if (route.id === "components" && navigation.some(({ group }) => group.startsWith(`${entry.title} > `))) {
      for (const { id, group, route: path } of navigation) {
        if (!group.startsWith(`${entry.title} > `)) continue;
        const { name, purpose } = pageText.components[id];
        lines.push(`- [${name}](${path}) · ${escapeVitePressProse(purpose)}`);
      }
      lines.push("");
    } else if (route.id === "components" && entry.id === "live-specimens") {
      for (const gallery of galleryEntries) lines.push(`- [${gallery.title}](${gallery.path})`);
      lines.push("");
    } else if (route.id === "components" && entry.id === "theme-tokens") {
      lines.push("The names and values are in the [Token reference](/tokens/).", "");
    } else if (route.kind === "gallery") {
      const component = componentForGallerySection(pageText, entry.id);
      if (component) lines.push(`[Open the ${component.name} page](${routePathForId(component.id)})`, "");
    }
  }

  if (doc.related.length) {
    lines.push("## Related", "");
    for (const relId of doc.related) {
      lines.push(formatRelatedItem(relId, { pageText, shippedIds }));
    }
    lines.push("");
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

/**
 * Build deterministic exports/ui/pages.json covering all 153 components' page text
 * and all doc/index/gallery/app-theme pages (no timestamps, sorted keys).
 * Only currently shipped components (present in shippedIds) advertise live docsUrl
 * and markdownUrl; unshipped components record shipped: false with null URLs so
 * pages.json never advertises 404 routes.
 */
export function buildPagesExport({ pageText, pkg, manifest, shippedIds = new Set() }) {
  const siteUrl = String(manifest.site.url);
  const shippedSet = shippedIds instanceof Set ? shippedIds : new Set(shippedIds);
  const components = Object.values(pageText.components).map((comp) => {
    const shipped = shippedSet.has(comp.id);
    const routePath = routePathForId(comp.id);
    const docsUrl = shipped ? new URL(routePath.slice(1), siteUrl).href : null;
    return {
      ...comp,
      shipped,
      docsUrl,
      markdownUrl: docsUrl ? `${docsUrl.slice(0, -1)}.md` : null,
    };
  });
  const pages = Object.values(pageText.pages).map((page) => {
    const routePath = routePathForId(page.id);
    const docsUrl = routePath === "/" ? siteUrl : new URL(routePath.slice(1), siteUrl).href;
    const markdownUrl = routePath === "/" ? `${siteUrl}index.md` : `${docsUrl.slice(0, -1)}.md`;
    return {
      ...page,
      path: routePath,
      docsUrl,
      markdownUrl,
    };
  });

  return {
    schemaVersion: 1,
    package: { name: pkg.name, version: pkg.version },
    version: pkg.version,
    counts: {
      components: components.length,
      shippedComponents: components.filter((c) => c.shipped).length,
      pages: pages.length,
      total: components.length + pages.length,
    },
    components,
    pages,
  };
}
