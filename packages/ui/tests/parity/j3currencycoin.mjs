// J3CurrencyCoin against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 38 draws Single · USD (24 px), Pair · USD / CNY (24 px) and Code fallback · XTS / XXX (32 px) in
// the page's States card (#states). With P5 (#221) kit.width: "container", the kit holder takes each .state-render
// cell's measured width across viewports and text scales.
// Slice ruling (C3-04 / A16): coins stay fixed-pixel sprites under text scaling (px width/height/font-size and
// -4 px pair overlap, whereas v1.38 used rem/em and -.31rem = -4.03 px at scale 1). In the States card v1.38's root
// also inherits the docs prose line-height (20.8 px) where J3Provider sets 18 px (A25 / D-061); reported, not
// allow-listed.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-currency-coin`;
const kit = "#parity-currency-coin";

export default {
  id: "j3currencycoin",
  route: "/components/j3currencycoin/",
  v138: { hash: "j3currencycoin" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3CurrencyCoin",
    props: { id: "parity-currency-coin" },
    width: "container",
  },
  parts: { root: ":scope" },
  states: {
    single: { inventory: "Single · USD (24 px)", drive: "rest", v138: unit(1), kit, props: { code: "USD", size: 24 } },
    pair: { inventory: "Pair · USD / CNY (24 px)", drive: "rest", v138: unit(2), kit, props: { code: "USD", quote: "CNY", size: 24 } },
    fallback: { inventory: "Code fallback · XTS / XXX (32 px)", drive: "rest", v138: unit(3), kit, props: { code: "XTS", quote: "XXX", size: 32 } },
  },
  allow: [],
};
