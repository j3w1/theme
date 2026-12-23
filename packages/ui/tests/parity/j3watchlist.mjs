// J3Watchlist against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 45 draws Watchlist tab, Stale feed, Loading, and Error in the page's States card (#states).
// All four specimens sit in one-column .state-render cells, so kit.width: "container" gives the kit holder
// each cell's measured width across viewports and text scales.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-watchlist`;
const kit = "#parity-watchlist";

const summary = [
  { label: "USD / CNY", value: "7.2485", changePct: 0.42 },
  { label: "USD / PEN", value: "3.7420", changePct: -0.18 },
  { label: "EUR / USD", value: "1.0842", changePct: 0.15 },
];

const items = [
  {
    code: "USD",
    name: "US Dollar Reserve",
    subtitle: "Alderstone Operating · USD",
    amount: 84240.5,
    currency: "USD",
    changePct: 1.84,
    sparkline: [81200, 82100, 81950, 83100, 83800, 84240.5],
    watched: true,
  },
  {
    code: "CNY",
    name: "Renminbi Settlement",
    subtitle: "Supplier Clearing · CNY",
    amount: 305840,
    currency: "CNY",
    changePct: 0.62,
    sparkline: [301000, 302400, 303100, 302900, 304600, 305840],
    watched: true,
  },
  {
    code: "PEN",
    name: "Sol Working Account",
    subtitle: "Retail Treasury · PEN",
    amount: 41280,
    currency: "PEN",
    changePct: -0.45,
    sparkline: [41900, 41820, 41650, 41700, 41420, 41280],
    watched: true,
  },
  {
    code: "EUR",
    name: "Euro Escrows",
    subtitle: "Freight Buffer · EUR",
    amount: 14600,
    currency: "EUR",
    changePct: -0.92,
    sparkline: [14920, 14850, 14790, 14720, 14680, 14600],
    watched: false,
  },
  {
    code: "GBP",
    name: "Sterling Hold",
    subtitle: "Sample Accounts · GBP",
    amount: 8940,
    currency: "GBP",
    changePct: 0.28,
    sparkline: [8890, 8900, 8915, 8910, 8925, 8940],
    watched: false,
  },
];

export default {
  id: "j3watchlist",
  route: "/components/j3watchlist/",
  v138: { hash: "j3watchlist" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Watchlist",
    props: { id: "parity-watchlist" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    watchlist: {
      inventory: "Watchlist tab",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        summary,
        items,
        asOf: "14:02",
        source: "Delayed 10 min",
      },
    },
    stale: {
      inventory: "Stale feed",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        summary,
        items,
        asOf: "13:05",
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
      props: { error: "Market quotes failed to load." },
    },
  },
  allow: [],
};
