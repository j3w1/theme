// J3AmountField against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 40 draws Editable · quick chips, Invalid, Disabled (38%) and Loading in the page's States
// card (#states). With P5 (#221) kit.width: "container", the kit holder takes each .state-render cell's measured
// width across viewports and text scales.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-amount-field`;
const kit = '#parity-at > [data-j3-cmp="J3AmountField"]';

export default {
  id: "j3amountfield",
  route: "/components/j3amountfield/",
  v138: { hash: "j3amountfield" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3AmountField",
    props: { id: "parity-amount-field" },
    width: "container",
  },
  parts: {
    root: ":scope",
    // A212: the currency symbol; the loading state draws none, so its skeleton's lines are measured there instead.
    symbol: ":is(.amt-sym, .j3-amount-field-sym, .j3-skeleton > div)",
  },
  states: {
    editable: {
      inventory: "Editable · quick chips",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        modelValue: 12500,
        currency: "USD",
        label: "Transfer amount",
        max: 50000,
        quickAmounts: [2500, 10000, 25000],
      },
    },
    invalid: {
      inventory: "Invalid",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        modelValue: 64000,
        currency: "USD",
        label: "Transfer amount",
        max: 50000,
      },
    },
    disabled: {
      inventory: "Disabled (38%)",
      drive: "rest",
      v138: unit(3),
      kit,
      props: {
        modelValue: 5000,
        currency: "USD",
        label: "Transfer amount",
        disabled: true,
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
