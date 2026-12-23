// J3PriceChart against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 47 draws Live · green/red split, Stale, Loading, Empty, and Error in the page's States
// card (#states). All five specimens sit in one-column .state-render cells, so kit.width: "container" gives
// the kit holder each cell's measured width across viewports and text scales.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-price-chart`;
const kit = "#parity-price-chart";

const points = [
  { label: "Nov 15", value: 118200 },
  { label: "Nov 19", value: 119450 },
  { label: "Nov 23", value: 117100 },
  { label: "Nov 27", value: 116400 },
  { label: "Dec 01", value: 118900 },
  { label: "Dec 04", value: 121300 },
  { label: "Dec 07", value: 120600 },
  { label: "Dec 10", value: 123100 },
  { label: "Dec 12", value: 124250 },
  { label: "Dec 14", value: 126480 },
];

export default {
  id: "j3pricechart",
  route: "/components/j3pricechart/",
  v138: { hash: "j3pricechart" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3PriceChart",
    props: { id: "parity-price-chart" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    live: {
      inventory: "Live · green/red split",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        title: "Treasury net value",
        currency: "USD",
        points,
        baseline: 119000,
        asOf: "14:02",
        source: "Desk mark",
      },
    },
    stale: {
      inventory: "Stale",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        title: "Treasury net value",
        currency: "USD",
        points,
        asOf: "13:15",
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
      props: {
        title: "Treasury net value",
        points: [],
      },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(5),
      kit,
      props: { error: "Series feed unavailable." },
    },
  },
  allow: [],
};
