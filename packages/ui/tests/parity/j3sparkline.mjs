// J3Sparkline against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 16 draws two live J3Sparkline specimens in #states .usage-spec[data-example=J3Sparkline] > .j3-cluster:
// - bar (Orders, trending up: [4,8,6,10,13,5,7,12,8,13,9,13,14,15], type="bar")
// - line (Latency: [7,11,10,6,9,8,10,9,8,9,7,3,6,9])
// Inventory states without dedicated specimens on #j3sparkline (down, flat, empty, loading, error) are specimen-less
// per Analyst A47.2 and covered by unit tests (sparkline.test.ts) and Chromium browser specs (sparkline.spec.mjs).
const cluster = "#states .usage-spec[data-example=J3Sparkline] > .j3-cluster";
const kit = "#parity-sparkline";

export default {
  id: "j3sparkline",
  route: "/components/j3sparkline/",
  v138: { hash: "j3sparkline" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Sparkline",
    props: { id: "parity-sparkline" },
    width: "container",
  },
  parts: {
    root: ":scope",
    caption: "figcaption",
    surface: "svg.j3-point",
  },
  states: {
    bar: {
      inventory: "up (bar · Orders)",
      drive: "rest",
      v138: `${cluster} > .j3-chart:nth-child(1)`,
      kit,
      props: {
        label: "Orders",
        type: "bar",
        items: [4, 8, 6, 10, 13, 5, 7, 12, 8, 13, 9, 13, 14, 15],
      },
    },
    line: {
      inventory: "line (Latency)",
      drive: "rest",
      v138: `${cluster} > .j3-chart:nth-child(2)`,
      kit,
      props: {
        label: "Latency",
        items: [7, 11, 10, 6, 9, 8, 10, 9, 8, 9, 7, 3, 6, 9],
      },
    },
  },
  allow: [],
};
