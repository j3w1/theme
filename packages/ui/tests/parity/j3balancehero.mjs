// J3BalanceHero against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 39 draws Live · with change & sparkline, Stale, Loading, Empty and Error in the page's States
// card (#states). With P5 (#221) kit.width: "container", the kit holder takes each .state-render cell's measured
// width across viewports and text scales.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-balance-hero`;
const kit = "#parity-balance-hero";

export default {
  id: "j3balancehero",
  route: "/components/j3balancehero/",
  v138: { hash: "j3balancehero" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3BalanceHero",
    props: { id: "parity-balance-hero" },
    width: "container",
  },
  parts: {
    root: ":scope",
    // A221: the header title, whose v1.38 docs padding (A23.1) moves or lengthens the header.
    title: ":scope > header h2",
  },
  states: {
    live: {
      inventory: "Live · with change & sparkline",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        label: "Treasury balance",
        amount: 126480.5,
        currency: "USD",
        approxAmount: 916793.9,
        approxCurrency: "CNY",
        change: { pct: 2.4, amount: 2960 },
        sparkline: [118200, 119450, 121300, 126480.5],
        asOf: "14:02",
      },
    },
    stale: {
      inventory: "Stale",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        label: "Treasury balance",
        amount: 126480.5,
        currency: "USD",
        asOf: "13:10",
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
      props: { error: "Could not refresh balances." },
    },
  },
  allow: [],
};
