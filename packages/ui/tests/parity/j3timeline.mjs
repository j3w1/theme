// J3Timeline against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 10 draws Done node, Current node and Pending node in the page's States card (#states) via
// state-demo.js:80: `{ progress: true, items: [items[i]], current: "Verifying" }`.
// The stepper in the component examples (Examples.vue:292) holds finished, current and open steps together, because a
// finished step looks different before the current one (A364, #810). The live example's progress list is not a state:
// the docs page sets row-gap 0 on every list in its page sections (html:6533), which is page layout and not the
// component's 8 px gap. timeline.spec.mjs checks its ring, and the gallery-timeline page compare draws the same list.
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
    item: ":scope > li:first-child",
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
    "stepper-list": {
      inventory: "Stepper: finished, current and open steps",
      drive: "rest",
      v138: "#examples .case-example > .j3-stack > .j3-timeline.j3-steps",
      kit,
      parts: { currentItem: ":scope > li:nth-child(3)", openItem: ":scope > li:nth-child(4)" },
      props: {
        progress: false,
        stepper: true,
        current: "Review",
        items: ["Plan", "Build", "Review", "Ship"].map((id) => ({ id, label: id })),
      },
    },
  },
  allow: [],
};
