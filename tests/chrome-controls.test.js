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
   the file input's button. :is(), :where() and Vue's :deep() arguments count; :not() and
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
    .replace(/:(is|where|matches|deep)\(((?:[^()]|\([^()]*\))*)\)/g, (_, __, inner) => { if (splitTop(inner).some(targetsButton)) hit = true; return ""; })
    .replace(/:(not|has)\((?:[^()]|\([^()]*\))*\)/g, "");
  if (/^button(?![\w-])/i.test(compound)) hit = true;
  for (const [, name] of compound.matchAll(/\.([\w-]+)/g)) if (BUTTON_CLASS.test(name)) hit = true;
  if (/\[type=["']?(button|submit|reset)["']?\]/.test(compound)) hit = true;
  if (/::(-webkit-)?file-(selector|upload)-button/.test(compound)) hit = true;
  return hit;
};

const LOOK = /^(background|border|padding)(-|$)/;
/* Ruling A382 (2): the chat screens show the kit's icon buttons in the shapes and resting colour of a chat app. */
const CHAT = "site/.vitepress/theme/components/ChatLayout.vue";
const CHAT_LOOKS = [
  `${CHAT}: .docs-chat-place > :deep(button) { border-radius: 50% }`,
  `${CHAT}: .docs-chat-place.is-open > :deep(button:not(:hover, :active)) { background: var(--color-v5-track) }`,
  `${CHAT}: .docs-chat-search :deep(button) { border-radius: 0 16px 16px 0 }`,
  `${CHAT}: .docs-chat-new > :deep(button) { border: 0 }`,
  `${CHAT}: .docs-chat-new > :deep(button) { border-radius: 16px }`,
];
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
  assert.deepEqual(problems, CHAT_LOOKS, "button looks belong to the @j3w1/ui components");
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
  for (const selector of ["button", ".btn", ".btn-quiet:hover", ".copy-button", ".x :is(input, button)", "[type=submit]", "input::file-selector-button", ".button-secondary", ".x :deep(button)", ".x > :deep(button:not(:hover, :active))"]) assert.ok(targetsButton(selector), selector);
  for (const selector of [".button-group .label", "a", ".site-actions", "button .icon", ".toolbar", ".x > :deep(button:not(:hover, :active) .icon)"]) assert.equal(targetsButton(selector), false, selector);
});

/* Ruling A416: no page style changes a part of a kit component, except the rules listed here with their reason. A rule
   reaches into the kit through :deep() or :global(), a .j3- class or a component's data attribute. Free are rules for
   the page's own elements (a .docs- class, an id, or a guard that skips components) and the pure placement of a whole
   component. A class that a template puts on a J3 component names that component's root, and so does "> *". */
const PLACEMENT = /^(margin(-.+)?|(min-|max-)?(width|inline-size)|grid-(area|row|column)(-.+)?|(justify|align|place)-self|order|flex(-.+)?)$/;
// The second form also takes the page's own .docs-note.
const GUARD = /:(?:where\(:not\(\[data-j3-cmp\]\)\)|is\(:not\(\[data-j3-cmp\], button\), \.docs-note\))$/;
const PAGE_OWN = /^(\.docs-|#)/;
const compounds = (selector) => {
  const parts = [];
  let depth = 0, start = 0;
  for (let i = 0; i < selector.length; i++) {
    if ("([".includes(selector[i])) depth++;
    else if (")]".includes(selector[i])) depth--;
    else if (depth === 0 && /[\s>+~]/.test(selector[i])) { parts.push(selector.slice(start, i)); start = i + 1; }
  }
  return [...parts, selector.slice(start)].map((part) => part.trim()).filter(Boolean);
};
/* The docs- classes that a file's templates put on J3 components. */
const kitClasses = (text) => new Set([...text.matchAll(/<J3\w+\b(?:"[^"]*"|[^">])*>/g)]
  .flatMap(([tag]) => [...tag.matchAll(/\s:?class="([^"]*)"/g)].flatMap(([, value]) => value.match(/docs-[\w-]+/g) ?? [])));
const reachesRoot = (selector, props, { roots = new Set(), scoped = true } = {}) => {
  if (/(?::deep|:global|::v-deep)\(/.test(selector) || props.every((prop) => PLACEMENT.test(prop))) return false;
  const parts = compounds(selector);
  const target = parts.at(-1);
  if (GUARD.test(target)) return false;
  // What :not() and :has() name is not the target itself.
  const bare = (part) => part.replace(/:(?:not|has)\((?:[^()]|\([^()]*\))*\)/g, "");
  const onKit = (part) => /\.j3-|\[data-j3-cmp/.test(bare(part)) || [...bare(part).matchAll(/\.([\w-]+)/g)].some(([, name]) => roots.has(name));
  if (onKit(target) || (parts.length > 1 && target.startsWith("*"))) return true;
  // A stylesheet without scope also reaches the plain elements inside a component.
  return !scoped && /^[a-z]/.test(target) && parts.slice(0, -1).some(onKit);
};
const reachesKit = (selector, props) => {
  const deep = selector.match(/(?::deep|:global|::v-deep)\(/);
  let path = selector;
  if (deep) {
    let depth = 0, end = deep.index + deep[0].length;
    for (depth = 1; depth && end < selector.length; end++) depth += selector[end] === "(" ? 1 : selector[end] === ")" ? -1 : 0;
    path = selector.slice(deep.index + deep[0].length, end - 1) + selector.slice(end);
  } else if (!/\.j3-|\[data-j3-cmp/.test(selector.replace(/:where\(:not\(\[data-j3-cmp\]\)\)/g, "").replace(GUARD, ""))) return false;
  const parts = compounds(path);
  const target = parts.at(-1);
  if (GUARD.test(target) || PAGE_OWN.test(target)) return false;
  // A bare element such as span or label is a part of a component; a component as a whole is named by an attribute or class.
  const whole = (parts.length === 1 && !/^[a-z]/.test(target)) || PAGE_OWN.test(parts.at(-2) ?? "");
  return !(whole && props.every((prop) => PLACEMENT.test(prop)));
};
const PAGES = "site/.vitepress/theme/pages";
const KIT_PARTS = {
  "A382: the chat screens' round buttons": [
    `${CHAT}: .docs-chat-place > :deep(button) { width: 40px; height: 40px; border-radius: 50% }`,
    `${CHAT}: .docs-chat-place > :deep(button:not(:hover, :active)) { color: var(--color-v5-rose) }`,
    `${CHAT}: .docs-chat-place > :deep(button:not(:hover, :active) [data-j3-cmp="J3Icon"]) { color: var(--color-v5-rose) }`,
    `${CHAT}: .docs-chat-place.is-open > :deep(button:not(:hover, :active)) { background: var(--color-v5-track) }`,
    `${CHAT}: .docs-chat-place.is-open > :deep(button:not(:hover, :active) [data-j3-cmp="J3Icon"]) { color: var(--color-v5-heading) }`,
  ],
  "A382: the chat screens' search pill": [
    `${CHAT}: .docs-chat-search > :deep(div) { height: 34px; gap: 0; padding-inline: 11px 0; border-radius: 17px; background: var(--color-v5-track) }`,
    `${CHAT}: .docs-chat-search > :deep(div:not(:hover, :focus-within)) { border-color: var(--color-v5-line) }`,
    `${CHAT}: .docs-chat-search :deep(div > [data-j3-cmp="J3Icon"]) { width: 14px; height: 14px; margin-inline-end: 9px; color: var(--color-v5-rose) }`,
    `${CHAT}: .docs-chat-search :deep(input) { padding-inline: 0 var(--v5-size-space-12); font-size: var(--v5-type-font-panel) }`,
    `${CHAT}: .docs-chat-search :deep(input)::placeholder { color: var(--color-v5-muted) }`,
    `${CHAT}: .docs-chat-search :deep(button) { border-radius: 0 16px 16px 0 }`,
  ],
  "A382: the phone's new chat button": [
    `${CHAT}: .docs-chat-new > :deep(button) { width: 52px; height: 52px; border: 0; border-radius: 16px }`,
  ],
  "A427 (html:5049-5050): a field's label 5 px higher in two rows of the docs": [
    `${PAGES}/tokens.vue: .docs-token-tools > :last-child > :deep(span:first-child) { margin-bottom: 5px }`,
    `${PAGES}/type.vue: .docs-focus-field :deep(label) { margin-bottom: 5px }`,
  ],
  "The page's own list, drawn by the page template": [
    `${PAGES}/motion.vue: .docs-motion :deep(#allowed > ul) { padding-inline-start: 18px }`,
    `${PAGES}/motion.vue: .docs-motion :deep(#allowed > ul > li + li) { margin-top: var(--v5-size-space-10) }`,
  ],
  "The page's own table, drawn by the site's table component": [
    `${PAGES}/scrollbar.vue: .docs-state-table.docs-table-fit :deep(td) { font-size: var(--v5-type-font-ui) }`,
    `${PAGES}/scrollbar.vue: .docs-state-table.docs-table-fit :deep(td:first-child) { padding-block: 0 }`,
    `${PAGES}/scrollbar.vue: .docs-state-table.docs-table-fit :deep(td) { padding-block: 15px }`,
  ],
};

test("no page style changes a kit part, except the listed ones", async () => {
  const found = [];
  const roots = new Map();
  for (const file of source.filter((name) => /^site\/.*\.vue$/.test(name))) roots.set(file, kitClasses(await readText(file)));
  const allRoots = new Set([...roots.values()].flatMap((names) => [...names]));
  for (const [file, css] of chrome) for (const rule of rulesOf(css)) {
    const decls = rule.nodes.filter((node) => node.type === "decl");
    for (const selector of rule.selectors) {
      const props = decls.map((decl) => decl.prop);
      if (reachesKit(selector.trim(), props) || (file.startsWith("site/") && reachesRoot(selector.trim(), props, { roots: file.endsWith(".vue") ? roots.get(file) : allRoots, scoped: file.endsWith(".vue") }))) found.push(`${file}: ${selector.trim()} { ${decls.map((decl) => `${decl.prop}: ${decl.value}`).join("; ")} }`);
    }
  }
  assert.deepEqual(found.sort(), Object.values(KIT_PARTS).flat().sort(), "change the component, or list the rule with its ruling");
});

test("the kit part guard recognises what reaches into a component", () => {
  for (const [selector, prop] of [
    [".x :deep(button)", "color"], [".x > :deep(small)", "line-height"], [".x :deep([data-j3-cmp=\"J3Stat\"] strong)", "width"],
    [".docs-x .j3-button", "color"], [".x :deep([data-j3-cmp=\"J3Panel\"])", "padding-bottom"], [".docs-section > :deep(p)", "margin-top\ncolor"],
    [".x :deep(label)", "margin-bottom"], [".x > :last-child > :deep(span:first-child)", "margin-bottom"],
    [".docs-x > :is(:not([data-j3-cmp], button), .j3-callout)", "color"],
    [".docs-x > ul:where(:not([data-j3-cmp])) .j3-badge", "color"],
  ]) assert.equal(reachesKit(selector, prop.split("\n")), true, selector);
  for (const [selector, prop] of [
    [".x > :deep(small:where(:not([data-j3-cmp])))", "line-height"], [".x :deep(.docs-section)", "gap"], [".x :deep(#a)", "position"],
    [".x > :deep([data-j3-cmp=\"J3Panel\"])", "margin-top"], [".x > :deep([role=\"radiogroup\"])", "margin-block"], [".x :deep(#a > *)", "min-width"], [".docs-section > p", "color"],
    [".docs-x > * + :is(:not([data-j3-cmp], button), .docs-note)", "margin-block-start"],
    [".docs-section > ul:where(:not([data-j3-cmp])) > li", "max-width"],
  ]) assert.equal(reachesKit(selector, [prop]), false, selector);

  const roots = kitClasses('<J3Chip v-if="a > b" class="docs-chip x" /><J3Card :class="[\'docs-card\', { \'docs-flat\': flat }]"><p class="docs-own" /></J3Card>');
  assert.deepEqual([...roots], ["docs-chip", "docs-card", "docs-flat"]);
  for (const [selector, prop, scoped] of [
    [".docs-chip", "color", true], [".x > .docs-chip:not(:hover)", "background", true], [".docs-flat[aria-pressed]", "border", true],
    [".docs-own > *", "padding", true], [".docs-own.j3-button", "color", true], [".docs-card strong", "color", false],
  ]) assert.equal(reachesRoot(selector, [prop], { roots, scoped }), true, selector);
  for (const [selector, prop, scoped] of [
    [".docs-chip", "margin-top", true], [".docs-own", "color", true], [".docs-chip > span", "color", true], [".docs-own:has(.docs-chip)", "gap", true],
    [".docs-card > .docs-own", "color", false], [".docs-own > strong", "color", false],
  ]) assert.equal(reachesRoot(selector, [prop], { roots, scoped }), false, selector);
});
