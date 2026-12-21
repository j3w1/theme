// J3AllocationSplit against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3-18 draws Populated, Loading, Empty, and Error in the page's States card (#states).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-allocation`;
const kit = "#parity-allocation-split";

const ALLOCATION_ITEMS = [
  { id: "goods", label: "Inventory goods", amount: 64200, color: "money-in" },
  { id: "freight", label: "Ocean freight", amount: 18400, color: "gold" },
  { id: "customs", label: "Duties & customs", amount: 9850, color: "violet" },
  { id: "fx", label: "FX reserve buffer", amount: 6100, color: "rose" },
  { id: "fees", label: "Bank & desk fees", amount: 1450, color: "accent" },
];

export default {
  id: "j3allocationsplit",
  route: "/components/j3allocationsplit/",
  v138: { hash: "j3allocationsplit" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3AllocationSplit",
    props: { id: "parity-allocation-split" },
    width: "container",
  },
  parts: {
    root: ":scope",
    content: ":scope > :first-child",
    head: [
      ":scope :is(.plot-top, .j3-plot-top, .j3-skeleton > div > span:first-child, .j3-notice.error strong, .j3-error-state-title)",
      ":scope:not(:has(.plot-top, .j3-plot-top)) :is(.alloc-head, .j3-allocation-split-head)",
    ].join(", "),
    bar: ":scope :is(.alloc-bar, .j3-allocation-split-bar, .j3-empty-hairline, .j3-skeleton > div > span:nth-child(2), .j3-notice.error svg, .j3-error-state svg)",
    firstRow: ":scope :is(.alloc-row:first-child, .j3-allocation-split-item:first-child > .j3-allocation-split-row, .alloc-cap, .j3-allocation-split-cap, .j3-skeleton > div > span:last-child, .j3-notice.error button, .j3-error-state-retry)",
  },
  states: {
    populated: {
      inventory: "Populated",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { title: "December settlement split", currency: "USD", items: ALLOCATION_ITEMS },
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
      props: { title: "December settlement split", items: [] },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { error: "Allocation breakdown unavailable." },
    },
  },
  allow: [
    {
      id: "a122-allocation-trough-background",
      ruling: "Analyst A122(3): allocation trough uses color.v5.track",
      cause: "The approved track role replaces the v1.38 allocation trough fill.",
      removalTrigger: "permanent",
      state: "populated", part: "bar", property: "background-color",
      v138: "rgb(22, 11, 11)", kit: "rgb(36, 20, 20)",
    },
    {
      id: "a150-error-root-height-w1440-dpr1-s1",
      ruling: "Analyst A150 and A35 (decision 287): centred error state with 32ch text measure",
      cause: "v1.38 missed its own .j3-notice.error selector. The A35 centred layout and 32ch text measure increase this card from 124px to 166px.",
      removalTrigger: "permanent",
      state: "error", width: 1440, dpr: 1, scale: 1, touch: false,
      part: "root", property: "height", v138: 124, kit: 166,
    },
    {
      id: "a150-error-content-height-w1440-dpr1-s1",
      ruling: "Analyst A150 and A35 (decision 287): centred error state with 32ch text measure",
      cause: "The nested A35 error state accounts for the full height increase, from 98px to 140px, while outer padding remains 13px on each side.",
      removalTrigger: "permanent",
      state: "error", width: 1440, dpr: 1, scale: 1, touch: false,
      part: "content", property: "height", v138: 98, kit: 140,
    },
  ],
};
