// J3FxConverter against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 43 draws Ready, Stale quote, Loading, and Error in the page's States card (#states).
// Each specimen fills its .state-render grid cell, so kit.width: "container" matches the v1.38 holder width.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-fx-converter`;
const kit = "#parity-fx-converter";

export default {
  id: "j3fxconverter",
  route: "/components/j3fxconverter/",
  v138: { hash: "j3fxconverter" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3FxConverter",
    props: { id: "parity-fx-converter" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    ready: {
      inventory: "Ready",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        amount: 10000,
        from: "USD",
        to: "CNY",
        asOf: "14:02",
        source: "Desk quote",
      },
    },
    stale: {
      inventory: "Stale quote",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        amount: 10000,
        from: "USD",
        to: "CNY",
        asOf: "13:20",
        source: "Desk quote",
        stale: true,
      },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { loading: true },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { error: "Desk quote timed out." },
    },
  },
  allow: [],
};
