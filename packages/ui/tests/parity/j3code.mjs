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
      id: "a71-code-tabs-shiki-import-alias",
      kind: "named",
      ruling: "Analyst A71 / A50.2 / decision 293: Shiki TypeScript grammar scopes imported PascalCase alias J3Status as variable.other.readwrite.alias (plain #d8bbbe) instead of v1.38 regex PascalCase heuristic (violet #d9a6ff)",
      cause: "Inside tabs <pre>, Shiki's TypeScript grammar emits variable.other.readwrite.alias for J3Status in `import { J3Status }` (plain #d8bbbe) where v1.38's regex painted any PascalCase identifier violet; quotes, const bindings, parameters, primitive types, functions and JSON/folded tokens match v1.38 (0 px) after A71 theme fixes.",
      removalTrigger: "permanent",
      scope: { states: ["tabs"] },
      count: 100,
    },
    {
      id: "a71-code-touch-scrollbar-rest-s2",
      kind: "named",
      ruling: "Analyst A71 (2)+(3) / decision 134: J3ScrollArea hides its coarse-pointer horizontal scroll indicator at rest instead of v1.38's red rest thumb",
      cause: "On w412-touch scale 2 where rest and tabs <pre> overflow horizontally, v1.38 painted a 4 px red thumb at rest below <pre> whereas J3ScrollArea hides its touch indicator until scrolled (decision 134); scrollbar-strip pixels only.",
      removalTrigger: "permanent",
      scope: { states: ["rest", "tabs"], widths: [412], scales: [2], touch: [true] },
      count: 8,
    },
    {
      id: "a71-code-touch-scrollbar-folded",
      kind: "named",
      ruling: "Analyst A71 (2)+(3) / decision 134: J3ScrollArea hides its coarse-pointer horizontal scroll indicator at rest instead of v1.38's red rest thumb",
      cause: "On w412-touch scales 1.15/1.3/2 where folded <pre> overflows horizontally, v1.38 painted a 4 px red thumb at rest below <pre> whereas J3ScrollArea hides its touch indicator until scrolled (decision 134); scrollbar-strip pixels only.",
      removalTrigger: "permanent",
      scope: { states: ["folded"], widths: [412], scales: [1.15, 1.3, 2], touch: [true] },
      count: 12,
    },
    ...["rest", "folded"].flatMap((state) =>
      [1280, 1440].map((width) => ({
        id: `a54-a55-${state}-w${width}-dpr1-5-s2-shift`,
        ruling:
          "Analyst A54 + A55.1: 1-device-pixel vertical compositor shift at DPR 1.5 scale 2 (v1.38 div.viewport shifted by dy 0.53125 CSS px; 0 changed pixels after dy +1 shift)",
        cause:
          "At DPR 1.5 scale 2, v1.38's scroll container shifts by 0.53125 CSS px to align on an even step, rasterising the whole code block 1 device pixel lower than the unshifted kit crop; every value, rect, and shifted overlap pixel matches (0 changed).",
        removalTrigger: "permanent",
        state,
        width,
        dpr: 1.5,
        scale: 2,
        touch: false,
        shift: { dx: 0, dy: 1 },
      })),
    ),
  ],
};
