// J3Ledger against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3-17 draws Grouped by day, Loading, Empty, and Error in the page's States card (#states).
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
