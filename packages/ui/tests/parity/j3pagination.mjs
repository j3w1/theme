// J3Pagination against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 15 draws, in the page's States card (state-demo.js:59):
// 1. At first page (Prev 38%): pages=5, modelValue=1
// 2. At last page (Next 38%): pages=5, modelValue=5
// On touch (412 px coarse pointer), v1.38 renders a single Load more button on both cards (disabled on card 2).
const unit = (n) => `#states .state-unit:nth-child(${n}) > .state-render > nav.j3-pagination`;
const kit = "#parity-pagination";

export default {
  id: "j3pagination",
  route: "/components/j3pagination/",
  v138: { hash: "j3pagination" },
  kit: {
    fixture: "/tests/browser/parity-pagination-toolbar.ts",
    component: "J3Pagination",
    props: { pages: 5, modelValue: 1 },
  },
  parts: {
    root: ":scope",
  },
  states: {
    "at-first": { inventory: "At first page (Prev 38%)", drive: "rest", v138: unit(1), kit, props: { pages: 5, modelValue: 1 } },
    "at-last": { inventory: "At last page (Next 38%)", drive: "rest", v138: unit(2), kit, props: { pages: 5, modelValue: 5 } },
  },
  allow: [],
};
