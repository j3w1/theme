// J3Reconcile against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3-17 draws Matched, Partial, Awaiting, Unmatched, Loading, and Error in the page's States card (#states).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-reconcile`;
const kit = "#parity-reconcile";

export default {
  id: "j3reconcile",
  route: "/components/j3reconcile/",
  v138: { hash: "j3reconcile" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Reconcile",
    props: { id: "parity-reconcile" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    matched: {
      inventory: "Matched ✓",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        left: { kind: "Wire W12", ref: "MT103-8821", title: "Bramblequay deposit wire", party: "Alderstone Sample Bank · •••• 4812", date: "Dec 14", amount: 18400, currency: "USD" },
        right: { kind: "Receipt R12", ref: "RCPT-4409", title: "Bramblequay incoming credit", party: "Coralbay Sample Bank · •••• 9034", date: "Dec 14", amount: 18400, currency: "USD" },
        state: "matched",
        note: "Exact amount and reference verified across both statements.",
      },
    },
    partial: {
      inventory: "Partial ◐",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        left: { kind: "Wire W14", ref: "MT103-8910", title: "Tallowbox packaging transfer", party: "Alderstone Sample Bank · •••• 4812", date: "Dec 13", amount: 4320.5, currency: "USD" },
        right: { kind: "Receipt R14", ref: "RCPT-4421", title: "Tallowbox bank receipt", party: "East Bay Bank · •••• 7710", date: "Dec 13", amount: 4295.5, currency: "USD" },
        state: "partial",
        note: "$25.00 intermediary lifting fee deducted before credit.",
      },
    },
    awaiting: {
      inventory: "Awaiting ○",
      drive: "rest",
      v138: unit(3),
      kit,
      props: {
        left: { kind: "Wire W15", ref: "MT103-8944", title: "Larkspur customs prepayment", party: "Alderstone Sample Bank · •••• 4812", date: "Dec 14", amount: 9200, currency: "USD" },
        right: null,
        state: "awaiting",
        note: "SWIFT sent 13:45; awaiting beneficiary bank credit slip.",
      },
    },
    unmatched: {
      inventory: "Unmatched ✕",
      drive: "rest",
      v138: unit(4),
      kit,
      props: {
        left: { kind: "Wire W16", ref: "MT103-8951", title: "Unreferenced supplier payment", party: "Alderstone Sample Bank · •••• 4812", date: "Dec 12", amount: 2150, currency: "USD" },
        right: { kind: "Receipt R19", ref: "RCPT-4490", title: "Unknown credit slip", party: "East Bay Bank · •••• 7710", date: "Dec 12", amount: 2310, currency: "USD" },
        state: "unmatched",
        note: "Counterparty reference and amount both disagree.",
      },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(5),
      kit,
      props: { loading: true },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(6),
      kit,
      props: { error: "Reconciliation check failed." },
    },
  },
  allow: [],
};
