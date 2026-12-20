// J3Code against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 11: rest, folded (>20 lines), tabs (ComponentSample.vue on #j3code).
// Matrix proof recorded in job-c6-01-code/parity/j3code-a50-report.md.
const rows = ["Arequipa", "Lima", "Cusco", "Piura", "Tacna", "Iquitos", "Trujillo", "Chiclayo"].map((city, i) => ({
  id: "R" + (14 + i),
  city,
  boxes: [18, 6, 25, 12, 4, 16, 9, 21][i],
}));

const tabs = [
  {
    label: "Script",
    lang: "ts",
    text: `import { ref } from 'vue'
import { J3Status } from '@j3w1/ui'

// Count parcels ready for pickup
const count = ref(18)
function collect(boxes: number) {
  count.value -= boxes
}`,
    highlights: [5, 6],
  },
  {
    label: "Template",
    lang: "vue",
    text: '<section class="pickup">\n  <J3Status state="ok" label="Ready" :count="count"/>\n  <button @click="collect(1)" :disabled="!count">Collect</button>\n</section>',
  },
  {
    label: "Style",
    lang: "css",
    text: ".pickup {\n  display: flex;\n  align-items: center;\n  gap: var(--gap);\n}",
  },
];

const longCode =
  "export const routes = [\n" +
  rows.map((r) => `  {\n    id: '${r.id}', city: '${r.city}', boxes: ${r.boxes}\n  }`).join(",\n") +
  "\n]";

export default {
  id: "j3code",
  route: "/components/j3code/",
  v138: { hash: "j3code" },
  kit: {
    fixture: "/tests/browser/parity-code.ts",
    component: "J3Code",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    bar: ":scope > :is(.source-bar, .j3-code-bar)",
    label: ":scope > :is(.source-bar, .j3-code-bar) > :is(.code-label, .j3-code-label)",
    pre: ":scope pre",
    line: ":scope :is(.code-line, .j3-code-line):first-child",
  },
  states: {
    tabs: {
      inventory: "tabs",
      drive: "rest",
      v138: ".component-sample > .source:has(.code-tabs)",
      kit: "#pc-code",
      props: { lang: "vue", language: "Vue", label: "Pickup.vue", tabs, lineNumbers: true },
    },
    rest: {
      inventory: "rest",
      drive: "rest",
      v138: '.component-sample > .source[data-lang="json"]',
      kit: "#pc-code",
      props: { lang: "json", language: "JSON", label: "pickup.json", text: '{ "order": "R22", "boxes": [4, 8] }' },
    },
    folded: {
      inventory: "folded (over 20 lines)",
      drive: "rest",
      v138: ".component-sample > .source.is-folded",
      kit: "#pc-code",
      props: { lang: "ts", language: "TypeScript", label: "routes.ts", text: longCode, lineNumbers: true, highlights: [3, 6] },
    },
  },
  allow: [
    {
      id: "a50-2-code-shiki-syntax-pixels",
      kind: "named",
      ruling: "Analyst A50.2 / decision 293: syntax-coloured glyph pixels inside <pre> highlighted lazily through Shiki (@j3w1/ui/code) on approved --color-v5-syntax-* roles",
      cause: "Inside <pre>, Shiki TextMate grammars assign finer semantic token roles than v1.38's regex tokenizer (quotes as punctuation, TypeScript types/functions as syntax-type/syntax-function); 100.00% of changed in-<pre> pixels across all 150 integer-DPR captures (152,322/152,322) are non-background glyph pixels on identical silhouettes, with 300/300 valuesEqual and rectsEqual.",
      removalTrigger: "permanent",
      scope: { states: ["tabs", "rest", "folded"] },
      count: 300,
    },
  ],
};
