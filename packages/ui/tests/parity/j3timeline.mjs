// J3Timeline against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 10 draws Done node, Current node and Pending node in the page's States card (#states) via
// state-demo.js:80: `{ progress: true, items: [items[i]], current: "Verifying" }`.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-timeline`;
const kit = "#parity-timeline";

export default {
  id: "j3timeline",
  route: "/components/j3timeline/",
  v138: { hash: "j3timeline" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Timeline",
    props: { id: "parity-timeline", progress: true, current: "Verifying" },
    width: "container",
  },
  parts: {
    root: ":scope",
    item: ":scope > li",
  },
  states: {
    done: {
      inventory: "Done node",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { items: [{ id: "Published", label: "Published", node: "done" }] },
    },
    current: {
      inventory: "Current node",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { items: [{ id: "Verifying", label: "Verifying" }] },
    },
    pending: {
      inventory: "Pending node",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { items: [{ id: "Notify", label: "Notify", node: "pending" }] },
    },
  },
  allow: [],
};
