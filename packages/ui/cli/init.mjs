import { randomBytes } from "node:crypto";
import { constants as fsConstants, existsSync, promises as fs } from "node:fs";
import path from "node:path";
import { loadCliMetadata } from "./metadata.mjs";

const STYLES_IMPORT_SPEC = "@j3w1/ui/styles.css";
const NUXT_CONFIGS = ["nuxt.config.ts", "nuxt.config.js", "nuxt.config.mjs", "nuxt.config.cjs"];
const VITE_CONFIGS = ["vite.config.ts", "vite.config.js", "vite.config.mjs", "vite.config.cjs"];
const VITE_ENTRIES = ["src/main.ts", "src/main.js", "src/main.mts", "src/main.mjs", "main.ts", "main.js"];
const LOCAL_RESOLVE_EXTS = ["", ".mjs", ".js", ".mts", ".ts", ".jsx", ".tsx", ".css", ".scss", ".less"];
const LOCAL_INDEX_FILES = ["index.mjs", "index.js", "index.mts", "index.ts", "index.jsx", "index.tsx"];
const STYLESHEET_EXTS = new Set([".css", ".scss", ".less"]);
const SUPPORTED_SCAN_EXTS = new Set([".mjs", ".js", ".mts", ".ts", ".jsx", ".tsx", ".css", ".scss", ".less"]);
const INACTIVE_ASSET_QUERIES = new Set(["raw", "inline", "url", "worker", "sharedworker", "init"]);
const UTF8_DECODER = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

function stripLeadingBom(text) {
  return text.startsWith("\uFEFF") ? text.slice(1) : text;
}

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

async function assertSafePath(realRoot, targetPath, rootIdentity = null) {
  if (rootIdentity) {
    const rootStat = await fs.lstat(realRoot).catch((error) => {
      throw new InitError(`Cannot inspect application root ${realRoot}: ${error.message}`);
    });
    if (rootStat.isSymbolicLink() || !rootStat.isDirectory()
      || rootStat.dev !== rootIdentity.dev || rootStat.ino !== rootIdentity.ino) {
      throw new InitError(`Application root identity changed concurrently: ${realRoot}`);
    }
  }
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

function decodeStrictUtf8(bytes, relLabel) {
  try {
    return UTF8_DECODER.decode(bytes);
  } catch {
    throw new InitError(`Refusing non-UTF-8 file (cannot preserve encoding safely): ${relLabel}`);
  }
}

async function readSnapshotIfExists(realRoot, filePath, rootIdentity = null) {
  const safePath = await assertSafePath(realRoot, filePath, rootIdentity);
  const relLabel = path.relative(realRoot, safePath) || path.basename(safePath);
  let stat;
  try {
    stat = await fs.lstat(safePath);
  } catch (error) {
    if (error.code === "ENOENT") {
      const parentStat = await fs.lstat(path.dirname(safePath)).catch(() => null);
      return {
        fullPath: safePath,
        existed: false,
        bytes: null,
        text: null,
        mode: null,
        dev: null,
        ino: null,
        parentDev: parentStat?.dev ?? null,
        parentIno: parentStat?.ino ?? null,
      };
    }
    throw new InitError(`Could not inspect ${relLabel}: ${error.message}`);
  }
  if (stat.isSymbolicLink()) {
    throw new InitError(`Refusing symlink target: ${relLabel}`);
  }
  if (!stat.isFile()) {
    throw new InitError(`Expected a regular file at ${relLabel}`);
  }
  try {
    const handle = await fs.open(safePath, "r");
    let bytes;
    let postStat;
    try {
      bytes = await handle.readFile();
      postStat = await handle.stat();
    } finally {
      await handle.close();
    }
    if (postStat.dev !== stat.dev || postStat.ino !== stat.ino) {
      throw new InitError(`Concurrent replacement detected while reading ${relLabel}`);
    }
    const text = decodeStrictUtf8(bytes, relLabel);
    const parentStat = await fs.lstat(path.dirname(safePath)).catch(() => null);
    return {
      fullPath: safePath,
      existed: true,
      bytes,
      text,
      mode: postStat.mode & 0o7777,
      dev: postStat.dev,
      ino: postStat.ino,
      parentDev: parentStat?.dev ?? null,
      parentIno: parentStat?.ino ?? null,
    };
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new InitError(`Concurrent deletion detected while reading ${relLabel}`);
    }
    if (error instanceof InitError) throw error;
    throw new InitError(`Could not read ${relLabel}: ${error.message}`);
  }
}

async function recordAbsentProbe(realRoot, relPath, rootIdentity, inputSnapshots) {
  if (!inputSnapshots) return;
  const fullPath = await assertSafePath(realRoot, path.join(realRoot, relPath), rootIdentity);
  if (!inputSnapshots.has(fullPath)) {
    const parentStat = await fs.lstat(path.dirname(fullPath)).catch(() => null);
    inputSnapshots.set(fullPath, {
      fullPath,
      existed: false,
      bytes: null,
      text: null,
      mode: null,
      dev: null,
      ino: null,
      parentDev: parentStat?.dev ?? null,
      parentIno: parentStat?.ino ?? null,
    });
  }
}

async function detectFrameworkAsync(realRoot, explicitFramework, pkgSnap, rootIdentity = null, inputSnapshots = null) {
  if (explicitFramework) {
    if (explicitFramework !== "vite" && explicitFramework !== "nuxt") {
      throw new InitError(`Unsupported framework "${explicitFramework}". Expected "vite" or "nuxt".`);
    }
    return explicitFramework;
  }
  for (const file of NUXT_CONFIGS) {
    const probeSnap = await readSnapshotIfExists(realRoot, path.join(realRoot, file), rootIdentity);
    if (probeSnap.existed) {
      if (inputSnapshots && !inputSnapshots.has(probeSnap.fullPath)) inputSnapshots.set(probeSnap.fullPath, probeSnap);
      return "nuxt";
    }
    if (inputSnapshots && !inputSnapshots.has(probeSnap.fullPath)) inputSnapshots.set(probeSnap.fullPath, probeSnap);
  }
  if (pkgSnap?.existed) {
    let pkg;
    try {
      pkg = JSON.parse(stripLeadingBom(pkgSnap.text));
    } catch (error) {
      throw new InitError(`Could not parse package.json: ${error.message}`);
    }
    const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies };
    if (deps.nuxt || deps.nuxt3) return "nuxt";
    if (deps.vite || deps["@vitejs/plugin-vue"]) return "vite";
  }
  for (const file of VITE_CONFIGS) {
    const probeSnap = await readSnapshotIfExists(realRoot, path.join(realRoot, file), rootIdentity);
    if (probeSnap.existed) {
      if (inputSnapshots && !inputSnapshots.has(probeSnap.fullPath)) inputSnapshots.set(probeSnap.fullPath, probeSnap);
      return "vite";
    }
    if (inputSnapshots && !inputSnapshots.has(probeSnap.fullPath)) inputSnapshots.set(probeSnap.fullPath, probeSnap);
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
    pkg = JSON.parse(stripLeadingBom(existingRaw));
  } catch (error) {
    throw new InitError(`Could not parse package.json: ${error.message}`);
  }
  if (!pkg || typeof pkg !== "object" || Array.isArray(pkg)) {
    throw new InitError("package.json must contain a JSON object.");
  }

  const currentDep = pkg.dependencies?.["@j3w1/ui"];
  const inDevDeps = pkg.devDependencies && Object.prototype.hasOwnProperty.call(pkg.devDependencies, "@j3w1/ui");
  const inOptDeps = pkg.optionalDependencies && Object.prototype.hasOwnProperty.call(pkg.optionalDependencies, "@j3w1/ui");
  if (currentDep === pinnedVersion && !inDevDeps && !inOptDeps) {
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
  if (inOptDeps) {
    const nextOpt = { ...pkg.optionalDependencies };
    delete nextOpt["@j3w1/ui"];
    if (Object.keys(nextOpt).length === 0) {
      delete updated.optionalDependencies;
    } else {
      updated.optionalDependencies = nextOpt;
    }
  }
  const newline = existingRaw.includes("\r\n") ? "\r\n" : "\n";
  const bomPrefix = existingRaw.startsWith("\uFEFF") ? "\uFEFF" : "";
  const content = `${bomPrefix}${JSON.stringify(updated, null, 2).replaceAll("\n", newline)}${newline}`;
  const removedFrom = [inDevDeps ? "devDependencies" : null, inOptDeps ? "optionalDependencies" : null].filter(Boolean);
  const reason = removedFrom.length > 0
    ? `Pin @j3w1/ui (${pinnedVersion}) in dependencies and remove duplicate from ${removedFrom.join(" and ")}`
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

function findTagEnd(source, startIdx, inTagName = true) {
  let state = inTagName ? "tag_name" : "before_attr_name";
  for (let i = startIdx; i < source.length; i += 1) {
    const ch = source[i];
    switch (state) {
      case "tag_name":
        if (ch === ">") return i;
        if (/[\t\n\f\r /]/.test(ch)) state = "before_attr_name";
        break;
      case "before_attr_name":
        if (ch === ">") return i;
        if (/[\t\n\f\r /]/.test(ch)) break;
        state = "attr_name";
        break;
      case "attr_name":
        if (ch === ">") return i;
        if (/[\t\n\f\r ]/.test(ch)) state = "after_attr_name";
        else if (ch === "/") state = "before_attr_name";
        else if (ch === "=") state = "before_attr_value";
        break;
      case "after_attr_name":
        if (ch === ">") return i;
        if (/[\t\n\f\r ]/.test(ch)) break;
        if (ch === "/") state = "before_attr_name";
        else if (ch === "=") state = "before_attr_value";
        else state = "attr_name";
        break;
      case "before_attr_value":
        if (ch === ">") return i;
        if (/[\t\n\f\r ]/.test(ch)) break;
        if (ch === '"') state = "attr_value_double";
        else if (ch === "'") state = "attr_value_single";
        else state = "attr_value_unquoted";
        break;
      case "attr_value_double":
        if (ch === '"') state = "before_attr_name";
        break;
      case "attr_value_single":
        if (ch === "'") state = "before_attr_name";
        break;
      case "attr_value_unquoted":
        if (ch === ">") return i;
        if (/[\t\n\f\r ]/.test(ch)) state = "before_attr_name";
        break;
    }
  }
  return -1;
}

function matchClosingTagAt(lower, idx, tagName) {
  const prefix = `</${tagName}`;
  if (!lower.startsWith(prefix, idx)) return -1;
  const after = lower[idx + prefix.length];
  if (after === ">") return idx + prefix.length + 1;
  if (after && /[\t\n\f\r /]/.test(after)) {
    const closeGt = findTagEnd(lower, idx + prefix.length + 1, false);
    return closeGt === -1 ? lower.length : closeGt + 1;
  }
  return -1;
}

const HTML_NAMED_ENTITIES = new Map([
  ["amp", "&"], ["AMP", "&"],
  ["lt", "<"], ["LT", "<"],
  ["gt", ">"], ["GT", ">"],
  ["quot", '"'], ["QUOT", '"'],
  ["apos", "'"],
  ["num", "#"],
  ["sol", "/"],
  ["colon", ":"],
  ["quest", "?"],
  ["equals", "="],
  ["percnt", "%"],
  ["period", "."],
]);

function decodeHtmlEntities(str) {
  return str.replace(/&(?:#[xX]([0-9a-fA-F]+);?|#([0-9]+);?|([A-Za-z][A-Za-z0-9]+);)/g, (match, hex, dec, named) => {
    if (hex) {
      const cp = Number.parseInt(hex, 16);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : match;
    }
    if (dec) {
      const cp = Number.parseInt(dec, 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : match;
    }
    return HTML_NAMED_ENTITIES.get(named) ?? match;
  });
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
        value = decodeHtmlEntities(attrText.slice(valStart, i));
        if (attrText[i] === quote) i += 1;
      } else {
        const valStart = i;
        while (i < n && !/[\s>]/.test(attrText[i])) i += 1;
        value = decodeHtmlEntities(attrText.slice(valStart, i));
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
  // Reject explicit parent-directory traversal segments before URL normalization collapses them.
  const withoutQuery = trimmed.split(/[?#]/)[0];
  let decodedRawPath;
  try {
    decodedRawPath = decodeURIComponent(withoutQuery);
  } catch {
    throw new InitError(`Could not decode module script src in index.html: ${trimmed}`);
  }
  if (decodedRawPath.split(/[\\/]/).includes("..")) {
    throw new InitError(`Refusing path outside application root in index.html: ${trimmed}`);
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

const HTML_RAW_SKIP_TAGS = new Set(["style", "textarea", "title", "iframe", "noscript", "noembed", "noframes", "xmp"]);
const HTML_VOID_TAGS = new Set([
  "area", "base", "basefont", "bgsound", "br", "col", "embed", "frame", "hr",
  "image", "img", "input", "keygen", "link", "meta", "param", "source", "track", "wbr",
]);
const HTML_CLOSES_P_TAGS = new Set([
  "address", "article", "aside", "blockquote", "details", "dialog", "div",
  "dl", "fieldset", "figcaption", "figure", "footer", "form", "h1", "h2",
  "h3", "h4", "h5", "h6", "header", "hgroup", "hr", "main", "menu", "nav",
  "ol", "p", "pre", "search", "section", "table", "ul", "xmp",
]);

const SVG_HTML_INTEGRATION_TAGS = new Set(["foreignobject", "desc", "title"]);
const MATHML_TEXT_INTEGRATION_TAGS = new Set(["mi", "mo", "mn", "ms", "mtext"]);
const MATHML_HTML_ENCODINGS = new Set(["text/html", "application/xhtml+xml"]);

// Real HTML opening-tag scanner: skips comments, inert <template> content, tracks HTML/SVG/MathML namespaces
// (matching HTML5 integration-point rules and frame-matched closing tags), and skips raw bodies.
function findModuleScriptInHtml(html) {
  const lower = asciiLower(html);
  let i = 0;
  let templateDepth = 0;
  const nsStack = [{ childNs: "html", elemNs: "html", tag: null, mathText: false }];
  let hasInlineModule = false;
  while (i < html.length) {
    const top = nsStack[nsStack.length - 1];
    const inForeignChildren = top.childNs !== "html";
    const inForeignElem = top.elemNs !== "html";
    if (lower.startsWith("<!--", i)) {
      const end = html.indexOf("-->", i + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    if (inForeignElem && html.startsWith("<![CDATA[", i)) {
      const end = html.indexOf("]]>", i + 9);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    if (!inForeignElem && html[i] === "<" && html[i + 1] === "!") {
      // HTML DOCTYPE or bogus comment (including `<![CDATA[...` in HTML mode) ends at the first `>`.
      const end = html.indexOf(">", i + 2);
      i = end === -1 ? html.length : end + 1;
      continue;
    }
    if (html[i] === "<" && html[i + 1] === "/") {
      const closeTemplate = !inForeignChildren ? matchClosingTagAt(lower, i, "template") : -1;
      if (closeTemplate !== -1) {
        if (templateDepth > 0) {
          templateDepth -= 1;
          for (let k = nsStack.length - 1; k >= 1; k -= 1) {
            if (nsStack[k].elemNs === "html" && nsStack[k].tag === "template") {
              nsStack.length = k;
              break;
            }
          }
        }
        i = closeTemplate;
        continue;
      }
      let nameEnd = i + 2;
      while (nameEnd < html.length && !/[\t\n\f\r />]/.test(html[nameEnd])) nameEnd += 1;
      const closeTag = lower.slice(i + 2, nameEnd);
      const closeAfter = closeTag ? matchClosingTagAt(lower, i, closeTag) : -1;
      if (closeAfter !== -1) {
        if (inForeignChildren || top.mathText) {
          // Unwind foreign stack through the nearest matching open ancestor within the current foreign subtree.
          for (let k = nsStack.length - 1; k >= 1; k -= 1) {
            if (nsStack[k].elemNs === "html") break;
            if (nsStack[k].tag === closeTag) {
              nsStack.length = k;
              break;
            }
          }
        } else if (nsStack.length > 1) {
          if (top.elemNs !== "html") {
            if (top.tag === closeTag) nsStack.pop();
          } else {
            // Unwind HTML descendants within the current integration point without crossing the foreign or template boundary.
            for (let k = nsStack.length - 1; k >= 1; k -= 1) {
              if (nsStack[k].elemNs !== "html" || nsStack[k].tag === "template") break;
              if (nsStack[k].tag === closeTag) {
                nsStack.length = k;
                break;
              }
            }
          }
        }
        i = closeAfter;
        continue;
      }
      i += 2;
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

      if (!inForeignChildren) {
        if (top.mathText && (tag === "mglyph" || tag === "malignmark") && !selfClosing) {
          nsStack.push({ childNs: "math", elemNs: "math", tag, mathText: false });
          i = tagEnd + 1;
          continue;
        }
        if ((tag === "svg" || tag === "math") && !selfClosing) {
          nsStack.push({ childNs: tag, elemNs: tag, tag, mathText: false });
          i = tagEnd + 1;
          continue;
        }
      } else {
        if (selfClosing) {
          i = tagEnd + 1;
          continue;
        }
        if (top.childNs === "svg" && SVG_HTML_INTEGRATION_TAGS.has(tag)) {
          nsStack.push({ childNs: "html", elemNs: "svg", tag, mathText: false });
          i = tagEnd + 1;
          continue;
        }
        if (top.childNs === "math") {
          if (tag === "svg" && top.tag === "annotation-xml") {
            nsStack.push({ childNs: "svg", elemNs: "svg", tag: "svg", mathText: false });
            i = tagEnd + 1;
            continue;
          }
          if (MATHML_TEXT_INTEGRATION_TAGS.has(tag)) {
            nsStack.push({ childNs: "html", elemNs: "math", tag, mathText: true });
            i = tagEnd + 1;
            continue;
          }
          if (tag === "annotation-xml") {
            const attrs = parseHtmlAttributes(attrText);
            // HTML5 compares annotation-xml encoding ASCII case-insensitively without trimming whitespace.
            const enc = asciiLower(attrs.get("encoding") ?? "");
            nsStack.push({
              childNs: MATHML_HTML_ENCODINGS.has(enc) ? "html" : "math",
              elemNs: "math",
              tag: "annotation-xml",
              mathText: false,
            });
            i = tagEnd + 1;
            continue;
          }
        }
        // Push every non-self-closing foreign element so top.tag is always the actual direct parent.
        nsStack.push({ childNs: top.childNs, elemNs: top.childNs, tag, mathText: false });
        i = tagEnd + 1;
        continue;
      }
      if (tag === "template" && !selfClosing && !inForeignChildren) {
        templateDepth += 1;
        nsStack.push({ childNs: "html", elemNs: "html", tag: "template", mathText: false });
        i = tagEnd + 1;
        continue;
      }

      if (!inForeignChildren && HTML_CLOSES_P_TAGS.has(tag)) {
        for (let k = nsStack.length - 1; k >= 1; k -= 1) {
          if (nsStack[k].elemNs !== "html" || nsStack[k].tag === "template" || nsStack[k].tag === "button") break;
          if (nsStack[k].tag === "p") {
            nsStack.length = k;
            break;
          }
        }
      }

      if (tag === "script") {
        if (templateDepth === 0 && !inForeignChildren) {
          const attrs = parseHtmlAttributes(attrText);
          if ((attrs.get("type") ?? "").trim().toLowerCase() === "module") {
            if (attrs.has("src")) {
              return { src: resolveModuleSrcFromHtml(attrs.get("src")), hasInlineModule };
            }
            hasInlineModule = true;
          }
        }
        if (inForeignChildren && selfClosing) {
          i = tagEnd + 1;
          continue;
        }
        // HTML <script> is never self-closing; always scan until </script>.
        let cursor = tagEnd + 1;
        while (cursor < html.length) {
          const closeAfter = matchClosingTagAt(lower, cursor, "script");
          if (closeAfter !== -1) { cursor = closeAfter; break; }
          cursor += 1;
        }
        i = cursor;
        continue;
      } else if (HTML_RAW_SKIP_TAGS.has(tag)) {
        if (inForeignChildren && selfClosing) {
          i = tagEnd + 1;
          continue;
        }
        // HTML raw-text elements (style, textarea, title, iframe, noscript, noembed, xmp) are never self-closing.
        let cursor = tagEnd + 1;
        while (cursor < html.length) {
          const closeAfter = matchClosingTagAt(lower, cursor, tag);
          if (closeAfter !== -1) { cursor = closeAfter; break; }
          cursor += 1;
        }
        i = cursor;
        continue;
      }

      if (!inForeignChildren && nsStack.length > 1 && !HTML_VOID_TAGS.has(tag)) {
        // Track ordinary non-void HTML descendants inside foreign integration points so CDATA, mathText, and foreign close tags see the HTML boundary.
        nsStack.push({ childNs: "html", elemNs: "html", tag, mathText: false });
      }
      i = tagEnd + 1;
      continue;
    }
    i += 1;
  }
  return { src: null, hasInlineModule };
}

async function resolveViteEntry(realRoot, rootIdentity, inputSnapshots) {
  const htmlPath = path.join(realRoot, "index.html");
  const htmlSnap = await readSnapshotIfExists(realRoot, htmlPath, rootIdentity);
  inputSnapshots.set(htmlSnap.fullPath, htmlSnap);
  if (htmlSnap.existed) {
    const { src, hasInlineModule } = findModuleScriptInHtml(htmlSnap.text);
    if (src !== null) {
      const entrySnap = await readSnapshotIfExists(realRoot, path.join(realRoot, src), rootIdentity);
      return { relPath: src, htmlSnap, entrySnap, shouldScaffoldHtml: false };
    }
    if (hasInlineModule) {
      throw new InitError(
        `index.html uses an inline <script type="module"> without a src attribute; add \`import "${STYLES_IMPORT_SPEC}";\` manually or move the entry to an external module script.`,
      );
    }
    throw new InitError(
      `index.html has no <script type="module" src="..."> entry; add one or import "${STYLES_IMPORT_SPEC}" manually.`,
    );
  }
  let fallbackSnap = null;
  for (const rel of VITE_ENTRIES) {
    const probeSnap = await readSnapshotIfExists(realRoot, path.join(realRoot, rel), rootIdentity);
    if (probeSnap.existed) {
      // Preserve higher-priority absent src/main.ts probe when a lower-priority entry (e.g. src/main.js) wins.
      if (fallbackSnap && !inputSnapshots.has(fallbackSnap.fullPath)) {
        inputSnapshots.set(fallbackSnap.fullPath, fallbackSnap);
      }
      return { relPath: rel, htmlSnap, entrySnap: probeSnap, shouldScaffoldHtml: false };
    }
    if (rel === "src/main.ts") {
      fallbackSnap = probeSnap;
    } else if (!inputSnapshots.has(probeSnap.fullPath)) {
      inputSnapshots.set(probeSnap.fullPath, probeSnap);
    }
  }
  const entrySnap = fallbackSnap ?? await readSnapshotIfExists(realRoot, path.join(realRoot, "src/main.ts"), rootIdentity);
  return { relPath: "src/main.ts", htmlSnap, entrySnap, shouldScaffoldHtml: true };
}

const CONTROL_PAREN_KEYWORDS = new Set(["if", "while", "for", "with"]);

// JS/TS lexer that distinguishes division from regex literals and emits balanced template interpolation delimiters.
function tokenizeJs(source) {
  const tokens = [];
  const templateBraceDepths = [];
  const parenKindStack = [];
  const braceKindStack = [];
  let braceDepth = 0;
  let sawNewline = false;
  let i = 0;
  const n = source.length;

  const pushToken = (tok) => {
    if (sawNewline) {
      tok.newlineBefore = true;
      sawNewline = false;
    }
    tokens.push(tok);
  };

  const isStmtStartBefore = (idx, nextTokenHasNewline = false) => {
    if (idx < 0) return true;
    const tok = tokens[idx];
    if (!tok) return true;
    if (tok.type === "punct") {
      if (tok.value === ";" || tok.value === "{") return true;
      if (tok.value === "}") return Boolean(tok.isBlock) || nextTokenHasNewline;
      if (nextTokenHasNewline && (tok.value === ")" || tok.value === "]")) return true;
      return false;
    }
    if (tok.type === "ident") {
      if (tok.value === "export" || tok.value === "default" || tok.value === "else" || tok.value === "do") return true;
      if (nextTokenHasNewline && !REGEX_PRECEDING_KEYWORDS.has(tok.value)) return true;
      return false;
    }
    if (nextTokenHasNewline && (tok.type === "number" || tok.type === "string" || tok.type === "template_tail" || tok.type === "regex")) {
      return true;
    }
    return false;
  };

  const endsExpression = (tok) => {
    if (!tok) return false;
    if (tok.type === "ident" || tok.type === "number" || tok.type === "string" || tok.type === "template_tail" || tok.type === "regex") {
      if (tok.type === "ident") {
        const prevPrev = tokens[tokens.length - 2];
        const isMember = prevPrev && prevPrev.type === "punct" && prevPrev.value === ".";
        if (!isMember && REGEX_PRECEDING_KEYWORDS.has(tok.value)) return false;
      }
      return true;
    }
    if (tok.type === "punct") {
      if (tok.value === ")") return !tok.afterControl;
      if (tok.value === "}") return !tok.isBlock;
      return tok.value === "]" || tok.value === "}$";
    }
    return false;
  };

  const canStartRegex = () => {
    const prev = tokens[tokens.length - 1];
    if (!prev) return true;
    if (prev.type === "punct") {
      if (prev.value === ")") return Boolean(prev.afterControl);
      if (prev.value === "}") return Boolean(prev.isBlock);
      if (prev.value === "++" || prev.value === "--") return !prev.isPostfix;
      return prev.value !== "]" && prev.value !== "}$";
    }
    if (prev.type === "other") return true;
    if (prev.type === "ident") {
      const prevPrev = tokens[tokens.length - 2];
      if (prevPrev && prevPrev.type === "punct" && prevPrev.value === ".") return false;
      return REGEX_PRECEDING_KEYWORDS.has(prev.value);
    }
    return false;
  };

  const isStatementBlockOpen = () => {
    const prev = tokens[tokens.length - 1];
    if (!prev) return true;
    if (prev.type === "punct") {
      if (prev.value === ";" || prev.value === "{") return true;
      if (prev.value === "}") return Boolean(prev.isBlock);
      if (prev.value === ")") return prev.parenKind !== "func_expr";
      return false;
    }
    if (prev.type === "ident") {
      return prev.value === "else" || prev.value === "try" || prev.value === "finally" || prev.value === "do";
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
      if (ch === "\n" || ch === "\r") sawNewline = true;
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
      while (i < n && !(source[i] === "*" && source[i + 1] === "/")) {
        if (source[i] === "\n" || source[i] === "\r") sawNewline = true;
        i += 1;
      }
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
      pushToken({ type: "regex", value: source.slice(start, i), start, end: i });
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
      pushToken({ type: "string", value: val, quote, start, end: i });
      continue;
    }
    if (ch === "`") {
      const start = i;
      i += 1;
      scanTemplateChunk(start, false);
      continue;
    }
    if (ch === "{") {
      const isBlock = isStatementBlockOpen();
      braceDepth += 1;
      braceKindStack.push(isBlock ? "block" : "object");
      pushToken({ type: "punct", value: "{", isBlock, start: i, end: i + 1 });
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
      const kind = braceKindStack.length > 0 ? braceKindStack.pop() : "block";
      pushToken({ type: "punct", value: "}", isBlock: kind === "block", start: i, end: i + 1 });
      i += 1;
      continue;
    }
    if ((ch === "+" && source[i + 1] === "+") || (ch === "-" && source[i + 1] === "-")) {
      const isPostfix = endsExpression(tokens[tokens.length - 1]);
      pushToken({ type: "punct", value: ch + ch, isPostfix, start: i, end: i + 2 });
      i += 2;
      continue;
    }
    if (ch === "(") {
      const prevIdx = tokens.length - 1;
      const prev = tokens[prevIdx];
      const prevPrev = tokens[prevIdx - 1];
      const isMemberAccess = prevPrev && prevPrev.type === "punct" && prevPrev.value === ".";
      let kind = "other";
      if (prev && prev.type === "ident" && !isMemberAccess && CONTROL_PAREN_KEYWORDS.has(prev.value)) {
        kind = "control";
      } else {
        // Detect `[async] function[*] [name] (` and classify statement vs expression context BEFORE `async`/`function`.
        let fnIdx = -1;
        if (prev?.type === "ident" && prev.value === "function") fnIdx = prevIdx;
        else if (prev?.type === "other" && prev.value === "*" && prevPrev?.type === "ident" && prevPrev.value === "function") fnIdx = prevIdx - 1;
        else if (prev?.type === "ident" && prevPrev?.type === "ident" && prevPrev.value === "function") fnIdx = prevIdx - 1;
        else if (prev?.type === "ident" && prevPrev?.type === "other" && prevPrev.value === "*" && tokens[prevIdx - 2]?.type === "ident" && tokens[prevIdx - 2].value === "function") fnIdx = prevIdx - 2;
        if (fnIdx !== -1) {
          let headIdx = fnIdx;
          if (tokens[headIdx - 1]?.type === "ident" && tokens[headIdx - 1].value === "async" && !tokens[headIdx].newlineBefore) {
            headIdx -= 1;
          }
          kind = isStmtStartBefore(headIdx - 1, Boolean(tokens[headIdx]?.newlineBefore)) ? "func_stmt" : "func_expr";
        }
      }
      parenKindStack.push(kind);
      pushToken({ type: "punct", value: "(", start: i, end: i + 1 });
      i += 1;
      continue;
    }
    if (ch === ")") {
      const parenKind = parenKindStack.length > 0 ? parenKindStack.pop() : "other";
      pushToken({ type: "punct", value: ")", afterControl: parenKind === "control", parenKind, start: i, end: i + 1 });
      i += 1;
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(source[i + 1] ?? ""))) {
      const start = i;
      i += 1;
      while (i < n && /[0-9a-zA-Z_.]/.test(source[i])) i += 1;
      pushToken({ type: "number", value: source.slice(start, i), start, end: i });
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      const start = i;
      i += 1;
      while (i < n && /[A-Za-z0-9_$]/.test(source[i])) i += 1;
      pushToken({ type: "ident", value: source.slice(start, i), start, end: i });
      continue;
    }
    if ("[],:;.".includes(ch)) {
      pushToken({ type: "punct", value: ch, start: i, end: i + 1 });
      i += 1;
      continue;
    }
    const start = i;
    i += 1;
    pushToken({ type: "other", value: ch, start, end: i });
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
    // Only unconditional global @import statements (no media query, supports(), or layer() qualifier).
    const m = rest.match(/^(?:url\(\s*(?:"([^"]+)"|'([^']+)'|([^)\s]+))\s*\)|"([^"]+)"|'([^']+)')$/i);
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

function hasInactiveAssetQuery(specifier) {
  const qIdx = specifier.indexOf("?");
  if (qIdx === -1) return false;
  const queryPart = specifier.slice(qIdx + 1).split("#")[0];
  for (const param of queryPart.split("&")) {
    const key = param.split("=")[0].trim().toLowerCase();
    if (INACTIVE_ASSET_QUERIES.has(key)) return true;
  }
  return false;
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
    if (depth !== 0 || t.type !== "ident" || (t.value !== "import" && t.value !== "export")) continue;
    const isImport = t.value === "import";
    const next = tokens[i + 1];
    if (!next) continue;
    if (isImport && next.type === "punct" && (next.value === "(" || next.value === ".")) continue;
    // Skip TypeScript erased type-only imports/re-exports: `import type ...` / `export type ...`
    if (next.type === "ident" && next.value === "type") {
      const afterType = tokens[i + 2];
      const isTypeOnly = afterType && !(afterType.type === "ident" && afterType.value === "from")
        && !(afterType.type === "punct" && (afterType.value === "," || afterType.value === "="));
      if (isTypeOnly) continue;
    }
    // For `export`, only re-export grammar (`export { ... } from "..."` or `export * [as ns] from "..."`) can have a `from` clause.
    if (!isImport) {
      if (next.type === "punct" && next.value === "{") {
        let brace = 1;
        let closeIdx = -1;
        for (let j = i + 2; j < tokens.length; j += 1) {
          if (tokens[j].type === "punct" && tokens[j].value === "{") brace += 1;
          else if (tokens[j].type === "punct" && tokens[j].value === "}") {
            brace -= 1;
            if (brace === 0) { closeIdx = j; break; }
          }
        }
        if (closeIdx !== -1 && tokens[closeIdx + 1]?.type === "ident" && tokens[closeIdx + 1].value === "from"
          && tokens[closeIdx + 2]?.type === "string" && tokens[closeIdx + 2].quote !== "`") {
          specs.push(tokens[closeIdx + 2].value.trim());
          i = closeIdx + 2;
        }
        continue;
      }
      if (next.type === "other" && next.value === "*") {
        let fromIdx = i + 2;
        if (tokens[fromIdx]?.type === "ident" && tokens[fromIdx].value === "as") {
          fromIdx += 2;
        }
        if (tokens[fromIdx]?.type === "ident" && tokens[fromIdx].value === "from"
          && tokens[fromIdx + 1]?.type === "string" && tokens[fromIdx + 1].quote !== "`") {
          specs.push(tokens[fromIdx + 1].value.trim());
          i = fromIdx + 1;
        }
        continue;
      }
      continue;
    }
    if (isImport && next.type === "string" && next.quote !== "`") {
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
  if (hasInactiveAssetQuery(specifier)) return null;
  const cleanSpec = specifier.split(/[?#]/)[0];
  if (!cleanSpec) return null;

  let base;
  if (cleanSpec.startsWith("./") || cleanSpec.startsWith("../")) {
    base = path.resolve(path.dirname(fromFile), cleanSpec);
  } else if (cleanSpec.startsWith("/")) {
    base = path.resolve(realRoot, cleanSpec.replace(/^\/+/, ""));
  } else {
    return null;
  }

  for (const ext of LOCAL_RESOLVE_EXTS) {
    const candidate = base + ext;
    if (!isInsideRoot(realRoot, candidate)) continue;
    try {
      const stat = await fs.lstat(candidate);
      if (stat.isFile()) {
        return SUPPORTED_SCAN_EXTS.has(path.extname(candidate).toLowerCase()) ? candidate : null;
      }
      if (stat.isSymbolicLink()) {
        // Only stop file fallback when the symlink resolves to a regular file (directory or dangling symlinks continue fallback).
        const targetStat = await fs.stat(candidate).catch(() => null);
        if (targetStat?.isFile()) {
          return SUPPORTED_SCAN_EXTS.has(path.extname(candidate).toLowerCase()) ? candidate : null;
        }
      }
    } catch {
      // try next extension
    }
  }
  if (isInsideRoot(realRoot, base)) {
    try {
      const dirStat = await fs.lstat(base);
      if (dirStat.isDirectory()) {
        for (const idxFile of LOCAL_INDEX_FILES) {
          const candidate = path.join(base, idxFile);
          if (!isInsideRoot(realRoot, candidate)) continue;
          try {
            const stat = await fs.lstat(candidate);
            if (stat.isFile()) return candidate;
          } catch {
            // try next index file
          }
        }
      }
    } catch {
      // not a directory
    }
  }
  return null;
}

async function hasActiveStylesheetImport(realRoot, entryFullPath, entryContent, rootIdentity = null, inputSnapshots = null) {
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
      if (hasInactiveAssetQuery(spec)) continue;
      if (spec.split(/[?#]/)[0] === STYLES_IMPORT_SPEC) return true;
      const target = await resolveLocalImport(realRoot, fullPath, spec);
      if (!target || visited.has(target)) continue;
      // Propagate snapshot errors (invalid UTF-8, symlink, concurrent deletion/replacement).
      // Since resolveLocalImport observed `target` as a file, ENOENT here is a concurrent deletion.
      const snap = await readSnapshotIfExists(realRoot, target, rootIdentity);
      if (!snap.existed) {
        throw new InitError(`Concurrent deletion detected while reading ${path.relative(realRoot, target)}`);
      }
      if (inputSnapshots && !inputSnapshots.has(snap.fullPath)) {
        inputSnapshots.set(snap.fullPath, snap);
      }
      queue.push({ fullPath: target, content: snap.text });
    }
  }
  return false;
}

async function planViteEntry(realRoot, relPath, existingRaw, rootIdentity = null, inputSnapshots = null) {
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
  if (await hasActiveStylesheetImport(realRoot, fullPath, existingRaw, rootIdentity, inputSnapshots)) {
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
  let matched = null;
  let lastAmbiguousOverrideIdx = -1;
  for (let i = openIdx + 1; i < closeIdx; i += 1) {
    const t = tokens[i];
    if (depth === 0 && atPropStart) {
      // Detect object spread `...expr`
      if (t.type === "punct" && t.value === "."
        && tokens[i + 1]?.type === "punct" && tokens[i + 1].value === "."
        && tokens[i + 2]?.type === "punct" && tokens[i + 2].value === ".") {
        lastAmbiguousOverrideIdx = i;
        atPropStart = false;
        i += 2;
        continue;
      }
      // Detect method/accessor modifiers: `get`, `set`, `async`, `*`, `async *`
      let modIdx = i;
      let hasMethodMod = false;
      if (tokens[modIdx]?.type === "ident" && tokens[modIdx].value === "async") {
        const afterAsync = tokens[modIdx + 1];
        if (afterAsync && !(afterAsync.type === "punct" && (afterAsync.value === ":" || afterAsync.value === "," || afterAsync.value === "}" || afterAsync.value === "("))) {
          modIdx += 1;
          hasMethodMod = true;
        }
      }
      if (tokens[modIdx]?.type === "other" && tokens[modIdx].value === "*") {
        modIdx += 1;
        hasMethodMod = true;
      } else if (!hasMethodMod && tokens[modIdx]?.type === "ident" && (tokens[modIdx].value === "get" || tokens[modIdx].value === "set")) {
        const afterAcc = tokens[modIdx + 1];
        if (afterAcc && !(afterAcc.type === "punct" && (afterAcc.value === ":" || afterAcc.value === "," || afterAcc.value === "}" || afterAcc.value === "("))) {
          modIdx += 1;
          hasMethodMod = true;
        }
      }
      const keyTok = tokens[modIdx];
      // Detect computed property key `[...]` (with or without leading modifier)
      if (keyTok?.type === "punct" && keyTok.value === "[") {
        const closeBracket = findMatchingDelim(tokens, modIdx, "[", "]");
        if (closeBracket === modIdx + 2 && tokens[modIdx + 1]?.type === "string" && tokens[modIdx + 1].value === propName) {
          const afterBracket = tokens[closeBracket + 1];
          if (!hasMethodMod && afterBracket?.type === "punct" && afterBracket.value === ":") {
            matched = { keyIdx: i, colonIdx: closeBracket + 1, valueIdx: closeBracket + 2, shorthand: false };
            atPropStart = false;
            i = closeBracket + 1;
            continue;
          }
          if (afterBracket && ((afterBracket.type === "punct" && afterBracket.value === "(")
            || (afterBracket.type === "other" && afterBracket.value === "<"))) {
            matched = { keyIdx: i, accessor: true };
            atPropStart = false;
            i = closeBracket;
            continue;
          }
        } else if (closeBracket !== -1) {
          // Dynamic computed key like `[cssKey]: []` or `async [expr]()` could override `css`.
          const isStaticOtherString = closeBracket === modIdx + 2 && tokens[modIdx + 1]?.type === "string";
          if (!isStaticOtherString) {
            lastAmbiguousOverrideIdx = i;
          }
        }
        atPropStart = false;
        if (modIdx > i) { i = modIdx - 1; continue; }
      }
      const afterKeyTok = tokens[modIdx + 1];
      const startsMethodOrGeneric = afterKeyTok
        && ((afterKeyTok.type === "punct" && afterKeyTok.value === "(")
          || (afterKeyTok.type === "other" && afterKeyTok.value === "<"));
      if (hasMethodMod && keyTok && (keyTok.type === "ident" || keyTok.type === "string") && keyTok.value === propName
        && startsMethodOrGeneric) {
        matched = { keyIdx: i, accessor: true };
        atPropStart = false;
        i = modIdx;
        continue;
      }
      const isMatch = !hasMethodMod && (t.type === "ident" || t.type === "string") && t.value === propName;
      if (isMatch) {
        const next = tokens[i + 1];
        if (next?.type === "punct" && next.value === ":") {
          matched = { keyIdx: i, colonIdx: i + 1, valueIdx: i + 2, shorthand: false };
        } else if (next && ((next.type === "punct" && next.value === "(")
          || (next.type === "other" && next.value === "<"))) {
          matched = { keyIdx: i, accessor: true };
        } else if (t.type === "ident" && (!next || (next.type === "punct" && (next.value === "," || next.value === "}")))) {
          matched = { keyIdx: i, shorthand: true };
        }
      }
      atPropStart = false;
    }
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
  }
  return { prop: matched, lastAmbiguousOverrideIdx };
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

async function resolveNuxtConfig(realRoot, rootIdentity, inputSnapshots) {
  let defaultSnap = null;
  for (const file of NUXT_CONFIGS) {
    const fullPath = path.join(realRoot, file);
    const existing = inputSnapshots?.get(fullPath);
    const probeSnap = existing ?? await readSnapshotIfExists(realRoot, fullPath, rootIdentity);
    if (probeSnap.existed) {
      if (defaultSnap && !inputSnapshots?.has(defaultSnap.fullPath)) {
        inputSnapshots?.set(defaultSnap.fullPath, defaultSnap);
      }
      return { rel: file, cfgSnap: probeSnap };
    }
    if (file === "nuxt.config.ts") {
      defaultSnap = probeSnap;
    } else if (inputSnapshots && !inputSnapshots.has(probeSnap.fullPath)) {
      inputSnapshots.set(probeSnap.fullPath, probeSnap);
    }
  }
  const cfgSnap = defaultSnap ?? await readSnapshotIfExists(realRoot, path.join(realRoot, "nuxt.config.ts"), rootIdentity);
  return { rel: "nuxt.config.ts", cfgSnap };
}

async function planNuxtConfig(realRoot, relPath, existingRaw) {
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
  const { prop: cssProp, lastAmbiguousOverrideIdx } = findTopLevelProperty(tokens, configObj.openIdx, configObj.closeIdx, "css");

  if (!cssProp) {
    if (lastAmbiguousOverrideIdx !== -1) {
      throw new InitError(
        `Top-level object spread or dynamic computed key in ${relPath} may override css; add "${STYLES_IMPORT_SPEC}" to your effective Nuxt css array manually.`,
      );
    }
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

  if (lastAmbiguousOverrideIdx > cssProp.keyIdx) {
    throw new InitError(
      `Trailing object spread or dynamic computed key in ${relPath} may override css; add "${STYLES_IMPORT_SPEC}" to your effective Nuxt css array manually.`,
    );
  }

  if (cssProp.accessor) {
    throw new InitError(
      `Unsupported css accessor/method in ${relPath}; add "${STYLES_IMPORT_SPEC}" manually.`,
    );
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

  // Scan the FULL css array first so later conditional/dynamic kit references are always caught before returning unchanged.
  let hasDirectLiteral = false;
  for (const elem of elements) {
    const inner = unwrapParens(elem);
    if (inner.length === 1 && inner[0].type === "string") {
      if (inner[0].value.trim() === STYLES_IMPORT_SPEC) {
        hasDirectLiteral = true;
      }
    } else if (inner.some((tok) => tok.type === "string" && tok.value.trim() === STYLES_IMPORT_SPEC)) {
      throw new InitError(
        `${relPath} references "${STYLES_IMPORT_SPEC}" inside a dynamic or conditional css array expression; register it unconditionally.`,
      );
    }
  }
  if (hasDirectLiteral) {
    return {
      relPath,
      action: "unchanged",
      content: existingRaw,
      summary: `${relPath} already lists ${STYLES_IMPORT_SPEC}`,
    };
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
  const rootStat = await fs.lstat(realRoot);
  const rootIdentity = { dev: rootStat.dev, ino: rootStat.ino };
  const inputSnapshots = new Map();

  const pkgPath = await assertSafePath(realRoot, path.join(realRoot, "package.json"), rootIdentity);
  const pkgSnap = await readSnapshotIfExists(realRoot, pkgPath, rootIdentity);
  const framework = await detectFrameworkAsync(realRoot, options.framework, pkgSnap, rootIdentity, inputSnapshots);
  const pinnedVersion = metadata.package.version;

  const pkgPlan = planPackageJson(pkgSnap.text, framework, pinnedVersion);

  const steps = [
    { relPath: "package.json", fullPath: pkgPath, snapshot: pkgSnap, ...pkgPlan },
  ];

  if (framework === "nuxt") {
    const { rel, cfgSnap } = await resolveNuxtConfig(realRoot, rootIdentity, inputSnapshots);
    const stylesPlan = await planNuxtConfig(realRoot, rel, cfgSnap.text);
    steps.push({ relPath: stylesPlan.relPath, fullPath: cfgSnap.fullPath, snapshot: cfgSnap, action: stylesPlan.action, content: stylesPlan.content, summary: stylesPlan.summary });
  } else {
    const { relPath, htmlSnap, entrySnap, shouldScaffoldHtml } = await resolveViteEntry(realRoot, rootIdentity, inputSnapshots);
    const stylesPlan = await planViteEntry(realRoot, relPath, entrySnap.text, rootIdentity, inputSnapshots);
    steps.push({ relPath: stylesPlan.relPath, fullPath: entrySnap.fullPath, snapshot: entrySnap, action: stylesPlan.action, content: stylesPlan.content, summary: stylesPlan.summary });
    if (shouldScaffoldHtml) {
      const htmlPath = await assertSafePath(realRoot, path.join(realRoot, "index.html"), rootIdentity);
      const htmlPlan = planEmptyViteIndexHtml(relPath);
      inputSnapshots.delete(htmlSnap.fullPath);
      steps.push({ relPath: htmlPlan.relPath, fullPath: htmlPath, snapshot: htmlSnap, action: htmlPlan.action, content: htmlPlan.content, summary: htmlPlan.summary });
    }
  }

  const agentsPath = await assertSafePath(realRoot, path.join(realRoot, "AGENTS.md"), rootIdentity);
  const agentsSnap = await readSnapshotIfExists(realRoot, agentsPath, rootIdentity);
  const agentsPlan = applyManagedAgentsSection(agentsSnap.text, metadata.agents);
  steps.push({ relPath: "AGENTS.md", fullPath: agentsPath, snapshot: agentsSnap, ...agentsPlan });

  for (const step of steps) {
    if (step.action === "unchanged" && !inputSnapshots.has(step.fullPath)) {
      inputSnapshots.set(step.fullPath, step.snapshot);
    }
  }

  const pendingChanges = steps.filter((s) => s.action !== "unchanged").length;
  return {
    dir: realRoot,
    rootIdentity,
    inputSnapshots: [...inputSnapshots.values()],
    framework,
    packageSpec: pinnedVersion,
    pendingChanges,
    steps,
    notes: [
      "Web fonts and user-level font installers are kept separate (see fonts/ in j3w1/theme).",
    ],
  };
}

async function ensureDirTracked(realRoot, dirPath, createdDirs, rootIdentity = null) {
  await assertSafePath(realRoot, dirPath, rootIdentity);
  const missing = [];
  let cursor = dirPath;
  while (!existsSync(cursor)) {
    missing.push(cursor);
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }
  for (const d of missing.reverse()) {
    await assertSafePath(realRoot, path.dirname(d), rootIdentity);
    await fs.mkdir(d);
    const entry = { dirPath: d, dev: null, ino: null, handle: null, verified: false };
    createdDirs.push(entry);
    let dHandle = null;
    try {
      // Pin the created directory's inode until runInit finishes/rolls back so the OS cannot reuse it.
      // Residual platform limit: Node's `node:fs` has no POSIX `mkdirat` returning a directory fd.
      dHandle = await fs.open(d, "r");
      const dStat = await dHandle.stat();
      if (!dStat.isDirectory()) {
        throw new Error(`Created path is no longer a directory: ${d}`);
      }
      entry.dev = dStat.dev;
      entry.ino = dStat.ino;
      entry.handle = dHandle;
      entry.verified = true;
    } catch (err) {
      await dHandle?.close().catch(() => {});
      throw err;
    }
  }
}

// Revalidates containment, parent directory identity, and target (dev, ino, mode, bytes) before and after reading.
// Residual platform limit: Node's standard `node:fs` has no POSIX `*at()` directory-fd syscalls (`openat`/`renameat2`/`unlinkat`),
// so a concurrent pathname swap between the final post-read `lstat` check and the OS syscall remains a kernel-level race.
async function assertMatchesExpected(fullPath, expected, realRoot = null, rootIdentity = null) {
  if (realRoot) {
    await assertSafePath(realRoot, fullPath, rootIdentity);
  }
  if (typeof expected.parentDev === "number" && typeof expected.parentIno === "number") {
    const parentStat = await fs.lstat(path.dirname(fullPath)).catch(() => null);
    if (!parentStat || parentStat.isSymbolicLink() || !parentStat.isDirectory()
      || parentStat.dev !== expected.parentDev || parentStat.ino !== expected.parentIno) {
      throw new Error(`concurrent parent directory replacement detected for ${fullPath}`);
    }
  }
  let stat;
  try {
    stat = await fs.lstat(fullPath);
  } catch (error) {
    if (error.code === "ENOENT") {
      if (expected.existed) {
        throw new Error(`concurrent deletion detected on ${fullPath}`);
      }
      return;
    }
    throw error;
  }
  if (!expected.existed) {
    throw new Error(`concurrent file creation detected on ${fullPath}`);
  }
  if (stat.isSymbolicLink()) {
    throw new Error(`refusing to overwrite symbolic link: ${fullPath}`);
  }
  if (typeof expected.dev === "number" && stat.dev !== expected.dev) {
    throw new Error(`concurrent replacement detected on ${fullPath}`);
  }
  if (typeof expected.ino === "number" && stat.ino !== expected.ino) {
    throw new Error(`concurrent replacement detected on ${fullPath}`);
  }
  if (typeof expected.mode === "number" && (stat.mode & 0o7777) !== expected.mode) {
    throw new Error(`concurrent permission change detected on ${fullPath}`);
  }
  const handle = await fs.open(fullPath, "r");
  let current;
  let postStat;
  try {
    current = await handle.readFile();
    postStat = await handle.stat();
  } finally {
    await handle.close();
  }
  if (postStat.ino !== stat.ino || postStat.dev !== stat.dev) {
    throw new Error(`concurrent replacement detected on ${fullPath}`);
  }
  if (typeof expected.mode === "number" && (postStat.mode & 0o7777) !== expected.mode) {
    throw new Error(`concurrent permission change detected on ${fullPath}`);
  }
  if (postStat.size !== stat.size || postStat.mtimeMs !== stat.mtimeMs || postStat.ctimeMs !== stat.ctimeMs) {
    throw new Error(`concurrent edit detected on ${fullPath}`);
  }
  if (!current.equals(expected.bytes)) {
    throw new Error(`concurrent edit detected on ${fullPath}`);
  }
  // Recheck parent identity, pathname identity, containment, and file change metadata after handle read
  // to catch atomic renames, parent swaps, or in-place saves that occurred after open.
  if (realRoot) {
    await assertSafePath(realRoot, fullPath, rootIdentity);
  }
  if (typeof expected.parentDev === "number" && typeof expected.parentIno === "number") {
    const afterParentStat = await fs.lstat(path.dirname(fullPath)).catch(() => null);
    if (!afterParentStat || afterParentStat.isSymbolicLink() || !afterParentStat.isDirectory()
      || afterParentStat.dev !== expected.parentDev || afterParentStat.ino !== expected.parentIno) {
      throw new Error(`concurrent parent directory replacement detected for ${fullPath}`);
    }
  }
  const afterPathStat = await fs.lstat(fullPath);
  if (afterPathStat.isSymbolicLink() || afterPathStat.dev !== stat.dev || afterPathStat.ino !== stat.ino) {
    throw new Error(`concurrent replacement detected on ${fullPath}`);
  }
  if (afterPathStat.size !== postStat.size || afterPathStat.mtimeMs !== postStat.mtimeMs || afterPathStat.ctimeMs !== postStat.ctimeMs) {
    throw new Error(`concurrent edit detected on ${fullPath}`);
  }
  if (typeof expected.mode === "number" && (afterPathStat.mode & 0o7777) !== expected.mode) {
    throw new Error(`concurrent permission change detected on ${fullPath}`);
  }
}

async function writeAtomicChecked(filePath, content, preserveMode, expected, realRoot = null, rootIdentity = null) {
  if (realRoot) {
    await assertSafePath(realRoot, filePath, rootIdentity);
  }
  if (expected.existed) {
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
    if (!expected.existed) {
      if (realRoot) await assertSafePath(realRoot, filePath, rootIdentity);
      // Atomic no-clobber publish after full staging: avoids partial files on ENOSPC and fails with EEXIST on races.
      await fs.link(tmp, filePath);
    } else {
      // Revalidate containment, device, inode, mode, and bytes immediately before rename.
      await assertMatchesExpected(filePath, expected, realRoot, rootIdentity);
      await fs.rename(tmp, filePath);
      publishedByRename = true;
    }
    return {
      writtenMode: stagedStat.mode & 0o7777,
      writtenIno: stagedStat.ino,
      writtenDev: stagedStat.dev,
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
  const writePaths = new Set(writes.map((s) => s.fullPath));
  const readOnlyInputs = (plan.inputSnapshots ?? []).filter((s) => !writePaths.has(s.fullPath));
  const createdDirs = [];
  const applied = [];

  try {
    for (const inputSnap of readOnlyInputs) {
      await assertMatchesExpected(inputSnap.fullPath, inputSnap, plan.dir, plan.rootIdentity);
    }
    for (const step of writes) {
      await assertSafePath(plan.dir, step.fullPath, plan.rootIdentity);
      const snap = {
        fullPath: step.fullPath,
        existed: step.snapshot.existed,
        original: step.snapshot.bytes,
        mode: step.snapshot.mode,
        dev: step.snapshot.dev,
        ino: step.snapshot.ino,
        written: Buffer.from(step.content, "utf8"),
      };
      await assertMatchesExpected(snap.fullPath, step.snapshot, plan.dir, plan.rootIdentity);
      await ensureDirTracked(plan.dir, path.dirname(step.fullPath), createdDirs, plan.rootIdentity);
      const published = await writeAtomicChecked(snap.fullPath, step.content, snap.mode, step.snapshot, plan.dir, plan.rootIdentity);
      snap.writtenMode = published.writtenMode;
      snap.writtenIno = published.writtenIno;
      snap.writtenDev = published.writtenDev;
      applied.push(snap);
    }
    // Revalidate read-only planning inputs after writes so a concurrent edit to index.html or transitive CSS rolls back cleanly.
    for (const inputSnap of readOnlyInputs) {
      await assertMatchesExpected(inputSnap.fullPath, inputSnap, plan.dir, plan.rootIdentity);
    }
  } catch (error) {
    const rollbackErrors = [];
    for (const snap of applied.reverse()) {
      try {
        await assertSafePath(plan.dir, snap.fullPath, plan.rootIdentity);
        const expectedPublished = {
          existed: true,
          bytes: snap.written,
          mode: snap.writtenMode,
          dev: snap.writtenDev,
          ino: snap.writtenIno,
        };
        await assertMatchesExpected(snap.fullPath, expectedPublished, plan.dir, plan.rootIdentity);
        if (snap.existed) {
          await writeAtomicChecked(snap.fullPath, snap.original, snap.mode, expectedPublished, plan.dir, plan.rootIdentity);
        } else {
          await fs.unlink(snap.fullPath);
        }
      } catch (rbError) {
        rollbackErrors.push(`${snap.fullPath}: ${rbError.message}`);
      }
    }
    for (const entry of createdDirs.reverse()) {
      try {
        if (!entry.verified) {
          rollbackErrors.push(`${entry.dirPath}: skipped directory cleanup because directory identity could not be verified`);
          continue;
        }
        await assertSafePath(plan.dir, entry.dirPath, plan.rootIdentity);
        const dirStat = await fs.lstat(entry.dirPath);
        if (dirStat.isSymbolicLink() || !dirStat.isDirectory()
          || dirStat.dev !== entry.dev || dirStat.ino !== entry.ino) {
          rollbackErrors.push(`${entry.dirPath}: skipped directory cleanup because directory was replaced concurrently`);
          continue;
        }
        await fs.rmdir(entry.dirPath);
      } catch (dirErr) {
        if (dirErr.code === "ENOTEMPTY") {
          rollbackErrors.push(`${entry.dirPath}: skipped directory cleanup because directory is not empty`);
        } else if (dirErr.code !== "ENOENT") {
          rollbackErrors.push(`${entry.dirPath}: ${dirErr.message}`);
        }
      } finally {
        await entry.handle?.close().catch(() => {});
      }
    }
    const detail = rollbackErrors.length > 0
      ? ` Rollback issues: ${rollbackErrors.join("; ")}`
      : " All prior changes were rolled back.";
    throw new InitError(`Init failed while writing files: ${error.message}.${detail}`);
  } finally {
    for (const entry of createdDirs) {
      await entry.handle?.close().catch(() => {});
    }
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
