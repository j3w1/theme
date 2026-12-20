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

// Supported consumer app syntaxes: Vue SFC, CSS, and HTML.
const CHECKED_EXTENSIONS = new Set([
  ".vue",
  ".css",
  ".html",
]);

const STYLE_EXTENSIONS = new Set([".css"]);
const MARKUP_EXTENSIONS = new Set([".html"]);

const COLOR_PROPERTY_RE = /^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?(?:-color)?|outline(?:-color)?|fill|stroke|accent-color|caret-color|text-decoration(?:-color)?|text-emphasis(?:-color)?|column-rule(?:-color)?|box-shadow|text-shadow|stop-color|flood-color|lighting-color|scrollbar-color)$/;
const DURATION_PROPERTY_RE = /^(?:transition(?:-duration|-delay)?|animation(?:-duration|-delay)?)$/;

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
  // ASCII-only lowercasing preserves exact UTF-16 length and offsets.
  return str.replace(/[A-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 32));
}

function normalizeHex(raw) {
  const lower = raw.toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(lower)) {
    return `#${lower[1]}${lower[1]}${lower[2]}${lower[2]}${lower[3]}${lower[3]}`;
  }
  if (/^#[0-9a-f]{4}$/.test(lower)) {
    return `#${lower[1]}${lower[1]}${lower[2]}${lower[2]}${lower[3]}${lower[3]}${lower[4]}${lower[4]}`;
  }
  return lower;
}

function maskPreserveNewlines(text, regex) {
  return text.replace(regex, (match) => match.replace(/[^\n]/g, " "));
}

function maskUtf16Range(units, start, end) {
  for (let i = start; i < end; i += 1) {
    if (units[i] !== "\n") units[i] = " ";
  }
}

function lineNumberAt(text, offset) {
  let line = 1;
  for (let i = 0; i < offset; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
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
  let j = idx + prefix.length;
  while (j < lower.length && /\s/.test(lower[j])) j += 1;
  return lower[j] === ">" ? j + 1 : -1;
}

function isTagStartAt(source, idx) {
  const next = source[idx + 1];
  return Boolean(next && /[a-zA-Z]/.test(next));
}

// Single-pass raw-text-aware scanner for HTML and Vue SFCs.
// Tracks comments, <script>, <style>, and <template> together using exact UTF-16 offsets.
function scanDocumentBlocks(source, isVue) {
  const lower = asciiLower(source);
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
    // Skip Vue mustache interpolations `{{ ... }}` so `{{ "<textarea>" }}` never starts a raw-text element.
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
      const tag = lower.slice(i + 1, nameEnd);
      const selfClosing = source[tagEnd - 1] === "/";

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
            startLine: lineNumberAt(source, contentStart),
          });
        }
        maskUtf16Range(markupUnits, i, closeEnd);
        i = closeEnd;
        continue;
      }

      if (tag === "textarea" || tag === "title") {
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
          // Mask only the raw text inside <textarea>/<title> so the <textarea> opening tag itself is still checked.
          maskUtf16Range(markupUnits, contentStart, closeStart);
          i = closeEnd;
          continue;
        }
        i = tagEnd + 1;
        continue;
      }

      if (isVue && tag === "template" && !selfClosing) {
        const contentStart = tagEnd + 1;
        const startLine = lineNumberAt(source, contentStart);
        let depth = 1;
        let cursor = contentStart;
        while (cursor < source.length && depth > 0) {
          if (lower.startsWith("<!--", cursor)) {
            const end = source.indexOf("-->", cursor + 4);
            cursor = end === -1 ? source.length : end + 3;
            continue;
          }
          // Skip Vue mustache interpolations `{{ ... }}` so `{{ a<b }}` never starts a fake tag.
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
              const nestedTag = lower.slice(cursor + 1, nestedNameEnd);
              if (nestedTag === "template" && source[nestedEnd - 1] !== "/") {
                depth += 1;
              } else if ((nestedTag === "textarea" || nestedTag === "title") && source[nestedEnd - 1] !== "/") {
                // Skip raw-text element body so literal `</template>` inside `<textarea>` never ends the enclosing template.
                let rawCursor = nestedEnd + 1;
                while (rawCursor < source.length) {
                  const rawClose = matchClosingTagAt(lower, rawCursor, nestedTag);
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
    let value = "";
    let valueOffset = attrBaseOffset + nameStart;
    if (attrText[i] === "=") {
      i += 1;
      while (i < n && /\s/.test(attrText[i])) i += 1;
      if (attrText[i] === '"' || attrText[i] === "'") {
        const quote = attrText[i];
        i += 1;
        const valStart = i;
        while (i < n && attrText[i] !== quote) i += 1;
        value = attrText.slice(valStart, i);
        valueOffset = attrBaseOffset + valStart;
        if (attrText[i] === quote) i += 1;
      } else {
        const valStart = i;
        while (i < n && !/[\s"'=<>`]/.test(attrText[i])) i += 1;
        value = attrText.slice(valStart, i);
        valueOffset = attrBaseOffset + valStart;
      }
    }
    attrs.push({ name, value, valueOffset });
  }
  return attrs;
}

function maskTemplateCommentsAndRawText(markup, isVue = false) {
  const { maskedHtmlMarkup } = scanDocumentBlocks(markup, isVue);
  return maskedHtmlMarkup;
}

function scanMarkupElements(markup, baseLine, relFile, ctx, findings, options = {}) {
  const { alreadyMasked = false, isVue = false } = options;
  const cleaned = alreadyMasked ? markup : maskTemplateCommentsAndRawText(markup, isVue);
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
    const tag = asciiLower(cleaned.slice(i + 1, nameEnd));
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
            line: baseLine + lineNumberAt(cleaned, i) - 1,
            rule: "native-control",
            severity: "error",
            message,
          });
        }
      }
    }

    for (const attr of attrs) {
      if (attr.name !== "style") continue;
      const line = baseLine + lineNumberAt(cleaned, attr.valueOffset) - 1;
      checkDeclarationsChunk(maskCssComments(attr.value), line, relFile, ctx, findings);
    }

    i = tagEnd + 1;
  }
}

// Quote-aware UTF-16 CSS comment masker: preserves exact UTF-16 offsets even with emojis.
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

function maskCssStringsAndUrls(text) {
  let out = maskPreserveNewlines(text, /url\(\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)]*)\s*\)/gi);
  out = maskPreserveNewlines(out, /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g);
  return out;
}

function stripVarTokenNamesPreserveFallbacks(value) {
  return value.replace(/\bvar\(\s*--[a-z0-9_-]+/gi, (m) => m.replace(/[^\n]/g, " "));
}

function checkColorDeclaration(prop, rawValue, baseLine, relFile, ctx, findings) {
  const masked = maskCssStringsAndUrls(rawValue);

  for (const match of masked.matchAll(/(?<![a-z0-9_-])#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})(?![a-z0-9_-])/gi)) {
    const rawHex = match[0];
    const normalized = normalizeHex(rawHex);
    const line = baseLine + lineNumberAt(masked, match.index) - 1;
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
    const line = baseLine + lineNumberAt(masked, match.index) - 1;
    findings.push({
      file: relFile,
      line,
      rule: "palette-color",
      severity: "error",
      message: `Hard-coded colour function "${match[0]}"; use a semantic CSS token var(--...).`,
    });
  }

  if (COLOR_PROPERTY_RE.test(prop)) {
    const forNamed = stripVarTokenNamesPreserveFallbacks(masked);
    for (const match of forNamed.matchAll(/(?<![a-z0-9_-])([a-z]+)(?![a-z0-9_(-])/gi)) {
      const word = match[1].toLowerCase();
      if (!CSS_NAMED_COLORS.has(word)) continue;
      const line = baseLine + lineNumberAt(forNamed, match.index) - 1;
      findings.push({
        file: relFile,
        line,
        rule: "palette-color",
        severity: "error",
        message: `Named colour "${match[1]}" is outside the approved j3w1 token palette; use a semantic CSS token var(--...).`,
      });
    }
  }
}

function checkDurationDeclaration(prop, rawValue, baseLine, relFile, ctx, findings) {
  if (!DURATION_PROPERTY_RE.test(prop)) return;
  const masked = maskCssStringsAndUrls(rawValue);
  const inspectable = stripVarTokenNamesPreserveFallbacks(masked);

  // Match signed/unsigned CSS numbers including leading-dot and scientific notation (`-.5s`, `1e+2ms`).
  for (const match of inspectable.matchAll(/(?<![a-z0-9_.+-])([+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?)(ms|s)(?![a-z0-9_-])/gi)) {
    const numeric = Number(match[1]);
    const unit = match[2].toLowerCase();
    if (numeric === 0) continue;
    if (unit === "ms" && numeric === 0.01) continue;
    const line = baseLine + lineNumberAt(inspectable, match.index) - 1;
    const tokenHint = ctx.durationHint
      ? `use a generated motion token such as ${ctx.durationHint}`
      : "use a generated motion token";
    findings.push({
      file: relFile,
      line,
      rule: "hardcoded-duration",
      severity: "warn",
      message: `Hard-coded duration ${match[0]} in ${prop}; ${tokenHint}.`,
    });
  }
}

function checkDeclarationsChunk(chunk, baseLine, relFile, ctx, findings) {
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
    const valBaseLine = baseLine + lineNumberAt(chunk, valOffset) - 1;
    checkColorDeclaration(prop, rawVal, valBaseLine, relFile, ctx, findings);
    if (!prop.startsWith("--")) {
      checkDurationDeclaration(prop, rawVal, valBaseLine, relFile, ctx, findings);
    }
  };

  for (let i = 0; i < chunk.length; i += 1) {
    const ch = chunk[i];
    if (quote) {
      if (ch === "\\" && i + 1 < chunk.length) { i += 1; continue; }
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "(") { parenDepth += 1; continue; }
    if (ch === ")" && parenDepth > 0) { parenDepth -= 1; continue; }
    if (ch === ";" && parenDepth === 0) {
      flush(i);
      start = i + 1;
    }
  }
  if (start < chunk.length) flush(chunk.length);
}

function checkLayerNames(layerExpr, exprStart, css, baseLine, relFile, layerStack, findings) {
  const parts = layerExpr.split(",");
  let searchFrom = 0;
  const entered = [];
  const insideAnonymous = layerStack.includes("");

  for (const rawPart of parts) {
    const name = rawPart.trim();
    const partStart = layerExpr.indexOf(rawPart, searchFrom);
    searchFrom = partStart + rawPart.length;
    if (!name) continue;
    entered.push(name);
    if (insideAnonymous) continue;
    const fullName = layerStack.length > 0 ? `${layerStack.join(".")}.${name}` : name;
    if (fullName === "j3" || fullName.startsWith("j3.")) {
      const nameRelOffset = rawPart.indexOf(name);
      const line = baseLine + lineNumberAt(css, exprStart + partStart + Math.max(0, nameRelOffset)) - 1;
      findings.push({
        file: relFile,
        line,
        rule: "core-style-copy",
        severity: "error",
        message: `Do not redeclare core @j3w1/ui cascade layer "${fullName}"; use scoped consumer styles or tokens.`,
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
  // `url(...)` requires whitespace after `@import` (`@importurl(...)` is an unknown at-keyword).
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

function checkImportLayerOption(trimmedImport, absStart, css, baseLine, relFile, layerStack, findings) {
  const afterSrcOffset = scanCssImportSourceEnd(trimmedImport);
  if (afterSrcOffset === -1) return;
  const rest = trimmedImport.slice(afterSrcOffset);
  const layerMatch = rest.match(/^\s*layer\(\s*([^)]+?)\s*\)/i);
  if (!layerMatch) return;
  const innerRel = layerMatch[0].indexOf(layerMatch[1]);
  const innerStart = absStart + afterSrcOffset + innerRel;
  checkLayerNames(layerMatch[1], innerStart, css, baseLine, relFile, layerStack, findings);
}

function checkSelectorHeader(header, headerStart, css, baseLine, relFile, ctx, findings) {
  const masked = maskCssStringsAndUrls(header);
  for (const match of masked.matchAll(/\.(j3-[a-z0-9][a-z0-9_-]*)(?![a-z0-9_-])/g)) {
    const cls = match[1];
    if (!ctx.coreClasses.has(cls)) continue;
    const line = baseLine + lineNumberAt(css, headerStart + match.index) - 1;
    findings.push({
      file: relFile,
      line,
      rule: "core-style-copy",
      severity: "error",
      message: `Do not copy or restyle core @j3w1/ui class ".${cls}"; extend via props, slots, tokens or scoped wrapper styles.`,
    });
  }
}

function checkCssBlock(cssText, baseLine, relFile, ctx, findings) {
  const css = maskCssComments(cssText);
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
            checkLayerNames(expr, absStart + 6, css, baseLine, relFile, layerStack, findings);
          } else if (/^@import(?=\s|["'])/i.test(trimmed)) {
            checkImportLayerOption(trimmed, absStart, css, baseLine, relFile, layerStack, findings);
          } else if (!trimmed.startsWith("@")) {
            const declLine = baseLine + lineNumberAt(css, absStart) - 1;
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
          if (c === "{") depth += 1;
          else if (c === "}") depth -= 1;
          j += 1;
        }
        const bodyStart = i + 1;
        const bodyEnd = depth === 0 ? j - 1 : endIdx;

        let pushedLayer = false;
        if (/^@layer(?=\s|$)/i.test(header)) {
          const expr = header.slice(6);
          const names = checkLayerNames(expr, headerStart + 6, css, baseLine, relFile, layerStack, findings);
          if (names.length === 0) {
            layerStack.push("");
            pushedLayer = true;
          } else if (names.length === 1) {
            layerStack.push(names[0]);
            pushedLayer = true;
          }
        } else if (/^@scope(?=\s|\(|$)/i.test(header)) {
          checkSelectorHeader(header.slice(6), headerStart + 6, css, baseLine, relFile, ctx, findings);
        } else if (!header.startsWith("@")) {
          checkSelectorHeader(header, headerStart, css, baseLine, relFile, ctx, findings);
        }

        walkRange(bodyStart, bodyEnd);
        if (pushedLayer) layerStack.pop();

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
        checkLayerNames(expr, absStart + 6, css, baseLine, relFile, layerStack, findings);
      } else if (/^@import(?=\s|["'])/i.test(trimmed)) {
        checkImportLayerOption(trimmed, absStart, css, baseLine, relFile, layerStack, findings);
      } else if (!trimmed.startsWith("@")) {
        const declLine = baseLine + lineNumberAt(css, absStart) - 1;
        checkDeclarationsChunk(trailing.trimStart(), declLine, relFile, ctx, findings);
      }
    }
  }

  walkRange(0, n);
}

async function collectFiles(targetPath, files) {
  const stat = await fs.lstat(targetPath).catch((error) => {
    throw new CheckError(`Cannot access ${targetPath}: ${error.message}`);
  });
  if (stat.isSymbolicLink()) return;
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
    await collectFiles(path.join(targetPath, entry.name), files);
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
    await collectFiles(target, files);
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
    } else if (MARKUP_EXTENSIONS.has(ext)) {
      const { styles, maskedHtmlMarkup } = scanDocumentBlocks(source, false);
      scanMarkupElements(maskedHtmlMarkup, 1, relFile, ctx, findings, { alreadyMasked: true, isVue: false });
      for (const style of styles) {
        checkCssBlock(style.content, style.startLine, relFile, ctx, findings);
      }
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
