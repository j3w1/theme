// J3CashFlow against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3-18 draws Six periods, Loading, Empty, and Error in the page's States card (#states).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-cashflow`;
const kit = "#parity-cash-flow";

const CASHFLOW_PERIODS = [
  { label: "Jul", in: 42100, out: 31400 },
  { label: "Aug", in: 48900, out: 35200 },
  { label: "Sep", in: 39400, out: 41800 },
  { label: "Oct", in: 56200, out: 38900 },
  { label: "Nov", in: 61800, out: 44100 },
  { label: "Dec", in: 53400, out: 32700 },
];

export default {
  id: "j3cashflow",
  route: "/components/j3cashflow/",
  v138: { hash: "j3cashflow" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3CashFlow",
    props: { id: "parity-cash-flow" },
    width: "container",
  },
  parts: {
    root: ":scope",
    content: ":scope > :first-child",
    head: ":scope :is(.cf-head, .j3-cash-flow-head, .j3-empty-hairline, .j3-skeleton > div > span:first-child, .j3-notice.error strong, .j3-error-state-title)",
    bars: ":scope :is(.cf-bars, .j3-cash-flow-bars, .j3-fin-empty-zero, .j3-skeleton > div > span:nth-child(2), .j3-notice.error svg, .j3-error-state svg)",
    firstTrack: ":scope :is(.cf-bars > :first-child .cf-track:first-child, .j3-cash-flow-item:first-child .j3-cash-flow-track:first-child, .j3-fin-empty-title, .j3-skeleton > div > span:last-child, .j3-notice.error button, .j3-error-state-retry)",
    outDecimal: ":scope :is(.cf-tot:nth-child(2) .money-dec, .j3-cash-flow-tot:nth-child(2) .j3-money-dec, .j3-fin-empty-zero, .j3-skeleton > div > span:nth-child(2), .j3-notice.error svg, .j3-error-state svg)",
  },
  states: {
    populated: {
      inventory: "Six periods",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { title: "6-month cash flow", currency: "USD", periods: CASHFLOW_PERIODS },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { loading: true },
    },
    empty: {
      inventory: "Empty",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { title: "6-month cash flow", periods: [] },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { error: "Cash flow data timed out." },
    },
  },
  allow: [
    {
      id: "a150-error-root-height-w1440-dpr1-s1",
      ruling: "Analyst A150 and A35 (decision 287): centred error state with 32ch text measure",
      cause: "v1.38 missed its own .j3-notice.error selector. The A35 centred layout increases this card from 124px to 148px.",
      removalTrigger: "permanent",
      state: "error", width: 1440, dpr: 1, scale: 1, touch: false,
      part: "root", property: "height", v138: 124, kit: 148,
    },
    {
      id: "a150-error-content-height-w1440-dpr1-s1",
      ruling: "Analyst A150 and A35 (decision 287): centred error state with 32ch text measure",
      cause: "The nested A35 error state accounts for the full height increase, from 98px to 122px, while outer padding remains 13px on each side.",
      removalTrigger: "permanent",
      state: "error", width: 1440, dpr: 1, scale: 1, touch: false,
      part: "content", property: "height", v138: 98, kit: 122,
    },
  ],
};
