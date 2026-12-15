import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import postcss from "postcss";
import { readText, repoRoot } from "../scripts/lib/fs.mjs";

const TOKEN_LAYER_ALLOWED = /^(?::root|\[data-(?:profile|density)=[^\]]+\])$/;
const EXPECTED_LAYERS = ["j3.tokens", "j3.base", "j3.components"];

const splitSelectors = (selectorList) => {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < selectorList.length; i += 1) {
    const ch = selectorList[i];
    if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (ch === "," && depth === 0) {
      parts.push(selectorList.slice(start, i).trim());
      start = i + 1;
    }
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
      const classes = [...selector.matchAll(/\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g)].map((m) => m[1]);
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

test("packages/ui/src/styles/index.css uses @layer j3.* in order, .j3- prefixes on every selector, and zero colour literals", async () => {
  const css = await readText("packages/ui/src/styles/index.css");
  assert.deepEqual(collectLayers(css), EXPECTED_LAYERS);
  assert.deepEqual(findPrefixViolations(css), []);
  const literals = [...css.matchAll(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/gi)].map((m) => m[0]);
  assert.deepEqual(literals, [], `source stylesheet must not contain raw colour literals: ${literals.join(", ")}`);
});

const distStylesPath = "packages/ui/dist/styles.css";
const hasDistStyles = existsSync(path.join(repoRoot, distStylesPath));
test(
  "built packages/ui/dist/styles.css preserves @layer j3.* order and .j3- prefix across every selector",
  { skip: !hasDistStyles && !process.env.REQUIRE_UI_DIST ? "build @j3w1/ui first" : false },
  async () => {
    const css = await readText(distStylesPath);
    assert.deepEqual(collectLayers(css), EXPECTED_LAYERS);
    assert.deepEqual(findPrefixViolations(css), []);
  },
);

test("the .j3- prefix guard rejects unlayered rules, bare elements, and non-.j3- classes", () => {
  assert.ok(findPrefixViolations(".j3-button { color: red; }").length > 0, "rejects unlayered rule");
  assert.ok(findPrefixViolations("@layer j3.components { .button { color: red; } }").length > 0, "rejects .button");
  assert.ok(findPrefixViolations("@layer j3.components { button { color: red; } }").length > 0, "rejects bare element");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button .label { color: red; } }").length > 0, "rejects unprefixed descendant class");
  assert.ok(findPrefixViolations("@layer j3.base { .j3-ok, .bad { color: red; } }").length > 0, "rejects unprefixed class in list");
  assert.ok(findPrefixViolations("@layer j3.tokens { .button { --x: 1; } }").length > 0, "rejects class inside j3.tokens");
  assert.deepEqual(findPrefixViolations("@layer j3.tokens { :root { --x: 1; } } @layer j3.components { .j3-button:hover { color: var(--x); } }"), []);
});
