// J3Toast against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 29 draws Success, Busy (3 px solid red) and Danger in the page's States card (#states).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-notice.toast`;
const kit = "#parity-toast";

export default {
  id: "j3toast",
  route: "/components/j3toast/",
  v138: { hash: "j3toast" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Toast",
    props: { id: "parity-toast" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    success: {
      inventory: "Success",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { state: "ok", title: "Saved" },
    },
    busy: {
      inventory: "Busy (3 px solid red)",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { state: "busy", title: "Checking", progress: 68 },
    },
    danger: {
      inventory: "Danger",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { state: "error", title: "Save failed" },
    },
  },
  allow: [],
};
