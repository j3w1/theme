// J3Timeline against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 10 draws Done node, Current node and Pending node in the page's States card (#states) via
// state-demo.js:80: `{ progress: true, items: [items[i]], current: "Verifying" }`.
// Two lists hold finished, current and open steps together, because a finished step looks different before the current
// one (A364, #810): the live example (Usage.vue:512) and the stepper in the component examples (Examples.vue:292).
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
    "progress-list": {
      inventory: "Live example: finished, current and open steps",
      drive: "rest",
      v138: "#example .usage-spec[data-example=J3Timeline] > .j3-stack > .j3-timeline.j3-progress-nodes",
      kit,
      parts: { currentItem: ":scope > li:nth-child(2)", openItem: ":scope > li:nth-child(3)" },
      // v1.38's docs page sets row-gap 0 on every list in its page sections (html:6533); the component's own gap is 8 px,
      // as on the gallery page. The kit holder has no such page rule, so the state applies it.
      props: {
        style: "row-gap: 0",
        current: "review",
        items: [
          { id: "tokens", label: "Tokens generated", meta: "j3w1 · Mon 11:10", state: "ok", stateLabel: "done" },
          { id: "review", label: "Components in review", meta: "Ana · Tue 14:20", state: "review", stateLabel: "in review" },
          { id: "release", label: "Release 5.0.0", meta: "Scheduled · Fri 16:00", state: "queued", stateLabel: "open" },
        ],
      },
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
