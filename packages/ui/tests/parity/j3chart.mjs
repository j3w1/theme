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
// Full matrix (200 captures): Empty passes 100/100 at 0 changed px. Populated passes 87/100 at 0 changed px with
// equal computed values and rects (valuesEqual && rectsEqual) across all 100/100 captures.
// - Analyst A59(b) (interim, removal trigger j3w1/theme#354): 3 integer-DPR (dpr=1 s=2) captures where v138.placement
//   shifted div.state-render by dy -0.046875 / 0.21875 have 6 changed px strictly on bar 0 rx=3 top rounded corners
//   (y=175, max channel delta 14-18; w412-dpr1-s2 and w412-touch-dpr1-s2 are 0 changed px). Recorded with interim exact
//   pins below until #354 snaps both sides to the whole-device-pixel grid.
// - Analyst A48 (j3w1/theme#267): remaining 10 fractional-DPR (dpr=1.25) captures with 1-2 changed px on the "V" glyph
//   edge of "View as table" (valuesEqual && rectsEqual) stay unpinned.
const placementRuling = "Analyst A59(b) (interim, removal trigger j3w1/theme#354): v1.38 specimen lands off device-pixel grid (dy -0.046875 / 0.21875 at DPR 1 s2) with bit-identical values and rects";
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
  allow: [
    {
      ruling: placementRuling,
      state: "populated",
      dpr: 1,
      scale: 2,
      pixels: {
        "w1440-dpr1-s2": {
          v138Size: "367x264",
          kitSize: "367x264",
          v138Sha256: "c2c1d7ec930ced53b1316571f2878574f4f01329ca3f31e1600b385482b9fac1",
          kitSha256: "72ea8d2f96a3fb6dbde14a6d2f308f27a4cb757134f6c1d1efd330c5d24f1dd5",
          changed: 6,
        },
        "w1280-dpr1-s2": {
          v138Size: "367x264",
          kitSize: "367x264",
          v138Sha256: "c2c1d7ec930ced53b1316571f2878574f4f01329ca3f31e1600b385482b9fac1",
          kitSha256: "72ea8d2f96a3fb6dbde14a6d2f308f27a4cb757134f6c1d1efd330c5d24f1dd5",
          changed: 6,
        },
        "w1024-dpr1-s2": {
          v138Size: "357x264",
          kitSize: "357x264",
          v138Sha256: "ade900eb0f673e9b027e23b7faad590a30126566a991aabc02df6847096dd2a7",
          kitSha256: "a4b3218a371e34c44333a0138392217b6fb22e0fe76f5add4f049df9e0820906",
          changed: 6,
        },
      },
    },
  ],
};
