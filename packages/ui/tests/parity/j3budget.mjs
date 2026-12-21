// J3Budget against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3-18 draws On track · bar + ring, Near limit · bar, Over budget · ring, and Loading in #states.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-budget`;
const kit = "#parity-budget";

export default {
  id: "j3budget",
  route: "/components/j3budget/",
  v138: { hash: "j3budget" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Budget",
    props: { id: "parity-budget" },
    width: "container",
  },
  parts: {
    root: ":scope",
    head: ":scope :is(.bgt-head, .j3-budget-head, .j3-skeleton)",
    body: ":scope :is(.bgt-body, .j3-budget-body, .j3-skeleton > div > span:first-child)",
    indicator: [
      ":scope :is(.bgt-ring-wrap, .j3-budget-ring-wrap, .j3-skeleton > div > span:nth-child(2))",
      ":scope:not(:has(.bgt-ring-wrap, .j3-budget-ring-wrap)) :is(.bgt-bar-track, .j3-budget-bar-track)",
    ].join(", "),
    indicatorText: [
      ":scope :is(.bgt-ring-pct, .j3-budget-ring-pct, .j3-skeleton > div > span:last-child)",
      ":scope:not(:has(.bgt-ring-pct, .j3-budget-ring-pct)) :is(.bgt-bar-meta, .j3-budget-bar-meta)",
    ].join(", "),
    status: ":scope :is(.j3-status, .j3-skeleton > div > span:last-child)",
  },
  states: {
    onTrack: {
      inventory: "On track · bar + ring",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { label: "Monthly freight budget", spent: 18400, limit: 26000, currency: "USD", pacePct: 55 },
    },
    nearLimit: {
      inventory: "Near limit · bar",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { label: "Customs brokerage", spent: 8400, limit: 9500, currency: "USD", variant: "bar", pacePct: 60 },
    },
    overBudget: {
      inventory: "Over budget · ring",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { label: "Urgent air courier", spent: 5400, limit: 4500, currency: "USD", variant: "ring" },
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
