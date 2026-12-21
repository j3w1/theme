// J3AssetRow against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 44 draws Positive · interactive, Negative · selected, Initials fallback, and Loading
// in the page's States card (#states). All four specimens sit in .state-render grid cells, so
// kit.width: "container" gives the kit holder each cell's measured width across viewports and text scales.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-asset-row`;
const kit = "#parity-asset-row";

export default {
  id: "j3assetrow",
  route: "/components/j3assetrow/",
  v138: { hash: "j3assetrow" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3AssetRow",
    props: { id: "parity-asset-row" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    positive: {
      inventory: "Positive · interactive",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        code: "USD",
        name: "US Dollar Reserve",
        subtitle: "Alderstone Operating · USD",
        amount: 84240.5,
        currency: "USD",
        changePct: 1.84,
        sparkline: [81200, 82100, 81950, 83100, 83800, 84240.5],
      },
    },
    "negative-selected": {
      inventory: "Negative · selected",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        code: "PEN",
        name: "Sol Working Account",
        subtitle: "Retail Treasury · PEN",
        amount: 41280,
        currency: "PEN",
        changePct: -0.45,
        sparkline: [41900, 41820, 41650, 41700, 41420, 41280],
        selected: true,
      },
    },
    "initials-fallback": {
      inventory: "Initials fallback",
      drive: "rest",
      v138: unit(3),
      kit,
      props: {
        code: "TR",
        name: "Treasury Sweep",
        subtitle: "Alderstone Ops",
        initials: "TS",
        amount: 18400,
        currency: "USD",
        changePct: 0.45,
      },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { loading: true },
    },
  },
  allow: [],
};
