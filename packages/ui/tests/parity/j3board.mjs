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
  allow: [],
};
