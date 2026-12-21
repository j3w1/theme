// J3FxRate against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 42 draws Live · fresh, Stale (> 15 min), Loading, Empty, and Error in the page's States card
// (#states). All five specimens sit in .state-render grid cells, so kit.width: "container" gives the kit holder
// each cell's measured width across viewports and text scales.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-fx-rate`;
const kit = "#parity-fx-rate";

export default {
  id: "j3fxrate",
  route: "/components/j3fxrate/",
  v138: { hash: "j3fxrate" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3FxRate",
    props: { id: "parity-fx-rate" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    live: {
      inventory: "Live · fresh",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        base: "USD",
        quote: "CNY",
        rate: 7.2485,
        bid: 7.2473,
        ask: 7.2497,
        changePct: 0.42,
        asOf: "14:02",
        source: "Interbank mid",
        ageMinutes: 2,
        sparkline: [7.21, 7.22, 7.218, 7.232, 7.241, 7.239, 7.2485],
      },
    },
    stale: {
      inventory: "Stale (> 15 min)",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        base: "EUR",
        quote: "USD",
        rate: 1.0842,
        bid: 1.0835,
        ask: 1.0849,
        changePct: 0.15,
        asOf: "13:20",
        source: "Reference feed",
        ageMinutes: 42,
        stale: true,
        sparkline: [1.081, 1.082, 1.08, 1.083, 1.0835, 1.084, 1.0842],
      },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { loading: true },
    },
    empty: {
      inventory: "Empty",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { empty: true },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(5),
      kit,
      props: { error: "Interbank feed disconnected." },
    },
  },
  allow: [],
};
