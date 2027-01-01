import { fromMarkdown } from "mdast-util-from-markdown";
import ui from "../../packages/ui/package.json" with { type: "json" };

const checkAvailable = true;
export const UI_VERSION = ui.version;
export const VUE_VERSION = String(ui.devDependencies?.vue ?? "3.5.0").replace(/^[~^]/, "");

export const buildShortStartLinks = (version = UI_VERSION) => {
  const tag = `v${version}`;
  const blob = `https://github.com/j3w1/theme/blob/${tag}`;
  return [
    "https://github.com/j3w1/theme/releases",
    `${blob}/agents/consume.md`,
    `${blob}/spec/rules/principles.md`,
    `${blob}/spec/rules/patterns.md`,
    `${blob}/spec/rules/messaging.md`,
    `${blob}/exports/llms.txt`,
    `${blob}/AGENTS.md`,
    `${blob}/spec/rules/README.md`,
  ];
};

export const buildShortStart = (version = UI_VERSION) => {
  const tag = `v${version}`;
  const blob = `https://github.com/j3w1/theme/blob/${tag}`;
  return [
    `**I use the theme** · [Choose a release](https://github.com/j3w1/theme/releases) · [Consumer guide for ${version}](${blob}/agents/consume.md)`,
    "New app or fresh redesign? Choose the current stable release first. Old locks describe the existing app. Small change? Keep its compatible pin. Read the guide at the chosen commit.",
    "Start with the person's task. Black page and navigation, soft warm-grey text with bold rose item titles, compact controls. Reserve tint for its named role.",
    "Menu and navigation links use `J3Link` with `variant=\"navigation\"` (no underline; `aria-current=\"page\"` for the current page).",
    `[Principles](${blob}/spec/rules/principles.md) · [Page patterns](${blob}/spec/rules/patterns.md) · [Chat](${blob}/spec/rules/messaging.md) · [Components](${blob}/exports/llms.txt)`,
    "Choose the screen pattern, then read the chosen briefs and contracts. Use the shipped kit. The guide covers Vue, one HTML file and host limits.",
    "Before showing it, report the pin, check scope, pictures, keyboard path, recovery and deviations.",
    `**I change the theme** · [Contributor instructions](${blob}/AGENTS.md) · [Approved rules](${blob}/spec/rules/README.md)`,
  ].join("\n");
};

export const SHORT_START = buildShortStart(UI_VERSION);

export const buildNoBuildSnippet = (uiVersion = UI_VERSION, vueVersion = VUE_VERSION) => {
  const dist = `https://unpkg.com/@j3w1/ui@${uiVersion}/dist`;
  return [
    `<link rel="stylesheet" href="${dist}/styles.css">`,
    '<script type="importmap">',
    `{ "imports": { "vue": "https://unpkg.com/vue@${vueVersion}/dist/vue.esm-browser.prod.js" } }`,
    "</script>",
    '<div id="app"></div>',
    '<script type="module">',
    "import { createApp, ref, h } from 'vue'",
    `import J3w1UI, { J3Button } from '${dist}/index.js'`,
    "",
    "createApp({",
    "  setup() {",
    "    const saved = ref(false)",
    "    return () => h(J3Button, { variant: 'primary', onClick: () => saved.value = true },",
    "      () => saved.value ? 'Saved' : 'Save changes')",
    "  }",
    "}).use(J3w1UI).mount('#app')",
    "</script>",
  ].join("\n");
};

export const NO_BUILD_SNIPPET = buildNoBuildSnippet(UI_VERSION, VUE_VERSION);

const NO_BUILD_BLOCK = ["```html", NO_BUILD_SNIPPET, "```"].join("\n");

export const buildLockExample = (version = UI_VERSION) => [
  "```json",
  JSON.stringify({
    schemaVersion: 1,
    theme: "j3w1-theme",
    version,
    ref: `v${version}`,
    revision: "0123456789abcdef0123456789abcdef01234567",
    profile: "default",
    integration: { id: "my-app-css-vars", version: "1", kind: "css-vars" },
    resolvedAt: "2026-10-01T12:00:00Z",
    exports: {
      "exports/theme.compact.md": "sha256-…",
      "exports/tokens.resolved.json": "sha256-…",
      "exports/ui/contracts/j3textfield.json": "sha256-…",
    },
    components: ["j3textfield"],
    deviations: [
      {
        component: "j3textfield",
        target: "read-only",
        kind: "unsupported",
        specValue: "color.v5.muted value text",
        applied: null,
        reason: "The host renders read-only as disabled; no separate style hook.",
      },
    ],
  }, null, 2),
  "```",
].join("\n");

const LOCK_EXAMPLE_BLOCK = buildLockExample(UI_VERSION);

export const UI_REUSE = [
  "Reuse shipped components, layouts, sidebars and tokens as they are.",
  "Extend only through props, slots, tokens and scoped styles.",
  "Do not restyle a core component. Fonts live in `fonts/`.",
].join(" ");
export const UI_CHECK = `Run \`j3w1-ui check\` before finishing consumer work${checkAvailable ? "" : " (available from 5.0.0)"}.`;
export const UI_RULES = [UI_REUSE, UI_CHECK].join(" ");

export const UI_GUIDANCE = [
  `## ${ui.name} ${ui.version} reuse rules`, "", SHORT_START, "", UI_RULES, "",
  `Read the shipped component briefs in \`exports/ui/briefs/\` ([pinned release](https://github.com/j3w1/theme/tree/v${ui.version}/exports/ui/briefs)) and their matching JSON contracts in \`exports/ui/contracts/\` ([pinned release](https://github.com/j3w1/theme/tree/v${ui.version}/exports/ui/contracts)).`,
].join("\n");
const guidance = UI_GUIDANCE;

// Only root HTML comments can mark a block. Use offsets in the original
// source so parsing never rewrites handwritten Markdown or its line endings.
export const applyUiRules = (source, policy) => {
  const bom = source.startsWith("\uFEFF") ? 1 : 0;
  const comments = fromMarkdown(source.slice(bom)).children.filter((node) =>
    node.type === "html" && node.position.start.column === 1);
  const marker = (name, edge) => {
    const text = `<!-- ${name}:${edge} -->`;
    const matches = comments.filter((node) => node.value === text);
    if (matches.length !== 1) throw new Error(`Expected one standalone marker: ${text}`);
    return matches[0].position;
  };
  const blocks = [["ui-rules", guidance]];
  if (policy !== undefined) {
    blocks.push(["eligibility", policy]);
    if (comments.some((node) => node.value === "<!-- no-build:start -->")) blocks.push(["no-build", NO_BUILD_BLOCK]);
    if (comments.some((node) => node.value === "<!-- lock-example:start -->")) blocks.push(["lock-example", LOCK_EXAMPLE_BLOCK]);
  }
  const ranges = blocks.map(([name, body]) => ({
    start: bom + marker(name, "start").end.offset,
    end: bom + marker(name, "end").start.offset,
    body,
  })).sort((a, b) => b.start - a.start);
  let limit = source.length;
  for (const { start, end, body } of ranges) {
    if (start >= end || end >= limit) throw new Error("Reversed or overlapping guide markers");
    const newline = source.slice(start).match(/^(\r\n|\n|\r)/)?.[0];
    if (!newline) throw new Error("Expected newline after guide marker");
    source = source.slice(0, start) + newline + body.replaceAll("\n", newline) + newline + source.slice(end);
    limit = start;
  }
  return source;
};
