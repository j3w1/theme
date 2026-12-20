import { getCodeHighlighterLoader } from "./code-registry";

/**
 * Lightweight Shiki HTML token parser and inline break splitter for J3Code.
 * Reads only the shared code-registry so core @j3w1/ui never bundles Shiki.
 */

export interface CodeToken {
  text: string;
  color?: string;
  italic?: boolean;
  bold?: boolean;
}

export interface InlinePiece extends CodeToken {
  break: boolean;
}

const PLAIN_LANGS = new Set(["", "text", "txt", "plain", "plaintext"]);
const SAFE_COLOR_VAR = /color\s*:\s*(var\(--j3-code-[a-z0-9-]+\))/i;
const SAFE_ITALIC = /font-style\s*:\s*italic/i;
const SAFE_BOLD = /font-weight\s*:\s*(?:bold|[6-9]00)/i;
const BREAK_CHUNK_RE = /[^/._-]*[/._-]|[^/._-]+$/g;
const BREAK_END_RE = /[/._-]$/;

export function normalizeCodeLang(lang: string | undefined): string {
  const value = (lang ?? "").trim().toLowerCase();
  return PLAIN_LANGS.has(value) ? "text" : value;
}

export function isPlainCodeLang(lang: string | undefined): boolean {
  return normalizeCodeLang(lang) === "text";
}

export function splitCodeLines(text: string): string[] {
  return text.replace(/\r\n?/g, "\n").split("\n");
}

function decodeEntities(input: string): string {
  return input.replace(/&(?:#x([0-9a-f]+)|#([0-9]+)|([a-z]+));/gi, (match, hex, dec, named) => {
    if (hex) {
      const cp = parseInt(hex, 16);
      return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : match;
    }
    if (dec) {
      const cp = parseInt(dec, 10);
      return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : match;
    }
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

function parseSpanTokens(lineHtml: string): CodeToken[] {
  const tokens: CodeToken[] = [];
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
    const italic = SAFE_ITALIC.test(openTag) || undefined;
    const bold = SAFE_BOLD.test(openTag) || undefined;
    const text = decodeEntities(match[1]);
    if (text) {
      const token: CodeToken = { text };
      if (colorMatch) token.color = colorMatch[1];
      if (italic) token.italic = true;
      if (bold) token.bold = true;
      tokens.push(token);
    }
    cursor = match.index + match[0].length;
  }
  if (cursor < lineHtml.length) {
    const tail = decodeEntities(lineHtml.slice(cursor));
    if (tail) tokens.push({ text: tail });
  }
  return tokens;
}

/**
 * Parses `<span class="line">...</span>` rows from Shiki HTML into safe token arrays.
 * Returns null if line count or decoded line text disagrees with the expected source.
 */
export function parseShikiHtmlLines(html: string, expectedLines: readonly string[]): CodeToken[][] | null {
  const codeMatch = /<code[^>]*>([\s\S]*?)<\/code>/i.exec(html);
  if (!codeMatch) return null;
  const rawLines = codeMatch[1].split("\n");
  if (rawLines.length !== expectedLines.length) return null;
  const parsed: CodeToken[][] = [];
  for (let i = 0; i < rawLines.length; i += 1) {
    const match = /^<span\s+class="line">([\s\S]*)<\/span>$/.exec(rawLines[i]);
    if (!match) return null;
    const tokens = parseSpanTokens(match[1]);
    if (tokens.map((t) => t.text).join("") !== expectedLines[i]) return null;
    parsed.push(tokens);
  }
  return parsed;
}

export async function highlightCodeLines(
  text: string,
  lang: string,
): Promise<CodeToken[][] | null> {
  const normalized = normalizeCodeLang(lang);
  if (normalized === "text") return null;
  const loader = getCodeHighlighterLoader();
  if (!loader) return null;
  try {
    const highlight = await loader();
    if (!highlight) return null;
    const normalizedText = text.replace(/\r\n?/g, "\n");
    const out = await highlight(normalizedText, normalized);
    if (!out || out.fallback) return null;
    return parseShikiHtmlLines(out.html, normalizedText.split("\n"));
  } catch {
    return null;
  }
}

/**
 * Splits inline code tokens into `<wbr>` break segments after `/`, `.`, `_`, `-` (RULEBOOK §6).
 * Preserves syntax token attributes when Shiki tokens are present.
 */
export function splitInlinePieces(tokens: readonly CodeToken[]): InlinePiece[] {
  const pieces: InlinePiece[] = [];
  for (const token of tokens) {
    const parts = token.text.match(BREAK_CHUNK_RE);
    if (!parts) continue;
    for (const part of parts) {
      pieces.push({
        text: part,
        color: token.color,
        italic: token.italic,
        bold: token.bold,
        break: BREAK_END_RE.test(part),
      });
    }
  }
  if (pieces.length) {
    pieces[pieces.length - 1].break = false;
  }
  return pieces;
}
