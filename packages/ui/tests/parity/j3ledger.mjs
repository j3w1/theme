// J3Ledger against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3-17 draws Grouped by day, Loading, Empty, and Error in the page's States card (#states).
// Note (A32.4): at width 412 scale 2 (8 profiles: 4 DPRs desktop + 4 DPRs touch), the v1.38 #states grouped
// specimen itself renders ~1355 px / ~1309 px tall inside the 900 px / 915 px viewport, so parity.mjs reports
// those 8 captures as tool-managed `not comparable (crop exceeds viewport)` (cannot be pinned; never fails).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-ledger`;
const kit = "#parity-ledger";

const GROUPED_ITEMS = [
  { id: "mv-1", day: "Today · Dec 14", title: "Container deposit settlement", counterparty: "Bramblequay Freight Ltd", time: "14:08", kind: "out", amount: 18400, currency: "USD", status: "matched", statusLabel: "Matched · R12", evidence: "Wire #W12", showCode: false },
  { id: "mv-2", day: "Today · Dec 14", title: "Inbound retail sweep", counterparty: "Larkspur Port Clearing", time: "11:42", kind: "in", amount: 26500, currency: "USD", status: "settled", statusLabel: "Settled", evidence: "Receipt #R09", showCode: false },
  { id: "mv-3", day: "Today · Dec 14", title: "FX conversion USD → CNY", counterparty: "Alderstone Treasury Desk", time: "09:15", kind: "exchange", amount: 10000, currency: "USD", status: "pending", statusLabel: "Pending", initials: "MT", showCode: true },
  { id: "mv-4", day: "Yesterday · Dec 13", title: "Carton printing balance", counterparty: "Tallowbox Packaging Co", time: "17:20", kind: "out", amount: 4320.5, currency: "USD", status: "matched", statusLabel: "Matched", evidence: "Inv #SP-441", showCode: false },
];

export default {
  id: "j3ledger",
  route: "/components/j3ledger/",
  v138: { hash: "j3ledger" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Ledger",
    props: { id: "parity-ledger" },
    width: "container",
  },
  parts: {
    root: ":scope",
    content: ":scope > :first-child",
    dayHead: ":scope :is(.ledger-day-group:first-child > .ledger-day-head, .j3-ledger-day-group:first-child > .j3-ledger-day-head, .j3-skeleton:first-child > i, .j3-fin-empty > .j3-empty-hairline, .j3-notice.error strong, .j3-error-state-title)",
    row: ":scope :is(.ledger-day-group:first-child > .j3-ledger-row:nth-child(2), .j3-ledger-day-group:first-child > .j3-ledger-row:nth-child(2), .j3-skeleton:first-child > div, .j3-fin-empty > .j3-fin-empty-zero, .j3-notice.error svg, .j3-error-state svg)",
    evidence: ":scope :is(.ledger-day-group:first-child > .j3-ledger-row:nth-child(2) .ledger-ev, .j3-ledger-day-group:first-child > .j3-ledger-row:nth-child(2) .j3-ledger-ev, .j3-skeleton:first-child > div > span:first-child, .j3-fin-empty > .j3-fin-empty-title, .j3-notice.error button, .j3-error-state-retry)",
  },
  states: {
    grouped: {
      inventory: "Grouped by day",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { items: GROUPED_ITEMS, currency: "USD", grouped: true },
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
      props: { items: [], empty: "No settlements recorded yet" },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { error: "Ledger service unavailable." },
    },
  },
  allow: [],
};
