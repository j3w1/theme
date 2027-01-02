import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import postcss from "postcss";
import { readText, repoRoot } from "../scripts/lib/fs.mjs";

const require = createRequire(import.meta.url);
const { transform: lightningTransform } = createRequire(require.resolve("vite"))("lightningcss");

const normalizeCss = (css) =>
  lightningTransform({
    filename: "input.css",
    code: Buffer.from(css),
    minify: false,
    errorRecovery: true,
  }).code.toString("utf8");

const TOKEN_LAYER_ALLOWED = /^(?::root|\[[ \t\n\r\f]*data-density[ \t\n\r\f]*=[ \t\n\r\f]*[^ \t\n\r\f\]][^\]]*\])$/;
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
    if (parent.type === "atrule" && parent.name.toLowerCase() === "layer") return parent.params.trim();
    parent = parent.parent;
  }
  return null;
};

const extractScopeSelectorLists = (params) => {
  const lists = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < params.length; ) {
    const ch = params[i];
    if (ch === "/" && params[i + 1] === "*") {
      i = consumeComment(params, i);
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = consumeString(params, i);
      continue;
    }
    if (ch === "\\") {
      i = consumeEscape(params, i).next;
      continue;
    }
    if (ch === "(") {
      if (depth === 0) start = i + 1;
      depth += 1;
    } else if (ch === ")" && depth > 0) {
      depth -= 1;
      if (depth === 0) {
        const inner = params.slice(start, i).trim();
        if (inner) lists.push(inner);
        start = -1;
      }
    }
    i += 1;
  }
  if (depth > 0 && start >= 0) {
    const tail = params.slice(start).trim();
    if (tail) lists.push(tail);
  }
  return lists;
};

const checkSelectorList = (selectorList, layer, violations, context = "selector") => {
  for (const selector of splitSelectors(selectorList)) {
    if (layer === "j3.tokens") {
      if (!TOKEN_LAYER_ALLOWED.test(selector)) {
        violations.push(`disallowed ${context} in @layer j3.tokens: ${selector}`);
      }
      continue;
    }
    // Every class name anywhere in the selector must start with .j3-
    const classes = extractClassNames(selector);
    const badClasses = classes.filter((name) => !name.startsWith("j3-"));
    if (badClasses.length > 0) {
      violations.push(`non-.j3- class (${badClasses.map((c) => `.${c}`).join(", ")}) in ${context}: ${selector}`);
      continue;
    }
    if (classes.length === 0) {
      violations.push(`${context} lacks .j3- prefix in @layer ${layer}: ${selector}`);
    }
  }
};

const unescapeLeadingAtRuleNames = (css) => {
  let out = "";
  let i = 0;
  while (i < css.length) {
    const ch = css[i];
    if (ch === "/" && css[i + 1] === "*") {
      const next = consumeComment(css, i);
      out += css.slice(i, next);
      i = next;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const next = consumeString(css, i);
      out += css.slice(i, next);
      i = next;
      continue;
    }
    if (ch === "\\") {
      const next = consumeEscape(css, i).next;
      out += css.slice(i, next);
      i = next;
      continue;
    }
    if (ch === "@" && css[i + 1] === "\\" && !isNewline(css[i + 2])) {
      let j = i + 1;
      let decoded = "";
      while (j < css.length) {
        if (css[j] === "\\") {
          if (j + 1 < css.length && isNewline(css[j + 1])) break;
          const esc = consumeEscape(css, j);
          if (!isIdentCodePoint(esc.value.codePointAt(0))) {
            if (!decoded) break;
            decoded += css.slice(j, esc.next);
            j = esc.next;
            continue;
          }
          decoded += esc.value;
          j = esc.next;
          continue;
        }
        const cp = css.codePointAt(j);
        if (!isIdentCodePoint(cp)) break;
        const c = String.fromCodePoint(cp);
        decoded += c;
        j += c.length;
      }
      if (decoded) {
        out += `@${decoded}`;
        i = j;
        continue;
      }
    }
    out += ch;
    i += 1;
  }
  return out;
};

const parseSourceCss = (css) => {
  try {
    return postcss.parse(css);
  } catch (err) {
    if (err?.name !== "CssSyntaxError") throw err;
    try {
      return postcss.parse(unescapeLeadingAtRuleNames(css));
    } catch (retryErr) {
      if (retryErr?.name !== "CssSyntaxError") throw retryErr;
      return null;
    }
  }
};

const checkRules = (root, violations) => {
  root.walkRules((rule) => {
    if (rule.parent?.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
    const layer = enclosingLayer(rule);
    if (!layer || !layer.startsWith("j3.")) {
      violations.push(`unlayered rule outside @layer j3.*: ${rule.selector}`);
      return;
    }
    checkSelectorList(rule.selector, layer, violations);
  });
};

/* Validates a shipped @j3w1/ui stylesheet:
   - Every rule and @scope lives inside a j3.* cascade layer (no unlayered rules).
   - Inside @layer j3.tokens, only :root and [data-density] token
     scopes appear (no class or element selectors).
   - Inside @layer j3.base and @layer j3.components (and any other non-token layer),
     every rule selector and @scope root/limit selector carries a .j3-* class token
     and no unprefixed class selector. */
export const findPrefixViolations = (css) => {
  const violations = [];

  const sourceRoot = parseSourceCss(css);
  if (sourceRoot) checkRules(sourceRoot, violations);

  const normalizedRoot = postcss.parse(normalizeCss(css));
  checkRules(normalizedRoot, violations);

  normalizedRoot.walkAtRules(/^scope$/i, (atRule) => {
    const params = atRule.params.trim();
    const layer = enclosingLayer(atRule);
    if (!layer || !layer.startsWith("j3.")) {
      violations.push(`unlayered @scope outside @layer j3.*: ${params}`);
      return;
    }
    for (const selectorList of extractScopeSelectorLists(params)) {
      checkSelectorList(selectorList, layer, violations, "@scope selector");
    }
  });

  return [...new Set(violations)];
};

const collectLayers = (css) => {
  const root = postcss.parse(normalizeCss(css));
  const layers = [];
  root.walkAtRules(/^layer$/i, (atRule) => {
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

const readExpandedUiStyles = async (rel = "packages/ui/src/styles/index.css") => {
  const text = await readText(rel);
  const dir = rel.slice(0, rel.lastIndexOf("/") + 1);
  const out = [];
  for (const line of text.split("\n")) {
    const m = line.match(/^@import\s+["'](\.\/[^"']+)["'];\s*$/);
    if (m) out.push(await readExpandedUiStyles(`${dir}${m[1].slice(2)}`));
    else out.push(line);
  }
  return out.join("\n");
};

test("packages/ui/src/styles/index.css uses @layer j3.* in order, .j3- prefixes on every selector, inactive-window selection, and zero colour literals", async () => {
  const css = await readExpandedUiStyles("packages/ui/src/styles/index.css");
  assert.doesNotMatch(css, /@import\s+["']\.\//i, "every local @import must expand so colour and prefix checks see its contents");
  assert.deepEqual(collectLayers(css), EXPECTED_LAYERS);
  assert.deepEqual(findPrefixViolations(css), []);
  assert.match(css, /var\(--selection-inactive\)/, "index.css must include inactive-window selection using --selection-inactive");
  const literals = [...css.matchAll(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/gi)].map((m) => m[0]);
  assert.deepEqual(literals, [], `source stylesheet must not contain raw colour literals: ${literals.join(", ")}`);
});

test("the shared privacy guard is opt-in and keeps unhydrated markup in layout", async () => {
  const css = await readText("packages/ui/src/styles/base.css");
  const tree = postcss.parse(css);
  const selector = '[data-j3-privacy="1"] .j3-private-until-hydrated:not([data-j3-hydrated="1"])';
  const rules = [];
  tree.walkRules((rule) => {
    if (rule.selector === selector) rules.push(rule);
  });
  assert.equal(rules.length, 1);
  assert.equal(rules[0].parent.params, "j3.base");
  assert.deepEqual(rules[0].nodes.map(({ prop, value }) => [prop, value]), [["visibility", "hidden"]]);
});

test("the generated token stylesheet is fully layered inside @layer j3.tokens", async () => {
  const css = await readText("exports/tokens.css");
  assert.deepEqual(collectLayers(css), ["j3.tokens"], "exports/tokens.css layers");
  assert.deepEqual(findPrefixViolations(css), [], "exports/tokens.css violations");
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
    // Safari draws J3CodeEditor's wavy and dotted marks only with the prefix.
    assert.equal((stylesCss.match(/-webkit-text-decoration:\s*underline (?:wavy|dotted)/g) ?? []).length, 3);

    const tokensCss = await readText(distTokensPath);
    assert.deepEqual(collectLayers(tokensCss), ["j3.tokens"]);
    assert.deepEqual(findPrefixViolations(tokensCss), []);
    const emptyForeignTokensViolations = findPrefixViolations(
      `${tokensCss}\n@layer j3.tokens { .foreign { /* reserved */ } }\n`,
    );
    assert.ok(
      emptyForeignTokensViolations.length > 0,
      "rejects empty-body .foreign rule appended to dist/tokens.css",
    );
    assert.ok(
      emptyForeignTokensViolations.some((v) => v.includes(".foreign")),
      "flags .foreign when empty-body rule is appended to dist/tokens.css",
    );
    const escapedAtValueSnippet =
      "@layer j3.tokens { @\\73 cope (:root) { :root { --x: @\\3b foo; } } .foreign {} }";
    for (const [label, css] of [
      ["dist/tokens.css", tokensCss],
      ["dist/styles.css", stylesCss],
    ]) {
      const escapedAtValueViolations = findPrefixViolations(`${css}\n${escapedAtValueSnippet}\n`);
      assert.ok(
        escapedAtValueViolations.length > 0,
        `rejects escaped at-keyword in custom property + empty .foreign appended to ${label}`,
      );
      assert.ok(
        escapedAtValueViolations.some((v) => v.includes(".foreign")),
        `flags .foreign when escaped at-keyword + empty rule is appended to ${label}`,
      );
    }
  },
);

test("the .j3- prefix guard is selector-aware (escapes, non-ASCII identifiers, attribute values) and rejects unlayered or unprefixed rules", () => {
  assert.ok(findPrefixViolations(".j3-button { color: red; }").length > 0, "rejects unlayered rule");
  assert.ok(findPrefixViolations("@layer j3.components { .button { color: red; } }").length > 0, "rejects .button");
  assert.ok(findPrefixViolations("@layer j3.components { button { color: red; } }").length > 0, "rejects bare element");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button .label { color: red; } }").length > 0, "rejects unprefixed descendant class");
  assert.ok(findPrefixViolations("@layer j3.base { .j3-ok, .bad { color: red; } }").length > 0, "rejects unprefixed class in list");
  assert.ok(findPrefixViolations("@layer j3.tokens { .button { --x: 1; } }").length > 0, "rejects class inside j3.tokens");
  const emptyTokenLayerRule = findPrefixViolations("@layer j3.tokens { .foreign { /* reserved */ } }");
  assert.ok(emptyTokenLayerRule.length > 0, "rejects empty-body .foreign rule inside @layer j3.tokens");
  assert.ok(
    emptyTokenLayerRule.some((v) => v.includes(".foreign")),
    "flags .foreign in empty-body rule inside @layer j3.tokens",
  );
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
  const scopeBoth = findPrefixViolations(
    "@layer j3.components { @scope (.foreign) to (.also-foreign) { .j3-button { color: red } } }",
  );
  assert.equal(scopeBoth.length, 2, "flags both @scope root and limit foreign selectors");
  assert.ok(scopeBoth.some((v) => v.includes(".foreign")), "flags @scope root .foreign");
  assert.ok(scopeBoth.some((v) => v.includes(".also-foreign")), "flags @scope limit .also-foreign");
  const escapedScope = findPrefixViolations(
    "@layer j3.components { @sc\\ope (.foreign) to (.also-foreign) { .j3-button { color: red } } }",
  );
  assert.equal(escapedScope.length, 2, "flags both root and limit foreign selectors on escaped @sc\\ope");
  assert.ok(escapedScope.some((v) => v.includes(".foreign")), "flags escaped @sc\\ope root .foreign");
  assert.ok(escapedScope.some((v) => v.includes(".also-foreign")), "flags escaped @sc\\ope limit .also-foreign");
  const hexEscapedScope = findPrefixViolations(
    "@layer j3.components { @SC\\4f PE (.foreign) to (.also-foreign) { .j3-button { color: red } } }",
  );
  assert.equal(hexEscapedScope.length, 2, "flags both root and limit foreign selectors on hex-escaped @SC\\4f PE");
  assert.ok(hexEscapedScope.some((v) => v.includes(".foreign")), "flags hex-escaped @scope root .foreign");
  assert.ok(hexEscapedScope.some((v) => v.includes(".also-foreign")), "flags hex-escaped @scope limit .also-foreign");
  assert.ok(
    findPrefixViolations("@layer j3.components { @scope (.j3-card) to (.also-foreign) { .j3-button { color: red } } }").length > 0,
    "rejects foreign @scope limit selector",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { @scope to (.also-foreign) { .j3-button { color: red } } }").length > 0,
    "rejects foreign @scope limit selector without explicit root",
  );
  const commentSeparatedLimitScope = findPrefixViolations(
    "@layer j3.components { @scop\\65\t/**/to (.foreign) { .j3-button { color: red } } }",
  );
  assert.equal(commentSeparatedLimitScope.length, 1, "flags foreign limit selector on @scop\\65\\t/**/to");
  assert.ok(
    commentSeparatedLimitScope.some((v) => v.includes(".foreign")),
    "flags .foreign on escaped comment-separated limit-only @scope",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { @sc\\6f\t/**/pe (.foreign) { .j3-button { color: red } } }"),
    [],
    "does not false-match @sc\\6f\\t/**/pe as @scope",
  );
  const escapedLimitOnlyScope = findPrefixViolations(
    "@layer j3.components { @sc\\ope to (.foreign) { .j3-button { color: red } } }",
  );
  assert.equal(escapedLimitOnlyScope.length, 1, "flags foreign limit selector on limit-only escaped @sc\\ope to");
  assert.ok(
    escapedLimitOnlyScope.some((v) => v.includes(".foreign")),
    "flags .foreign on limit-only escaped @sc\\ope to",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { @\\73 cope (.j3-root) to (.j3-limit) { .j3-button {} } }"),
    [],
    "handles leading-escaped @\\73 cope with .j3- root and limit without throwing",
  );
  const leadingEscapedForeignScope = findPrefixViolations(
    "@layer j3.components { @\\73 cope (.foreign) to (.also-foreign) { .j3-button {} } }",
  );
  assert.equal(leadingEscapedForeignScope.length, 2, "flags both foreign selectors on leading-escaped @\\73 cope");
  assert.ok(leadingEscapedForeignScope.some((v) => v.includes(".foreign")), "flags leading-escaped @scope root .foreign");
  assert.ok(
    leadingEscapedForeignScope.some((v) => v.includes(".also-foreign")),
    "flags leading-escaped @scope limit .also-foreign",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { @scope (.j3-card) to (.j3-nested) { .j3-button { color: var(--x); } } }"),
    [],
    "allows .j3- prefixed @scope root and limit selectors",
  );
  assert.deepEqual(findPrefixViolations("@layer j3.tokens { :root { --x: 1; } } @layer j3.components { .j3-button:hover { color: var(--x); } }"), []);
  const escapedAtValueEmptyForeign = findPrefixViolations(
    "@layer j3.tokens { @\\73 cope (:root) { :root { --x: @\\3b foo; } } .foreign {} }",
  );
  assert.ok(
    escapedAtValueEmptyForeign.length > 0,
    "rejects empty .foreign after escaped @scope and escaped at-keyword in custom property value",
  );
  assert.ok(
    escapedAtValueEmptyForeign.some((v) => v.includes(".foreign")),
    "flags .foreign when escaped at-keyword inside custom property precedes empty rule",
  );
  assert.deepEqual(
    findPrefixViolations("@LAYER j3.components { .j3-button {} }"),
    [],
    "allows uppercase @LAYER with valid empty .j3- rule",
  );
  assert.deepEqual(
    findPrefixViolations("@LAYER j3.components { @SCOPE (.j3-card) to (.j3-nested) { .j3-button { color: var(--x); } } }"),
    [],
    "allows uppercase @LAYER and @SCOPE with valid .j3- selectors",
  );
  assert.deepEqual(
    findPrefixViolations('@layer j3.tokens { [data-density = "compact"] { --x: 1; } }'),
    [],
    "allows whitespace around = in [data-density] selector inside @layer j3.tokens",
  );
  assert.deepEqual(
    findPrefixViolations('@layer j3.tokens { [ data-density = "compact" ] { --x: 1; } }'),
    [],
    "allows whitespace inside brackets in [data-density] selector inside @layer j3.tokens",
  );
  assert.ok(
    findPrefixViolations('@layer j3.tokens { [data-profile="dark"] { --x: 1; } }').length > 0,
    "rejects [data-profile]: there is one profile (D-095)",
  );
  assert.ok(
    findPrefixViolations('@layer j3.tokens { [\u00A0data-density="compact"] { --x: 1; } }').length > 0,
    "rejects U+00A0 before data-density inside @layer j3.tokens",
  );
  assert.ok(
    findPrefixViolations('@layer j3.tokens { [data-density\u00A0="compact"] { --x: 1; } }').length > 0,
    "rejects U+00A0 after data-density inside @layer j3.tokens",
  );
  assert.ok(
    findPrefixViolations('@layer j3.tokens { [\uFEFFdata-density="compact"] { --x: 1; } }').length > 0,
    "rejects U+FEFF before data-density inside @layer j3.tokens",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.tokens { [data-density=\u00A0] { --x: 1; } }"),
    [],
    "allows U+00A0 as the whole unquoted value in [data-density] inside @layer j3.tokens",
  );
  assert.deepEqual(
    findPrefixViolations('@layer j3.tokens { [ \t\ndata-density\r\f=\t\n"compact" ] { --x: 1; } }'),
    [],
    "allows real CSS spaces, tabs, and newlines in [data-density] inside @layer j3.tokens",
  );
});
