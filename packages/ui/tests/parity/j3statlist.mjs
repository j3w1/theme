// J3StatList against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 5 draws Grouped figures, Loading, and Empty in the page's States card (#states).
// - Loading and Empty match v1.38 at 0 changed px (values equal, including D-073 color.v5.data-rule empty hairline).
// - Grouped figures differs by 8 px root height (v1.38 265.390625 vs kit 257.390625) solely from A23.1: on the docs page,
//   <article class="j3-prose"> matches :is(.j3-prose h2, ...) { padding-bottom: 8px } (html:3135) over .j3-page-head h2
//   { padding-bottom: 0 } (html:3140). Per A23.1, kit h2 padding-bottom 0 is authoritative; row 3 ("Pending outbound") also
//   carries A42's 77% outflow decimal contrast mix from J3Money. Reported, not allow-listed.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-stat-list`;
const kit = "#parity-stat-list";

const TREASURY_ITEMS = [
  { label: "Available cash", amount: 84240.5, currency: "USD", kind: "balance", code: true, group: "liquidity" },
  { label: "Pending inbound", amount: 12950, currency: "USD", kind: "in", signed: true, group: "liquidity" },
  { label: "Pending outbound", amount: 10000, currency: "USD", kind: "out", signed: true, group: "liquidity" },
  { label: "Weighted FX cost", value: "7.2410 CNY/USD", group: "fx" },
  { label: "30-day desk fees", amount: 318.5, currency: "USD", kind: "fee", group: "fx" },
  { label: "Open reconciliations", value: "2 awaiting · 1 partial", tone: "warn", group: "ops" },
];

export default {
  id: "j3statlist",
  route: "/components/j3statlist/",
  v138: { hash: "j3statlist" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3StatList",
    props: { id: "parity-stat-list" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    grouped: {
      inventory: "Grouped figures",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { title: "Treasury snapshot", items: TREASURY_ITEMS },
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
      props: { items: [] },
    },
  },
  allow: [],
};
