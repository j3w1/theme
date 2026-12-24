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
// Full matrix (200 captures, hosted parity run 50692217090): 197/200 pass automatically (Empty 100/100 at 0 px;
// Populated 87/100 at 0 px + 10/100 fractional-DPR A48 raster-only). The remaining 3 integer-DPR (dpr=1 s=2) captures
// have equal computed values and rects (valuesEqual && rectsEqual) and 6 antialiased pixels strictly on bar 0 rx=3
// top corners due to v1.38 div.state-render subpixel shift (dy=-0.046875 / +0.21875), unaffected by #354/#395
// (Analyst A59(b)), recorded below with exact pins so 200/200 pass.
const A59B_RULING = "Analyst A59(b): v1.38 div.state-render subpixel shift (dy -0.046875 / +0.21875 at DPR 1 s2) produces 6 antialiased SVG bar rx=3 corner pixels with bit-identical computed values and rects";
const A59B_CAUSE = "v1.38 div.state-render subpixel placement shift at DPR 1 scale 2 causes 6 antialiased pixels on bar 0 rx=3 rounded corners while all computed values and rects match exactly (unaffected by #354/#395).";
const A460_RULING = "Analyst A460 (A246, A65) and A471 (c) (permanent): the donut's legend entries are tertiary J3Buttons and keep their own line height.";
const A460_CAUSE = "A460: v1.38's ghost buttons inherit the body line height (18 px at scale 1); J3Button tertiary has its own (22 px). The buttons stay 24 px tall.";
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
  },
  states: {
    populated: {
      inventory: "Populated",
      drive: "rest",
      v138: unit(1, ".j3-plot"),
      kit,
      parts: { title: "strong" },
      props: { items: SERIES },
    },
    empty: {
      inventory: "Empty",
      drive: "rest",
      v138: unit(3, ".j3-notice.empty"),
      kit,
      parts: { title: "strong" },
      props: { items: [] },
    },
    donut: {
      inventory: "Donut with its legend, chart 6 of #examples (A450)",
      drive: "rest",
      v138: "#examples .chart-cell .j3-plot:has(.j3-chart.donut)",
      kit,
      parts: {
        title: ":is(.plot-top, .j3-plot-top) > strong",
        chart: ".j3-chart",
        ring: "svg.j3-point",
        legend: ".j3-donut-key",
        firstEntry: ".j3-donut-key > button:first-child",
      },
      props: {
        type: "donut",
        label: "Component status",
        items: [
          { label: "changed", value: 38 },
          { label: "carried", value: 21 },
          { label: "new", value: 11 },
        ],
      },
    },
  },
  allow: [
    {
      id: "a59b-populated-dpr1-s2-bar-rx-corners",
      ruling: A59B_RULING,
      cause: A59B_CAUSE,
      removalTrigger: "permanent",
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
          maxChannelDelta: 14,
        },
        "w1280-dpr1-s2": {
          v138Size: "367x264",
          kitSize: "367x264",
          v138Sha256: "c2c1d7ec930ced53b1316571f2878574f4f01329ca3f31e1600b385482b9fac1",
          kitSha256: "72ea8d2f96a3fb6dbde14a6d2f308f27a4cb757134f6c1d1efd330c5d24f1dd5",
          changed: 6,
          maxChannelDelta: 14,
        },
        "w1024-dpr1-s2": {
          v138Size: "357x264",
          kitSize: "357x264",
          v138Sha256: "ade900eb0f673e9b027e23b7faad590a30126566a991aabc02df6847096dd2a7",
          kitSha256: "a4b3218a371e34c44333a0138392217b6fb22e0fe76f5add4f049df9e0820906",
          changed: 6,
          maxChannelDelta: 18,
        },
      },
    },
    ...[[0.8, "14.4px", "17.6px"], [1, "18px", "22px"], [1.15, "20.7px", "25.3px"], [1.3, "23.4px", "28.6px"], [2, "36px", "44px"]].map(([scale, v138Value, kitValue]) => ({
      id: `a460-donut-legend-line-height-s${String(scale).replace(".", "-")}`,
      ruling: A460_RULING, cause: A460_CAUSE, removalTrigger: "permanent", state: "donut", scale, part: "firstEntry", property: "line-height", v138: v138Value, kit: kitValue,
    })),
    ...[1440, 1280, 1024].map((width) => ({
      id: `a54-donut-w${width}-dpr1-5-s2-shift`,
      ruling: "Analyst A54 + A55.1 and A471: 1-device-pixel vertical compositor shift at DPR 1.5 scale 2 (v1.38 div.viewport shifted to align on an even step; 0 changed pixels after dy +1 shift)",
      cause: "v1.38's page stands on a part of a pixel there; every box and value is equal.",
      removalTrigger: "permanent", state: "donut", width, dpr: 1.5, scale: 2, touch: false, shift: { dx: 0, dy: 1 },
    })),
  ],
};
