// J3CurrencyCoin against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 38 states: Single · USD (24 px), Pair · USD / CNY (24 px), Code fallback · XTS / XXX (32 px).
// Single USD and Pair USD/CNY are taken from #examples .j3-cluster where they keep their natural width;
// Code fallback XTS/XXX at 32 px sits in #states .state-unit:nth-child(3) (stretched by .state-render until P5 #221).
// Slice ruling (C3-04 / A16): coins stay fixed-pixel sprites under text scaling (px width/height/font-size and
// -4 px pair overlap, whereas v1.38 used rem/em and -.31rem = -4.03 px at scale 1).
const examples = n => `#examples .j3-cluster > .j3-currency-coin:nth-child(${n})`;
const fallbackState = "#states .state-unit:nth-child(3) > .state-render > .j3-currency-coin";

export default {
  id: "j3currencycoin",
  route: "/components/j3currencycoin/",
  v138: { hash: "j3currencycoin" },
  kit: {
    fixture: "/tests/browser/parity-money.ts",
    component: "J3CurrencyCoin",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    single: { inventory: "Single · USD (24 px)", drive: "rest", v138: examples(1), kit: "#pc-single" },
    pair: { inventory: "Pair · USD / CNY (24 px)", drive: "rest", v138: examples(3), kit: "#pc-pair" },
    fallback: { inventory: "Code fallback · XTS / XXX (32 px)", drive: "rest", v138: fallbackState, kit: "#pc-fallback" },
  },
  allow: [],
};
