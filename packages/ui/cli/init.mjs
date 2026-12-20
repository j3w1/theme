import { randomBytes } from "node:crypto";
import { constants as fsConstants, existsSync, promises as fs } from "node:fs";
import path from "node:path";
import { loadCliMetadata } from "./metadata.mjs";

const STYLES_IMPORT_SPEC = "@j3w1/ui/styles.css";
const NUXT_CONFIGS = ["nuxt.config.ts", "nuxt.config.js", "nuxt.config.mjs", "nuxt.config.cjs"];
const VITE_CONFIGS = ["vite.config.ts", "vite.config.js", "vite.config.mjs", "vite.config.cjs"];
const VITE_ENTRIES = ["src/main.ts", "src/main.js", "src/main.mts", "src/main.mjs", "main.ts", "main.js"];
const LOCAL_RESOLVE_EXTS = ["", ".ts", ".js", ".mts", ".mjs", ".css", ".scss", ".less"];
const STYLESHEET_EXTS = new Set([".css", ".scss", ".less"]);

const REGEX_PRECEDING_KEYWORDS = new Set([
  "return", "case", "throw", "in", "of", "typeof", "void", "delete",
  "new", "yield", "await", "else", "do",
]);

export class InitError extends Error {
  constructor(message) {
    super(message);
    this.name = "InitError";
  }
}

function isInsideRoot(realRoot, candidate) {
  const rel = path.relative(realRoot, candidate);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

async function assertSafePath(realRoot, targetPath) {
  const resolved = path.resolve(realRoot, targetPath);
  if (!isInsideRoot(realRoot, resolved)) {
    throw new InitError(`Refusing path outside application root: ${targetPath}`);
  }
  const rel = path.relative(realRoot, resolved);
  if (!rel) return resolved;
  const parts = rel.split(path.sep);
  let cursor = realRoot;
  for (let i = 0; i < parts.length; i += 1) {
    cursor = path.join(cursor, parts[i]);
    let stat;
    try {
      stat = await fs.lstat(cursor);
    } catch (error) {
      if (error.code === "ENOENT") break;
      throw new InitError(`Cannot inspect ${cursor}: ${error.message}`);
    }
    if (stat.isSymbolicLink()) {
      throw new InitError(`Refusing symlink in application path: ${path.relative(realRoot, cursor)}`);
    }
    const realCursor = await fs.realpath(cursor);
    if (!isInsideRoot(realRoot, realCursor)) {
      throw new InitError(`Refusing path resolving outside application root: ${path.relative(realRoot, cursor)}`);
    }
    if (i < parts.length - 1 && !stat.isDirectory()) {
      throw new InitError(`Expected directory at ${path.relative(realRoot, cursor)}`);
    }
  }
  return resolved;
}

async function readSnapshotIfExists(realRoot, filePath) {
  const safePath = await assertSafePath(realRoot, filePath);
  try {
    const stat = await fs.lstat(safePath);
    if (stat.isSymbolicLink()) {
      throw new InitError(`Refusing symlink target: ${path.relative(realRoot, safePath)}`);
    }
    if (!stat.isFile()) {
      throw new InitError(`Expected a regular file at ${path.relative(realRoot, safePath)}`);
    }
    const bytes = await fs.readFile(safePath);
    return {
      existed: true,
      bytes,
      text: bytes.toString("utf8"),
      mode: stat.mode & 0o7777,
    };
  } catch (error) {
    if (error.code === "ENOENT") {
      return { existed: false, bytes: null, text: null, mode: null };
    }
    if (error instanceof InitError) throw error;
    throw new InitError(`Could not read ${path.relative(realRoot, safePath)}: ${error.message}`);
  }
}

async function detectFrameworkAsync(realRoot, explicitFramework) {
  if (explicitFramework) {
    if (explicitFramework !== "vite" && explicitFramework !== "nuxt") {
      throw new InitError(`Unsupported framework "${explicitFramework}". Expected "vite" or "nuxt".`);
    }
    return explicitFramework;
  }
  for (const file of NUXT_CONFIGS) {
    if (existsSync(path.join(realRoot, file))) return "nuxt";
  }
  const pkgSnap = await readSnapshotIfExists(realRoot, path.join(realRoot, "package.json"));
  if (pkgSnap.existed) {
    let pkg;
    try {
      pkg = JSON.parse(pkgSnap.text);
    } catch (error) {
      throw new InitError(`Could not parse package.json: ${error.message}`);
    }
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    if (deps.nuxt || deps.nuxt3) return "nuxt";
    if (deps.vite || deps["@vitejs/plugin-vue"]) return "vite";
  }
  for (const file of VITE_CONFIGS) {
    if (existsSync(path.join(realRoot, file))) return "vite";
  }
  return "vite";
}

function planPackageJson(existingRaw, framework, pinnedVersion) {
  if (existingRaw === null) {
    const base = framework === "nuxt"
      ? {
          name: "j3w1-nuxt-app",
          private: true,
          type: "module",
          scripts: {
            dev: "nuxt dev",
            build: "nuxt build",
          },
          dependencies: {
            "@j3w1/ui": pinnedVersion,
          },
          devDependencies: {
            nuxt: "^3.16.0",
          },
        }
      : {
          name: "j3w1-vite-app",
          private: true,
          type: "module",
          scripts: {
            dev: "vite",
            build: "vite build",
          },
          dependencies: {
            "@j3w1/ui": pinnedVersion,
            vue: "^3.5.0",
          },
          devDependencies: {
            "@vitejs/plugin-vue": "^6.0.0",
            vite: "^8.0.0",
          },
        };
    return {
      action: "create",
      content: `${JSON.stringify(base, null, 2)}\n`,
      summary: `Create package.json with @j3w1/ui pinned to ${pinnedVersion}`,
    };
  }

  let pkg;
  try {
    pkg = JSON.parse(existingRaw);
  } catch (error) {
    throw new InitError(`Could not parse package.json: ${error.message}`);
  }
  if (!pkg || typeof pkg !== "object" || Array.isArray(pkg)) {
    throw new InitError("package.json must contain a JSON object.");
  }

  const currentDep = pkg.dependencies?.["@j3w1/ui"];
  const inDevDeps = pkg.devDependencies && Object.prototype.hasOwnProperty.call(pkg.devDependencies, "@j3w1/ui");
  if (currentDep === pinnedVersion && !inDevDeps) {
    return {
      action: "unchanged",
      content: existingRaw,
      summary: `package.json already pins @j3w1/ui to ${pinnedVersion}`,
    };
  }

  const nextDeps = { ...(pkg.dependencies ?? {}), "@j3w1/ui": pinnedVersion };
  const sortedDeps = Object.fromEntries(
    Object.keys(nextDeps).sort((a, b) => a.localeCompare(b)).map((k) => [k, nextDeps[k]]),
  );
  const updated = { ...pkg, dependencies: sortedDeps };
  if (inDevDeps) {
    const nextDev = { ...pkg.devDependencies };
    delete nextDev["@j3w1/ui"];
    if (Object.keys(nextDev).length === 0) {
      delete updated.devDependencies;
    } else {
      updated.devDependencies = nextDev;
    }
  }
  const newline = existingRaw.includes("\r\n") ? "\r\n" : "\n";
  const content = `${JSON.stringify(updated, null, 2).replaceAll("\n", newline)}${newline}`;
  const reason = inDevDeps
    ? `Pin @j3w1/ui (${pinnedVersion}) in dependencies and remove duplicate from devDependencies`
    : currentDep
      ? `Update @j3w1/ui in package.json from ${currentDep} to ${pinnedVersion}`
      : `Add @j3w1/ui (${pinnedVersion}) to package.json dependencies`;
  return {
    action: "update",
    content,
    summary: reason,
  };
}

function asciiLower(str) {
  return str.replace(/[A-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 32));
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

function parseHtmlAttributes(attrText) {
  const attrs = new Map();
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
    if (attrText[i] === "=") {
      i += 1;
      while (i < n && /\s/.test(attrText[i])) i += 1;
      if (attrText[i] === '"' || attrText[i] === "'") {
        const quote = attrText[i];
        i += 1;
        const valStart = i;
        while (i < n && attrText[i] !== quote) i += 1;
        value = attrText.slice(valStart, i);
        if (attrText[i] === quote) i += 1;
      } else {
        const valStart = i;
        while (i < n && !/[\s"'=<>`]/.test(attrText[i])) i += 1;
        value = attrText.slice(valStart, i);
      }
    }
    if (!attrs.has(name)) attrs.set(name, value);
  }
  return attrs;
}

function resolveModuleSrcFromHtml(rawSrc) {
  const trimmed = rawSrc.trim();
  if (!trimmed) {
    throw new InitError("index.html contains an empty module script src.");
  }
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(trimmed)) {
    throw new InitError(`Unsupported remote or non-local module script src in index.html: ${trimmed}`);
  }
  let parsed;
  try {
    parsed = new URL(trimmed, "http://j3w1.local/");
  } catch {
    throw new InitError(`Could not resolve module script src in index.html: ${trimmed}`);
  }
  const decoded = decodeURIComponent(parsed.pathname).replace(/^\/+/, "");
  if (!decoded || decoded.endsWith("/")) {
    throw new InitError(`Unsupported module script path in index.html: ${trimmed}`);
  }
  return decoded;
}

// Real HTML opening-tag scanner: skips comments, quoted attributes (including `>`), and raw script/style bodies.
function findModuleScriptSrcInHtml(html) {
  const lower = asciiLower(html);
  let i = 0;
  while (i < html.length) {
    if (lower.startsWith("<!--", i)) {
      const end = html.indexOf("-->", i + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    if (html[i] === "<" && /[a-zA-Z]/.test(html[i + 1] ?? "")) {
      const tagEnd = findTagEnd(html, i + 1);
      if (tagEnd === -1) break;
      let nameEnd = i + 1;
      while (nameEnd < tagEnd && !/[\s/>]/.test(html[nameEnd])) nameEnd += 1;
      const tag = lower.slice(i + 1, nameEnd);
      const attrText = html.slice(nameEnd, tagEnd);
      const selfClosing = html[tagEnd - 1] === "/";

      if (tag === "script") {
        const attrs = parseHtmlAttributes(attrText);
        if ((attrs.get("type") ?? "").toLowerCase() === "module" && attrs.has("src")) {
          return resolveModuleSrcFromHtml(attrs.get("src"));
        }
        if (!selfClosing) {
          let cursor = tagEnd + 1;
          while (cursor < html.length) {
            const closeAfter = matchClosingTagAt(lower, cursor, "script");
            if (closeAfter !== -1) { cursor = closeAfter; break; }
            cursor += 1;
          }
          i = cursor;
          continue;
        }
      } else if ((tag === "style" || tag === "textarea" || tag === "title") && !selfClosing) {
        let cursor = tagEnd + 1;
        while (cursor < html.length) {
          const closeAfter = matchClosingTagAt(lower, cursor, tag);
          if (closeAfter !== -1) { cursor = closeAfter; break; }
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
  return null;
}

async function resolveViteEntry(realRoot) {
  const htmlPath = path.join(realRoot, "index.html");
  const htmlSnap = await readSnapshotIfExists(realRoot, htmlPath);
  if (htmlSnap.existed) {
    const rel = findModuleScriptSrcInHtml(htmlSnap.text);
    if (rel !== null) {
      await assertSafePath(realRoot, path.join(realRoot, rel));
      return { relPath: rel, htmlSnap };
    }
  }
  for (const rel of VITE_ENTRIES) {
    if (existsSync(path.join(realRoot, rel))) {
      await assertSafePath(realRoot, path.join(realRoot, rel));
      return { relPath: rel, htmlSnap };
    }
  }
  return { relPath: "src/main.ts", htmlSnap };
}

const CONTROL_PAREN_KEYWORDS = new Set(["if", "while", "for", "with"]);

// JS/TS lexer that distinguishes division from regex literals and emits balanced template interpolation delimiters.
function tokenizeJs(source) {
  const tokens = [];
  const templateBraceDepths = [];
  const parenIsControlStack = [];
  let braceDepth = 0;
  let i = 0;
  const n = source.length;

  const canStartRegex = () => {
    const prev = tokens[tokens.length - 1];
    if (!prev) return true;
    if (prev.type === "punct") {
      if (prev.value === ")") return Boolean(prev.afterControl);
      return prev.value !== "]" && prev.value !== "}" && prev.value !== "}$";
    }
    if (prev.type === "other") return true;
    if (prev.type === "ident") {
      const prevPrev = tokens[tokens.length - 2];
      if (prevPrev && prevPrev.type === "punct" && prevPrev.value === ".") return false;
      return REGEX_PRECEDING_KEYWORDS.has(prev.value);
    }
    return false;
  };

  const scanTemplateChunk = (startOffset, isContinuation) => {
    let val = "";
    let hasInterpolation = false;
    while (i < n) {
      const c = source[i];
      if (c === "\\" && i + 1 < n) {
        val += source[i + 1];
        i += 2;
        continue;
      }
      if (c === "$" && source[i + 1] === "{") {
        hasInterpolation = true;
        i += 2;
        braceDepth += 1;
        templateBraceDepths.push(braceDepth);
        tokens.push({ type: "punct", value: "${", start: startOffset, end: i });
        return;
      }
      if (c === "`") {
        i += 1;
        tokens.push({
          type: isContinuation || hasInterpolation ? "template_tail" : "string",
          value: val,
          quote: "`",
          start: startOffset,
          end: i,
        });
        return;
      }
      val += c;
      i += 1;
    }
    tokens.push({ type: isContinuation ? "template_tail" : "string", value: val, quote: "`", start: startOffset, end: i });
  };

  while (i < n) {
    const ch = source[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") {
      i += 2;
      while (i < n && source[i] !== "\n") i += 1;
      continue;
    }
    if (ch === "/" && source[i + 1] === "*") {
      i += 2;
      while (i < n && !(source[i] === "*" && source[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    if (ch === "/" && canStartRegex()) {
      const start = i;
      i += 1;
      let inClass = false;
      while (i < n) {
        const c = source[i];
        if (c === "\\" && i + 1 < n) { i += 2; continue; }
        if (c === "[") { inClass = true; i += 1; continue; }
        if (c === "]") { inClass = false; i += 1; continue; }
        if (c === "/" && !inClass) { i += 1; break; }
        if (c === "\n") break;
        i += 1;
      }
      while (i < n && /[a-zA-Z]/.test(source[i])) i += 1;
      tokens.push({ type: "regex", value: source.slice(start, i), start, end: i });
      continue;
    }
    if (ch === "'" || ch === '"') {
      const start = i;
      const quote = ch;
      i += 1;
      let val = "";
      while (i < n) {
        const c = source[i];
        if (c === "\\" && i + 1 < n) {
          val += source[i + 1];
          i += 2;
          continue;
        }
        i += 1;
        if (c === quote) break;
        val += c;
      }
      tokens.push({ type: "string", value: val, quote, start, end: i });
      continue;
    }
    if (ch === "`") {
      const start = i;
      i += 1;
      scanTemplateChunk(start, false);
      continue;
    }
    if (ch === "{") {
      braceDepth += 1;
      tokens.push({ type: "punct", value: "{", start: i, end: i + 1 });
      i += 1;
      continue;
    }
    if (ch === "}") {
      if (templateBraceDepths.length > 0 && templateBraceDepths[templateBraceDepths.length - 1] === braceDepth) {
        templateBraceDepths.pop();
        braceDepth -= 1;
        tokens.push({ type: "punct", value: "}$", start: i, end: i + 1 });
        const start = i;
        i += 1;
        scanTemplateChunk(start, true);
        continue;
      }
      if (braceDepth > 0) braceDepth -= 1;
      tokens.push({ type: "punct", value: "}", start: i, end: i + 1 });
      i += 1;
      continue;
    }
    if (ch === "(") {
      const prev = tokens[tokens.length - 1];
      const prevPrev = tokens[tokens.length - 2];
      const isMemberAccess = prevPrev && prevPrev.type === "punct" && prevPrev.value === ".";
      parenIsControlStack.push(Boolean(prev && prev.type === "ident" && !isMemberAccess && CONTROL_PAREN_KEYWORDS.has(prev.value)));
      tokens.push({ type: "punct", value: "(", start: i, end: i + 1 });
      i += 1;
      continue;
    }
    if (ch === ")") {
      const afterControl = parenIsControlStack.length > 0 ? parenIsControlStack.pop() : false;
      tokens.push({ type: "punct", value: ")", afterControl, start: i, end: i + 1 });
      i += 1;
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(source[i + 1] ?? ""))) {
      const start = i;
      i += 1;
      while (i < n && /[0-9a-zA-Z_.]/.test(source[i])) i += 1;
      tokens.push({ type: "number", value: source.slice(start, i), start, end: i });
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      const start = i;
      i += 1;
      while (i < n && /[A-Za-z0-9_$]/.test(source[i])) i += 1;
      tokens.push({ type: "ident", value: source.slice(start, i), start, end: i });
      continue;
    }
    if ("[],:;.".includes(ch)) {
      tokens.push({ type: "punct", value: ch, start: i, end: i + 1 });
      i += 1;
      continue;
    }
    const start = i;
    i += 1;
    tokens.push({ type: "other", value: ch, start, end: i });
  }
  return tokens;
}

function stripStylesheetComments(source, allowLineComments) {
  let out = "";
  let i = 0;
  let quote = "";
  while (i < source.length) {
    const ch = source[i];
    if (quote) {
      out += ch;
      if (ch === "\\" && i + 1 < source.length) {
        out += source[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) quote = "";
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "/" && source[i + 1] === "*") {
      out += " ";
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) {
        if (source[i] === "\n") out += "\n";
        i += 1;
      }
      i += 2;
      continue;
    }
    if (allowLineComments && ch === "/" && source[i + 1] === "/") {
      out += " ";
      i += 2;
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function extractCssTopLevelImports(source, allowLineComments = false) {
  const cleaned = stripStylesheetComments(source, allowLineComments);
  const specs = [];
  let i = 0;
  let braceDepth = 0;
  let quote = "";
  let stmtStart = 0;

  const inspectStmt = (stmt) => {
    const trimmed = stmt.trim();
    if (!/^@import\b/i.test(trimmed)) return;
    const rest = trimmed.slice(7).trim();
    const m = rest.match(/^(?:url\(\s*(?:"([^"]+)"|'([^']+)'|([^)\s]+))\s*\)|"([^"]+)"|'([^']+)')/i);
    if (!m) return;
    const spec = m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5];
    if (spec) specs.push(spec.trim());
  };

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (quote) {
      if (ch === "\\" && i + 1 < cleaned.length) { i += 2; continue; }
      if (ch === quote) quote = "";
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; i += 1; continue; }
    if (ch === "{") { braceDepth += 1; i += 1; continue; }
    if (ch === "}") {
      if (braceDepth > 0) braceDepth -= 1;
      if (braceDepth === 0) stmtStart = i + 1;
      i += 1;
      continue;
    }
    if (ch === ";" && braceDepth === 0) {
      inspectStmt(cleaned.slice(stmtStart, i));
      stmtStart = i + 1;
    }
    i += 1;
  }
  if (braceDepth === 0 && stmtStart < cleaned.length) {
    inspectStmt(cleaned.slice(stmtStart));
  }
  return specs;
}

function extractJsImportSpecifiers(source) {
  const tokens = tokenizeJs(source);
  const specs = [];
  let depth = 0;
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.type === "punct") {
      if (t.value === "{" || t.value === "[" || t.value === "(" || t.value === "${") depth += 1;
      else if ((t.value === "}" || t.value === "]" || t.value === ")" || t.value === "}$") && depth > 0) depth -= 1;
      continue;
    }
    if (depth !== 0 || t.type !== "ident" || t.value !== "import") continue;
    const next = tokens[i + 1];
    if (!next) continue;
    if (next.type === "punct" && (next.value === "(" || next.value === ".")) continue;
    if (next.type === "string" && next.quote !== "`") {
      specs.push(next.value.trim());
      i += 1;
      continue;
    }
    let innerDepth = 0;
    for (let j = i + 1; j < tokens.length; j += 1) {
      const tj = tokens[j];
      if (tj.type === "punct") {
        if (tj.value === "{" || tj.value === "(" || tj.value === "[") innerDepth += 1;
        else if ((tj.value === "}" || tj.value === ")" || tj.value === "]") && innerDepth > 0) innerDepth -= 1;
        else if (innerDepth === 0 && tj.value === ";") { i = j; break; }
      }
      if (innerDepth === 0 && tj.type === "ident" && tj.value === "from"
        && tokens[j + 1]?.type === "string" && tokens[j + 1].quote !== "`") {
        specs.push(tokens[j + 1].value.trim());
        i = j + 1;
        break;
      }
    }
  }
  return specs;
}

async function resolveLocalImport(realRoot, fromFile, specifier) {
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) return null;
  const cleanSpec = specifier.split(/[?#]/)[0];
  const baseDir = path.dirname(fromFile);
  for (const ext of LOCAL_RESOLVE_EXTS) {
    const candidate = path.resolve(baseDir, cleanSpec + ext);
    if (!isInsideRoot(realRoot, candidate)) return null;
    try {
      const stat = await fs.lstat(candidate);
      if (stat.isFile()) return candidate;
    } catch {
      // try next extension
    }
  }
  return null;
}

async function hasActiveStylesheetImport(realRoot, entryFullPath, entryContent) {
  const visited = new Set();
  const queue = [{ fullPath: entryFullPath, content: entryContent }];
  while (queue.length > 0) {
    const { fullPath, content } = queue.shift();
    if (visited.has(fullPath)) continue;
    visited.add(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const specs = STYLESHEET_EXTS.has(ext)
      ? extractCssTopLevelImports(content, ext === ".scss" || ext === ".less")
      : extractJsImportSpecifiers(content);
    for (const spec of specs) {
      if (spec === STYLES_IMPORT_SPEC) return true;
      const target = await resolveLocalImport(realRoot, fullPath, spec);
      if (!target || visited.has(target)) continue;
      const snap = await readSnapshotIfExists(realRoot, target).catch(() => ({ existed: false }));
      if (snap.existed) {
        queue.push({ fullPath: target, content: snap.text });
      }
    }
  }
  return false;
}

async function planViteEntry(realRoot, relPath, existingRaw) {
  const importLine = `import "${STYLES_IMPORT_SPEC}";`;
  if (existingRaw === null) {
    return {
      relPath,
      action: "create",
      content: `${importLine}\n`,
      summary: `Create ${relPath} importing ${STYLES_IMPORT_SPEC}`,
    };
  }
  const fullPath = path.join(realRoot, relPath);
  if (await hasActiveStylesheetImport(realRoot, fullPath, existingRaw)) {
    return {
      relPath,
      action: "unchanged",
      content: existingRaw,
      summary: `${relPath} (or its imported stylesheet graph) already includes ${STYLES_IMPORT_SPEC}`,
    };
  }
  const newline = existingRaw.includes("\r\n") ? "\r\n" : "\n";
  let content;
  if (existingRaw.startsWith("#!")) {
    const firstBreak = existingRaw.indexOf("\n");
    if (firstBreak === -1) {
      content = `${existingRaw}${newline}${importLine}${newline}`;
    } else {
      content = `${existingRaw.slice(0, firstBreak + 1)}${importLine}${newline}${existingRaw.slice(firstBreak + 1)}`;
    }
  } else {
    content = `${importLine}${newline}${existingRaw}`;
  }
  return {
    relPath,
    action: "update",
    content,
    summary: `Import ${STYLES_IMPORT_SPEC} in ${relPath}`,
  };
}

function planEmptyViteIndexHtml(entryRelPath) {
  const srcPath = `/${entryRelPath.replace(/^\/+/, "")}`;
  const content = [
    "<!doctype html>",
    '<html lang="en">',
    "  <head>",
    '    <meta charset="utf-8" />',
    "    <title>j3w1 App</title>",
    "  </head>",
    "  <body>",
    '    <div id="app"></div>',
    `    <script type="module" src="${srcPath}"></script>`,
    "  </body>",
    "</html>",
    "",
  ].join("\n");
  return {
    relPath: "index.html",
    action: "create",
    content,
    summary: `Create index.html loading ${srcPath}`,
  };
}

function findMatchingDelim(tokens, openIdx, openChar, closeChar) {
  let depth = 0;
  for (let i = openIdx; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.type === "punct" && t.value === openChar) depth += 1;
    else if (t.type === "punct" && t.value === closeChar) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findNuxtConfigObject(tokens) {
  for (let i = 0; i < tokens.length - 1; i += 1) {
    if (tokens[i].type === "ident" && tokens[i].value === "export"
      && tokens[i + 1]?.type === "ident" && tokens[i + 1].value === "default") {
      let j = i + 2;
      if (tokens[j]?.type === "ident" && tokens[j].value === "defineNuxtConfig"
        && tokens[j + 1]?.type === "punct" && tokens[j + 1].value === "(") {
        j += 2;
      }
      if (tokens[j]?.type === "punct" && tokens[j].value === "{") {
        const closeIdx = findMatchingDelim(tokens, j, "{", "}");
        if (closeIdx !== -1) return { openIdx: j, closeIdx };
      }
    }
  }
  return null;
}

function findTopLevelProperty(tokens, openIdx, closeIdx, propName) {
  let depth = 0;
  let atPropStart = true;
  for (let i = openIdx + 1; i < closeIdx; i += 1) {
    const t = tokens[i];
    if (t.type === "punct") {
      if (t.value === "{" || t.value === "[" || t.value === "(" || t.value === "${") {
        depth += 1;
        atPropStart = false;
        continue;
      }
      if (t.value === "}" || t.value === "]" || t.value === ")" || t.value === "}$") {
        depth -= 1;
        continue;
      }
      if (depth === 0 && t.value === ",") {
        atPropStart = true;
        continue;
      }
    }
    if (depth === 0 && atPropStart) {
      const isMatch = (t.type === "ident" || t.type === "string") && t.value === propName;
      if (isMatch) {
        const next = tokens[i + 1];
        if (next?.type === "punct" && next.value === ":") {
          return { keyIdx: i, colonIdx: i + 1, valueIdx: i + 2, shorthand: false };
        }
        if (t.type === "ident" && (!next || (next.type === "punct" && (next.value === "," || next.value === "}")))) {
          return { keyIdx: i, shorthand: true };
        }
      }
      atPropStart = false;
    }
  }
  return null;
}

function unwrapParens(elemTokens) {
  let start = 0;
  let end = elemTokens.length - 1;
  while (start < end
    && elemTokens[start].type === "punct" && elemTokens[start].value === "("
    && elemTokens[end].type === "punct" && elemTokens[end].value === ")") {
    // Ensure the opening `(` matches the closing `)` at `end`.
    let depth = 0;
    let matchesEnd = true;
    for (let i = start; i <= end; i += 1) {
      const t = elemTokens[i];
      if (t.type === "punct" && t.value === "(") depth += 1;
      else if (t.type === "punct" && t.value === ")") depth -= 1;
      if (depth === 0 && i < end) { matchesEnd = false; break; }
    }
    if (!matchesEnd) break;
    start += 1;
    end -= 1;
  }
  return elemTokens.slice(start, end + 1);
}

function resolveNuxtConfig(realRoot) {
  for (const file of NUXT_CONFIGS) {
    if (existsSync(path.join(realRoot, file))) return file;
  }
  return "nuxt.config.ts";
}

function planNuxtConfig(relPath, existingRaw) {
  if (existingRaw === null) {
    const content = [
      "export default defineNuxtConfig({",
      `  css: ["${STYLES_IMPORT_SPEC}"],`,
      "});",
      "",
    ].join("\n");
    return {
      relPath,
      action: "create",
      content,
      summary: `Create ${relPath} with ${STYLES_IMPORT_SPEC} in css`,
    };
  }

  const tokens = tokenizeJs(existingRaw);
  const configObj = findNuxtConfigObject(tokens);
  if (!configObj) {
    throw new InitError(
      `Could not locate a top-level Nuxt config object in ${relPath}; add "${STYLES_IMPORT_SPEC}" to your Nuxt css array manually.`,
    );
  }

  const newline = existingRaw.includes("\r\n") ? "\r\n" : "\n";
  const cssProp = findTopLevelProperty(tokens, configObj.openIdx, configObj.closeIdx, "css");

  if (!cssProp) {
    const insertAt = tokens[configObj.openIdx].end;
    const rest = existingRaw.slice(insertAt);
    const insertion = rest.startsWith("\r\n") || rest.startsWith("\n")
      ? `${newline}  css: ["${STYLES_IMPORT_SPEC}"],`
      : `${newline}  css: ["${STYLES_IMPORT_SPEC}"],${newline}`;
    return {
      relPath,
      action: "update",
      content: existingRaw.slice(0, insertAt) + insertion + rest,
      summary: `Add css: ["${STYLES_IMPORT_SPEC}"] to ${relPath}`,
    };
  }

  if (cssProp.shorthand) {
    throw new InitError(
      `Unsupported shorthand top-level css property in ${relPath}; add "${STYLES_IMPORT_SPEC}" manually.`,
    );
  }

  const valTok = tokens[cssProp.valueIdx];
  if (!valTok || valTok.type !== "punct" || valTok.value !== "[") {
    throw new InitError(
      `Unsupported non-array top-level css expression in ${relPath}; add "${STYLES_IMPORT_SPEC}" manually.`,
    );
  }
  const closeArrIdx = findMatchingDelim(tokens, cssProp.valueIdx, "[", "]");
  if (closeArrIdx === -1) {
    throw new InitError(`Unclosed css array in ${relPath}.`);
  }

  const afterClose = tokens[closeArrIdx + 1];
  if (afterClose && !(afterClose.type === "punct" && (afterClose.value === "," || afterClose.value === "}"))) {
    throw new InitError(
      `Unsupported computed or chained top-level css expression in ${relPath}; add "${STYLES_IMPORT_SPEC}" manually.`,
    );
  }

  const elements = [];
  let currentElem = [];
  let depth = 0;
  let lastElemEnd = -1;
  let trailingCommaEnd = -1;

  for (let i = cssProp.valueIdx + 1; i < closeArrIdx; i += 1) {
    const t = tokens[i];
    if (t.type === "punct" && (t.value === "{" || t.value === "[" || t.value === "(" || t.value === "${")) depth += 1;
    else if (t.type === "punct" && (t.value === "}" || t.value === "]" || t.value === ")" || t.value === "}$")) depth -= 1;

    if (depth === 0 && t.type === "punct" && t.value === ",") {
      elements.push(currentElem);
      currentElem = [];
      trailingCommaEnd = t.end;
    } else {
      currentElem.push(t);
      lastElemEnd = t.end;
      trailingCommaEnd = -1;
    }
  }
  if (currentElem.length > 0) elements.push(currentElem);

  for (const elem of elements) {
    const inner = unwrapParens(elem);
    if (inner.length === 1 && inner[0].type === "string" && inner[0].value === STYLES_IMPORT_SPEC) {
      return {
        relPath,
        action: "unchanged",
        content: existingRaw,
        summary: `${relPath} already lists ${STYLES_IMPORT_SPEC}`,
      };
    }
  }

  const openEnd = valTok.end;
  const closeStart = tokens[closeArrIdx].start;
  const arrSlice = existingRaw.slice(openEnd, closeStart);
  const isMultiline = arrSlice.includes("\n");

  let content;
  if (lastElemEnd === -1) {
    if (isMultiline) {
      const indentMatch = arrSlice.match(/\n([ \t]+)\S/);
      const indent = indentMatch ? indentMatch[1] : "    ";
      const beforeClose = existingRaw.slice(0, closeStart);
      const needsNewline = !beforeClose.endsWith("\n") && !beforeClose.endsWith("\r");
      const insertion = `${needsNewline ? newline : ""}${indent}"${STYLES_IMPORT_SPEC}",${newline}`;
      content = beforeClose + insertion + existingRaw.slice(closeStart);
    } else {
      content = existingRaw.slice(0, closeStart) + `"${STYLES_IMPORT_SPEC}"` + existingRaw.slice(closeStart);
    }
  } else if (isMultiline) {
    const indentMatch = arrSlice.match(/\n([ \t]+)\S/);
    const indent = indentMatch ? indentMatch[1] : "    ";
    const anchor = trailingCommaEnd !== -1 ? trailingCommaEnd : lastElemEnd;
    const prefix = trailingCommaEnd !== -1 ? "" : ",";
    const insertion = `${prefix}${newline}${indent}"${STYLES_IMPORT_SPEC}",`;
    content = existingRaw.slice(0, anchor) + insertion + existingRaw.slice(anchor);
  } else {
    const anchor = trailingCommaEnd !== -1 ? trailingCommaEnd : lastElemEnd;
    const prefix = trailingCommaEnd !== -1 ? " " : ", ";
    content = existingRaw.slice(0, anchor) + `${prefix}"${STYLES_IMPORT_SPEC}"` + existingRaw.slice(anchor);
  }

  return {
    relPath,
    action: "update",
    content,
    summary: `Add ${STYLES_IMPORT_SPEC} to css in ${relPath}`,
  };
}

export function applyManagedAgentsSection(existingRaw, agentsMeta) {
  const { markerStart, markerEnd, content: blockBody } = agentsMeta;
  const block = `${markerStart}\n${blockBody}\n${markerEnd}`;

  if (existingRaw === null) {
    return {
      action: "create",
      content: `${block}\n`,
      summary: "Create AGENTS.md with managed @j3w1/ui reuse rules",
    };
  }

  const hasBom = existingRaw.startsWith("\uFEFF");
  const bomOffset = hasBom ? 1 : 0;
  const body = existingRaw.slice(bomOffset);

  const lineSpans = [];
  let pos = 0;
  while (pos <= body.length) {
    const nlIdx = body.indexOf("\n", pos);
    const crIdx = body.indexOf("\r", pos);
    let lineEnd;
    let nextPos;
    let eol;
    if (crIdx !== -1 && (nlIdx === -1 || crIdx < nlIdx)) {
      lineEnd = crIdx;
      if (body[crIdx + 1] === "\n") {
        eol = "\r\n";
        nextPos = crIdx + 2;
      } else {
        eol = "\r";
        nextPos = crIdx + 1;
      }
    } else if (nlIdx !== -1) {
      lineEnd = nlIdx;
      eol = "\n";
      nextPos = nlIdx + 1;
    } else {
      lineEnd = body.length;
      eol = "";
      nextPos = body.length + 1;
    }
    lineSpans.push({
      text: body.slice(pos, lineEnd),
      start: bomOffset + pos,
      end: bomOffset + lineEnd,
      afterEol: bomOffset + Math.min(nextPos, body.length),
      eol,
    });
    if (nextPos > body.length) break;
    pos = nextPos;
  }

  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;
  const startMatches = [];
  const endMatches = [];

  for (let i = 0; i < lineSpans.length; i += 1) {
    const line = lineSpans[i].text;
    if (!inFence) {
      const openFence = line.match(/^ {0,3}(`{3,}|~{3,})/);
      if (openFence) {
        const run = openFence[1];
        const rest = line.slice(openFence[0].length);
        if (run[0] !== "`" || !rest.includes("`")) {
          inFence = true;
          fenceChar = run[0];
          fenceLen = run.length;
          continue;
        }
      }
    } else {
      const closeFence = line.match(/^ {0,3}(`{3,}|~{3,})[ \t]*$/);
      if (closeFence && closeFence[1][0] === fenceChar && closeFence[1].length >= fenceLen) {
        inFence = false;
        fenceChar = "";
        fenceLen = 0;
      }
      continue;
    }

    if (line === markerStart) startMatches.push(i);
    else if (line === markerEnd) endMatches.push(i);
  }

  if (startMatches.length === 0 && endMatches.length === 0) {
    if (inFence) {
      throw new InitError(
        "AGENTS.md ends inside an unclosed fenced code block; close the fence before running init.",
      );
    }
    const newline = body.includes("\r\n") ? "\r\n" : "\n";
    const renderedBlock = block.replaceAll("\n", newline);
    let separator;
    if (body.length === 0) separator = "";
    else if (body.endsWith("\r\n\r\n") || body.endsWith("\n\n")) separator = "";
    else if (body.endsWith("\r\n") || body.endsWith("\n") || body.endsWith("\r")) separator = newline;
    else separator = `${newline}${newline}`;
    return {
      action: "update",
      content: `${existingRaw}${separator}${renderedBlock}${newline}`,
      summary: "Append managed @j3w1/ui section to AGENTS.md",
    };
  }

  if (startMatches.length !== 1 || endMatches.length !== 1 || startMatches[0] >= endMatches[0]) {
    throw new InitError(
      `Malformed AGENTS.md markers: expected one ${markerStart} followed by one ${markerEnd}.`,
    );
  }

  const startSpan = lineSpans[startMatches[0]];
  const endSpan = lineSpans[endMatches[0]];
  const blockNewline = startSpan.eol || (body.includes("\r\n") ? "\r\n" : "\n");
  const renderedInner = blockBody.replaceAll("\n", blockNewline);
  const nextRaw = `${existingRaw.slice(0, startSpan.afterEol)}${renderedInner}${blockNewline}${existingRaw.slice(endSpan.start)}`;
  if (nextRaw === existingRaw) {
    return {
      action: "unchanged",
      content: existingRaw,
      summary: "AGENTS.md managed @j3w1/ui section is already up to date",
    };
  }
  return {
    action: "update",
    content: nextRaw,
    summary: "Update managed @j3w1/ui section in AGENTS.md",
  };
}

export async function planInit(options = {}) {
  const metadata = loadCliMetadata();
  const dir = path.resolve(options.dir ?? process.cwd());
  const stat = await fs.stat(dir).catch((error) => {
    if (error.code === "ENOENT") throw new InitError(`Target directory does not exist: ${dir}`);
    throw new InitError(`Cannot access target directory ${dir}: ${error.message}`);
  });
  if (!stat.isDirectory()) {
    throw new InitError(`Target path is not a directory: ${dir}`);
  }
  const realRoot = await fs.realpath(dir);

  const framework = await detectFrameworkAsync(realRoot, options.framework);
  const pinnedVersion = metadata.package.version;

  const pkgPath = await assertSafePath(realRoot, path.join(realRoot, "package.json"));
  const pkgSnap = await readSnapshotIfExists(realRoot, pkgPath);
  const pkgPlan = planPackageJson(pkgSnap.text, framework, pinnedVersion);

  const steps = [
    { relPath: "package.json", fullPath: pkgPath, snapshot: pkgSnap, ...pkgPlan },
  ];

  if (framework === "nuxt") {
    const rel = resolveNuxtConfig(realRoot);
    const full = await assertSafePath(realRoot, path.join(realRoot, rel));
    const cfgSnap = await readSnapshotIfExists(realRoot, full);
    const stylesPlan = planNuxtConfig(rel, cfgSnap.text);
    steps.push({ relPath: stylesPlan.relPath, fullPath: full, snapshot: cfgSnap, action: stylesPlan.action, content: stylesPlan.content, summary: stylesPlan.summary });
  } else {
    const { relPath, htmlSnap } = await resolveViteEntry(realRoot);
    const full = await assertSafePath(realRoot, path.join(realRoot, relPath));
    const entrySnap = await readSnapshotIfExists(realRoot, full);
    const stylesPlan = await planViteEntry(realRoot, relPath, entrySnap.text);
    steps.push({ relPath: stylesPlan.relPath, fullPath: full, snapshot: entrySnap, action: stylesPlan.action, content: stylesPlan.content, summary: stylesPlan.summary });
    if (!htmlSnap.existed && !pkgSnap.existed) {
      const htmlPath = await assertSafePath(realRoot, path.join(realRoot, "index.html"));
      const htmlPlan = planEmptyViteIndexHtml(relPath);
      // Carry the earlier absent htmlSnap so an index.html created in the meantime is never clobbered.
      steps.push({ relPath: htmlPlan.relPath, fullPath: htmlPath, snapshot: htmlSnap, action: htmlPlan.action, content: htmlPlan.content, summary: htmlPlan.summary });
    }
  }

  const agentsPath = await assertSafePath(realRoot, path.join(realRoot, "AGENTS.md"));
  const agentsSnap = await readSnapshotIfExists(realRoot, agentsPath);
  const agentsPlan = applyManagedAgentsSection(agentsSnap.text, metadata.agents);
  steps.push({ relPath: "AGENTS.md", fullPath: agentsPath, snapshot: agentsSnap, ...agentsPlan });

  const pendingChanges = steps.filter((s) => s.action !== "unchanged").length;
  return {
    dir: realRoot,
    framework,
    packageSpec: pinnedVersion,
    pendingChanges,
    steps,
    notes: [
      "Web fonts and user-level font installers are kept separate (see fonts/ in j3w1/theme).",
    ],
  };
}

async function ensureDirTracked(realRoot, dirPath, createdDirs) {
  await assertSafePath(realRoot, dirPath);
  const missing = [];
  let cursor = dirPath;
  while (!existsSync(cursor)) {
    missing.push(cursor);
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }
  for (const d of missing.reverse()) {
    await fs.mkdir(d);
    createdDirs.push(d);
  }
}

async function assertMatchesExpected(fullPath, expectedExisted, expectedBytes, expectedMode) {
  let stat;
  try {
    stat = await fs.lstat(fullPath);
  } catch (error) {
    if (error.code === "ENOENT") {
      if (expectedExisted) {
        throw new Error(`concurrent deletion detected on ${fullPath}`);
      }
      return;
    }
    throw error;
  }
  if (!expectedExisted) {
    throw new Error(`concurrent file creation detected on ${fullPath}`);
  }
  if (stat.isSymbolicLink()) {
    throw new Error(`refusing to overwrite symbolic link: ${fullPath}`);
  }
  if (typeof expectedMode === "number" && (stat.mode & 0o7777) !== expectedMode) {
    throw new Error(`concurrent permission change detected on ${fullPath}`);
  }
  const handle = await fs.open(fullPath, "r");
  try {
    const current = await handle.readFile();
    const postStat = await handle.stat();
    if (postStat.ino !== stat.ino || postStat.dev !== stat.dev) {
      throw new Error(`concurrent replacement detected on ${fullPath}`);
    }
    if (typeof expectedMode === "number" && (postStat.mode & 0o7777) !== expectedMode) {
      throw new Error(`concurrent permission change detected on ${fullPath}`);
    }
    if (!current.equals(expectedBytes)) {
      throw new Error(`concurrent edit detected on ${fullPath}`);
    }
  } finally {
    await handle.close();
  }
}

async function writeAtomicChecked(filePath, content, preserveMode, expectedExisted, expectedBytes, expectedMode = preserveMode) {
  if (expectedExisted) {
    await fs.access(filePath, fsConstants.W_OK);
  }
  const dir = path.dirname(filePath);
  const tmp = path.join(dir, `.j3w1-ui-tmp-${process.pid}-${randomBytes(6).toString("hex")}`);
  let publishedByRename = false;
  try {
    const handle = await fs.open(tmp, "wx");
    let stagedStat;
    try {
      if (Buffer.isBuffer(content)) {
        await handle.writeFile(content);
      } else {
        await handle.writeFile(content, "utf8");
      }
      if (typeof preserveMode === "number") {
        await handle.chmod(preserveMode);
      }
      stagedStat = await handle.stat();
    } finally {
      await handle.close();
    }
    if (!expectedExisted) {
      // Atomic no-clobber publish after full staging: avoids partial files on ENOSPC and fails with EEXIST on races.
      await fs.link(tmp, filePath);
    } else {
      // Revalidate bytes, inode, and mode immediately before rename.
      await assertMatchesExpected(filePath, true, expectedBytes, expectedMode);
      await fs.rename(tmp, filePath);
      publishedByRename = true;
    }
    return {
      writtenMode: stagedStat.mode & 0o7777,
      writtenIno: stagedStat.ino,
    };
  } finally {
    if (!publishedByRename) {
      await fs.rm(tmp, { force: true }).catch(() => {});
    }
  }
}

export async function runInit(options = {}) {
  const dryRun = options.dryRun === true || options.apply !== true;
  const plan = await planInit(options);

  if (dryRun || plan.pendingChanges === 0) {
    return {
      ...plan,
      dryRun,
      applied: false,
      recovered: false,
    };
  }

  const writes = plan.steps.filter((s) => s.action !== "unchanged");
  const createdDirs = [];
  const applied = [];

  try {
    for (const step of writes) {
      await assertSafePath(plan.dir, step.fullPath);
      const snap = {
        fullPath: step.fullPath,
        existed: step.snapshot.existed,
        original: step.snapshot.bytes,
        mode: step.snapshot.mode,
        written: Buffer.from(step.content, "utf8"),
      };
      await assertMatchesExpected(snap.fullPath, snap.existed, snap.original, snap.mode);
      await ensureDirTracked(plan.dir, path.dirname(step.fullPath), createdDirs);
      const published = await writeAtomicChecked(snap.fullPath, step.content, snap.mode, snap.existed, snap.original);
      snap.writtenMode = published.writtenMode;
      snap.writtenIno = published.writtenIno;
      applied.push(snap);
    }
  } catch (error) {
    const rollbackErrors = [];
    for (const snap of applied.reverse()) {
      try {
        const curStat = await fs.lstat(snap.fullPath).catch(() => null);
        if (curStat === null) {
          rollbackErrors.push(`${snap.fullPath}: skipped rollback because file was deleted concurrently`);
          continue;
        }
        if (curStat.ino !== snap.writtenIno) {
          rollbackErrors.push(`${snap.fullPath}: skipped rollback because file was replaced concurrently`);
          continue;
        }
        const current = await fs.readFile(snap.fullPath).catch(() => null);
        if (current === null || !current.equals(snap.written) || (curStat.mode & 0o7777) !== snap.writtenMode) {
          rollbackErrors.push(`${snap.fullPath}: skipped rollback because file was modified concurrently`);
          continue;
        }
        if (snap.existed) {
          await writeAtomicChecked(snap.fullPath, snap.original, snap.mode, true, snap.written, snap.writtenMode);
        } else {
          await fs.unlink(snap.fullPath);
        }
      } catch (rbError) {
        rollbackErrors.push(`${snap.fullPath}: ${rbError.message}`);
      }
    }
    for (const d of createdDirs.reverse()) {
      await fs.rmdir(d).catch(() => {});
    }
    const detail = rollbackErrors.length > 0
      ? ` Rollback issues: ${rollbackErrors.join("; ")}`
      : " All prior changes were rolled back.";
    throw new InitError(`Init failed while writing files: ${error.message}.${detail}`);
  }

  return {
    ...plan,
    dryRun: false,
    applied: true,
    recovered: false,
  };
}

export function formatInitReport(result) {
  const lines = [];
  const modeLabel = result.dryRun
    ? "dry-run (no files written; pass --apply to write changes)"
    : result.pendingChanges === 0
      ? "up-to-date (no changes needed)"
      : "applied";
  lines.push(`j3w1-ui init [${result.framework}] (${modeLabel})`);
  lines.push(`Target: ${result.dir}`);
  for (const step of result.steps) {
    const tag = step.action === "unchanged" ? "ok" : step.action;
    lines.push(`  [${tag}] ${step.relPath} — ${step.summary}`);
  }
  for (const note of result.notes) {
    lines.push(`Note: ${note}`);
  }
  return `${lines.join("\n")}\n`;
}
