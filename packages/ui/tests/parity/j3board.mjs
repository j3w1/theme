// J3Board against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 11 draws At capacity and Read only in the page's States card (#states) via
// state-names.js:156 and visual-samples.js:23-27 (`work.slice(1)` and `{ columns: work.slice(0, 1), disabled: true }`).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-board`;
const kit = "#parity-board";

const queue = {
  label: "Queue",
  limit: 4,
  items: [
    { id: "Q14", label: "Inspect slow queries" },
    { id: "Q17", label: "Document retries" },
  ],
};
const building = {
  label: "Building",
  limit: 2,
  items: [
    { id: "Q08", label: "Batch imports" },
    { id: "Q09", label: "Align date filters" },
  ],
};
const review = {
  label: "Review",
  limit: 2,
  items: [
    { id: "Q07", label: "Test offline export" },
  ],
};

const A50_ROOT_LINE_HEIGHT =
  "Analyst A50 (A15 + A25 / A53): v1.38 .j3-board inherits docs-page article unitless line-height 1.6 (18.4px at s1) while kit inherits J3Provider's A25 body line-height (18px at s1); root holds no direct text and hint measures 16 px on both sides (0 changed pixels)";
const A71_TOUCH_SCROLLBAR =
  "Analyst A71 (2)+(3) / decision 134: J3ScrollArea hides its coarse-pointer horizontal scroll indicator at rest instead of v1.38's red rest thumb";

export default {
  id: "j3board",
  route: "/components/j3board/",
  v138: { hash: "j3board" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Board",
    props: { id: "parity-board" },
    width: "container",
  },
  parts: {
    root: ":scope",
    hint: ':scope > [role="status"]',
  },
  states: {
    "at-capacity": {
      inventory: "At capacity",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { columns: [building, review] },
    },
    "read-only": {
      inventory: "Read only",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { columns: [queue], disabled: true },
    },
  },
  allow: [
    ...["at-capacity", "read-only"].flatMap((state) =>
      [
        [0.8, "s0-8", "14.72px", "14.4px"],
        [1, "s1", "18.4px", "18px"],
        [1.15, "s1-15", "21.16px", "20.7px"],
        [1.3, "s1-3", "23.92px", "23.4px"],
        [2, "s2", "36.8px", "36px"],
      ].map(([scale, slug, v138, kitValue]) => ({
        id: `a50-${state}-root-line-height-${slug}`,
        ruling: A50_ROOT_LINE_HEIGHT,
        cause:
          "Board root inherits J3Provider A25 body line-height instead of v1.38's docs article unitless 1.6 line-height; root holds no direct text and hint measures 16 px on both sides (0 changed pixels).",
        removalTrigger: "permanent",
        state,
        scale,
        part: "root",
        property: "line-height",
        v138,
        kit: kitValue,
      })),
    ),
    {
      id: "a71-board-touch-scrollbar-rest",
      kind: "named",
      ruling: A71_TOUCH_SCROLLBAR,
      cause:
        "On at-capacity w412-touch captures where the horizontal column rail overflows, v1.38 paints a 4 px red resting horizontal scrollbar strip (836 px at DPR 1, maxDelta 200) whereas J3ScrollArea hides its touch scroll indicator at rest (decision 134).",
      removalTrigger: "permanent",
      scope: { states: ["at-capacity"], widths: [412], touch: [true] },
      count: 20,
    },
  ],
};
