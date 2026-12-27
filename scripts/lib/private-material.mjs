/* The only place the repository names what must never be published: vendor
   template identifiers, private project/host names, internal tracking markers,
   unlisted font binaries, credentials. AGENTS.md points here instead of
   repeating the words. This file is excluded from its own scan. */

import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { brotliDecompressSync } from "node:zlib";
import postcss from "postcss";
import valueParser from "postcss-value-parser";
import { repoRoot } from "./fs.mjs";

export const SELF = "scripts/lib/private-material.mjs";

/* Case-insensitive, word-boundary where the term is alphabetic. */
export const FORBIDDEN_TERMS = [
  "vuexy",
  "pixinvent",
  "themeselection",
  "@core/",
  "@layouts/",
  "casaelida",
  "dev-casaelida",
  "1688toPL",
  "TradeOps",
  "CE00012345",
];

/* Case-sensitive hostnames and internal tracking markers. Kept here so test
   files do not repeat the literals. */
export const FORBIDDEN_PATTERNS = [
  { pattern: /\bALLY\b/, sample: "ALLY" },
  { pattern: /\bZ11\b/, sample: "Z11" },
  { pattern: /\u2605\d+/, sample: "\u2605294" },
  { pattern: /\u2714\d+/, sample: "\u2714211" },
  { pattern: /\bSPOT-/, sample: "SPOT-12" },
];

export const CREDENTIAL_PATTERNS = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\b(?:eyJ[A-Za-z0-9_-]{10,}\.){2}[A-Za-z0-9_-]{10,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bTELEGRAM_(?:SESSION|API_HASH)\s*["']?\s*[:=]\s*["']?[A-Za-z0-9+/=_-]{16,}/,
  /"session"\s*:\s*"1[A-Za-z0-9+/=_-]{100,}"/,
];

export const FONT_EXTENSIONS = [".ttf", ".otf", ".woff", ".woff2", ".eot"];

/* Generated Orca plugin copies of the four full-glyph Hack Nerd Font WOFF2
   faces: allowed only at these exact paths with byte-for-byte parity to their
   canonical entries in fonts/hack-nerd-font/woff2-full/. */
const ORCA_DIST_FONT_MAP = new Map(
  ["Regular", "Bold", "Italic", "BoldItalic"].map((face) => [
    `ports/orca/dist/fonts/HackNerdFont-${face}.woff2`,
    `fonts/hack-nerd-font/woff2-full/HackNerdFont-${face}.woff2`,
  ]),
);

/* Magic numbers of font containers: wOF2, wOFF, OTTO, TrueType 0x00010000, 'true'. */
const FONT_MAGIC = [
  Buffer.from("wOF2"),
  Buffer.from("wOFF"),
  Buffer.from("OTTO"),
  Buffer.from([0x00, 0x01, 0x00, 0x00]),
  Buffer.from("true"),
];

export const BINARY_EXTENSIONS = [".png", ".webp", ".jpg", ".jpeg", ".gif", ".ico", ".pdf", ".zip", ".gz", ".tar"];
export const IMAGE_EXTENSIONS = [".png", ".webp"];
export const IMAGE_DIRECTORIES = ["references/", "ports/", "docs/assets/readme/"];
export const MAX_FILE_BYTES = 2 * 1024 * 1024;
/* Narrow font exception: listed fonts in fonts/ may be up to 3 MB. */
export const MAX_FONT_FILE_BYTES = 3 * 1024 * 1024;
/* The single specification page and the full Markdown export are large on
   purpose; text gets a higher ceiling, binaries keep the 2 MB one. */
export const MAX_TEXT_FILE_BYTES = 12 * 1024 * 1024;
const TEXT_EXTENSIONS = [".html", ".md", ".json", ".css", ".js", ".mjs", ".txt", ".svg", ".xml"];
const MARKUP_EXTENSIONS = [".html", ".htm", ".vue", ".astro", ".svelte", ".svg", ".xml", ".xhtml"];

const sha256Hex = (buffer) => createHash("sha256").update(buffer).digest("hex");

/* OpenType/TrueType 32-bit big-endian table checksum (spec: pad to 4 bytes). */
const sfntTableChecksum = (buffer, offset, length) => {
  let sum = 0;
  const end = offset + length;
  for (let i = offset; i < end; i += 4) {
    const b0 = buffer[i] ?? 0;
    const b1 = i + 1 < end ? buffer[i + 1] : 0;
    const b2 = i + 2 < end ? buffer[i + 2] : 0;
    const b3 = i + 3 < end ? buffer[i + 3] : 0;
    sum = (sum + (((b0 << 24) >>> 0) | (b1 << 16) | (b2 << 8) | b3)) >>> 0;
  }
  return sum;
};

/* Decode UTF-16BE string records from an OpenType `name` table so private
   terms or credentials stored in Unicode (platform 0) or Windows (platform 3)
   name records are scanned alongside the raw table bytes. */
const extractOpenTypeNameStrings = (table) => {
  if (table.length < 6) return "";
  const format = table.readUInt16BE(0);
  if (format !== 0 && format !== 1) return "";
  const count = table.readUInt16BE(2);
  const storageOffset = table.readUInt16BE(4);
  if (storageOffset > table.length || 6 + count * 12 > storageOffset) return "";
  const decoded = [];
  for (let i = 0; i < count; i += 1) {
    const rec = 6 + i * 12;
    const platformId = table.readUInt16BE(rec);
    const encodingId = table.readUInt16BE(rec + 2);
    const len = table.readUInt16BE(rec + 8);
    const off = table.readUInt16BE(rec + 10);
    const start = storageOffset + off;
    const end = start + len;
    if (end > table.length || len === 0) continue;
    const isUtf16Be = platformId === 0 || (platformId === 3 && (encodingId === 0 || encodingId === 1 || encodingId === 10));
    if (isUtf16Be && len % 2 === 0) {
      const copy = Buffer.from(table.subarray(start, end));
      copy.swap16();
      decoded.push(copy.toString("utf16le"));
    }
  }
  return decoded.join("\n");
};

/* For a verified SFNT TrueType or WOFF2 binary, exclude only the outline
   tables (`glyf` in SFNT; `glyf`/`loca` in WOFF2) when scanning for short text
   tokens (which otherwise collide with random 3-byte coordinate sequences).
   All metadata tables (`name` including UTF-16BE records, `post`, etc.),
   WOFF2 Brotli-compressed extended metadata, private data, trailing bytes, and
   non-SFNT/synthetic font buffers are scanned in full. WOFF2 containers with
   invalid headers or payloads that cannot be decoded within MAX_FONT_FILE_BYTES
   return an explicit scan error along with the raw bytes for inspection. */
const fontPayloadText = (buffer) => {
  if (buffer.length >= 4) {
    const version = buffer.readUInt32BE(0);
    if (version === 0x774f4632) {
      const fail = (reason) => ({ text: buffer.toString("utf8"), error: `WOFF2 scan failed: ${reason}` });
      if (buffer.length < 48) return fail("truncated header");
      const declaredLength = buffer.readUInt32BE(8);
      const numTables = buffer.readUInt16BE(12);
      const totalSfntSize = buffer.readUInt32BE(16);
      const totalCompressedSize = buffer.readUInt32BE(20);
      const metaOffset = buffer.readUInt32BE(28);
      const metaLength = buffer.readUInt32BE(32);
      const metaOrigLength = buffer.readUInt32BE(36);
      const privOffset = buffer.readUInt32BE(40);
      const privLength = buffer.readUInt32BE(44);
      if (declaredLength !== buffer.length) return fail("declared length does not match container");
      if (numTables === 0) return fail("no tables declared");
      if (totalCompressedSize === 0) return fail("empty compressed table stream");
      if (totalSfntSize === 0 || totalSfntSize > MAX_FONT_FILE_BYTES) {
        return fail(`decoded SFNT size ${totalSfntSize} exceeds scan bound ${MAX_FONT_FILE_BYTES}`);
      }
      const readBase128 = (pos) => {
        let acc = 0;
        for (let i = 0; i < 5; i += 1) {
          if (pos >= buffer.length) return null;
          const byte = buffer[pos++];
          if (i === 0 && byte === 0x80) return null;
          if (acc > 0x01ffffff) return null;
          acc = (acc * 128) + (byte & 0x7f);
          if ((byte & 0x80) === 0) return { value: acc, next: pos };
        }
        return null;
      };
      let pos = 48;
      let totalStreamLength = 0;
      const tables = [];
      for (let i = 0; i < numTables; i += 1) {
        if (pos >= buffer.length) return fail("truncated table directory");
        const flags = buffer[pos++];
        const tagIdx = flags & 0x3f;
        let customTag = null;
        if (tagIdx === 0x3f) {
          if (pos + 4 > buffer.length) return fail("truncated custom table tag");
          customTag = buffer.subarray(pos, pos + 4).toString("ascii");
          pos += 4;
        }
        const origLen = readBase128(pos);
        if (!origLen) return fail("invalid UIntBase128 table length");
        pos = origLen.next;
        const transformVersion = (flags >> 6) & 0x03;
        const isGlyfOrLoca = tagIdx === 10 || tagIdx === 11;
        const isName = tagIdx === 5 || customTag === "name";
        const hasTransformLength = isGlyfOrLoca ? transformVersion === 0 : transformVersion !== 0;
        let streamLength = origLen.value;
        if (hasTransformLength) {
          const trLen = readBase128(pos);
          if (!trLen) return fail("invalid UIntBase128 transform length");
          pos = trLen.next;
          streamLength = trLen.value;
        }
        totalStreamLength += streamLength;
        if (totalStreamLength > MAX_FONT_FILE_BYTES) {
          return fail(`decoded table stream exceeds scan bound ${MAX_FONT_FILE_BYTES}`);
        }
        tables.push({ isOutline: isGlyfOrLoca, isName, streamLength });
      }
      const compStart = pos;
      const compEnd = compStart + totalCompressedSize;
      if (compEnd > buffer.length) return fail("compressed table stream exceeds container length");
      if (metaLength > 0 && (metaOffset < compEnd || metaOffset + metaLength > buffer.length)) {
        return fail("extended metadata block out of bounds");
      }
      if (privLength > 0 && (privOffset < compEnd || privOffset + privLength > buffer.length)) {
        return fail("private data block out of bounds");
      }
      if (totalStreamLength === 0) return fail("empty decoded table stream");
      let decompressed;
      try {
        decompressed = brotliDecompressSync(buffer.subarray(compStart, compEnd), {
          maxOutputLength: totalStreamLength,
        });
      } catch {
        return fail("compressed table stream failed bounded Brotli decompression");
      }
      if (decompressed.length !== totalStreamLength) {
        return fail("decoded table stream length does not match table directory");
      }
      const parts = [buffer.subarray(0, compStart)];
      let cursor = 0;
      for (const table of tables) {
        if (!table.isOutline && table.streamLength > 0) {
          const slice = decompressed.subarray(cursor, cursor + table.streamLength);
          parts.push(Buffer.from("\n"), slice);
          if (table.isName) {
            const nameText = extractOpenTypeNameStrings(slice);
            if (nameText) parts.push(Buffer.from("\n"), Buffer.from(nameText, "utf8"));
          }
        }
        cursor += table.streamLength;
      }
      if (metaLength > 0) {
        if (metaOrigLength === 0 || metaOrigLength > MAX_FONT_FILE_BYTES) {
          return fail(`extended metadata original length ${metaOrigLength} exceeds scan bound`);
        }
        let metaDecoded;
        try {
          metaDecoded = brotliDecompressSync(buffer.subarray(metaOffset, metaOffset + metaLength), {
            maxOutputLength: metaOrigLength,
          });
        } catch {
          return fail("extended metadata failed bounded Brotli decompression");
        }
        if (metaDecoded.length !== metaOrigLength) {
          return fail("decoded extended metadata length does not match header");
        }
        parts.push(Buffer.from("\n"), metaDecoded);
      }
      parts.push(Buffer.from("\n"), buffer.subarray(compEnd));
      return { text: Buffer.concat(parts).toString("utf8"), error: null };
    }
    if (buffer.length >= 12 && (version === 0x00010000 || version === 0x74727565)) {
      const numTables = buffer.readUInt16BE(4);
      if (numTables > 0 && 12 + numTables * 16 <= buffer.length) {
        let valid = true;
        let glyf = null;
        let nameTable = null;
        for (let i = 0; i < numTables; i += 1) {
          const off = 12 + i * 16;
          const tag = buffer.subarray(off, off + 4).toString("ascii");
          const checksum = buffer.readUInt32BE(off + 4);
          const offset = buffer.readUInt32BE(off + 8);
          const length = buffer.readUInt32BE(off + 12);
          if (offset + length > buffer.length) {
            valid = false;
            break;
          }
          if (tag === "glyf") {
            if (sfntTableChecksum(buffer, offset, length) !== checksum) {
              valid = false;
              break;
            }
            glyf = { offset, length };
          } else if (tag === "name") {
            nameTable = buffer.subarray(offset, offset + length);
          }
        }
        if (valid && glyf) {
          const parts = [
            buffer.subarray(0, glyf.offset),
            Buffer.from("\n"),
            buffer.subarray(glyf.offset + glyf.length),
          ];
          if (nameTable) {
            const nameText = extractOpenTypeNameStrings(nameTable);
            if (nameText) parts.push(Buffer.from("\n"), Buffer.from(nameText, "utf8"));
          }
          return { text: Buffer.concat(parts).toString("utf8"), error: null };
        }
      }
    }
  }
  return { text: buffer.toString("utf8"), error: null };
};

const termPattern = (term) => {
  const escaped = term.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  const startWord = /^[a-z0-9]/i.test(term);
  const endWord = /[a-z0-9]$/i.test(term);
  return new RegExp(`${startWord ? "\\b" : ""}${escaped}${endWord ? "\\b" : ""}`, "i");
};

const isFontBuffer = (buffer) => FONT_MAGIC.some((magic) => buffer.subarray(0, magic.length).equals(magic));

const isSafeFontsRel = (rel) => {
  if (typeof rel !== "string" || !rel || rel.includes("\\")) return false;
  const normalized = path.posix.normalize(rel);
  return normalized === rel && !normalized.startsWith("../") && normalized !== ".." && !path.posix.isAbsolute(normalized);
};

const isWithinDir = (realFile, realDir) => {
  const rel = path.relative(realDir, realFile);
  return Boolean(rel) && rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
};

/* Resolve the repository root and its fonts/ directory via realpath and verify
   that fonts/ itself stays inside the repository root (rejecting a symlinked
   fonts/ directory that escapes the repo or redirects elsewhere). */
const resolveFontsDir = async (root) => {
  try {
    const realRoot = await fs.realpath(root);
    const expectedFontsDir = path.join(realRoot, "fonts");
    const realFontsDir = await fs.realpath(path.join(root, "fonts"));
    if (!isWithinDir(realFontsDir, realRoot) || realFontsDir !== expectedFontsDir) return null;
    return { realRoot, realFontsDir };
  } catch {
    return null;
  }
};

/* Load the narrow font allow-list from fonts/SHA256SUMS + fonts/manifest.json.
   Only real font files (verified by magic bytes) whose resolved real paths stay
   inside both the repository root and fonts/, appear in BOTH files with matching
   SHA-256, and have a verified sibling licence file inside fonts/ qualify. Any
   missing, escaping, or malformed metadata fails closed (empty allow-list). */
export const loadVerifiedFonts = async (root = repoRoot) => {
  const verified = new Map();
  const fontsDirs = await resolveFontsDir(root);
  if (!fontsDirs) return verified;
  const { realRoot, realFontsDir } = fontsDirs;
  let sumsText;
  let manifest;
  try {
    sumsText = await fs.readFile(path.join(realFontsDir, "SHA256SUMS"), "utf8");
    manifest = JSON.parse(await fs.readFile(path.join(realFontsDir, "manifest.json"), "utf8"));
  } catch {
    return verified;
  }

  const sums = new Map();
  for (const rawLine of sumsText.split(/\r?\n/)) {
    if (!rawLine) continue;
    const match = /^([0-9a-f]{64})  (.+)$/.exec(rawLine);
    if (!match || !isSafeFontsRel(match[2])) return new Map();
    sums.set(match[2], match[1]);
  }

  if (!Array.isArray(manifest?.families)) return new Map();
  for (const family of manifest.families) {
    if (!isSafeFontsRel(family?.licence) || !Array.isArray(family?.files)) continue;
    const licenceHash = sums.get(family.licence);
    if (!licenceHash) continue;
    let licenceBytes;
    try {
      const realLicence = await fs.realpath(path.join(root, "fonts", family.licence));
      if (!isWithinDir(realLicence, realRoot) || !isWithinDir(realLicence, realFontsDir)) continue;
      licenceBytes = await fs.readFile(realLicence);
    } catch {
      continue;
    }
    if (sha256Hex(licenceBytes) !== licenceHash) continue;
    const familyDir = path.posix.dirname(family.licence);
    if (!familyDir || familyDir === ".") continue;

    for (const entry of family.files) {
      if (!isSafeFontsRel(entry?.path)) continue;
      if (!FONT_EXTENSIONS.includes(path.posix.extname(entry.path).toLowerCase())) continue;
      if (!entry.path.startsWith(`${familyDir}/`)) continue;
      if (typeof entry.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(entry.sha256)) continue;
      if (sums.get(entry.path) !== entry.sha256) continue;
      let entryBytes;
      try {
        const realEntry = await fs.realpath(path.join(root, "fonts", entry.path));
        if (!isWithinDir(realEntry, realRoot) || !isWithinDir(realEntry, realFontsDir)) continue;
        entryBytes = await fs.readFile(realEntry);
      } catch {
        continue;
      }
      if (!isFontBuffer(entryBytes)) continue;
      if (sha256Hex(entryBytes) !== entry.sha256) continue;
      verified.set(`fonts/${entry.path}`, {
        sha256: entry.sha256,
        licence: `fonts/${family.licence}`,
      });
    }
  }
  return verified;
};

/* Check a single @font-face url(...) value. Only relative URLs that stay inside
   the repo and point to a verified font listed in fonts/ are permitted. A built
   site addresses its own files from the root, so there fromRoot decides. */
const isAllowedFontUrl = (file, rawUrl, verifiedFonts) => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) || trimmed.startsWith("//")) return false;
  const withoutQuery = trimmed.split(/[?#]/)[0];
  if (!withoutQuery || withoutQuery.includes("\\")) return false;
  if (withoutQuery.startsWith("/")) return Boolean(verifiedFonts.fromRoot?.(path.posix.normalize(withoutQuery)));
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), withoutQuery));
  if (resolved.startsWith("../") || resolved === ".." || path.posix.isAbsolute(resolved)) return false;
  return verifiedFonts.has(resolved);
};

/* Extract every balanced `@font-face ... { ... }` block from non-CSS text while
   tolerating CSS whitespace and block comments between `@font-face` and `{` and
   respecting CSS quotes, backslash escapes, and block comments inside the body.
   Returns null on unterminated comments or `@font-face {` blocks (fail closed). */
const extractFontFaceBlocks = (text) => {
  const blocks = [];
  const re = /@font-face(?![a-z0-9_-])/gi;
  let match;
  while ((match = re.exec(text)) !== null) {
    const start = match.index;
    let j = start + match[0].length;
    while (j < text.length) {
      if (/\s/.test(text[j])) {
        j += 1;
        continue;
      }
      if (text[j] === "/" && text[j + 1] === "*") {
        const endComment = text.indexOf("*/", j + 2);
        if (endComment < 0) return null;
        j = endComment + 2;
        continue;
      }
      break;
    }
    if (text[j] !== "{") continue;
    let i = j + 1;
    let depth = 1;
    let quote = null;
    while (i < text.length && depth > 0) {
      const ch = text[i];
      if (quote) {
        if (ch === "\\") {
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
        i += 1;
        continue;
      }
      if (ch === "/" && text[i + 1] === "*") {
        const endComment = text.indexOf("*/", i + 2);
        if (endComment < 0) return null;
        i = endComment + 2;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        i += 1;
        continue;
      }
      if (ch === "{") depth += 1;
      else if (ch === "}") depth -= 1;
      i += 1;
    }
    if (depth !== 0 || quote) return null;
    blocks.push(text.slice(start, i));
    re.lastIndex = i;
  }
  return blocks;
};

/* Extract `<style>...</style>` CSS bodies from HTML/Vue/Astro documents so
   PostCSS parses embedded stylesheets directly (including comments anywhere
   valid CSS allows them). Returns the extracted CSS bodies and the text with
   matched style elements blanked out so outer text is still scanned. */
const extractEmbeddedStyles = (text) => {
  const styleBodies = [];
  const remainder = text.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_full, body) => {
    if (/@font-face/i.test(body)) styleBodies.push(body);
    return " ";
  });
  return { styleBodies, remainder };
};

/* Parse a CSS `src` descriptor value with postcss-value-parser and verify EVERY
   url(...) reference resolves to a verified relative font inside fonts/. */
const validateFontFaceSrcValue = (file, value, verifiedFonts) => {
  const parsed = valueParser(value);
  let valid = true;
  parsed.walk((node) => {
    if (!valid) return false;
    if (node.type === "function" && node.value.toLowerCase() === "url") {
      if (node.unclosed) {
        valid = false;
        return false;
      }
      const meaningful = node.nodes.filter((n) => n.type !== "space" && n.type !== "comment");
      if (!meaningful.length) {
        valid = false;
        return false;
      }
      let rawUrl;
      if (meaningful.length === 1 && meaningful[0].type === "string") {
        if (meaningful[0].unclosed) {
          valid = false;
          return false;
        }
        rawUrl = meaningful[0].value;
      } else if (meaningful.every((n) => n.type === "word" || n.type === "div")) {
        // Unquoted URL must not contain whitespace between tokens.
        const inner = node.nodes.slice(
          node.nodes.indexOf(meaningful[0]),
          node.nodes.lastIndexOf(meaningful.at(-1)) + 1,
        );
        if (inner.some((n) => n.type === "space" || n.type === "comment")) {
          valid = false;
          return false;
        }
        rawUrl = valueParser.stringify(inner);
      } else {
        valid = false;
        return false;
      }
      if (!isAllowedFontUrl(file, rawUrl, verifiedFonts)) {
        valid = false;
        return false;
      }
      return false;
    }
    if (node.type === "word" && /^url\(/i.test(node.value)) {
      valid = false;
      return false;
    }
  });
  return valid;
};

const validateCssSnippets = (file, snippets, verifiedFonts) => {
  for (const css of snippets) {
    let ast;
    try {
      ast = postcss.parse(css);
    } catch {
      return true;
    }
    let bad = false;
    ast.walkAtRules(/^font-face$/i, (atRule) => {
      atRule.walkDecls(/^src$/i, (decl) => {
        if (!validateFontFaceSrcValue(file, decl.value, verifiedFonts)) bad = true;
      });
    });
    if (bad) return true;
  }
  return false;
};

const hasInvalidFontFace = (file, ext, text, verifiedFonts) => {
  if (!/@font-face/i.test(text)) return false;
  if (ext === ".css") return validateCssSnippets(file, [text], verifiedFonts);
  let scanText = text;
  if (MARKUP_EXTENSIONS.includes(ext)) {
    const { styleBodies, remainder } = extractEmbeddedStyles(text);
    if (validateCssSnippets(file, styleBodies, verifiedFonts)) return true;
    scanText = remainder;
  }
  const blocks = extractFontFaceBlocks(scanText);
  if (blocks === null) return true;
  return validateCssSnippets(file, blocks, verifiedFonts);
};

/* The fonts of a built tree that are byte for byte a font listed in fonts/. A
   build renames them, so the checksum decides, never the name. */
export const builtFontFiles = async (files) => {
  const listed = new Set([...(await loadVerifiedFonts()).values()].map((font) => font.sha256));
  return new Set(files.filter(({ file, buffer }) =>
    FONT_EXTENSIONS.includes(path.extname(file).toLowerCase()) && listed.has(sha256Hex(buffer))).map(({ file }) => file));
};

/* Scans repo-relative files. Returns an array of { file, problem }. builtFonts:
   what builtFontFiles found in a built tree; its CSS may point to these only, by
   a relative address or by the exact one under the site's base. */
export const scanFiles = async (files, { textOnly = false, root = repoRoot, builtFonts } = {}) => {
  const verifiedFonts = await loadVerifiedFonts(root);
  const base = builtFonts ? `${JSON.parse(await fs.readFile(path.join(repoRoot, "theme.json"), "utf8")).site.base}/` : "";
  const cssFonts = builtFonts
    ? { has: (file) => builtFonts.has(file), fromRoot: (url) => url.startsWith(base) && builtFonts.has(url.slice(base.length)) }
    : verifiedFonts;
  const fontsDirs = await resolveFontsDir(root);
  const findings = [];
  for (const file of files) {
    if (file === SELF) continue;
    const ext = path.extname(file).toLowerCase();
    const full = path.join(root, file);
    const buffer = await fs.readFile(full);
    const listedFont = file.startsWith("fonts/") ? verifiedFonts.get(file) : undefined;
    let isApprovedFont = Boolean(builtFonts?.has(file));
    if (listedFont && fontsDirs && isFontBuffer(buffer) && sha256Hex(buffer) === listedFont.sha256) {
      const realFull = await fs.realpath(full).catch(() => null);
      isApprovedFont = Boolean(
        realFull && isWithinDir(realFull, fontsDirs.realRoot) && isWithinDir(realFull, fontsDirs.realFontsDir),
      );
    } else if (fontsDirs && isFontBuffer(buffer)) {
      const canonicalFont = ORCA_DIST_FONT_MAP.get(file);
      const expectedFont = canonicalFont ? verifiedFonts.get(canonicalFont) : undefined;
      if (expectedFont && sha256Hex(buffer) === expectedFont.sha256) {
        const expectedDir = path.join(fontsDirs.realRoot, "ports", "orca", "dist", "fonts");
        const realFull = await fs.realpath(full).catch(() => null);
        const realDir = await fs.realpath(path.join(root, "ports/orca/dist/fonts")).catch(() => null);
        isApprovedFont = Boolean(
          realFull && realDir && realDir === expectedDir && isWithinDir(realFull, expectedDir),
        );
      }
    }

    const limit = isApprovedFont
      ? MAX_FONT_FILE_BYTES
      : TEXT_EXTENSIONS.includes(ext)
        ? MAX_TEXT_FILE_BYTES
        : MAX_FILE_BYTES;
    if (buffer.length > limit) findings.push({ file, problem: `exceeds ${limit} bytes` });

    if (!isApprovedFont) {
      if (FONT_EXTENSIONS.includes(ext)) findings.push({ file, problem: "font binary by extension" });
      if (isFontBuffer(buffer)) findings.push({ file, problem: "font binary by magic bytes" });
    }
    if (IMAGE_EXTENSIONS.includes(ext) && !IMAGE_DIRECTORIES.some((dir) => file.startsWith(dir))) {
      findings.push({ file, problem: "images belong under references/, ports/*/evidence/, or docs/assets/readme/" });
    }
    if (BINARY_EXTENSIONS.includes(ext)) continue;

    const fontPayload = isApprovedFont ? fontPayloadText(buffer) : null;
    if (fontPayload?.error) findings.push({ file, problem: fontPayload.error });
    const text = fontPayload ? fontPayload.text : buffer.toString("utf8");
    const isBinaryPayload = buffer.includes(0);
    if (textOnly && isBinaryPayload) {
      if (isApprovedFont) {
        for (const term of FORBIDDEN_TERMS) {
          if (termPattern(term).test(text)) findings.push({ file, problem: `contains forbidden term (see ${SELF})` });
        }
        for (const { pattern } of FORBIDDEN_PATTERNS) {
          if (pattern.test(text)) findings.push({ file, problem: `contains forbidden term (see ${SELF})` });
        }
        for (const pattern of CREDENTIAL_PATTERNS) {
          if (pattern.test(text)) findings.push({ file, problem: `matches credential pattern ${pattern}` });
        }
      }
      continue;
    }

    for (const term of FORBIDDEN_TERMS) {
      if (termPattern(term).test(text)) findings.push({ file, problem: `contains forbidden term (see ${SELF})` });
    }
    for (const { pattern } of FORBIDDEN_PATTERNS) {
      if (pattern.test(text)) findings.push({ file, problem: `contains forbidden term (see ${SELF})` });
    }
    for (const pattern of CREDENTIAL_PATTERNS) {
      if (pattern.test(text)) findings.push({ file, problem: `matches credential pattern ${pattern}` });
    }
    if (hasInvalidFontFace(file, ext, text, cssFonts)) {
      findings.push({ file, problem: "@font-face src may contain local() or relative repo URLs to listed fonts only" });
    }
    if (/data:(?:font|application\/(?:x-)?font|application\/octet-stream;base64,d09G)/i.test(text)) findings.push({ file, problem: "embedded font data URI" });
    if (/https?:\/\/j3w1\.github\.io\/(?!theme\/)/.test(text)) findings.push({ file, problem: "links to the user site outside /theme/ (no live imports from j3w1.github.io)" });
  }
  return findings;
};
