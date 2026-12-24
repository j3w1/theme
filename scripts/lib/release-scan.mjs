/* Finds retired 4.x colours, names and files in what a release publishes: the
   built package, the built site, exports/ and the port files. The list is
   retired-values.json; nothing else decides what is retired. */

import { promises as fs } from "node:fs";
import path from "node:path";
import { repoRoot } from "./fs.mjs";
import { builtFontFiles, IMAGE_EXTENSIONS, scanFiles } from "./private-material.mjs";

export const AREAS = Object.freeze(["package", "site", "exports", "ports"]);
/* The 2 MiB limit the 4.0 site's payload test held for the whole package. */
export const MAX_PACKAGE_BYTES = 2 * 1024 * 1024;

const PIXEL_FILES = new Set([".bmp", ".cur", ".ico"]);
const COMPRESSED_FILES = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".woff", ".woff2"]);

export const loadRetired = async () =>
  JSON.parse(await fs.readFile(path.join(repoRoot, "scripts/lib/retired-values.json"), "utf8"));

/* Vite puts a build hash into asset names. The list names the file without it. */
export const publishedName = (file) => file.replace(/^(assets\/.+)\.[A-Za-z0-9_-]{8}(\.(?:lean\.)?[a-z0-9]+)$/, "$1$2");

const reversed = (rgb) => rgb.slice(4) + rgb.slice(2, 4) + rgb.slice(0, 2);
const hexOf = (channels) => channels.map((n) => Number(n).toString(16).padStart(2, "0")).join("");
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* A name ending in "*" is a prefix. Any other name must stand alone. */
const namePattern = (name) =>
  name.endsWith("*")
    ? new RegExp(`(?<![\\w-])${escapeRe(name.slice(0, -1).toLowerCase())}`)
    : new RegExp(`(?<![\\w-])${escapeRe(name.toLowerCase())}(?![\\w-])`);

export function validateRetired(list) {
  const problems = [];
  const colours = Object.keys(list.colours ?? {});
  if (!colours.length) problems.push("the list has no colours");
  for (const c of colours) if (!/^#[0-9a-f]{6}$/.test(c)) problems.push(`colour ${c} is not #rrggbb in lower case`);
  const known = new Set([...colours, ...(list.names ?? []), ...(list.assets ?? [])]);
  if (known.size !== colours.length + (list.names ?? []).length + (list.assets ?? []).length) problems.push("the list repeats an entry");
  const seen = new Set();
  for (const e of list.exceptions ?? []) {
    const at = `exception ${e.area}:${e.file}`;
    if (!AREAS.includes(e.area)) problems.push(`${at}: unknown area`);
    if (typeof e.file !== "string" || !e.file || /[*?]/.test(e.file) || e.file.endsWith("/")) problems.push(`${at}: names one file, no wildcard`);
    if (!e.reason?.trim()) problems.push(`${at}: needs a reason`);
    if (e.until !== undefined && !/^#\d+$/.test(e.until)) problems.push(`${at}: until is an issue number like #12`);
    if (!Array.isArray(e.values) || !e.values.length) problems.push(`${at}: needs values`);
    for (const v of e.values ?? []) {
      if (!known.has(v)) problems.push(`${at}: ${v} is not on the list`);
      const key = `${e.area}:${e.file}:${v}`;
      if (seen.has(key)) problems.push(`${at}: repeats ${v}`);
      seen.add(key);
    }
  }
  return problems;
}

/* Every retired value in one file, as the list spells it. */
export function retiredIn(file, buffer, list) {
  const found = new Set();
  const name = publishedName(file);
  for (const asset of list.assets ?? []) if (name === asset || name.endsWith(`/${asset}`)) found.add(asset);

  const colours = new Set(Object.keys(list.colours));
  const add = (rgb) => { if (colours.has(`#${rgb}`)) found.add(`#${rgb}`); };
  const ext = path.extname(file).toLowerCase();

  if (PIXEL_FILES.has(ext)) {
    /* Windows bitmaps and cursors store blue, green, red. */
    for (const c of colours) if (buffer.includes(Buffer.from(reversed(c.slice(1)), "hex"))) found.add(c);
    return found;
  }
  if (COMPRESSED_FILES.has(ext)) return found;

  const text = buffer.toString("latin1").toLowerCase();
  /* #rrggbb, #rrggbbaa and #aarrggbb; %23 is the # of a data: address. */
  for (const [, hex] of text.matchAll(/(?:#|%23)([0-9a-f]{8}|[0-9a-f]{6})(?![0-9a-z])/g)) {
    add(hex.slice(0, 6));
    add(hex.slice(-6));
  }
  /* 0x and dword: numbers, red first or (Windows COLORREF, ABGR) blue first. */
  for (const [, hex] of text.matchAll(/(?<![0-9a-z])(?:0x|&h|dword:)([0-9a-f]{8}|[0-9a-f]{6})(?![0-9a-z])/g)) {
    for (const part of [hex.slice(0, 6), hex.slice(-6)]) {
      add(part);
      add(reversed(part));
    }
  }
  /* rgb(1, 2, 3), rgba(1 2 3 / 50%), RGB(1,2,3) and FromArgb(255, 1, 2, 3). */
  for (const m of text.matchAll(/(?:rgba?\(|argb\(\s*\d{1,3}\s*,)\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})(?!\d)/g)) add(hexOf(m.slice(1, 4)));
  /* The Windows mods write brushes as {alpha,red,green,blue}. */
  for (const m of text.matchAll(/\{\s*\d{1,3}\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\}/g)) add(hexOf(m.slice(1, 4)));
  /* [red, green, blue] in scripts, and 38;2;red;green;blue in terminal settings. */
  for (const m of text.matchAll(/\[\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\]/g)) add(hexOf(m.slice(1, 4)));
  for (const m of text.matchAll(/(?<!\d)[34]8;2;(\d{1,3});(\d{1,3});(\d{1,3})(?!\d)/g)) add(hexOf(m.slice(1, 4)));
  /* A quoted value may leave out the #: "accent":"1a2b3c". */
  for (const [, hex] of text.matchAll(/["'`]([0-9a-f]{6})(?=\\?["'`])/g)) add(hex);
  /* Terminal settings may leave out the #: background = 1a2b3c. */
  for (const [, hex] of text.matchAll(/^[\w-]+[ \t]*=[ \t]*([0-9a-f]{6})\s*$/gm)) add(hex);
  /* Windows .theme lines: Background=1 2 3. */
  for (const m of text.matchAll(/^\w+=(\d{1,3}) (\d{1,3}) (\d{1,3})\s*$/gm)) add(hexOf(m.slice(1, 4)));
  /* Telegram for Android: key=-14938096 is a signed 32-bit ARGB number. */
  for (const [, n] of text.matchAll(/^\w+=(-?\d{5,10})\s*$/gm)) add((Number(n) >>> 0).toString(16).padStart(8, "0").slice(-6));

  /* The plain search first: the list is long, and most files hold none of it. */
  for (const entry of list.names ?? []) {
    if (text.includes(entry.replace(/\*$/, "").toLowerCase()) && namePattern(entry).test(text)) found.add(entry);
  }
  return found;
}

/* files: [{ file, buffer }] of one area. Returns the hits no exception covers
   and the exceptions nothing uses any more. */
export function scanArea(area, files, list) {
  const allowed = new Map();
  for (const e of list.exceptions ?? []) {
    if (e.area !== area) continue;
    for (const v of e.values) allowed.set(`${e.file}\n${v}`, false);
  }
  const hits = [];
  for (const { file, buffer } of files) {
    const name = publishedName(file);
    for (const value of retiredIn(file, buffer, list)) {
      const key = `${name}\n${value}`;
      if (allowed.has(key)) allowed.set(key, true);
      else hits.push({ area, file: name, value });
    }
  }
  const stale = [...allowed].filter(([, used]) => !used).map(([key]) => {
    const [file, value] = key.split("\n");
    return { area, file, value };
  });
  return { area, scanned: files.length, hits, stale };
}

/* prefix: put before every path, so exports/ and ports/ keep their repository paths. */
export async function readTree(root, { prefix = "", keep = () => true } = {}) {
  const out = [];
  const walk = async (dir) => {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { await walk(full); continue; }
      const file = prefix + path.relative(root, full).split(path.sep).join("/");
      if (keep(file)) out.push({ file, buffer: await fs.readFile(full) });
    }
  };
  await walk(root);
  return out.sort((a, b) => (a.file < b.file ? -1 : 1));
}

const lines = (items) => items.map((i) => `  ${i.area}: ${i.file} ${i.value}`).join("\n");

/* A built tree (the package or the site): retired values, stale exceptions and
   private material all fail. */
export async function checkBuilt(area, root, list) {
  const files = await readTree(root);
  if (!files.length) throw new Error(`Release scan: no files in the built ${area}`);
  const { hits, stale } = scanArea(area, files, list);
  const problems = [];
  if (hits.length) problems.push(`Retired values in the built ${area}:\n${lines(hits)}`);
  if (stale.length) problems.push(`Exceptions that match nothing any more; delete them from scripts/lib/retired-values.json:\n${lines(stale)}`);
  /* The rule on where images may live is about the repository, not a build. */
  const texts = files.map((f) => f.file).filter((f) => !IMAGE_EXTENSIONS.includes(path.extname(f).toLowerCase()));
  /* Only the site publishes the theme's fonts; the package never does. */
  const builtFonts = area === "site" ? await builtFontFiles(files) : undefined;
  const secret = await scanFiles(texts, { textOnly: true, root, builtFonts });
  if (secret.length) problems.push(`Private material in the built ${area}:\n${secret.map((s) => `  ${s.file}: ${s.problem}`).join("\n")}`);
  if (problems.length) throw new Error(problems.join("\n"));
  return { scanned: files.length };
}

/* exports/ and the port files. Hits are reported on every run and fail only for a
   release, together with every exception that names an end. A stale exception
   always fails. */
export async function checkSources(list, { release = false, root = repoRoot } = {}) {
  const exported = await readTree(path.join(root, "exports"), { prefix: "exports/" });
  const ports = await readTree(path.join(root, "ports"), { prefix: "ports/", keep: (f) => /^ports\/[^/]+\/dist\//.test(f) });
  if (!exported.length || !ports.length) throw new Error("Release scan: exports/ or ports/*/dist/ has no files");
  const results = [scanArea("exports", exported, list), scanArea("ports", ports, list)];
  const open = (list.exceptions ?? []).filter((e) => e.until);
  const summary = results.map((r) => {
    const groups = new Map();
    for (const h of r.hits) {
      const parts = h.file.split("/");
      const group = r.area === "exports" && parts.length === 2 ? h.file : parts.slice(0, 2).join("/");
      groups.set(group, (groups.get(group) ?? 0) + 1);
    }
    const detail = [...groups].map(([g, n]) => `${g} ${n}`).join(", ");
    return `${r.area}: ${r.scanned} files, ${r.hits.length} retired values left${detail ? ` (${detail})` : ""}`;
  });
  summary.push(`exceptions with an end: ${open.length}${open.length ? ` (${[...new Set(open.map((e) => e.until))].join(", ")})` : ""}`);
  const problems = [];
  for (const r of results) {
    if (release && r.hits.length) problems.push(`Retired values in ${r.area}:\n${lines(r.hits)}`);
    if (r.stale.length) problems.push(`Exceptions that match nothing any more; delete them from scripts/lib/retired-values.json:\n${lines(r.stale)}`);
  }
  if (release && open.length) problems.push(`A release cannot keep an exception that has an end:\n${open.map((e) => `  ${e.area}: ${e.file} until ${e.until}`).join("\n")}`);
  if (problems.length) throw new Error(problems.join("\n"));
  return summary;
}
