// J3Chart against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 15 lists three states in #states: Populated, Loading (skeleton), and Empty.
// - Populated (#states .state-unit:nth-child(1)): live J3Chart bar plot (Daily orders, height 130, 7-day series with
//   missing Wed dash and Sun in gold series 1).
// - Empty (#states .state-unit:nth-child(3)): live J3Chart with items=[] delegating via plotState to J3EmptyState
//   ("No observations" / "Choose another period.").
// - Loading (skeleton) (#states .state-unit:nth-child(2)): specimen-less per Analyst A47.2 — v1.38 StateDemo.js:89
//   bypasses J3Chart and renders a standalone 5-line J3Skeleton instead of J3Chart({ loading: true })'s 4-line
//   plotState skeleton (plot.js:11). Covered by unit tests (charts.test.ts), Chromium spec (charts.spec.mjs), and
//   J3Skeleton parity (j3skeleton.mjs).
// Full matrix (200 captures): Empty passes 100/100 at 0 changed px; Populated re-verified via hosted parity.yml after
// #354 (whole-device-pixel placement) and A48 (#267) on v5.
const unit = (n, sel) => `#states .state-unit:nth-child(${n}) > .state-render > ${sel}`;
const kit = "#parity-chart";

const SERIES = [
  { label: "Mon", value: 14, series: 0 },
  { label: "Tue", value: 27, series: 0 },
  { label: "Wed", value: null, series: 0 },
  { label: "Thu", value: 33, series: 0 },
  { label: "Fri", value: 22, series: 0 },
  { label: "Sat", value: 36, series: 0 },
  { label: "Sun", value: 40, series: 1 },
];

export default {
  id: "j3chart",
  route: "/components/j3chart/",
  v138: { hash: "j3chart" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Chart",
    props: { id: "parity-chart", type: "bar", label: "Daily orders", height: 130 },
    width: "container",
  },
  parts: {
    root: ":scope",
    title: "strong",
  },
  states: {
    populated: {
      inventory: "Populated",
      drive: "rest",
      v138: unit(1, ".j3-plot"),
      kit,
      props: { items: SERIES },
    },
    empty: {
      inventory: "Empty",
      drive: "rest",
      v138: unit(3, ".j3-notice.empty"),
      kit,
      props: { items: [] },
    },
  },
  allow: [],
};
