/**
 * The kit's own Markdown reader for J3Prose (ported from v1.38 prose-i6.js). It turns Markdown into a plain tree that
 * J3Prose renders as Vue nodes, so the input never reaches innerHTML: text becomes text nodes and the only attributes
 * are an href this module has checked and fixed values of its own.
 *
 * The subset is fixed: headings, paragraphs, emphasis, inline code, links, lists, task lists, fenced code with a
 * language label, blockquotes, Obsidian-style callouts ("> [!info] Title"), tables and rules. Raw HTML is not part of
 * it, so it stays text. There is no third-party parser.
 *
 * - Links go through the shared URL rule (primitives/url.ts): http(s), mailto, #anchor, ?query and relative paths, in
 *   any case. A refused destination renders its label as plain text. External links are marked so J3Prose opens them
 *   in a new tab with rel noopener noreferrer.
 * - A destination may hold balanced parentheses, nested up to 3 deep, so [x](https://w.org/wiki/Code_128_(barcode))
 *   links the whole URL. A destination with unbalanced or deeper parentheses is not a link: its text stays as written.
 * - Control characters follow the URL rule: a C0 control inside a destination refuses the link and one at its edge is
 *   trimmed. Before parsing, each C0 control other than tab and newline (and DEL) becomes a marker (U+0001, itself a
 *   control, so the input cannot forge one and NUL stays free for placeholders). Markers at a line's edge or next to
 *   whitespace are dropped, so block structure reads as if they were absent; destinations keep theirs for the URL rule
 *   to judge; every marker left is removed from the rendered text and code.
 * - Code spans and finished links are set aside first and stand in the text as NUL-delimited placeholders, which the
 *   input cannot contain; emphasis then runs on the remaining text only.
 * - It never throws: quote nesting is capped at 8, every scan is linear in the input, and any unexpected failure falls
 *   back to plain-text paragraphs.
 */
import { linkAttrs } from "./url";

export type J3MarkdownInline =
  | { type: "text"; text: string }
  | { type: "strong" | "em"; children: J3MarkdownInline[] }
  | { type: "code"; text: string; path: boolean }
  | { type: "link"; href: string; external: boolean; children: J3MarkdownInline[] };

export type J3MarkdownCallout = "note" | "tip" | "success" | "warning" | "error";

export interface J3MarkdownItem {
  /** null for a plain item; true or false for a task item, checked or open. */
  checked: boolean | null;
  children: J3MarkdownInline[];
}

export type J3MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; children: J3MarkdownInline[] }
  | { type: "paragraph"; children: J3MarkdownInline[] }
  | { type: "rule" }
  | { type: "code"; lang: string; text: string }
  | { type: "quote"; children: J3MarkdownBlock[] }
  | { type: "callout"; kind: J3MarkdownCallout; title: J3MarkdownInline[]; children: J3MarkdownBlock[] }
  | { type: "table"; head: J3MarkdownInline[][]; rows: J3MarkdownInline[][][] }
  | { type: "list"; ordered: boolean; items: J3MarkdownItem[] };

/** Quotes and callouts nest at most this deep; deeper ">" lines read as paragraphs. */
export const MARKDOWN_MAX_DEPTH = 8;
/** A destination may nest balanced parentheses this deep. */
export const MARKDOWN_MAX_PARENS = 3;

// C0 controls except tab and newline, plus DEL. "\r" is normalised to "\n" before this runs.
const CONTROLS = /[\u0000-\u0008\u000b-\u001f\u007f]/g;
const MARK = "\u0001";
const MARKS = /\u0001/g;
const WHITESPACE = /\s/;

/** Every C0 control becomes a marker; a run of markers at a line edge or next to whitespace is dropped. */
function marked(text: string): string {
  return text.replace(CONTROLS, MARK).replace(/\u0001+/g, (run: string, at: number, all: string) => {
    const before = all[at - 1];
    const after = all[at + run.length];
    return before == null || after == null || WHITESPACE.test(before) || WHITESPACE.test(after) ? "" : run;
  });
}

type Held =
  | { type: "code"; text: string; path: boolean }
  | { type: "plain" | "strong" | "em"; source: string }
  | { type: "link"; href: string; external: boolean; source: string };

/** The index of the ")" that closes a destination starting at start, or -1 when it is not a destination. */
function destinationEnd(text: string, start: number): number {
  let depth = 0;
  for (let at = start; at < text.length; at += 1) {
    const char = text[at]!;
    if (char === "(") {
      if (++depth > MARKDOWN_MAX_PARENS) return -1;
    } else if (char === ")") {
      if (depth === 0) return at;
      depth -= 1;
    } else if (WHITESPACE.test(char)) return -1;
  }
  return -1;
}

/**
 * Replaces each [label](destination), left to right, as the pattern \[([^\]]*)\]\((destination)\) would, in linear
 * time: a label ends at the first "]" after its "[", and a destination is scanned once whichever "[" reaches it.
 */
function replaceLinks(text: string, link: (label: string, destination: string) => string): string {
  const nextClose = new Int32Array(text.length + 1).fill(-1);
  for (let at = text.length - 1; at >= 0; at -= 1) nextClose[at] = text[at] === "]" ? at : nextClose[at + 1]!;
  const ends = new Map<number, number>();
  let out = "";
  let last = 0;
  for (let open = text.indexOf("["); open !== -1;) {
    const close = nextClose[open + 1]!;
    if (close === -1) break;
    if (text[close + 1] === "(") {
      const start = close + 2;
      let end = ends.get(start);
      if (end === undefined) ends.set(start, (end = destinationEnd(text, start)));
      if (end !== -1) {
        out += text.slice(last, open) + link(text.slice(open + 1, close), text.slice(start, end));
        last = end + 1;
        open = text.indexOf("[", last);
        continue;
      }
    }
    open = text.indexOf("[", open + 1);
  }
  return out + text.slice(last);
}

const STRONG = /\*\*([^*]+)\*\*/g;
const STAR = /(^|[^*])\*([^*\s][^*]*)\*/g;
const UNDERSCORE = /(^|[^\w])_([^_\s][^_]*)_(?=[^\w]|$)/g;
const PLACEHOLDER = /\u0000(\d+)\u0000/;

function inline(raw: string): J3MarkdownInline[] {
  const held: Held[] = [];
  const hold = (item: Held) => "\u0000" + (held.push(item) - 1) + "\u0000";
  const underscores = (text: string) => text.replace(UNDERSCORE, (_, before: string, body: string) => before + hold({ type: "em", source: body }));
  const emphasis = (text: string) => underscores(text
    .replace(STRONG, (_, body: string) => hold({ type: "strong", source: underscores(body) }))
    .replace(STAR, (_, before: string, body: string) => before + hold({ type: "em", source: underscores(body) })));

  let text = marked(raw).replace(/`([^`]+)`/g, (_, code: string) =>
    hold({ type: "code", text: code.replace(MARKS, ""), path: code.length > 32 || code.includes("/") }));
  text = replaceLinks(text, (label, destination) => {
    // A label of nothing but markers drops the whole link, as in v1.38.
    if (!label.replace(MARKS, "")) return "";
    const source = emphasis(label);
    const target = linkAttrs(destination);
    return hold(target ? { type: "link", ...target, source } : { type: "plain", source });
  });
  return resolve(emphasis(text), held, held.length);
}

/** Expands placeholders into nodes. A placeholder only ever refers to an earlier one, so this always ends. */
function resolve(source: string, held: readonly Held[], below: number): J3MarkdownInline[] {
  const out: J3MarkdownInline[] = [];
  const parts = source.split(PLACEHOLDER);
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index]!;
    if (index % 2 === 0) {
      const text = part.replace(/[\u0000\u0001]/g, "");
      if (text) out.push({ type: "text", text });
      continue;
    }
    const at = Number(part);
    const item = held[at];
    if (!item || at >= below) continue;
    if (item.type === "code") out.push({ type: "code", text: item.text, path: item.path });
    else if (item.type === "plain") out.push(...resolve(item.source, held, at));
    else if (item.type === "link") out.push({ type: "link", href: item.href, external: item.external, children: resolve(item.source, held, at) });
    else out.push({ type: item.type, children: resolve(item.source, held, at) });
  }
  return out;
}

const CALLOUTS = new Map<string, J3MarkdownCallout>([
  ["note", "note"], ["info", "note"], ["tip", "tip"], ["success", "success"], ["check", "success"],
  ["warning", "warning"], ["caution", "warning"], ["danger", "error"], ["error", "error"], ["bug", "error"], ["fail", "error"],
]);

const BLOCK_START = /^(#{1,6}\s|```|>|\s*[-*+]\s|\s*\d+[.)]\s|\|.*\||---+\s*$|\*\*\*+\s*$)/;
const ITEM = /^\s*([-*+]|\d+[.)])\s+(.*)$/;
const ROW = /^\|.*\|\s*$/;

const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((cell) => inline(cell.trim()));

function blocks(markdown: string, depth: number): J3MarkdownBlock[] {
  const lines = marked(markdown.replace(/\r\n?/g, "\n")).split("\n");
  const out: J3MarkdownBlock[] = [];
  let at = 0;
  while (at < lines.length) {
    const line = lines[at]!;
    if (!line.trim()) {
      at += 1;
      continue;
    }
    let match: RegExpMatchArray | null;
    if ((match = line.match(/^```\s*([\w+-]*)/))) {
      const body: string[] = [];
      at += 1;
      while (at < lines.length && !/^```/.test(lines[at]!)) body.push(lines[at++]!);
      at += 1;
      out.push({ type: "code", lang: match[1] || "text", text: body.join("\n").replace(MARKS, "") });
      continue;
    }
    if ((match = line.match(/^(#{1,6})\s+(.*)$/))) {
      out.push({ type: "heading", level: match[1]!.length as 1 | 2 | 3 | 4 | 5 | 6, children: inline(match[2]!) });
      at += 1;
      continue;
    }
    if (/^(---+|\*\*\*+)\s*$/.test(line)) {
      out.push({ type: "rule" });
      at += 1;
      continue;
    }
    if (line.startsWith(">") && depth < MARKDOWN_MAX_DEPTH) {
      const body: string[] = [];
      while (at < lines.length && lines[at]!.startsWith(">")) body.push(lines[at++]!.replace(/^>\s?/, ""));
      const callout = body[0]!.match(/^\[!(\w+)\]\s*(.*)$/);
      if (callout) {
        const kind = CALLOUTS.get(callout[1]!.toLowerCase()) ?? "note";
        out.push({
          type: "callout", kind,
          title: inline(callout[2] || kind[0]!.toUpperCase() + kind.slice(1)),
          children: blocks(body.slice(1).join("\n"), depth + 1),
        });
      } else out.push({ type: "quote", children: blocks(body.join("\n"), depth + 1) });
      continue;
    }
    if (ROW.test(line) && /^\|?\s*:?-{3,}/.test(lines[at + 1] ?? "")) {
      const head = cells(line);
      const rows: J3MarkdownInline[][][] = [];
      at += 2;
      while (at < lines.length && ROW.test(lines[at]!)) rows.push(cells(lines[at++]!));
      out.push({ type: "table", head, rows });
      continue;
    }
    if ((match = line.match(ITEM))) {
      const ordered = /\d/.test(match[1]!);
      const items: J3MarkdownItem[] = [];
      while (at < lines.length && (match = lines[at]!.match(ITEM)) && /\d/.test(match[1]!) === ordered) {
        const task = match[2]!.match(/^\[([ xX])\]\s+(.*)$/);
        items.push(task ? { checked: task[1] !== " ", children: inline(task[2]!) } : { checked: null, children: inline(match[2]!) });
        at += 1;
      }
      out.push({ type: "list", ordered, items });
      continue;
    }
    const paragraph: string[] = [];
    while (at < lines.length && lines[at]!.trim() && !(paragraph.length && BLOCK_START.test(lines[at]!))) paragraph.push(lines[at++]!);
    out.push({ type: "paragraph", children: inline(paragraph.join(" ")) });
  }
  return out;
}

/** Only text is Markdown; numbers read as their digits; anything else is empty, so no foreign toString runs. */
const sourceOf = (value: unknown): string =>
  typeof value === "string" ? value : typeof value === "number" || typeof value === "bigint" ? String(value) : "";

/** Reads Markdown into the J3Prose tree. Never throws: on any failure it returns the text as plain paragraphs. */
export function parseMarkdown(value: unknown): J3MarkdownBlock[] {
  const source = sourceOf(value);
  try {
    return blocks(source, 0);
  } catch {
    try {
      return source.split(/\n{2,}/).filter((part) => part.trim())
        .map((part) => ({ type: "paragraph", children: [{ type: "text", text: part.replace(CONTROLS, "") }] }));
    } catch {
      return [];
    }
  }
}
