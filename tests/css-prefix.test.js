import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import postcss from "postcss";
import { readText, repoRoot } from "../scripts/lib/fs.mjs";

const TOKEN_LAYER_ALLOWED = /^(?::root|\[data-(?:profile|density)=[^\]]+\])$/;
const EXPECTED_LAYERS = ["j3.tokens", "j3.base", "j3.components"];

const isHex = (ch) => /^[0-9a-fA-F]$/.test(ch);
const isNewline = (ch) => ch === "\n" || ch === "\r" || ch === "\f";
const isWhitespace = (ch) => ch === " " || ch === "\t" || isNewline(ch);
const isIdentStartCodePoint = (cp) =>
  (cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a) || cp === 0x5f || cp >= 0x80;
const isIdentCodePoint = (cp) => isIdentStartCodePoint(cp) || (cp >= 0x30 && cp <= 0x39) || cp === 0x2d;

const consumeEscape = (src, i) => {
  let j = i + 1;
  if (j >= src.length) return { value: "\uFFFD", next: j };
  if (isHex(src[j])) {
    let hex = "";
    while (j < src.length && hex.length < 6 && isHex(src[j])) {
      hex += src[j];
      j += 1;
    }
    if (j < src.length) {
      if (src[j] === "\r" && src[j + 1] === "\n") j += 2;
      else if (isWhitespace(src[j])) j += 1;
    }
    const cp = Number.parseInt(hex, 16);
    const valid = cp !== 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff);
    return { value: valid ? String.fromCodePoint(cp) : "\uFFFD", next: j };
  }
  const cp = src.codePointAt(j);
  const char = String.fromCodePoint(cp);
  return { value: char, next: j + char.length };
};

const consumeString = (src, i) => {
  const quote = src[i];
  let j = i + 1;
  while (j < src.length) {
    if (src[j] === "\\") {
      if (src[j + 1] === "\r" && src[j + 2] === "\n") j += 3;
      else j += 2;
      continue;
    }
    if (src[j] === quote) return j + 1;
    j += 1;
  }
  return j;
};

const consumeComment = (src, i) => {
  const end = src.indexOf("*/", i + 2);
  return end === -1 ? src.length : end + 2;
};

const consumeIdent = (src, i) => {
  let j = i;
  let value = "";
  while (j < src.length) {
    if (src[j] === "\\") {
      if (j + 1 < src.length && isNewline(src[j + 1])) break;
      const esc = consumeEscape(src, j);
      value += esc.value;
      j = esc.next;
      continue;
    }
    const cp = src.codePointAt(j);
    if (!isIdentCodePoint(cp)) break;
    const ch = String.fromCodePoint(cp);
    value += ch;
    j += ch.length;
  }
  return { value, next: j };
};

const extractClassNames = (selector) => {
  const classes = [];
  let i = 0;
  let attrDepth = 0;
  while (i < selector.length) {
    const ch = selector[i];
    if (ch === "/" && selector[i + 1] === "*") {
      i = consumeComment(selector, i);
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = consumeString(selector, i);
      continue;
    }
    if (ch === "\\") {
      i = consumeEscape(selector, i).next;
      continue;
    }
    if (ch === "[") {
      attrDepth += 1;
      i += 1;
      continue;
    }
    if (ch === "]") {
      if (attrDepth > 0) attrDepth -= 1;
      i += 1;
      continue;
    }
    if (attrDepth === 0 && ch === ".") {
      const ident = consumeIdent(selector, i + 1);
      if (ident.next > i + 1) {
        classes.push(ident.value);
        i = ident.next;
        continue;
      }
    }
    i += 1;
  }
  return classes;
};

const splitSelectors = (selectorList) => {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < selectorList.length; ) {
    const ch = selectorList[i];
    if (ch === "/" && selectorList[i + 1] === "*") {
      i = consumeComment(selectorList, i);
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = consumeString(selectorList, i);
      continue;
    }
    if (ch === "\\") {
      i = consumeEscape(selectorList, i).next;
      continue;
    }
    if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (ch === "," && depth === 0) {
      parts.push(selectorList.slice(start, i).trim());
      start = i + 1;
    }
    i += 1;
  }
  const tail = selectorList.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
};

const enclosingLayer = (rule) => {
  let parent = rule.parent;
  while (parent) {
    if (parent.type === "atrule" && parent.name === "layer") return parent.params.trim();
    parent = parent.parent;
  }
  return null;
};

/* Validates a shipped @j3w1/ui stylesheet:
   - Every rule lives inside a j3.* cascade layer (no unlayered rules).
   - Inside @layer j3.tokens, only :root and [data-profile]/[data-density] token
     scopes appear (no class or element selectors).
   - Inside @layer j3.base and @layer j3.components (and any other non-token layer),
     every selector carries a .j3-* class token and no unprefixed class selector. */
export const findPrefixViolations = (css) => {
  const root = postcss.parse(css);
  const violations = [];

  root.walkRules((rule) => {
    if (rule.parent?.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
    const layer = enclosingLayer(rule);
    if (!layer || !layer.startsWith("j3.")) {
      violations.push(`unlayered rule outside @layer j3.*: ${rule.selector}`);
      return;
    }
    for (const selector of splitSelectors(rule.selector)) {
      if (layer === "j3.tokens") {
        if (!TOKEN_LAYER_ALLOWED.test(selector)) {
          violations.push(`disallowed selector in @layer j3.tokens: ${selector}`);
        }
        continue;
      }
      // Every class name anywhere in the selector must start with .j3-
      const classes = extractClassNames(selector);
      const badClasses = classes.filter((name) => !name.startsWith("j3-"));
      if (badClasses.length > 0) {
        violations.push(`non-.j3- class (${badClasses.map((c) => `.${c}`).join(", ")}) in selector: ${selector}`);
        continue;
      }
      if (classes.length === 0) {
        violations.push(`selector lacks .j3- prefix in @layer ${layer}: ${selector}`);
      }
    }
  });

  return violations;
};

const collectLayers = (css) => {
  const root = postcss.parse(css);
  const layers = [];
  root.walkAtRules("layer", (atRule) => {
    if (!atRule.nodes) {
      for (const name of atRule.params.split(",").map((s) => s.trim()).filter(Boolean)) {
        if (!layers.includes(name)) layers.push(name);
      }
    } else {
      const name = atRule.params.trim();
      if (name && !layers.includes(name)) layers.push(name);
    }
  });
  return layers;
};

test("packages/ui/src/styles/index.css uses @layer j3.* in order, .j3- prefixes on every selector, inactive-window selection, and zero colour literals", async () => {
  const css = await readText("packages/ui/src/styles/index.css");
  assert.deepEqual(collectLayers(css), EXPECTED_LAYERS);
  assert.deepEqual(findPrefixViolations(css), []);
  assert.match(css, /var\(--selection-inactive\)/, "index.css must include inactive-window selection using --selection-inactive");
  const literals = [...css.matchAll(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/gi)].map((m) => m[0]);
  assert.deepEqual(literals, [], `source stylesheet must not contain raw colour literals: ${literals.join(", ")}`);
});

test("generated token stylesheets are fully layered inside @layer j3.tokens", async () => {
  for (const rel of ["exports/tokens.css", "site/src/styles/tokens.generated.css"]) {
    const css = await readText(rel);
    assert.deepEqual(collectLayers(css), ["j3.tokens"], `${rel} layers`);
    assert.deepEqual(findPrefixViolations(css), [], `${rel} violations`);
  }
});

const distStylesPath = "packages/ui/dist/styles.css";
const distTokensPath = "packages/ui/dist/tokens.css";
const hasDistStyles = existsSync(path.join(repoRoot, distStylesPath));
const hasDistTokens = existsSync(path.join(repoRoot, distTokensPath));
test(
  "built packages/ui/dist/styles.css and dist/tokens.css preserve @layer j3.* order and .j3- prefix across every selector",
  { skip: (!hasDistStyles || !hasDistTokens) && !process.env.REQUIRE_UI_DIST ? "build @j3w1/ui first" : false },
  async () => {
    const stylesCss = await readText(distStylesPath);
    assert.deepEqual(collectLayers(stylesCss), EXPECTED_LAYERS);
    assert.deepEqual(findPrefixViolations(stylesCss), []);

    const tokensCss = await readText(distTokensPath);
    assert.deepEqual(collectLayers(tokensCss), ["j3.tokens"]);
    assert.deepEqual(findPrefixViolations(tokensCss), []);
  },
);

test("the .j3- prefix guard is selector-aware (escapes, non-ASCII identifiers, attribute values) and rejects unlayered or unprefixed rules", () => {
  assert.ok(findPrefixViolations(".j3-button { color: red; }").length > 0, "rejects unlayered rule");
  assert.ok(findPrefixViolations("@layer j3.components { .button { color: red; } }").length > 0, "rejects .button");
  assert.ok(findPrefixViolations("@layer j3.components { button { color: red; } }").length > 0, "rejects bare element");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button .label { color: red; } }").length > 0, "rejects unprefixed descendant class");
  assert.ok(findPrefixViolations("@layer j3.base { .j3-ok, .bad { color: red; } }").length > 0, "rejects unprefixed class in list");
  assert.ok(findPrefixViolations("@layer j3.tokens { .button { --x: 1; } }").length > 0, "rejects class inside j3.tokens");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button.\\62 ad { color: red; } }").length > 0, "rejects CSS hex-escaped unprefixed class chained after .j3-button");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button.\\31 23 { color: red; } }").length > 0, "rejects CSS numeric-escaped unprefixed class");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button.foo\\:bar { color: red; } }").length > 0, "rejects escaped-punctuation unprefixed class");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button.按钮 { color: red; } }").length > 0, "rejects non-ASCII unprefixed class chained after .j3-button");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button.café { color: red; } }").length > 0, "rejects Latin-extended non-ASCII unprefixed class");
  assert.deepEqual(
    findPrefixViolations('@layer j3.components { .j3-button[data-file="report.csv"][href="https://example.test/a.b"] { color: var(--x); } }'),
    [],
    "allows dots inside attribute values",
  );
  assert.deepEqual(
    findPrefixViolations('@layer j3.components { .j3-button[data-x="a]b.c"] { color: var(--x); } }'),
    [],
    "allows closing brackets and dots inside quoted attribute values",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { .\\6a 3-button.j3-按钮 { color: var(--x); } }"),
    [],
    "allows CSS-escaped .j3- class and non-ASCII suffix on .j3- class",
  );
  assert.deepEqual(findPrefixViolations("@layer j3.tokens { :root { --x: 1; } } @layer j3.components { .j3-button:hover { color: var(--x); } }"), []);
});
