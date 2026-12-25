/* The docs site's own chrome (site/.vitepress and the package's VitePress theme) draws no button: a button's
   look comes from the @j3w1/ui components, and the chrome takes its spacing
   and type from the v5 tokens. */

import assert from "node:assert/strict";
import test from "node:test";
import { parse } from "vue/compiler-sfc";
import postcss from "postcss";
import { listFiles, readJson, readText } from "../scripts/lib/fs.mjs";

const source = (await Promise.all(["site/.vitepress", "packages/ui/src/docs"].map((dir) => listFiles(dir, { filter: (f) => /\.(css|vue|ts|mts)$/.test(f) && !/\/(?:cache|dist)\//.test(f) })))).flat();
/* Every chrome stylesheet: the .css files and the <style> blocks of the
   Vue files, and whether the block is scoped. */
const chrome = [];
for (const file of source) {
  const text = await readText(file);
  if (file.endsWith(".css")) chrome.push([file, text, false]);
  if (file.endsWith(".vue")) for (const [, attributes, css] of text.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/g)) chrome.push([file, css, /\bscoped\b/.test(attributes)]);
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
   component (margin, width, position), and the kit's documented --j3- settings (A475). A class that a template puts on a J3 component names that component's root, and so does "> *". */
const PLACEMENT = /^(margin(-.+)?|(min-|max-)?(width|inline-size)|grid-(area|row|column)(-.+)?|(justify|align|place)-self|order|flex(-.+)?)$/;
// Free on the root of a component only, not on a part inside it.
const STANDING = /^(position|inset(-.+)?|top|right|bottom|left|float|vertical-align)$/;
const SETTINGS = new Set(JSON.stringify(await readJson("exports/ui/components.json")).match(/--j3-[\w-]+/g));
const isFree = (prop) => PLACEMENT.test(prop) || STANDING.test(prop) || SETTINGS.has(prop);
// "position: static" takes the ground from a component that places its own children, so it is named with its value.
const propsOf = (decls) => decls.map(({ prop, value }) => (prop === "position" && value === "static" ? "position: static" : prop));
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
/* The classes that a Vue file's template puts on kit parts, read with Vue's own parser: true for a component's root, false
   for a part inside it. Every word of a :class expression counts. A Transition puts its step classes on the component in
   it, and J3ExampleFrame styles the div in its slot, the stage. */
const STEPS = ["enter-active", "enter-from", "enter-to", "leave-active", "leave-from", "leave-to", "move"];
const kitClasses = (text) => {
  const names = new Map();
  const add = (words, whole) => words.split(/[^\w-]+/).filter(Boolean).forEach((name) => names.set(name, whole && names.get(name) !== false));
  const valueOf = (node, wanted) => node.props.filter((prop) => wanted.test(prop.type === 6 ? prop.name : prop.name === "bind" ? prop.arg?.content ?? "" : ""))
    .map((prop) => (prop.type === 6 ? prop.value?.content : prop.exp?.content) ?? "").join(" ");
  const inside = (node) => node.children.filter((child) => child.type === 1).flatMap((child) => (child.tag === "template" ? inside(child) : [child]));
  const isKit = ({ tag }) => /^J3[A-Z]/.test(tag);
  const walk = (node) => {
    if (node.type === 1) {
      if (isKit(node)) add(valueOf(node, /^class$/), true);
      if (node.tag === "J3ExampleFrame") for (const child of inside(node)) if (child.tag === "div") add(valueOf(child, /^class$/), false);
      if (/^Transition(Group)?$/.test(node.tag) && inside(node).some(isKit)) {
        for (const name of (valueOf(node, /^name$/) || "v").split(/[^\w-]+/).filter(Boolean)) for (const step of STEPS) add(`${name}-${step}`, true);
        add(valueOf(node, /-class$/), true);
      }
    }
    node.children?.forEach(walk);
  };
  const { descriptor, errors } = parse(text, { sourceMap: false });
  assert.deepEqual(errors, []);
  if (descriptor.template) walk(descriptor.template.ast);
  return names;
};
// What :not() and :has() name is not the target itself.
const bare = (part) => part.replace(/:(?:not|has)\((?:[^()]|\([^()]*\))*\)/g, "");
const hasRootClass = (part, roots) => [...bare(part).matchAll(/\.([\w-]+)/g)].some(([, name]) => roots.has(name));
const isWhole = (part, roots) => /\[data-j3-cmp/.test(bare(part)) || (hasRootClass(part, roots) && ![...bare(part).matchAll(/\.([\w-]+)/g)].some(([, name]) => roots.get(name) === false));
const reachesRoot = (selector, props, { roots = new Map(), scoped = true } = {}) => {
  if (/(?::deep|:global|::v-deep)\(/.test(selector)) return false;
  const parts = compounds(selector);
  const target = parts.at(-1);
  if (GUARD.test(target) || props.every(isWhole(target, roots) ? isFree : (prop) => PLACEMENT.test(prop))) return false;
  const onKit = (part) => /\.j3-|\[data-j3-cmp/.test(bare(part)) || hasRootClass(part, roots);
  if (onKit(target) || (parts.length > 1 && target.startsWith("*"))) return true;
  // A stylesheet without scope also reaches the plain elements inside a component.
  return !scoped && /^[a-z]/.test(target) && parts.slice(0, -1).some(onKit);
};
const reachesKit = (selector, props, roots = new Map()) => {
  const deep = selector.match(/(?::deep|:global|::v-deep)\(/);
  let path = selector;
  if (deep) {
    let depth = 0, end = deep.index + deep[0].length;
    for (depth = 1; depth && end < selector.length; end++) depth += selector[end] === "(" ? 1 : selector[end] === ")" ? -1 : 0;
    path = selector.slice(deep.index + deep[0].length, end - 1) + selector.slice(end);
  } else if (!/\.j3-|\[data-j3-cmp/.test(selector.replace(/:where\(:not\(\[data-j3-cmp\]\)\)/g, "").replace(GUARD, ""))) return false;
  const parts = compounds(path);
  const target = parts.at(-1);
  const root = /\[data-j3-cmp/.test(bare(target)) || hasRootClass(target, roots);
  if (GUARD.test(target) || (PAGE_OWN.test(target) && !root)) return false;
  // A bare element such as span or label is a part of a component; a component as a whole is named by an attribute or class.
  const whole = (parts.length === 1 && !/^[a-z]/.test(target)) || PAGE_OWN.test(parts.at(-2) ?? "");
  return !(whole && props.every(isWhole(target, roots) ? isFree : (prop) => PLACEMENT.test(prop)));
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
    `${PAGES}/install.vue: .docs-install :deep(:is(#configuration, #licences) > ul) { padding-inline-start: 18px }`,
    `${PAGES}/install.vue: .docs-install :deep(:is(#configuration, #licences) > ul > li + li) { margin-top: var(--v5-size-space-10) }`,
  ],
  "The page's own table, drawn by the site's table component": [
    `${PAGES}/scrollbar.vue: .docs-state-table.docs-table-fit :deep(td) { font-size: var(--v5-type-font-ui) }`,
    `${PAGES}/scrollbar.vue: .docs-state-table.docs-table-fit :deep(td:first-child) { padding-block: 0 }`,
    `${PAGES}/scrollbar.vue: .docs-state-table.docs-table-fit :deep(td) { padding-block: 15px }`,
  ],
  "A382: the chat screens' filter chips and the room beside the messages": [
    `${CHAT}: .docs-chat-filter { flex: none; gap: 0; height: 24px; padding: 0 var(--v5-size-space-8); border-radius: 12px; font-size: var(--v5-type-font-ui); font-weight: 400 }`,
    `${CHAT}: .docs-chat-filter:not(:hover, :active) { border-color: var(--color-v5-line); background: none; color: var(--color-v5-rose) }`,
    `${CHAT}: .docs-chat-filter[aria-pressed="true"]:not(:hover, :active) { border-color: var(--color-v5-active); background: var(--color-v5-select); color: var(--color-v5-heading) }`,
    `${CHAT}: .docs-chat-messages > * { padding: 0 var(--v5-size-space-12) }`,
  ],
  "A437, A441: the open chat's avatar looks like the ones in the list": [
    `${CHAT}: .docs-chat-avatar { border: 0; background: var(--color-v5-track); color: var(--color-v5-bright); font-size: var(--v5-type-font-panel); line-height: var(--v5-type-leading-reading); letter-spacing: 0.02em; text-transform: uppercase }`,
  ],
  "A475 (html:3259, 3265-3267): the arrow after a link moves on hover": [
    `site/.vitepress/theme/components/ArrowLinks.vue: .docs-arrow { flex: none; width: 1em; height: 1em; transition: transform var(--v5-motion-motion-fast) }`,
    `site/.vitepress/theme/components/ArrowLinks.vue: a:hover > .docs-arrow { transform: translateX(2px) }`,
    `site/.vitepress/theme/components/ArrowLinks.vue: .docs-arrow { transition: none }`,
  ],
  "A475 (html:6737, 6780): the introduction's sidebar is a row on phones": [
    `site/.vitepress/theme/components/IntroductionPage.vue: .docs-dispatch-sections { display: flex; flex-wrap: wrap; gap: var(--v5-size-space-8) }`,
  ],
  "A475 (html:6210): the mark beside the first page's title": [
    `site/.vitepress/theme/docs-chrome.css: .docs-hero-mark { display: block; float: inline-start; margin-top: var(--v5-size-space-6); margin-inline-end: var(--v5-size-space-16) }`,
  ],
  "A475: a figure that shows a focused button on purpose; the figure is inert": [
    `site/.vitepress/theme/docs-chrome.css: .docs-anatomy-focus { outline: var(--v5-size-hair) solid var(--color-v5-focus); outline-offset: 2px }`,
  ],
  "A475 (html:6656): rose icons beside their names": [
    `${PAGES}/icons.vue: .docs-icon-mark { width: 1em; height: 1em; color: var(--color-v5-rose) }`,
  ],
  "A371, A475: on a component page the frame of a sample that is a card itself is not drawn a second time (#695)": [
    `site/.vitepress/theme/docs-chrome.css: .docs-example.docs-example--bare { border: 0 }`,
    `site/.vitepress/theme/docs-chrome.css: .docs-example--bare > div.docs-example-live { padding: 0 }`,
    `site/.vitepress/theme/docs-chrome.css: .docs-example--bare > .docs-example-live + div { padding-inline: 0 }`,
  ],
  "A371, A475 (html:5651, 6434, 6968): text size and room of a component page's own sample, in the kit's example frame (#695)": [
    `site/.vitepress/theme/docs-chrome.css: .docs-example > :is(.docs-example-live, .docs-stage) { font-size: var(--v5-type-font-panel); line-height: 18px }`,
    `site/.vitepress/theme/docs-chrome.css: div.docs-example-live { padding: var(--v5-size-space-8) }`,
    `site/.vitepress/theme/docs-chrome.css: .docs-example-live.docs-tip-room { padding-top: 48px }`,
    `site/.vitepress/theme/docs-chrome.css: .docs-live-grid { display: grid }`,
  ],
  "A475: the gallery's own sample box, not a kit part; it shares the class docs-tip-room with the component pages": [
    `site/.vitepress/theme/docs-chrome.css: .docs-gallery-live.docs-tip-room:not(.docs-gallery-live--scene) { padding-top: 48px }`,
  ],
  "A475 (html:5731-5732): the sample that shows a Vue transition fades its toasts, and not with reduced motion": [
    `${PAGES}/use-in-vue.vue: .docs-fade-enter-active { transition: opacity var(--v5-motion-motion-regular) }`,
    `${PAGES}/use-in-vue.vue: .docs-fade-leave-active { transition: opacity var(--v5-motion-motion-regular) }`,
    `${PAGES}/use-in-vue.vue: .docs-fade-enter-from { opacity: 0 }`,
    `${PAGES}/use-in-vue.vue: .docs-fade-leave-to { opacity: 0 }`,
    `${PAGES}/use-in-vue.vue: .docs-fade-enter-active { transition: none }`,
    `${PAGES}/use-in-vue.vue: .docs-fade-leave-active { transition: none }`,
  ],
  "A475 (html:6732-6733): the black and the selected card on Principles": [
    `${PAGES}/principles.vue: .docs-card { border-color: var(--color-v5-line); background: var(--color-v5-canvas) }`,
    `${PAGES}/principles.vue: .docs-card--flat { background: var(--color-v5-selected) }`,
  ],
  "A475 (html:5485, 5506, 5508-5509, 5720, 5858): the page's own scroll samples, A371": [
    `${PAGES}/scrollbar.vue: .docs-log-row > .docs-log-icon { color: var(--color-v5-green) }`,
    `${PAGES}/scrollbar.vue: .docs-log { height: 208px; border: 1px solid var(--color-v5-line) }`,
    `${PAGES}/scrollbar.vue: .docs-log.is-horizontal { height: 124px }`,
    `${PAGES}/scrollbar.vue: .docs-log-position > .docs-log-icon { color: var(--color-v5-accent) }`,
    `${PAGES}/scrollbar.vue: .docs-strip { height: 48px }`,
    `${PAGES}/scrollbar.vue: .docs-compact { height: 108px; border: 1px solid var(--color-v5-line) }`,
    `${PAGES}/tokens.vue: .docs-tokens { height: 370px }`,
  ],
  "A475 (html:6563-6565, 6584): the page's own sample rows, A371": [
    `${PAGES}/focus-and-selection.vue: .docs-frame { padding: var(--v5-size-space-12); border: 1px solid var(--color-v5-primary) }`,
    `${PAGES}/focus-and-selection.vue: .docs-frame { padding: var(--v5-size-space-10) }`,
    `${PAGES}/icons.vue: .docs-frame { padding: var(--v5-size-space-12); border: 1px solid var(--color-v5-primary) }`,
    `${PAGES}/icons.vue: .docs-frame { padding: var(--v5-size-space-10) }`,
    `${PAGES}/type.vue: .docs-focus-sample { display: flex; flex-wrap: wrap; align-items: center; gap: var(--v5-size-space-12) var(--v5-size-space-16) }`,
    `${PAGES}/type.vue: .docs-row-link { font: 400 var(--v5-type-font-ui) / 1.5 var(--v5-type-mono) }`,
    `${PAGES}/type.vue: .docs-focus-sample { align-items: flex-end; padding: var(--v5-size-space-16); background: var(--color-v5-raised) }`,
    `${PAGES}/use-in-vue.vue: .docs-reading-line { line-height: 1.6 }`,
  ],
  "A521 (html:7028): the crown layout's map is 1500 x 720 px on touch": [
    `site/.vitepress/theme/components/GraphCrown.vue: .map-graph :deep(.j3-graph) { min-height: 720px }`,
  ],
};

test("no page style changes a kit part, except the listed ones", async () => {
  const found = [];
  const roots = new Map();
  for (const file of source.filter((name) => /^site\/.*\.vue$/.test(name))) roots.set(file, kitClasses(await readText(file)));
  const allRoots = new Map();
  for (const names of roots.values()) for (const [name, whole] of names) allRoots.set(name, whole && allRoots.get(name) !== false);
  for (const [file, css, scoped] of chrome) for (const rule of rulesOf(css)) {
    const decls = rule.nodes.filter((node) => node.type === "decl");
    for (const selector of rule.selectors) {
      const props = propsOf(decls);
      if (reachesKit(selector.trim(), props, allRoots) || (file.startsWith("site/") && reachesRoot(selector.trim(), props, { roots: scoped ? roots.get(file) : allRoots, scoped }))) found.push(`${file}: ${selector.trim()} { ${decls.map((decl) => `${decl.prop}: ${decl.value}`).join("; ")} }`);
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

  const inTemplate = (html) => kitClasses(`<template>${html}</template>`);
  const quoted = inTemplate("<J3Card :class=\"`docs-tick ${on ? 'docs-warm' : ''}`\" /><J3Card :class=\"{ plain: on }\" />");
  for (const name of ["docs-tick", "docs-warm", "plain"]) assert.equal(quoted.get(name), true, name);
  const moving = inTemplate('<TransitionGroup tag="div" name="docs-fade" class="docs-feed" @after-leave="() => done()"><!-- x --><p /><J3Toast /></TransitionGroup><Transition name="docs-own"><div><J3Toast /></div></Transition>');
  assert.deepEqual([...moving.keys()], STEPS.map((step) => `docs-fade-${step}`));
  const roots = inTemplate('<J3Chip v-if="a > b" class="docs-chip x" /><J3Card :class="[\'docs-card\', { \'docs-flat\': flat }]"><p class="docs-own" /></J3Card><J3ExampleFrame><!-- x --><div v-if="a" :class="[\'docs-stage-box\']"><p class="docs-own" /></div></J3ExampleFrame>');
  for (const name of ["docs-chip", "x", "docs-card", "docs-flat"]) assert.equal(roots.get(name), true, name);
  assert.equal(roots.get("docs-stage-box"), false);
  assert.equal(roots.has("docs-own"), false);
  for (const [selector, prop, scoped] of [
    [".docs-chip", "color", true], [".x > .docs-chip:not(:hover)", "background", true], [".docs-flat[aria-pressed]", "border", true],
    [".docs-chip", "--j3-no-such-setting", true], [".docs-chip", "--_j3-chip-gap", true], [".docs-chip", propsOf([{ prop: "position", value: "static" }])[0], true],
    [".docs-own > *", "padding", true], [".docs-own.j3-button", "color", true], [".docs-card strong", "color", false], [".docs-card > div.docs-own", "padding", false], [".docs-card > span", "position", false],
    [".docs-stage-box", "padding", true], [".docs-example > .docs-stage-box", "display", false], [".docs-stage-box", "position", true],
  ]) assert.equal(reachesRoot(selector, [prop], { roots, scoped }), true, selector);
  for (const [selector, prop, scoped] of [
    [".docs-chip", "margin-top", true], [".docs-chip", "position", true], [".docs-chip", "inset", true], [".docs-chip", "vertical-align", true],
    [".docs-chip", "--j3-sidebar-nav-icon-gap", true], [".docs-own", "color", true], [".docs-chip > span", "color", true], [".docs-own:has(.docs-chip)", "gap", true],
    [".docs-card > .docs-own", "color", false], [".docs-stage-box", "margin-top", true], [".docs-own > strong", "color", false],
  ]) assert.equal(reachesRoot(selector, [prop], { roots, scoped }), false, selector);
  assert.equal(reachesKit(".docs-own :deep(.docs-chip)", ["color"], roots), true);
  assert.equal(reachesKit(".docs-own :deep(.docs-chip)", ["top"], roots), false);
  assert.equal(reachesKit(".docs-own :deep(.j3-button-label)", ["top"], roots), true);
});
