// J3Code against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 11: rest, folded (>20 lines), tabs (ComponentSample.vue on #j3code).
// Named A50 allowance (zero pixel pins): inside <pre>, v5 highlights lazily through Shiki (@j3w1/ui/code)
// on approved --color-v5-syntax-* roles (plus approved general-purpose sky/green/danger/gold roles for
// Shiki link and diff scopes; decision 293). Outside <pre>, 300/300 matrix captures match with
// valuesEqual=true and rectsEqual=true: 291/300 have 0 changed chrome pixels (150/150 integer-DPR +
// 141/150 fractional-DPR), 4/300 desktop dpr 1.5 scale 2 captures have 0 changed chrome pixels under
// A54 1-device-pixel vertical shift (dy=+1), and 5/300 w412 fractional-DPR captures are within A48
// limits (<= 646 px, <= 0.64%).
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
  allow: [],
};
