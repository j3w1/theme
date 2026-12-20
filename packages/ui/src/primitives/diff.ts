/**
 * Lazy syntax highlighting and word-mark run splitting for J3DiffView.
 * Loads @j3w1/ui/code only on demand at runtime so the optional highlighter
 * never enters the main @j3w1/ui bundle and single-component builds emit one chunk.
 */

export interface DiffToken {
  text: string;
  style?: string;
}

export interface DiffLineRuns {
  before: DiffToken[];
  marked: DiffToken[];
  after: DiffToken[];
}

export interface DiffHighlightResult {
  html: string;
  lang: string;
  fallback: boolean;
}

export type DiffHighlighter = (code: string, lang?: string) => Promise<DiffHighlightResult>;
export type DiffHighlighterLoader = () => Promise<DiffHighlighter | null>;

const PLAIN_LANGS = new Set(["", "text", "txt", "plain", "plaintext"]);
const CODE_SUBPATH = ["@j3w1", "ui", "code"].join("/");
const SAFE_COLOR_VAR = /color\s*:\s*(var\(--j3-code-[a-z0-9-]+\))/i;

let cachedLoader: Promise<DiffHighlighter | null> | null = null;
let overrideLoader: DiffHighlighterLoader | null = null;

export function isPlainLanguage(language: string | undefined): boolean {
  return PLAIN_LANGS.has((language ?? "").trim().toLowerCase());
}

/** Replaces the runtime code-highlighter loader (intended for tests and custom environments). */
export function setDiffHighlighter(loader: DiffHighlighterLoader | null): void {
  overrideLoader = loader;
  cachedLoader = null;
}

/** Loads highlightCode lazily from @j3w1/ui/code, returning null when unavailable. */
export function loadDiffHighlighter(): Promise<DiffHighlighter | null> {
  if (overrideLoader) return overrideLoader();
  if (!cachedLoader) {
    cachedLoader = (async () => {
      try {
        const mod = (await import(/* @vite-ignore */ CODE_SUBPATH)) as { highlightCode?: unknown };
        return typeof mod?.highlightCode === "function" ? (mod.highlightCode as DiffHighlighter) : null;
      } catch {
        return null;
      }
    })();
  }
  return cachedLoader;
}

function decodeEntities(input: string): string {
  return input.replace(/&(?:#x([0-9a-f]+)|#([0-9]+)|([a-z]+));/gi, (match, hex, dec, named) => {
    if (hex) return String.fromCodePoint(parseInt(hex, 16));
    if (dec) return String.fromCodePoint(parseInt(dec, 10));
    switch (named) {
      case "amp": return "&";
      case "lt": return "<";
      case "gt": return ">";
      case "quot": return '"';
      case "apos": return "'";
      case "nbsp": return "\u00a0";
      default: return match;
    }
  });
}

function parseSpanTokens(lineHtml: string): DiffToken[] {
  const tokens: DiffToken[] = [];
  const spanRe = /<span(?:\s+[^>]*)?>([\s\S]*?)<\/span>/gi;
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = spanRe.exec(lineHtml)) !== null) {
    if (match.index > cursor) {
      const plain = decodeEntities(lineHtml.slice(cursor, match.index));
      if (plain) tokens.push({ text: plain });
    }
    const openTag = match[0].slice(0, match[0].indexOf(">") + 1);
    const colorMatch = SAFE_COLOR_VAR.exec(openTag);
    const text = decodeEntities(match[1]);
    if (text) tokens.push(colorMatch ? { text, style: colorMatch[1] } : { text });
    cursor = match.index + match[0].length;
  }
  if (cursor < lineHtml.length) {
    const tail = decodeEntities(lineHtml.slice(cursor));
    if (tail) tokens.push({ text: tail });
  }
  return tokens;
}

/**
 * Parses `<span class="line">...</span>` rows from highlighted HTML into safe token arrays.
 * Returns null if the line count or decoded text does not match the input exactly.
 */
export function parseHighlightedLines(html: string, expectedLines: readonly string[]): DiffToken[][] | null {
  const codeMatch = /<code[^>]*>([\s\S]*?)<\/code>/i.exec(html);
  if (!codeMatch) return null;
  const rawLines = codeMatch[1].split("\n");
  if (rawLines.length !== expectedLines.length) return null;
  const parsed: DiffToken[][] = [];
  for (let i = 0; i < rawLines.length; i += 1) {
    const match = /^<span\s+class="line">([\s\S]*)<\/span>$/.exec(rawLines[i]);
    if (!match) return null;
    const tokens = parseSpanTokens(match[1]);
    if (tokens.map((token) => token.text).join("") !== expectedLines[i]) return null;
    parsed.push(tokens);
  }
  return parsed;
}

/** Splits a tokenised (or plain) line into [before, marked, after] around line.mark. */
export function splitDiffRuns(
  tokens: readonly DiffToken[] | null | undefined,
  text: string,
  mark?: string,
): DiffLineRuns {
  const source: readonly DiffToken[] = tokens && tokens.length ? tokens : text ? [{ text }] : [];
  if (!mark) return { before: [...source], marked: [], after: [] };
  const start = text.indexOf(mark);
  if (start < 0) return { before: [...source], marked: [], after: [] };
  const end = start + mark.length;
  const before: DiffToken[] = [];
  const marked: DiffToken[] = [];
  const after: DiffToken[] = [];
  let at = 0;
  for (const token of source) {
    const last = at + token.text.length;
    const ranges: readonly [DiffToken[], number, number][] = [
      [before, 0, start],
      [marked, start, end],
      [after, end, text.length],
    ];
    for (const [bucket, a, b] of ranges) {
      const l = Math.max(a, at);
      const r = Math.min(b, last);
      if (l < r) {
        const slice = token.text.slice(l - at, r - at);
        bucket.push(token.style ? { text: slice, style: token.style } : { text: slice });
      }
    }
    at = last;
  }
  return { before, marked, after };
}

/** Highlights non-plain diff lines grouped by language; returns null entries on fallback. */
export async function highlightDiffLines(
  entries: readonly { text: string; language?: string }[],
): Promise<Array<DiffToken[] | null>> {
  const result: Array<DiffToken[] | null> = entries.map(() => null);
  const groups = new Map<string, number[]>();
  for (let i = 0; i < entries.length; i += 1) {
    const raw = entries[i].language;
    if (isPlainLanguage(raw)) continue;
    const lang = raw!.trim().toLowerCase();
    const list = groups.get(lang);
    if (list) list.push(i);
    else groups.set(lang, [i]);
  }
  if (!groups.size) return result;
  const highlight = await loadDiffHighlighter();
  if (!highlight) return result;
  for (const [lang, indices] of groups) {
    const expected = indices.map((idx) => entries[idx].text);
    try {
      const out = await highlight(expected.join("\n"), lang);
      if (out.fallback) continue;
      const parsed = parseHighlightedLines(out.html, expected);
      if (!parsed) continue;
      for (let k = 0; k < indices.length; k += 1) {
        result[indices[k]] = parsed[k];
      }
    } catch {
      // Plain-text fallback on highlighter error.
    }
  }
  return result;
}
