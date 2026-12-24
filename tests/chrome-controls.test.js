/* The docs site's own chrome (site/.vitepress and the package's VitePress theme) draws no button: a button's
   look comes from the @j3w1/ui components, and the chrome takes its spacing
   and type from the v5 tokens. */

import assert from "node:assert/strict";
import test from "node:test";
import postcss from "postcss";
import { listFiles, readJson, readText } from "../scripts/lib/fs.mjs";

const source = (await Promise.all(["site/.vitepress", "packages/ui/src/docs"].map((dir) => listFiles(dir, { filter: (f) => /\.(css|vue|ts|mts)$/.test(f) && !/\/(?:cache|dist)\//.test(f) })))).flat();
/* Every chrome stylesheet: the .css files and the <style> blocks of the
   Vue files. */
const chrome = [];
for (const file of source) {
  const text = await readText(file);
  if (file.endsWith(".css")) chrome.push([file, text]);
  if (file.endsWith(".vue")) for (const [, css] of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)) chrome.push([file, css]);
}

/* The last compound of a selector targets a button: the element, a class
   named like one (.button-*, .btn, .copy-button), a button input type, or
   the file input's button. :is() and :where() arguments count; :not() and
   :has() arguments do not. */
const BUTTON_CLASS = /^(btn(-[\w-]+)?|button(-[\w-]+)?|[\w-]+-button)$/;
const splitTop = (list) => {
  const parts = [];
  let depth = 0, start = 0;
  for (let i = 0; i < list.length; i++) {
    if ("([".includes(list[i])) depth++;
    else if (")]".includes(list[i])) depth--;
    else if (list[i] === "," && depth === 0) { parts.push(list.slice(start, i)); start = i + 1; }
  }
  return [...parts, list.slice(start)].map((part) => part.trim()).filter(Boolean);
};
const lastCompound = (selector) => {
  let depth = 0, start = 0;
  for (let i = 0; i < selector.length; i++) {
    if ("([".includes(selector[i])) depth++;
    else if (")]".includes(selector[i])) depth--;
    else if (depth === 0 && /[\s>+~]/.test(selector[i])) start = i + 1;
  }
  return selector.slice(start);
};
const targetsButton = (selector) => {
  let hit = false;
  const compound = lastCompound(selector.trim())
    .replace(/:(is|where|matches)\(((?:[^()]|\([^()]*\))*)\)/g, (_, __, inner) => { if (splitTop(inner).some(targetsButton)) hit = true; return ""; })
    .replace(/:(not|has)\((?:[^()]|\([^()]*\))*\)/g, "");
  if (/^button(?![\w-])/i.test(compound)) hit = true;
  for (const [, name] of compound.matchAll(/\.([\w-]+)/g)) if (BUTTON_CLASS.test(name)) hit = true;
  if (/\[type=["']?(button|submit|reset)["']?\]/.test(compound)) hit = true;
  if (/::(-webkit-)?file-(selector|upload)-button/.test(compound)) hit = true;
  return hit;
};

const LOOK = /^(background|border|padding)(-|$)/;
const rulesOf = (css) => {
  const rules = [];
  postcss.parse(css).walkRules((rule) => {
    if (rule.parent?.type === "atrule" && /keyframes/.test(rule.parent.name)) return;
    rules.push(rule);
  });
  return rules;
};

test("no chrome stylesheet declares a button look", () => {
  for (const name of ["/docs-chrome.css", "/docs/vitepress.css"]) assert.ok(chrome.some(([file]) => file.endsWith(name)), name);
  const problems = [];
  for (const [file, css] of chrome) for (const rule of rulesOf(css)) {
    for (const selector of rule.selectors.filter(targetsButton)) {
      for (const decl of rule.nodes.filter((node) => node.type === "decl" && LOOK.test(node.prop))) problems.push(`${file}: ${selector.trim()} { ${decl.prop}: ${decl.value} }`);
    }
  }
  assert.deepEqual(problems, [], "button looks belong to the @j3w1/ui components");
});

test("retired reference control classes and layout have no source users", async () => {
  for (const file of source) {
    assert.doesNotMatch(await readText(file), /class="(?:btn|copy-button)\b|SpecLayout/, file);
  }
});

/* A literal px length in spacing or type is an error when a v5 token has that
   size. 0 and 1px (a border, a hairline) are free, and a length no v5 token
   has, such as the 32px page margin, stays a literal. */
const SPACING_AND_TYPE = /^(margin|padding|inset)(-.+)?$|^(gap|row-gap|column-gap|top|right|bottom|left|font|font-size|line-height)$/;
const LITERAL = /(?<![\w.-])(\d*\.?\d+)px\b/g;

const literalSizes = async () => {
  const { tokens } = (await readJson("exports/tokens.resolved.json")).profiles.default;
  return new Set(Object.entries(tokens).filter(([path]) => path.startsWith("v5.size.space-")).map(([, token]) => token.css));
};
const tokenLengths = (css, sizes) => {
  const problems = [];
  postcss.parse(css).walkDecls((decl) => {
    if (!SPACING_AND_TYPE.test(decl.prop)) return;
    for (const [length, number] of decl.value.matchAll(LITERAL)) {
      if (Number(number) > 1 && (sizes.has(length) || /^font/.test(decl.prop))) problems.push(`${decl.parent.selector} { ${decl.prop}: ${decl.value} }`);
    }
  });
  return problems;
};

test("chrome stylesheets take spacing and font sizes from the v5 tokens", async () => {
  const sizes = await literalSizes();
  for (const size of ["2px", "4px", "8px", "12px", "16px", "24px"]) assert.ok(sizes.has(size), size);
  for (const [file, css] of chrome) assert.deepEqual(tokenLengths(css, sizes), [], file);
  assert.equal(tokenLengths(".a { padding: 0 8px; margin: 1px 32px; font-size: 13px; width: 8px; }", sizes).length, 2);
});

test("the guard recognises button selectors", () => {
  for (const selector of ["button", ".btn", ".btn-quiet:hover", ".copy-button", ".x :is(input, button)", "[type=submit]", "input::file-selector-button", ".button-secondary"]) assert.ok(targetsButton(selector), selector);
  for (const selector of [".button-group .label", "a", ".site-actions", "button .icon", ".toolbar"]) assert.equal(targetsButton(selector), false, selector);
});
