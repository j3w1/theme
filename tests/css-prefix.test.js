import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { ident, tokenize, tokenTypes } from "css-tree";
import { readText, repoRoot } from "../scripts/lib/fs.mjs";

const EXPECTED_LAYERS = ["j3.tokens", "j3.base", "j3.components"];

const {
  AtKeyword,
  CDC,
  CDO,
  Colon,
  Comma,
  Comment,
  Delim,
  Function: FunctionToken,
  Ident,
  LeftCurlyBracket,
  LeftParenthesis,
  LeftSquareBracket,
  RightCurlyBracket,
  RightParenthesis,
  RightSquareBracket,
  Semicolon,
  String: StringToken,
  WhiteSpace,
} = tokenTypes;

const CLOSE_FOR_OPEN = new Map([
  [LeftCurlyBracket, RightCurlyBracket],
  [LeftParenthesis, RightParenthesis],
  [LeftSquareBracket, RightSquareBracket],
  [FunctionToken, RightParenthesis],
]);

const tokenizeCss = (css) => {
  const tokens = [];
  tokenize(css, (type, start, end) => {
    tokens.push({ type, start, end, raw: css.slice(start, end) });
  });
  return tokens;
};

// Parse a CSS Syntax Level 3 component-value list, preserving empty blocks and exact token boundaries.
const parseComponentValues = (tokens, state, stopType = null) => {
  const values = [];
  while (state.index < tokens.length) {
    const token = tokens[state.index];
    if (stopType !== null && token.type === stopType) {
      state.index += 1;
      break;
    }
    state.index += 1;
    const closeType = CLOSE_FOR_OPEN.get(token.type);
    if (closeType !== undefined) {
      const start = token.start;
      const children = parseComponentValues(tokens, state, closeType);
      const end = state.index > 0 ? tokens[state.index - 1].end : token.end;
      values.push({
        kind: token.type === FunctionToken ? "function" : "block",
        openType: token.type,
        name: token.type === FunctionToken ? ident.decode(token.raw.slice(0, -1)) : null,
        start,
        end,
        children,
      });
    } else {
      values.push({
        kind: "token",
        type: token.type,
        start: token.start,
        end: token.end,
        raw: token.raw,
      });
    }
  }
  return values;
};

const isIgnored = (node) =>
  node.kind === "token" && (node.type === WhiteSpace || node.type === Comment);

const stripIgnored = (values) => values.filter((v) => !isIgnored(v));

const sliceValues = (css, values) => {
  if (values.length === 0) return "";
  return css.slice(values[0].start, values[values.length - 1].end).trim();
};

const splitByComma = (values) => {
  const parts = [];
  let current = [];
  for (const node of values) {
    if (node.kind === "token" && node.type === Comma) {
      parts.push(current);
      current = [];
    } else {
      current.push(node);
    }
  }
  parts.push(current);
  return parts;
};

const parseLayerName = (values) => {
  const sig = stripIgnored(values);
  if (sig.length === 0) return "";
  const parts = [];
  for (let i = 0; i < sig.length; i += 1) {
    const node = sig[i];
    if (i > 0 && sig[i - 1].end !== node.start) return null;
    if (i % 2 === 0) {
      if (node.kind !== "token" || node.type !== Ident) return null;
      parts.push(ident.decode(node.raw));
    } else if (node.kind !== "token" || node.type !== Delim || node.raw !== ".") {
      return null;
    }
  }
  if (sig.length % 2 === 0) return null;
  return parts.join(".");
};

const isAllowedTokenLayerSelector = (values) => {
  const sig = stripIgnored(values);
  if (sig.length === 2) {
    return (
      sig[0].kind === "token" &&
      sig[0].type === Colon &&
      sig[1].kind === "token" &&
      sig[1].type === Ident &&
      sig[0].end === sig[1].start &&
      ident.decode(sig[1].raw).toLowerCase() === "root"
    );
  }
  if (sig.length === 1 && sig[0].kind === "block" && sig[0].openType === LeftSquareBracket) {
    const inner = stripIgnored(sig[0].children);
    if (inner.length !== 3 && inner.length !== 4) return false;
    const [attrName, matcher, attrVal, flag] = inner;
    if (attrName.kind !== "token" || attrName.type !== Ident) return false;
    const decodedAttr = ident.decode(attrName.raw).toLowerCase();
    if (decodedAttr !== "data-profile" && decodedAttr !== "data-density") return false;
    if (matcher.kind !== "token" || matcher.type !== Delim || matcher.raw !== "=") return false;
    if (attrVal.kind !== "token" || (attrVal.type !== StringToken && attrVal.type !== Ident)) return false;
    if (flag !== undefined) {
      if (flag.kind !== "token" || flag.type !== Ident) return false;
      const decodedFlag = ident.decode(flag.raw).toLowerCase();
      if (decodedFlag !== "i" && decodedFlag !== "s") return false;
    }
    return true;
  }
  return false;
};

const extractClassNames = (values, classes = []) => {
  for (let i = 0; i < values.length; i += 1) {
    const node = values[i];
    if (node.kind === "token" && node.type === Delim && node.raw === ".") {
      const next = values[i + 1];
      if (next && next.kind === "token" && next.type === Ident && node.end === next.start) {
        classes.push(ident.decode(next.raw));
        i += 1;
      }
      continue;
    }
    if (node.kind === "block" && node.openType === LeftSquareBracket) {
      // Attribute selectors: never treat dots inside [...] as class selectors.
      continue;
    }
    if (node.kind === "block" || node.kind === "function") {
      extractClassNames(node.children, classes);
    }
  }
  return classes;
};

const extractScopeSelectorLists = (preludeValues) => {
  const lists = [];
  for (const node of preludeValues) {
    if (node.kind === "block" && node.openType === LeftParenthesis) {
      lists.push(node.children);
    }
  }
  return lists;
};

const checkSelectorList = (css, values, layer, violations, { context = "selector", inStyleRule = false } = {}) => {
  const isTokenLayer = layer === "j3.tokens" || layer.startsWith("j3.tokens.");
  for (const selectorValues of splitByComma(values)) {
    const selectorText = sliceValues(css, selectorValues);
    if (!selectorText) continue;
    if (isTokenLayer) {
      if (!isAllowedTokenLayerSelector(selectorValues)) {
        violations.push(`disallowed ${context} in @layer ${layer}: ${selectorText}`);
      }
      continue;
    }
    // Every class name anywhere in the selector must start with .j3-
    const classes = extractClassNames(selectorValues);
    const badClasses = classes.filter((name) => !name.startsWith("j3-"));
    if (badClasses.length > 0) {
      violations.push(
        `non-.j3- class (${badClasses.map((c) => `.${c}`).join(", ")}) in ${context}: ${selectorText}`,
      );
      continue;
    }
    if (classes.length === 0 && !inStyleRule) {
      violations.push(`${context} lacks .j3- prefix in @layer ${layer}: ${selectorText}`);
    }
  }
};

const startsCustomPropertyDeclaration = (values, startIndex) => {
  const first = values[startIndex];
  if (!first || first.kind !== "token" || first.type !== Ident) return false;
  if (!ident.decode(first.raw).startsWith("--")) return false;
  let j = startIndex + 1;
  while (j < values.length && isIgnored(values[j])) j += 1;
  const second = values[j];
  return Boolean(second && second.kind === "token" && second.type === Colon);
};

const walkStatements = (css, values, { layer, inStyleRule, layers, violations }) => {
  let i = 0;
  while (i < values.length) {
    const node = values[i];
    if (
      isIgnored(node) ||
      (node.kind === "token" && (node.type === Semicolon || node.type === CDO || node.type === CDC))
    ) {
      i += 1;
      continue;
    }

    if (node.kind === "token" && node.type === AtKeyword) {
      const atName = ident.decode(node.raw.slice(1)).toLowerCase();
      i += 1;
      const prelude = [];
      let block = null;
      while (i < values.length) {
        const cur = values[i];
        i += 1;
        if (cur.kind === "token" && cur.type === Semicolon) break;
        if (cur.kind === "block" && cur.openType === LeftCurlyBracket) {
          block = cur;
          break;
        }
        prelude.push(cur);
      }

      if (atName === "layer") {
        if (!block) {
          for (const part of splitByComma(prelude)) {
            const name = parseLayerName(part);
            if (name) {
              const fullName = layer ? `${layer}.${name}` : name;
              if (!layers.includes(fullName)) layers.push(fullName);
            }
          }
        } else {
          const name = parseLayerName(prelude);
          let nextLayer = null;
          if (name === "") {
            nextLayer = layer;
          } else if (name !== null) {
            nextLayer = layer ? `${layer}.${name}` : name;
            if (!layers.includes(nextLayer)) layers.push(nextLayer);
          }
          walkStatements(css, block.children, { layer: nextLayer, inStyleRule, layers, violations });
        }
        continue;
      }

      if (atName === "scope") {
        if (!layer || !layer.startsWith("j3.")) {
          violations.push(`unlayered @scope outside @layer j3.*: ${sliceValues(css, prelude)}`);
        } else {
          for (const selectorValues of extractScopeSelectorLists(prelude)) {
            checkSelectorList(css, selectorValues, layer, violations, {
              context: "@scope selector",
              inStyleRule: false,
            });
          }
        }
        if (block) {
          walkStatements(css, block.children, { layer, inStyleRule: false, layers, violations });
        }
        continue;
      }

      if (/keyframes$/i.test(atName)) {
        continue;
      }

      if (block) {
        walkStatements(css, block.children, { layer, inStyleRule, layers, violations });
      }
      continue;
    }

    if (inStyleRule && startsCustomPropertyDeclaration(values, i)) {
      while (i < values.length) {
        const cur = values[i];
        i += 1;
        if (cur.kind === "token" && cur.type === Semicolon) break;
      }
      continue;
    }

    const prelude = [];
    let block = null;
    while (i < values.length) {
      const cur = values[i];
      i += 1;
      if (cur.kind === "token" && cur.type === Semicolon) break;
      if (cur.kind === "block" && cur.openType === LeftCurlyBracket) {
        block = cur;
        break;
      }
      prelude.push(cur);
    }

    if (block) {
      if (!layer || !layer.startsWith("j3.")) {
        violations.push(`unlayered rule outside @layer j3.*: ${sliceValues(css, prelude)}`);
      } else {
        checkSelectorList(css, prelude, layer, violations, { context: "selector", inStyleRule });
      }
      walkStatements(css, block.children, { layer, inStyleRule: true, layers, violations });
    }
  }
};

const analyzeCss = (css) => {
  const tokens = tokenizeCss(css);
  const rootValues = parseComponentValues(tokens, { index: 0 });
  const layers = [];
  const violations = [];
  walkStatements(css, rootValues, { layer: null, inStyleRule: false, layers, violations });
  return { layers, violations: [...new Set(violations)] };
};

/* Validates a shipped @j3w1/ui stylesheet:
   - Every rule and @scope lives inside a j3.* cascade layer (no unlayered rules).
   - Inside @layer j3.tokens, only :root and [data-profile]/[data-density] token
     scopes appear (no class or element selectors).
   - Inside @layer j3.base and @layer j3.components (and any other non-token layer),
     every rule selector and @scope root/limit selector carries a .j3-* class token
     and no unprefixed class selector. */
export const findPrefixViolations = (css) => analyzeCss(css).violations;

const collectLayers = (css) => analyzeCss(css).layers;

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

    const escapedScopeSnippet =
      "@layer j3.tokens { @\\73 cope (:root) { :root { --x: @\\3b foo; } } .foreign {} }";
    for (const [label, baseCss] of [
      ["dist/tokens.css", tokensCss],
      ["dist/styles.css", stylesCss],
    ]) {
      const violations = findPrefixViolations(`${baseCss}\n${escapedScopeSnippet}\n`);
      assert.ok(
        violations.length > 0,
        `rejects escaped @scope + custom-property + empty .foreign appended to ${label}`,
      );
      assert.ok(
        violations.some((v) => v.includes(".foreign")),
        `flags .foreign when escaped @scope + custom-property + empty .foreign is appended to ${label}`,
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

  // Issue #136 case 1: escaped at-keyword inside a custom-property value plus an empty unprefixed rule
  const escapedCustomPropForeign = findPrefixViolations(
    "@layer j3.tokens { @\\73 cope (:root) { :root { --x: @\\3b foo; } } .foreign {} }",
  );
  assert.ok(
    escapedCustomPropForeign.length > 0,
    "rejects empty .foreign after escaped @scope with escaped at-keyword in custom property",
  );
  assert.ok(
    escapedCustomPropForeign.some((v) => v.includes(".foreign")),
    "flags .foreign after escaped @scope with escaped at-keyword in custom property",
  );

  // Issue #136 case 2: valid CSS that previously false-positived
  const uppercaseLayerCss = "@LAYER j3.components { .j3-button {} }";
  assert.deepEqual(collectLayers(uppercaseLayerCss), ["j3.components"], "recognizes case-insensitive @LAYER");
  assert.deepEqual(findPrefixViolations(uppercaseLayerCss), [], "allows valid empty .j3-button in uppercase @LAYER");
  assert.deepEqual(
    collectLayers("@LAYER j3.tokens, j3.base, j3.components;"),
    EXPECTED_LAYERS,
    "recognizes case-insensitive @LAYER statement list",
  );
  assert.deepEqual(
    findPrefixViolations('@layer j3.tokens { [data-density = "compact"] { --x: 1; } }'),
    [],
    "allows whitespace around = in [data-density = \"compact\"] inside @layer j3.tokens",
  );
  assert.deepEqual(
    findPrefixViolations(
      '@layer j3.tokens { [data-profile = "default"] { --x: 1; } [data-density /* comment */ = "comfortable"] { --y: 2; } }',
    ),
    [],
    "allows whitespace and comments around = in data-profile/data-density selectors inside @layer j3.tokens",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.tokens { :root { --x: { .not-a-rule {} }; } }"),
    [],
    "does not treat braced custom-property values as nested rules",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { .j3-button { &:hover { color: var(--x); } } }"),
    [],
    "allows nested &:hover inside a .j3- prefixed rule",
  );

  // Nested rules and escaped/nested @layer edge cases
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-button { .bad {} } }").some((v) => v.includes(".bad")),
    "flags unprefixed nested rule inside .j3- rule",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-button { @media (hover: hover) { .bad {} } } }").some((v) =>
      v.includes(".bad"),
    ),
    "flags unprefixed rule inside @media nested in .j3- rule",
  );
  assert.ok(
    findPrefixViolations("@\\6c ayer j3.components { .bad {} }").some((v) => v.includes(".bad")),
    "flags unprefixed rule inside escaped @\\6c ayer",
  );
  assert.ok(
    findPrefixViolations("@layer j3 { @layer components { .bad {} } }").some((v) => v.includes(".bad")),
    "flags unprefixed rule inside nested @layer j3 { @layer components { ... } }",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3 { @layer components { .j3-button {} } }"),
    [],
    "allows .j3- rule inside nested @layer j3 { @layer components { ... } }",
  );
});
