import { promises as fs } from "node:fs";
import path from "node:path";
import { loadCliMetadata } from "./metadata.mjs";

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".nuxt",
  ".output",
  "dist",
  "build",
  ".cache",
  "coverage",
  ".vite",
]);

// Supported consumer app syntaxes: Vue SFC and CSS.
const CHECKED_EXTENSIONS = new Set([
  ".vue",
  ".css",
]);

const STYLE_EXTENSIONS = new Set([".css"]);
const RAW_TEXT_MASK_INNER_TAGS = new Set(["textarea", "title", "iframe", "noscript", "noembed", "noframes", "xmp"]);

const COLOR_PROPERTY_RE = /^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?(?:-color)?|outline(?:-color)?|fill|stroke|accent-color|caret-color|text-decoration(?:-color)?|text-emphasis(?:-color)?|column-rule(?:-color)?|box-shadow|text-shadow|stop-color|flood-color|lighting-color|scrollbar-color)$/;
const COLOR_BEARING_FN_NAMES = new Set([
  "drop-shadow",
  "linear-gradient",
  "radial-gradient",
  "conic-gradient",
  "repeating-linear-gradient",
  "repeating-radial-gradient",
  "repeating-conic-gradient",
  "color-mix",
  "light-dark",
]);
const DURATION_PROPERTY_RE = /^(?:transition(?:-duration|-delay)?|animation(?:-duration|-delay)?)$/;
const SIDE_BORDER_PROP_RE = /^border-(?:left|right|inline-start|inline-end)$/;
const SIDE_BORDER_COLOR_PROP_RE = /^border-(?:left|right|inline-start|inline-end|top|block-start)-color$/;
const SIDE_BORDER_WIDTH_PROP_RE = /^border-(?:left|right|inline-start|inline-end|top|block-start)-width$/;
const TOP_BORDER_PROP_RE = /^border-(?:top|block-start)$/;
const QUIET_LINE_TOKENS = new Set([
  "--color-v5-line",
  "--color-v5-hairline",
  "--color-v5-divider",
  "--color-v5-data-rule",
  "--color-v5-track",
  "--color-v5-structure",
  "--color-v5-header-separator",
  "--color-v5-canvas",
  "--line",
  "--hairline",
  "--divider",
  "--track",
  "--structure",
]);
const QUIET_WIDTH_TOKENS = new Set([
  "--v5-size-hair",
  "--hair",
  "--border-width-thin",
  "--border-width",
]);
const BORDER_RESET_KEYWORDS = new Set(["0", "0px", "none", "hidden", "transparent", "inherit", "initial", "unset", "revert"]);

const CSS_NAMED_COLORS = new Set([
  "aliceblue", "antiquewhite", "aqua", "aquamarine", "azure", "beige", "bisque", "black",
  "blanchedalmond", "blue", "blueviolet", "brown", "burlywood", "cadetblue", "chartreuse",
  "chocolate", "coral", "cornflowerblue", "cornsilk", "crimson", "cyan", "darkblue",
  "darkcyan", "darkgoldenrod", "darkgray", "darkgreen", "darkgrey", "darkkhaki",
  "darkmagenta", "darkolivegreen", "darkorange", "darkorchid", "darkred", "darksalmon",
  "darkseagreen", "darkslateblue", "darkslategray", "darkslategrey", "darkturquoise",
  "darkviolet", "deeppink", "deepskyblue", "dimgray", "dimgrey", "dodgerblue", "firebrick",
  "floralwhite", "forestgreen", "fuchsia", "gainsboro", "ghostwhite", "gold", "goldenrod",
  "gray", "green", "greenyellow", "grey", "honeydew", "hotpink", "indianred", "indigo",
  "ivory", "khaki", "lavender", "lavenderblush", "lawngreen", "lemonchiffon", "lightblue",
  "lightcoral", "lightcyan", "lightgoldenrodyellow", "lightgray", "lightgreen", "lightgrey",
  "lightpink", "lightsalmon", "lightseagreen", "lightskyblue", "lightslategray",
  "lightslategrey", "lightsteelblue", "lightyellow", "lime", "limegreen", "linen",
  "magenta", "maroon", "mediumaquamarine", "mediumblue", "mediumorchid", "mediumpurple",
  "mediumseagreen", "mediumslateblue", "mediumspringgreen", "mediumturquoise",
  "mediumvioletred", "midnightblue", "mintcream", "mistyrose", "moccasin", "navajowhite",
  "navy", "oldlace", "olive", "olivedrab", "orange", "orangered", "orchid", "palegoldenrod",
  "palegreen", "paleturquoise", "palevioletred", "papayawhip", "peachpuff", "peru", "pink",
  "plum", "powderblue", "purple", "rebeccapurple", "red", "rosybrown", "royalblue",
  "saddlebrown", "salmon", "sandybrown", "seagreen", "seashell", "sienna", "silver",
  "skyblue", "slateblue", "slategray", "slategrey", "snow", "springgreen", "steelblue",
  "tan", "teal", "thistle", "tomato", "turquoise", "violet", "wheat", "white", "whitesmoke",
  "yellow", "yellowgreen",
]);

export class CheckError extends Error {
  constructor(message) {
    super(message);
    this.name = "CheckError";
  }
}

function asciiLower(str) {
  return str.replace(/[A-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 32));
}

function normalizeHex(raw) {
  const lower = raw.toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(lower)) {
    return `#${lower[1]}${lower[1]}${lower[2]}${lower[2]}${lower[3]}${lower[3]}`;
  }
  if (/^#[0-9a-f]{4}$/.test(lower)) {
    const rgb = `#${lower[1]}${lower[1]}${lower[2]}${lower[2]}${lower[3]}${lower[3]}`;
    return lower[4] === "f" ? rgb : `${rgb}${lower[4]}${lower[4]}`;
  }
  if (/^#[0-9a-f]{8}$/.test(lower) && lower.endsWith("ff")) {
    return lower.slice(0, 7);
  }
  return lower;
}

// Build O(n) logical line-start index once per buffer (handles LF, CRLF, and standalone CR).
function buildLineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code === 10) {
      starts.push(i + 1);
    } else if (code === 13) {
      if (text.charCodeAt(i + 1) === 10) i += 1;
      starts.push(i + 1);
    }
  }
  return starts;
}

function lineAt(lineStarts, offset) {
  let lo = 0;
  let hi = lineStarts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lineStarts[mid] <= offset) lo = mid + 1;
    else hi = mid - 1;
  }
  return hi + 1;
}

function maskUtf16Range(units, start, end) {
  for (let i = start; i < end; i += 1) {
    if (units[i] !== "\n" && units[i] !== "\r") units[i] = " ";
  }
}

function findTagEnd(source, startIdx) {
  let quote = "";
  for (let i = startIdx; i < source.length; i += 1) {
    const ch = source[i];
    if (quote) {
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === ">") return i;
  }
  return -1;
}

function matchClosingTagAt(lower, idx, tagName) {
  const prefix = `</${tagName}`;
  if (!lower.startsWith(prefix, idx)) return -1;
  const after = lower[idx + prefix.length];
  if (after === ">") return idx + prefix.length + 1;
  if (after && /[\s/]/.test(after)) {
    const closeGt = lower.indexOf(">", idx + prefix.length + 1);
    return closeGt === -1 ? -1 : closeGt + 1;
  }
  return -1;
}

function isTagStartAt(source, idx) {
  const next = source[idx + 1];
  return Boolean(next && /[a-zA-Z]/.test(next));
}

const NAMED_HTML_ENTITIES = new Map([
  ["amp", "&"],
  ["AMP", "&"],
  ["lt", "<"],
  ["LT", "<"],
  ["gt", ">"],
  ["GT", ">"],
  ["quot", '"'],
  ["QUOT", '"'],
  ["apos", "'"],
  ["num", "#"],
  ["colon", ":"],
  ["semi", ";"],
  ["lpar", "("],
  ["rpar", ")"],
  ["NewLine", "\n"],
  ["Tab", "\t"],
]);

// Decode HTML character references (exact-case named entities, decimal, uppercase/lowercase hex, optional semicolon on numeric refs).
// When preserveSingleLine is true (for inline style attributes), decoded CR/LF become spaces so source line numbers never drift.
function decodeHtmlEntities(str, preserveSingleLine = false) {
  return str.replace(/&(?:#[xX]([0-9a-fA-F]+);?|#([0-9]+);?|([a-zA-Z]+);)/g, (match, hex, dec, named) => {
    let decoded = match;
    if (hex) {
      const cp = Number.parseInt(hex, 16);
      if (Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff) decoded = String.fromCodePoint(cp);
    } else if (dec) {
      const cp = Number.parseInt(dec, 10);
      if (Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff) decoded = String.fromCodePoint(cp);
    } else if (named) {
      const found = NAMED_HTML_ENTITIES.get(named);
      if (found !== undefined) decoded = found;
    }
    if (preserveSingleLine && (decoded === "\n" || decoded === "\r")) return " ";
    return decoded;
  });
}

function isSelfClosingTag(source, nameEnd, tagEnd, isVue) {
  if (!isVue) return false;
  // In Vue, `<Tag />` is self-closing only when `/` immediately precedes `>` and is NOT part of an unquoted attribute value.
  let idx = tagEnd - 1;
  while (idx > nameEnd && /\s/.test(source[idx])) idx -= 1;
  if (source[idx] !== "/") return false;
  // Scan attributes up to idx to ensure `/` is outside any attribute value.
  let i = nameEnd;
  while (i < idx) {
    while (i < idx && /\s/.test(source[i])) i += 1;
    if (i >= idx) break;
    while (i < idx && !/[\s=/]/.test(source[i])) i += 1;
    while (i < idx && /\s/.test(source[i])) i += 1;
    if (source[i] === "=") {
      i += 1;
      while (i < idx && /\s/.test(source[i])) i += 1;
      if (source[i] === '"' || source[i] === "'") {
        const q = source[i];
        i += 1;
        while (i < tagEnd && source[i] !== q) i += 1;
        if (source[i] === q) i += 1;
      } else {
        while (i < tagEnd && !/\s/.test(source[i])) i += 1;
        // If this unquoted attribute value reached or passed `idx`, then `/` belonged to the attribute value!
        if (i > idx) return false;
      }
    } else {
      i += 1;
    }
  }
  return true;
}

// Single-pass raw-text-aware scanner for HTML and Vue SFCs using O(log n) line lookups.
function scanDocumentBlocks(source, isVue, extractTopTemplates = isVue) {
  const lower = asciiLower(source);
  const lineStarts = buildLineIndex(source);
  const templates = [];
  const styles = [];
  const markupUnits = source.split("");
  let i = 0;

  while (i < source.length) {
    if (lower.startsWith("<!--", i)) {
      const end = source.indexOf("-->", i + 4);
      const stop = end === -1 ? source.length : end + 3;
      maskUtf16Range(markupUnits, i, stop);
      i = stop;
      continue;
    }
    if (isVue && source[i] === "{" && source[i + 1] === "{") {
      const endMustache = source.indexOf("}}", i + 2);
      i = endMustache === -1 ? source.length : endMustache + 2;
      continue;
    }
    if (source[i] === "<" && isTagStartAt(source, i)) {
      const tagEnd = findTagEnd(source, i + 1);
      if (tagEnd === -1) break;
      let nameEnd = i + 1;
      while (nameEnd < tagEnd && !/[\s/>]/.test(source[nameEnd])) nameEnd += 1;
      const rawTag = source.slice(i + 1, nameEnd);
      const tag = isVue ? rawTag : asciiLower(rawTag);
      const selfClosing = isSelfClosingTag(source, nameEnd, tagEnd, isVue);

      if (tag === "script" || tag === "style") {
        if (selfClosing) {
          maskUtf16Range(markupUnits, i, tagEnd + 1);
          i = tagEnd + 1;
          continue;
        }
        const contentStart = tagEnd + 1;
        let cursor = contentStart;
        let closeStart = source.length;
        let closeEnd = source.length;
        while (cursor < source.length) {
          const maybeClose = matchClosingTagAt(lower, cursor, tag);
          if (maybeClose !== -1) {
            closeStart = cursor;
            closeEnd = maybeClose;
            break;
          }
          cursor += 1;
        }
        if (tag === "style") {
          styles.push({
            content: source.slice(contentStart, closeStart),
            startLine: lineAt(lineStarts, contentStart),
          });
        }
        maskUtf16Range(markupUnits, i, closeEnd);
        i = closeEnd;
        continue;
      }

      if (RAW_TEXT_MASK_INNER_TAGS.has(tag)) {
        if (!selfClosing) {
          const contentStart = tagEnd + 1;
          let cursor = contentStart;
          let closeStart = source.length;
          let closeEnd = source.length;
          while (cursor < source.length) {
            const maybeClose = matchClosingTagAt(lower, cursor, tag);
            if (maybeClose !== -1) {
              closeStart = cursor;
              closeEnd = maybeClose;
              break;
            }
            cursor += 1;
          }
          maskUtf16Range(markupUnits, contentStart, closeStart);
          i = closeEnd;
          continue;
        }
        i = tagEnd + 1;
        continue;
      }

      if (extractTopTemplates && tag === "template" && !selfClosing) {
        const contentStart = tagEnd + 1;
        const startLine = lineAt(lineStarts, contentStart);
        // Every non-self-closing template-shaped opener (`<template>`, `<Template>`, `<TEMPLATE>`) increments depth,
        // and every case-insensitive `</template...>` closer decrements it (matching Vue 3.5's SFC parser).
        let depth = 1;
        let cursor = contentStart;
        while (cursor < source.length && depth > 0) {
          if (lower.startsWith("<!--", cursor)) {
            const end = source.indexOf("-->", cursor + 4);
            cursor = end === -1 ? source.length : end + 3;
            continue;
          }
          if (source[cursor] === "{" && source[cursor + 1] === "{") {
            const endMustache = source.indexOf("}}", cursor + 2);
            cursor = endMustache === -1 ? source.length : endMustache + 2;
            continue;
          }
          if (source[cursor] === "<") {
            const closeAfter = matchClosingTagAt(lower, cursor, "template");
            if (closeAfter !== -1) {
              depth -= 1;
              if (depth === 0) {
                templates.push({ content: source.slice(contentStart, cursor), startLine });
                cursor = closeAfter;
                break;
              }
              cursor = closeAfter;
              continue;
            }
            if (isTagStartAt(source, cursor)) {
              const nestedEnd = findTagEnd(source, cursor + 1);
              if (nestedEnd === -1) break;
              let nestedNameEnd = cursor + 1;
              while (nestedNameEnd < nestedEnd && !/[\s/>]/.test(source[nestedNameEnd])) nestedNameEnd += 1;
              const nestedRawTag = source.slice(cursor + 1, nestedNameEnd);
              const nestedSelfClosing = isSelfClosingTag(source, nestedNameEnd, nestedEnd, isVue);
              if (asciiLower(nestedRawTag) === "template" && !nestedSelfClosing) {
                depth += 1;
              } else if (RAW_TEXT_MASK_INNER_TAGS.has(nestedRawTag) && !nestedSelfClosing) {
                let rawCursor = nestedEnd + 1;
                while (rawCursor < source.length) {
                  const rawClose = matchClosingTagAt(lower, rawCursor, nestedRawTag);
                  if (rawClose !== -1) { rawCursor = rawClose; break; }
                  rawCursor += 1;
                }
                cursor = rawCursor;
                continue;
              }
              cursor = nestedEnd + 1;
              continue;
            }
          }
          cursor += 1;
        }
        i = cursor;
        continue;
      }

      i = tagEnd + 1;
      continue;
    }
    i += 1;
  }

  return {
    templates,
    styles,
    maskedHtmlMarkup: markupUnits.join(""),
  };
}

function parseTagAttributes(attrText, attrBaseOffset) {
  const attrs = [];
  let i = 0;
  const n = attrText.length;
  while (i < n) {
    while (i < n && /[\s/]/.test(attrText[i])) i += 1;
    if (i >= n) break;
    const nameStart = i;
    while (i < n && !/[\s=/>]/.test(attrText[i])) i += 1;
    const name = attrText.slice(nameStart, i).toLowerCase();
    if (!name) { i += 1; continue; }
    while (i < n && /\s/.test(attrText[i])) i += 1;
    let rawValue = "";
    let valueOffset = attrBaseOffset + nameStart;
    if (attrText[i] === "=") {
      i += 1;
      while (i < n && /\s/.test(attrText[i])) i += 1;
      if (attrText[i] === '"' || attrText[i] === "'") {
        const quote = attrText[i];
        i += 1;
        const valStart = i;
        while (i < n && attrText[i] !== quote) i += 1;
        rawValue = attrText.slice(valStart, i);
        valueOffset = attrBaseOffset + valStart;
        if (attrText[i] === quote) i += 1;
      } else {
        const valStart = i;
        while (i < n && !/[\s"'=<>`]/.test(attrText[i])) i += 1;
        rawValue = attrText.slice(valStart, i);
        valueOffset = attrBaseOffset + valStart;
      }
    }
    attrs.push({
      name,
      value: decodeHtmlEntities(rawValue, name === "style"),
      valueOffset,
    });
  }
  return attrs;
}

function maskTemplateCommentsAndRawText(markup, isVue = false) {
  // Pass extractTopTemplates=false so nested <template> comments and raw text are masked at every depth.
  const { maskedHtmlMarkup } = scanDocumentBlocks(markup, isVue, false);
  return maskedHtmlMarkup;
}

function scanMarkupElements(markup, baseLine, relFile, ctx, findings, options = {}) {
  const { alreadyMasked = false, isVue = false } = options;
  const cleaned = alreadyMasked ? markup : maskTemplateCommentsAndRawText(markup, isVue);
  const lineStarts = buildLineIndex(cleaned);
  const allowedTags = new Set(ctx.nativeControls.map((r) => r.tag));

  let i = 0;
  while (i < cleaned.length) {
    if (isVue && cleaned[i] === "{" && cleaned[i + 1] === "{") {
      const endMustache = cleaned.indexOf("}}", i + 2);
      i = endMustache === -1 ? cleaned.length : endMustache + 2;
      continue;
    }
    if (cleaned[i] !== "<" || !isTagStartAt(cleaned, i)) { i += 1; continue; }
    const tagEnd = findTagEnd(cleaned, i + 1);
    if (tagEnd === -1) break;

    let nameEnd = i + 1;
    while (nameEnd < tagEnd && !/[\s/>]/.test(cleaned[nameEnd])) nameEnd += 1;
    const rawTag = cleaned.slice(i + 1, nameEnd);
    // Vue SFCs distinguish PascalCase components (<Button>) from lowercase native tags (<button>); HTML is case-insensitive.
    const tag = isVue ? rawTag : asciiLower(rawTag);
    const attrSlice = cleaned.slice(nameEnd, tagEnd);
    const attrs = parseTagAttributes(attrSlice, nameEnd);

    if (allowedTags.has(tag)) {
      const typeAttr = attrs.find((a) => a.name === "type");
      const inputType = typeAttr ? typeAttr.value.toLowerCase() : null;
      if (!(tag === "input" && inputType === "hidden")) {
        const rule = ctx.nativeControls.find((r) => r.tag === tag && r.type && r.type === inputType)
          ?? ctx.nativeControls.find((r) => r.tag === tag && !r.type);
        if (rule) {
          const message = rule.kit
            ? `Use <${rule.kit}> from @j3w1/ui instead of native <${tag}>.`
            : `Avoid native <${tag}>; use a shipped @j3w1/ui component instead of a raw native control.`;
          findings.push({
            file: relFile,
            line: baseLine + lineAt(lineStarts, i) - 1,
            rule: "native-control",
            severity: "error",
            message,
          });
        }
      }
    }

    for (const attr of attrs) {
      if (attr.name !== "style") continue;
      const line = baseLine + lineAt(lineStarts, attr.valueOffset) - 1;
      checkDeclarationsChunk(maskCssComments(attr.value), line, relFile, ctx, findings);
    }

    i = tagEnd + 1;
  }
}

// Quote-aware UTF-16 CSS comment masker preserving both LF and CR line breaks.
function maskCssComments(cssText) {
  const units = cssText.split("");
  let i = 0;
  let quote = "";
  while (i < cssText.length) {
    const ch = cssText[i];
    if (quote) {
      if (ch === "\\" && i + 1 < cssText.length) { i += 2; continue; }
      if (ch === quote) quote = "";
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; i += 1; continue; }
    if (ch === "/" && cssText[i + 1] === "*") {
      const start = i;
      i += 2;
      while (i < cssText.length && !(cssText[i] === "*" && cssText[i + 1] === "/")) i += 1;
      const end = Math.min(cssText.length, i + 2);
      maskUtf16Range(units, start, end);
      i = end;
      continue;
    }
    i += 1;
  }
  return units.join("");
}

// Linear escape-aware CSS string & url(...) masker (handles `url(a\)#123456)` cleanly).
function maskCssStringsAndUrls(text) {
  const units = text.split("");
  let i = 0;
  const n = text.length;

  while (i < n) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      const start = i;
      const quote = ch;
      i += 1;
      while (i < n) {
        if (text[i] === "\\" && i + 1 < n) {
          if (text[i + 1] === "\r" && text[i + 2] === "\n") i += 3;
          else i += 2;
          continue;
        }
        if (text[i] === quote) { i += 1; break; }
        i += 1;
      }
      maskUtf16Range(units, start, i);
      continue;
    }
    if ((isCssIdentChar(text.charCodeAt(i)) || ch === "\\") && (i === 0 || !isCssIdentChar(text.charCodeAt(i - 1)))) {
      // Scan complete CSS identifier (with escapes) to detect `url(` including `u\72 l(`.
      const start = i;
      let j = i;
      while (j < n) {
        if (text[j] === "\\" && j + 1 < n) {
          const hex = text.slice(j + 1).match(/^[0-9a-fA-F]{1,6}(?:\r\n|[ \t\r\n\f])?/);
          j += 1 + (hex ? hex[0].length : 1);
          continue;
        }
        if (isCssIdentChar(text.charCodeAt(j))) { j += 1; continue; }
        break;
      }
      if (j > start && text[j] === "(" && decodeCssIdent(text.slice(start, j)).toLowerCase() === "url") {
        i = j + 1;
        let quote = "";
        while (i < n) {
          const c = text[i];
          if (quote) {
            if (c === "\\" && i + 1 < n) { i += 2; continue; }
            if (c === quote) quote = "";
            i += 1;
            continue;
          }
          if (c === "\\" && i + 1 < n) { i += 2; continue; }
          if (c === '"' || c === "'") { quote = c; i += 1; continue; }
          if (c === ")") { i += 1; break; }
          i += 1;
        }
        maskUtf16Range(units, start, i);
        continue;
      }
      i = Math.max(j, i + 1);
      continue;
    }
    i += 1;
  }
  return units.join("");
}

function scanCssIdentEnd(text, start) {
  let j = start;
  const n = text.length;
  while (j < n) {
    if (text[j] === "\\" && j + 1 < n) {
      if (text[j + 1] === "\n" || text[j + 1] === "\r") break;
      const hex = text.slice(j + 1).match(/^[0-9a-fA-F]{1,6}(?:\r\n|[ \t\r\n\f])?/);
      j += 1 + (hex ? hex[0].length : 1);
      continue;
    }
    if (isCssIdentChar(text.charCodeAt(j))) {
      j += 1;
      continue;
    }
    break;
  }
  return j;
}

function isCssIdentStartChar(code) {
  return (code >= 65 && code <= 90) // A-Z
    || (code >= 97 && code <= 122) // a-z
    || code === 95 // _
    || code >= 0x80; // non-ASCII
}

// CSS Syntax Level 3 "would start an ident sequence" (https://www.w3.org/TR/css-syntax-3/#would-start-an-identifier).
function startsCssIdent(text, i) {
  const n = text.length;
  if (i >= n) return false;
  const ch = text[i];
  if (ch === "\\") return i + 1 < n && text[i + 1] !== "\n" && text[i + 1] !== "\r";
  if (isCssIdentStartChar(text.charCodeAt(i))) return true;
  if (ch === "-") {
    if (i + 1 >= n) return false;
    const next = text[i + 1];
    if (next === "-") return true;
    if (next === "\\") return i + 2 < n && text[i + 2] !== "\n" && text[i + 2] !== "\r";
    return isCssIdentStartChar(text.charCodeAt(i + 1));
  }
  return false;
}

function stripVarTokenNamesPreserveFallbacks(value) {
  // Linear escape-aware `var(--custom-ident` stripper: skips complete CSS custom-property identifiers
  // (including `\20 ` and `\2d\2d` hex escapes) while preserving `, fallback)` arguments and newlines.
  const units = value.split("");
  const n = value.length;
  let i = 0;
  while (i < n) {
    if ((isCssIdentChar(value.charCodeAt(i)) || value[i] === "\\")
      && (i === 0 || (!isCssIdentChar(value.charCodeAt(i - 1)) && value[i - 1] !== "\\"))) {
      const fnEnd = scanCssIdentEnd(value, i);
      if (fnEnd > i && value[fnEnd] === "(" && decodeCssIdent(value.slice(i, fnEnd)).toLowerCase() === "var") {
        let j = fnEnd + 1;
        while (j < n && /\s/.test(value[j])) j += 1;
        if (startsCssIdent(value, j)) {
          const identEnd = scanCssIdentEnd(value, j);
          if (decodeCssIdent(value.slice(j, identEnd)).startsWith("--")) {
            maskUtf16Range(units, i, identEnd);
            i = identEnd;
            continue;
          }
        }
      }
      i = Math.max(fnEnd, i + 1);
      continue;
    }
    i += 1;
  }
  return units.join("");
}

function decodeCssIdent(raw) {
  let out = "";
  let i = 0;
  while (i < raw.length) {
    if (raw[i] === "\\" && i + 1 < raw.length) {
      const hexMatch = raw.slice(i + 1).match(/^([0-9a-fA-F]{1,6})(?:\r\n|[ \t\r\n\f])?/);
      if (hexMatch) {
        const cp = Number.parseInt(hexMatch[1], 16);
        out += Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : "\uFFFD";
        i += 1 + hexMatch[0].length;
        continue;
      }
      out += raw[i + 1];
      i += 2;
      continue;
    }
    out += raw[i];
    i += 1;
  }
  return out;
}

function isCssIdentChar(code) {
  return (code >= 48 && code <= 57) // 0-9
    || (code >= 65 && code <= 90) // A-Z
    || (code >= 97 && code <= 122) // a-z
    || code === 45 // -
    || code === 95 // _
    || code >= 0x80; // non-ASCII
}

function checkColorDeclaration(prop, rawValue, baseLine, relFile, ctx, findings) {
  const masked = maskCssStringsAndUrls(rawValue);
  const lineStarts = buildLineIndex(masked);

  for (const match of masked.matchAll(/(?<![a-z0-9_-])#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})(?![a-z0-9_-])/gi)) {
    const rawHex = match[0];
    const normalized = normalizeHex(rawHex);
    const line = baseLine + lineAt(lineStarts, match.index) - 1;
    if (!ctx.paletteHex.has(normalized)) {
      findings.push({
        file: relFile,
        line,
        rule: "palette-color",
        severity: "error",
        message: `Colour ${rawHex} is outside the approved j3w1 palette; use a semantic CSS token such as var(--color-...).`,
      });
    } else {
      findings.push({
        file: relFile,
        line,
        rule: "palette-color",
        severity: "warn",
        message: `Hard-coded palette colour ${rawHex}; prefer a semantic CSS token var(--...) instead of a literal hex.`,
      });
    }
  }

  for (const match of masked.matchAll(/\b(rgba?|hsla?|oklch|oklab|hwb|lab|lch|color)\s*\([^)]*\)/gi)) {
    const line = baseLine + lineAt(lineStarts, match.index) - 1;
    findings.push({
      file: relFile,
      line,
      rule: "palette-color",
      severity: "error",
      message: `Hard-coded colour function "${match[0]}"; use a semantic CSS token var(--...).`,
    });
  }

  const checkNamedInSpan = (spanText, spanOffset) => {
    const forNamed = stripVarTokenNamesPreserveFallbacks(spanText);
    for (const match of forNamed.matchAll(/(?<![a-z0-9_-])([a-z]+)(?![a-z0-9_(-])/gi)) {
      const word = match[1].toLowerCase();
      if (!CSS_NAMED_COLORS.has(word)) continue;
      const line = baseLine + lineAt(lineStarts, spanOffset + match.index) - 1;
      findings.push({
        file: relFile,
        line,
        rule: "palette-color",
        severity: "error",
        message: `Named colour "${match[1]}" is outside the approved j3w1 token palette; use a semantic CSS token var(--...).`,
      });
    }
  };

  const checkColorBearingFunctions = () => {
    // Scan complete CSS identifiers (with escapes) and balance nested parens so
    // `linear\-gradient(red, blue)` matches and `shade\ linear-gradient(red, blue)` does not.
    let i = 0;
    const n = masked.length;
    while (i < n) {
      // Skip hash tokens (`#\6c inear-gradient(...)`) and at-keyword tokens (`@\6c inear-gradient(...)`) whole.
      if (masked[i] === "#" || masked[i] === "@") {
        i = Math.max(scanCssIdentEnd(masked, i + 1), i + 1);
        continue;
      }
      if (isCssIdentChar(masked.charCodeAt(i)) || masked[i] === "\\") {
        const nameStart = i;
        const nameEnd = scanCssIdentEnd(masked, i);
        if (nameEnd > nameStart && masked[nameEnd] === "(") {
          const fnName = decodeCssIdent(masked.slice(nameStart, nameEnd)).toLowerCase();
          if (COLOR_BEARING_FN_NAMES.has(fnName)) {
            const innerStart = nameEnd + 1;
            let depth = 1;
            let j = innerStart;
            while (j < n && depth > 0) {
              if (masked[j] === "\\" && j + 1 < n) { j += 2; continue; }
              if (masked[j] === "(") depth += 1;
              else if (masked[j] === ")") depth -= 1;
              j += 1;
            }
            const innerEnd = depth === 0 ? j - 1 : n;
            checkNamedInSpan(masked.slice(innerStart, innerEnd), innerStart);
            i = j;
            continue;
          }
        }
        i = Math.max(nameEnd, i + 1);
        continue;
      }
      i += 1;
    }
  };

  if (COLOR_PROPERTY_RE.test(prop)) {
    checkNamedInSpan(masked, 0);
  } else if (prop.startsWith("--")) {
    // Strip trailing `!important` in O(n) without leading-whitespace backtracking.
    const rtrimmed = masked.trimEnd();
    const withoutImportant = rtrimmed.replace(/!\s*important$/i, "").trimEnd();
    const trimmed = withoutImportant.trimStart();
    if (/^[a-z]+$/i.test(trimmed) && CSS_NAMED_COLORS.has(trimmed.toLowerCase())) {
      const leadOffset = withoutImportant.length - trimmed.length;
      const line = baseLine + lineAt(lineStarts, leadOffset) - 1;
      findings.push({
        file: relFile,
        line,
        rule: "palette-color",
        severity: "error",
        message: `Named colour "${trimmed}" in ${prop} is outside the approved j3w1 token palette; use a semantic CSS token var(--...).`,
      });
    } else {
      checkColorBearingFunctions();
    }
  } else {
    checkColorBearingFunctions();
  }
}

// Linear O(n) CSS token scanner for genuine `<dimension-token>` times.
function checkDurationDeclaration(prop, rawValue, baseLine, relFile, ctx, findings) {
  if (!DURATION_PROPERTY_RE.test(prop) && !prop.startsWith("--")) return;
  const masked = maskCssStringsAndUrls(rawValue);
  const lineStarts = buildLineIndex(masked);
  const n = masked.length;
  let i = 0;

  while (i < n) {
    const ch = masked[i];
    // Skip hash tokens (`#250ms` is a hash token, not a time dimension).
    if (ch === "#") {
      i = scanCssIdentEnd(masked, i + 1);
      continue;
    }
    // Check for CSS `<number-token>` / `<dimension-token>` start.
    const isNumberStart = /[0-9]/.test(ch)
      || ((ch === "+" || ch === "-") && (/[0-9]/.test(masked[i + 1] ?? "") || (masked[i + 1] === "." && /[0-9]/.test(masked[i + 2] ?? ""))))
      || (ch === "." && /[0-9]/.test(masked[i + 1] ?? ""));

    if (isNumberStart) {
      const start = i;
      if (ch === "+" || ch === "-") i += 1;
      while (i < n && /[0-9]/.test(masked[i])) i += 1;
      if (masked[i] === "." && /[0-9]/.test(masked[i + 1] ?? "")) {
        i += 1;
        while (i < n && /[0-9]/.test(masked[i])) i += 1;
      }
      if ((masked[i] === "e" || masked[i] === "E")) {
        let expEnd = i + 1;
        if (masked[expEnd] === "+" || masked[expEnd] === "-") expEnd += 1;
        if (/[0-9]/.test(masked[expEnd] ?? "")) {
          while (expEnd < n && /[0-9]/.test(masked[expEnd])) expEnd += 1;
          i = expEnd;
        }
      }
      const numStr = masked.slice(start, i);
      // Require CSS "would start an identifier" before consuming a dimension unit (so `1-250ms` leaves `-250ms` as its own signed dimension).
      if (startsCssIdent(masked, i)) {
        const unitStart = i;
        const unitEnd = scanCssIdentEnd(masked, unitStart);
        const unit = decodeCssIdent(masked.slice(unitStart, unitEnd)).toLowerCase();
        i = unitEnd;
        if (unit === "ms" || unit === "s") {
          const numeric = Number(numStr);
          if (numeric !== 0 && !(unit === "ms" && numeric === 0.01)) {
            const line = baseLine + lineAt(lineStarts, start) - 1;
            const tokenHint = ctx.durationHint
              ? `use a generated motion token such as ${ctx.durationHint}`
              : "use a generated motion token";
            findings.push({
              file: relFile,
              line,
              rule: "hardcoded-duration",
              severity: "warn",
              message: `Hard-coded duration ${masked.slice(start, unitEnd)} in ${prop}; ${tokenHint}.`,
            });
          }
        }
      }
      // Always advances past the full number token even without a unit (O(n) linear time).
      continue;
    }

    // Skip full CSS identifiers (including hex-escape terminators like `wide\20 250ms` and `--fast\3a 250ms`).
    if (isCssIdentChar(masked.charCodeAt(i)) || ch === "\\") {
      const identEnd = scanCssIdentEnd(masked, i);
      i = Math.max(identEnd, i + 1);
      continue;
    }

    i += 1;
  }
}

function extractVarTokens(value) {
  const tokens = [];
  for (const m of value.matchAll(/var\(\s*(--[a-z0-9_-]+)/gi)) {
    tokens.push(m[1].toLowerCase());
  }
  return tokens;
}

function splitTopLevelCommas(str) {
  const parts = [];
  let start = 0;
  let depth = 0;
  let quote = "";
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      if (ch === "\\" && i + 1 < str.length) { i += 1; continue; }
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "\\" && i + 1 < str.length) { i += 1; continue; }
    if (ch === "(") depth += 1;
    else if (ch === ")" && depth > 0) depth -= 1;
    else if (ch === "," && depth === 0) {
      parts.push(str.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(str.slice(start));
  return parts;
}

function stripParenthesizedFunctions(str) {
  let out = "";
  let depth = 0;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (ch === "(") { depth += 1; out += " "; continue; }
    if (ch === ")") { if (depth > 0) depth -= 1; out += " "; continue; }
    out += depth === 0 ? ch : " ";
  }
  return out;
}

function isQuietBorderColorValue(value, allowQuietWidthTokens = false) {
  const cleaned = value.replace(/!\s*important$/i, "").trim().toLowerCase();
  if (!cleaned || BORDER_RESET_KEYWORDS.has(cleaned)) return true;
  const vars = extractVarTokens(cleaned);
  if (vars.length > 0) {
    const colorVars = allowQuietWidthTokens ? vars.filter((v) => !QUIET_WIDTH_TOKENS.has(v)) : vars;
    if (colorVars.length === 0) return false;
    return colorVars.every((v) => QUIET_LINE_TOKENS.has(v));
  }
  return false;
}

function hasThickBorderWidth(value) {
  for (const m of value.matchAll(/(?<![a-z0-9_.-])(\d*\.?\d+)(px|rem|em)\b/gi)) {
    const num = Number(m[1]);
    const unit = m[2].toLowerCase();
    if (unit === "px" && num >= 2) return true;
    if ((unit === "rem" || unit === "em") && num >= 0.125) return true;
  }
  return false;
}

function checkSideLineDeclaration(prop, rawValue, baseLine, relFile, findings) {
  const cleaned = maskCssStringsAndUrls(rawValue).replace(/!\s*important$/i, "").trim();
  if (!cleaned) return;
  const lower = cleaned.toLowerCase();

  if (SIDE_BORDER_PROP_RE.test(prop)) {
    if (BORDER_RESET_KEYWORDS.has(lower) || /\b(?:none|hidden|transparent)\b/.test(lower)) return;
    if (/(?:^|\s)0(?:px|rem|em)?(?:\s|$)/.test(lower)) return;
    if (hasThickBorderWidth(lower) || !isQuietBorderColorValue(lower, true)) {
      findings.push({
        file: relFile,
        line: baseLine,
        rule: "side-line",
        severity: "warn",
        message: `Do not draw a one-sided coloured mark with ${prop}; use a soft tint and heading text for selection, or a uniform 1px frame on all four sides (D-105).`,
      });
    }
    return;
  }

  if (SIDE_BORDER_COLOR_PROP_RE.test(prop)) {
    if (isQuietBorderColorValue(lower, false)) return;
    findings.push({
      file: relFile,
      line: baseLine,
      rule: "side-line",
      severity: "warn",
      message: `Do not colour one side with ${prop}; use a soft tint and heading text for selection, or a uniform 1px frame on all four sides (D-105).`,
    });
    return;
  }

  if (SIDE_BORDER_WIDTH_PROP_RE.test(prop)) {
    if (BORDER_RESET_KEYWORDS.has(lower)) return;
    const vars = extractVarTokens(lower);
    const nonQuietVar = vars.length > 0 && vars.some((v) => !QUIET_WIDTH_TOKENS.has(v));
    if (hasThickBorderWidth(lower) || nonQuietVar) {
      findings.push({
        file: relFile,
        line: baseLine,
        rule: "side-line",
        severity: "warn",
        message: `Do not thicken one side with ${prop}; use a soft tint and heading text for selection, or a uniform 1px frame on all four sides (D-105).`,
      });
    }
    return;
  }

  if (TOP_BORDER_PROP_RE.test(prop)) {
    if (BORDER_RESET_KEYWORDS.has(lower) || /\b(?:none|hidden|transparent)\b/.test(lower)) return;
    if (/(?:^|\s)0(?:px|rem|em)?(?:\s|$)/.test(lower)) return;
    if (hasThickBorderWidth(lower) || !isQuietBorderColorValue(lower, true)) {
      findings.push({
        file: relFile,
        line: baseLine,
        rule: "side-line",
        severity: "warn",
        message: `Do not draw a coloured top mark with ${prop}; use a soft tint and heading text for selection, or a uniform 1px frame on all four sides (D-105).`,
      });
    }
    return;
  }

  if (prop === "box-shadow") {
    if (BORDER_RESET_KEYWORDS.has(lower)) return;
    for (const part of splitTopLevelCommas(cleaned)) {
      const p = part.trim().toLowerCase();
      if (!/\binset\b/.test(p)) continue;
      if (/\btransparent\b/.test(p)) continue;
      const withoutInset = p.replace(/\binset\b/g, " ").trim();
      const forLengths = stripParenthesizedFunctions(withoutInset).replace(/#[0-9a-f]{3,8}\b/gi, " ");
      const lens = [...forLengths.matchAll(/(?<![a-z0-9_.-])(-?\d*\.?\d+)(px|rem|em)?(?![a-z0-9_.-])/gi)];
      if (lens.length >= 2) {
        const x = Number(lens[0][1]);
        const y = Number(lens[1][1]);
        const blur = lens.length >= 3 ? Number(lens[2][1]) : 0;
        const oneSidedSide = x !== 0 && y === 0;
        const oneSidedTop = y > 0 && x === 0;
        if ((oneSidedSide || oneSidedTop) && blur === 0 && !isQuietBorderColorValue(withoutInset, false)) {
          findings.push({
            file: relFile,
            line: baseLine,
            rule: "side-line",
            severity: "warn",
            message: `Do not draw a one-sided coloured mark with inset box-shadow; use a soft tint and heading text for selection, or a uniform 1px frame on all four sides (D-105).`,
          });
          return;
        }
      }
    }
  }
}

function checkDeclarationsChunk(chunk, baseLine, relFile, ctx, findings) {
  const lineStarts = buildLineIndex(chunk);
  let parenDepth = 0;
  let quote = "";
  let start = 0;
  const flush = (end) => {
    const seg = chunk.slice(start, end);
    const colonIdx = seg.indexOf(":");
    if (colonIdx === -1) return;
    const prop = seg.slice(0, colonIdx).trim().toLowerCase();
    if (!prop || prop.startsWith("@")) return;
    const valOffset = start + colonIdx + 1;
    const rawVal = chunk.slice(valOffset, end);
    const valBaseLine = baseLine + lineAt(lineStarts, valOffset) - 1;
    checkColorDeclaration(prop, rawVal, valBaseLine, relFile, ctx, findings);
    checkDurationDeclaration(prop, rawVal, valBaseLine, relFile, ctx, findings);
    checkSideLineDeclaration(prop, rawVal, valBaseLine, relFile, findings);
  };

  for (let i = 0; i < chunk.length; i += 1) {
    const ch = chunk[i];
    if (quote) {
      if (ch === "\\" && i + 1 < chunk.length) { i += 1; continue; }
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "\\" && i + 1 < chunk.length) { i += 1; continue; }
    if (ch === "(") { parenDepth += 1; continue; }
    if (ch === ")" && parenDepth > 0) { parenDepth -= 1; continue; }
    if (ch === ";" && parenDepth === 0) {
      flush(i);
      start = i + 1;
    }
  }
  if (start < chunk.length) flush(chunk.length);
}

function splitUnescaped(str, sep) {
  const parts = [];
  let start = 0;
  for (let i = 0; i < str.length; i += 1) {
    if (str[i] === "\\" && i + 1 < str.length) { i += 1; continue; }
    if (str[i] === sep) {
      parts.push(str.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(str.slice(start));
  return parts;
}

function checkLayerNames(layerExpr, exprStart, lineStarts, baseLine, relFile, layerStack, findings) {
  const parts = splitUnescaped(layerExpr, ",");
  let searchFrom = 0;
  const entered = [];
  const insideAnonymous = layerStack.includes("");

  for (const rawPart of parts) {
    const rawName = rawPart.trim();
    const partStart = layerExpr.indexOf(rawPart, searchFrom);
    searchFrom = partStart + rawPart.length;
    if (!rawName) continue;
    // Split layer hierarchy on UNESCAPED dots so `@layer j3\2e feature` stays one identifier (`j3.feature` !== `j3`).
    const segments = splitUnescaped(rawName, ".").map((seg) => decodeCssIdent(seg.trim()));
    entered.push(segments);
    if (insideAnonymous) continue;
    const fullSegments = [...layerStack, ...segments];
    if (fullSegments[0] === "j3") {
      const nameRelOffset = rawPart.indexOf(rawName);
      const line = baseLine + lineAt(lineStarts, exprStart + partStart + Math.max(0, nameRelOffset)) - 1;
      findings.push({
        file: relFile,
        line,
        rule: "core-style-copy",
        severity: "error",
        message: `Do not redeclare core @j3w1/ui cascade layer "${fullSegments.join(".")}"; use scoped consumer styles or tokens.`,
      });
    }
  }
  return entered;
}

// Linear O(n) CSS @import source scanner (no regex backtracking; handles escapes and backslash-newlines).
function scanCssImportSourceEnd(text) {
  let i = 7; // after "@import"
  const n = text.length;
  const wsStart = i;
  while (i < n && /\s/.test(text[i])) i += 1;
  if (i >= n) return -1;

  const scanQuoted = (quote) => {
    i += 1;
    while (i < n) {
      const ch = text[i];
      if (ch === "\\" && i + 1 < n) {
        if (text[i + 1] === "\r" && text[i + 2] === "\n") i += 3;
        else i += 2;
        continue;
      }
      if (ch === quote) return i + 1;
      if (ch === "\n" || ch === "\r") return -1;
      i += 1;
    }
    return -1;
  };

  if (text[i] === '"' || text[i] === "'") {
    return scanQuoted(text[i]);
  }
  if (i === wsStart) return -1;
  if (asciiLower(text.slice(i, i + 4)) === "url(") {
    i += 4;
    while (i < n && /\s/.test(text[i])) i += 1;
    if (i >= n) return -1;
    if (text[i] === '"' || text[i] === "'") {
      const endQuote = scanQuoted(text[i]);
      if (endQuote === -1) return -1;
      i = endQuote;
      while (i < n && /\s/.test(text[i])) i += 1;
      return text[i] === ")" ? i + 1 : -1;
    }
    while (i < n) {
      const ch = text[i];
      if (ch === "\\" && i + 1 < n) { i += 2; continue; }
      if (ch === ")") return i + 1;
      if (ch === "\n" || ch === "\r") return -1;
      i += 1;
    }
    return -1;
  }
  return -1;
}

function checkImportLayerOption(trimmedImport, absStart, lineStarts, baseLine, relFile, layerStack, findings) {
  const afterSrcOffset = scanCssImportSourceEnd(trimmedImport);
  if (afterSrcOffset === -1) return;
  const rest = trimmedImport.slice(afterSrcOffset);
  const layerMatch = rest.match(/^\s*layer\(\s*([^)]+?)\s*\)/i);
  if (!layerMatch) return;
  const innerRel = layerMatch[0].indexOf(layerMatch[1]);
  const innerStart = absStart + afterSrcOffset + innerRel;
  checkLayerNames(layerMatch[1], innerStart, lineStarts, baseLine, relFile, layerStack, findings);
}

// Complete CSS class-identifier scanner with escape decoding (handles `.j3\-button`, `.j3-button\:custom`, `.j3-buttoné`).
function checkSelectorHeader(header, headerStart, lineStarts, baseLine, relFile, ctx, findings) {
  const masked = maskCssStringsAndUrls(header);
  let i = 0;
  const n = masked.length;
  while (i < n) {
    if (masked[i] === "." && i + 1 < n) {
      const dotPos = i;
      i += 1;
      const identStart = i;
      while (i < n) {
        if (masked[i] === "\\" && i + 1 < n) {
          const hex = masked.slice(i + 1).match(/^[0-9a-fA-F]{1,6}(?:\r\n|[ \t\r\n\f])?/);
          i += 1 + (hex ? hex[0].length : 1);
          continue;
        }
        if (isCssIdentChar(masked.charCodeAt(i))) {
          i += 1;
          continue;
        }
        break;
      }
      if (i > identStart) {
        const decoded = decodeCssIdent(masked.slice(identStart, i));
        if (ctx.coreClasses.has(decoded)) {
          const line = baseLine + lineAt(lineStarts, headerStart + dotPos) - 1;
          findings.push({
            file: relFile,
            line,
            rule: "core-style-copy",
            severity: "error",
            message: `Do not copy or restyle core @j3w1/ui class ".${decoded}"; extend via props, slots, tokens or scoped wrapper styles.`,
          });
        }
      }
      continue;
    }
    i += 1;
  }
}

function checkCssBlock(cssText, baseLine, relFile, ctx, findings) {
  const css = maskCssComments(cssText);
  const lineStarts = buildLineIndex(css);
  const n = css.length;
  const layerStack = [];

  function walkRange(startIdx, endIdx) {
    let i = startIdx;
    let stmtStart = startIdx;
    let quote = "";
    let parenDepth = 0;

    while (i < endIdx) {
      const ch = css[i];
      if (quote) {
        if (ch === "\\" && i + 1 < endIdx) { i += 2; continue; }
        if (ch === quote) quote = "";
        i += 1;
        continue;
      }
      if (ch === '"' || ch === "'") { quote = ch; i += 1; continue; }
      if (ch === "\\" && i + 1 < endIdx) { i += 2; continue; }
      if (ch === "(") { parenDepth += 1; i += 1; continue; }
      if (ch === ")" && parenDepth > 0) { parenDepth -= 1; i += 1; continue; }

      if (ch === ";" && parenDepth === 0) {
        const stmt = css.slice(stmtStart, i);
        const trimmed = stmt.trim();
        if (trimmed) {
          const leadingWs = stmt.length - stmt.trimStart().length;
          const absStart = stmtStart + leadingWs;
          if (/^@layer(?=\s|$)/i.test(trimmed)) {
            const expr = trimmed.slice(6);
            checkLayerNames(expr, absStart + 6, lineStarts, baseLine, relFile, layerStack, findings);
          } else if (/^@import(?=\s|["'])/i.test(trimmed)) {
            checkImportLayerOption(trimmed, absStart, lineStarts, baseLine, relFile, layerStack, findings);
          } else if (!trimmed.startsWith("@")) {
            const declLine = baseLine + lineAt(lineStarts, absStart) - 1;
            checkDeclarationsChunk(stmt.trimStart(), declLine, relFile, ctx, findings);
          }
        }
        stmtStart = i + 1;
        i += 1;
        continue;
      }

      if (ch === "{" && parenDepth === 0) {
        const headerRaw = css.slice(stmtStart, i);
        const leadingWs = headerRaw.length - headerRaw.trimStart().length;
        const headerStart = stmtStart + leadingWs;
        const header = headerRaw.trim();

        let depth = 1;
        let j = i + 1;
        let innerQuote = "";
        while (j < endIdx && depth > 0) {
          const c = css[j];
          if (innerQuote) {
            if (c === "\\" && j + 1 < endIdx) { j += 2; continue; }
            if (c === innerQuote) innerQuote = "";
            j += 1;
            continue;
          }
          if (c === '"' || c === "'") { innerQuote = c; j += 1; continue; }
          if (c === "\\" && j + 1 < endIdx) { j += 2; continue; }
          if (c === "{") depth += 1;
          else if (c === "}") depth -= 1;
          j += 1;
        }
        const bodyStart = i + 1;
        const bodyEnd = depth === 0 ? j - 1 : endIdx;

        let pushedLayerCount = 0;
        if (/^@layer(?=\s|$)/i.test(header)) {
          const expr = header.slice(6);
          const names = checkLayerNames(expr, headerStart + 6, lineStarts, baseLine, relFile, layerStack, findings);
          if (names.length === 0) {
            layerStack.push("");
            pushedLayerCount = 1;
          } else if (names.length === 1) {
            for (const seg of names[0]) layerStack.push(seg);
            pushedLayerCount = names[0].length;
          }
        } else if (/^@scope(?=\s|\(|$)/i.test(header)) {
          checkSelectorHeader(header.slice(6), headerStart + 6, lineStarts, baseLine, relFile, ctx, findings);
        } else if (!header.startsWith("@")) {
          checkSelectorHeader(header, headerStart, lineStarts, baseLine, relFile, ctx, findings);
        }

        walkRange(bodyStart, bodyEnd);
        for (let k = 0; k < pushedLayerCount; k += 1) layerStack.pop();

        stmtStart = j;
        i = j;
        continue;
      }

      i += 1;
    }

    const trailing = css.slice(stmtStart, endIdx);
    const trimmed = trailing.trim();
    if (trimmed) {
      const leadingWs = trailing.length - trailing.trimStart().length;
      const absStart = stmtStart + leadingWs;
      if (/^@layer(?=\s|$)/i.test(trimmed)) {
        const expr = trimmed.slice(6);
        checkLayerNames(expr, absStart + 6, lineStarts, baseLine, relFile, layerStack, findings);
      } else if (/^@import(?=\s|["'])/i.test(trimmed)) {
        checkImportLayerOption(trimmed, absStart, lineStarts, baseLine, relFile, layerStack, findings);
      } else if (!trimmed.startsWith("@")) {
        const declLine = baseLine + lineAt(lineStarts, absStart) - 1;
        checkDeclarationsChunk(trailing.trimStart(), declLine, relFile, ctx, findings);
      }
    }
  }

  walkRange(0, n);
}

async function collectFiles(targetPath, files, isExplicitTarget = false) {
  const statFn = isExplicitTarget ? fs.stat : fs.lstat;
  const stat = await statFn(targetPath).catch((error) => {
    throw new CheckError(`Cannot access ${targetPath}: ${error.message}`);
  });
  if (!isExplicitTarget && stat.isSymbolicLink()) return;
  if (stat.isFile()) {
    const ext = path.extname(targetPath).toLowerCase();
    if (CHECKED_EXTENSIONS.has(ext)) {
      files.push(targetPath);
    }
    return;
  }
  if (!stat.isDirectory()) return;
  const entries = await fs.readdir(targetPath, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    await collectFiles(path.join(targetPath, entry.name), files, false);
  }
}

export async function runCheck(options = {}) {
  const metadata = loadCliMetadata();
  const rootDir = path.resolve(options.dir ?? process.cwd());
  const targets = options.paths?.length
    ? options.paths.map((p) => path.resolve(rootDir, p))
    : [rootDir];
  const strict = options.strict === true;

  const files = [];
  for (const target of targets) {
    await collectFiles(target, files, true);
  }
  const uniqueFiles = [...new Set(files)].sort();

  const durationTokens = metadata.durations?.tokens ?? [];
  const sampleDurations = durationTokens
    .filter((t) => t === "--motion-fast" || t === "--motion-regular" || t === "--motion-slow")
    .map((t) => `var(${t})`);
  const durationHint = (sampleDurations.length > 0 ? sampleDurations : durationTokens.slice(0, 3).map((t) => `var(${t})`)).join(", ");

  const ctx = {
    nativeControls: metadata.nativeControls ?? [],
    paletteHex: new Set(metadata.palette?.hex ?? []),
    coreClasses: new Set(metadata.coreClasses ?? []),
    durationHint,
  };

  const findings = [];
  for (const fullPath of uniqueFiles) {
    const relFile = path.relative(rootDir, fullPath).split(path.sep).join("/") || path.basename(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const source = await fs.readFile(fullPath, "utf8");

    if (ext === ".vue") {
      const { templates, styles } = scanDocumentBlocks(source, true);
      for (const tpl of templates) {
        scanMarkupElements(tpl.content, tpl.startLine, relFile, ctx, findings, { isVue: true });
      }
      for (const style of styles) {
        checkCssBlock(style.content, style.startLine, relFile, ctx, findings);
      }
    } else if (STYLE_EXTENSIONS.has(ext)) {
      checkCssBlock(source, 1, relFile, ctx, findings);
    }
  }

  findings.sort((a, b) =>
    a.file.localeCompare(b.file)
    || a.line - b.line
    || a.rule.localeCompare(b.rule)
    || a.message.localeCompare(b.message));

  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warn").length;
  const exitCode = errors > 0 || (strict && warnings > 0) ? 1 : 0;

  return {
    ok: exitCode === 0,
    exitCode,
    summary: {
      files: uniqueFiles.length,
      errors,
      warnings,
    },
    findings,
  };
}

export function formatCheckReport(result) {
  const lines = [];
  for (const finding of result.findings) {
    lines.push(`${finding.file}:${finding.line} [${finding.severity}] ${finding.rule}: ${finding.message}`);
  }
  lines.push(
    `Checked ${result.summary.files} file(s): ${result.summary.errors} error(s), ${result.summary.warnings} warning(s).`,
  );
  return `${lines.join("\n")}\n`;
}
