/* The only place the repository names what must never be published: vendor
   template identifiers, private project/host names, internal tracking markers,
   unlisted font binaries, credentials. AGENTS.md points here instead of
   repeating the words. This file is excluded from its own scan. */

import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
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
export const IMAGE_DIRECTORIES = ["references/", "ports/"];
export const MAX_FILE_BYTES = 2 * 1024 * 1024;
/* Narrow font exception: listed fonts in fonts/ may be up to 3 MB. */
export const MAX_FONT_FILE_BYTES = 3 * 1024 * 1024;
/* The single specification page and the full Markdown export are large on
   purpose; text gets a higher ceiling, binaries keep the 2 MB one. */
export const MAX_TEXT_FILE_BYTES = 12 * 1024 * 1024;
const TEXT_EXTENSIONS = [".html", ".md", ".json", ".css", ".js", ".mjs", ".txt", ".svg", ".xml"];

const sha256Hex = (buffer) => createHash("sha256").update(buffer).digest("hex");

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

/* Load the narrow font allow-list from fonts/SHA256SUMS + fonts/manifest.json.
   Only font files inside fonts/ that appear in BOTH with matching SHA-256 and
   have a verified sibling licence file in the same family folder qualify.
   Any missing or malformed metadata fails closed (empty allow-list). */
export const loadVerifiedFonts = async (root = repoRoot) => {
  const verified = new Map();
  let sumsText;
  let manifest;
  try {
    sumsText = await fs.readFile(path.join(root, "fonts", "SHA256SUMS"), "utf8");
    manifest = JSON.parse(await fs.readFile(path.join(root, "fonts", "manifest.json"), "utf8"));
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
      licenceBytes = await fs.readFile(path.join(root, "fonts", family.licence));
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
      verified.set(`fonts/${entry.path}`, {
        sha256: entry.sha256,
        licence: `fonts/${family.licence}`,
      });
    }
  }
  return verified;
};

/* Check a single @font-face url(...) value. Only relative URLs that stay inside
   the repo and point to a verified font listed in fonts/ are permitted. */
const isAllowedFontUrl = (file, rawUrl, verifiedFonts) => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) || trimmed.startsWith("//") || trimmed.startsWith("/")) return false;
  const withoutQuery = trimmed.split(/[?#]/)[0];
  if (!withoutQuery || withoutQuery.includes("\\")) return false;
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), withoutQuery));
  if (resolved.startsWith("../") || resolved === ".." || path.posix.isAbsolute(resolved)) return false;
  return verifiedFonts.has(resolved);
};

/* Scans repo-relative files. Returns an array of { file, problem }. */
export const scanFiles = async (files, { textOnly = false, root = repoRoot } = {}) => {
  const verifiedFonts = await loadVerifiedFonts(root);
  const findings = [];
  for (const file of files) {
    if (file === SELF) continue;
    const ext = path.extname(file).toLowerCase();
    const full = path.join(root, file);
    const buffer = await fs.readFile(full);
    const listedFont = file.startsWith("fonts/") ? verifiedFonts.get(file) : undefined;
    const isApprovedFont = Boolean(listedFont && sha256Hex(buffer) === listedFont.sha256);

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
      findings.push({ file, problem: "images belong under references/ or ports/*/evidence/" });
    }
    if (isApprovedFont || BINARY_EXTENSIONS.includes(ext)) continue;
    if (textOnly && buffer.includes(0)) continue;
    const text = buffer.toString("utf8");
    for (const term of FORBIDDEN_TERMS) {
      if (termPattern(term).test(text)) findings.push({ file, problem: `contains forbidden term (see ${SELF})` });
    }
    for (const { pattern } of FORBIDDEN_PATTERNS) {
      if (pattern.test(text)) findings.push({ file, problem: `contains forbidden term (see ${SELF})` });
    }
    for (const pattern of CREDENTIAL_PATTERNS) {
      if (pattern.test(text)) findings.push({ file, problem: `matches credential pattern ${pattern}` });
    }
    if (/@font-face/i.test(text)) {
      for (const src of text.matchAll(/src\s*:\s*([^;}]+)/gi)) {
        const value = src[1];
        if (!/url\(/i.test(value)) continue;
        const urls = [...value.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s"']+))\s*\)/gi)];
        if (!urls.length || urls.some((m) => !isAllowedFontUrl(file, m[1] ?? m[2] ?? m[3] ?? "", verifiedFonts))) {
          findings.push({ file, problem: "@font-face src may contain local() or relative repo URLs to listed fonts only" });
        }
      }
    }
    if (/data:(?:font|application\/(?:x-)?font|application\/octet-stream;base64,d09G)/i.test(text)) findings.push({ file, problem: "embedded font data URI" });
    if (/https?:\/\/j3w1\.github\.io\/(?!theme\/)/.test(text)) findings.push({ file, problem: "links to the user site outside /theme/ (no live imports from j3w1.github.io)" });
  }
  return findings;
};
