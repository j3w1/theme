// J3Alert against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 27 draws Info, Success, Warning and Danger in the page's States card (#states).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-notice.alert`;
const kit = "#parity-alert";

export default {
  id: "j3alert",
  route: "/components/j3alert/",
  v138: { hash: "j3alert" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Alert",
    props: { id: "parity-alert" },
    width: "container",
  },
  parts: {
    root: ":scope",
    title: "strong",
  },
  states: {
    info: {
      inventory: "Info",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { state: "info", title: "Info notice" },
    },
    success: {
      inventory: "Success",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { state: "ok", title: "Saved" },
    },
    warning: {
      inventory: "Warning",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { state: "warning", title: "Check budget" },
    },
    danger: {
      inventory: "Danger (warning triangle)",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { state: "error", title: "Build failed" },
    },
  },
  allow: [],
};
