// J3Latency against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 25 has one state rendered by Usage.vue inside #states (.usage-spec[data-example=J3Latency])
// using catalog.js:104: `{ label: "Sync API", value: 148, max: 500, items: [122, 135, 181, 115, 152, 142, 148] }`.
// Full matrix (100 captures, hosted parity run 50752169489): 97/100 pass at 0 changed px (including w412-dpr1-s2,
// w412-touch-dpr1-s2, all fractional/2x DPRs at s=2, and all widths/DPRs at s=0.8..1.3). The remaining 3 desktop
// integer-DPR (dpr=1 s=2) captures have equal computed values and rects (178x150 root, 186x158 crop) and 120–128
// antialiased SVG sparkline <line> pixels (maxChannelDelta 23) where v1.38 shifts div.usage-spec by dy=+0.3125/+0.03125
// and the sparkline strokes (y=502..514.4) straddle Skia's y=512 raster tile boundary (Analyst A123 / A115, A59(b)),
// recorded below with exact per-capture pins so 100/100 pass.
const A123_RULING = "A123 (A115, A59(b)): sparkline diagonals cross Skia's y=512 raster tile at desktop DPR 1 s2 with v1.38's docs specimen at dy +0.3125/+0.03125 (A15) and kit at a whole pixel; values and rects match and w412-dpr1-s2 stays at 0 px";
const A123_CAUSE = "A123: sparkline diagonals cross Skia's y=512 raster tile with v1.38's docs specimen at dy +0.3125/+0.03125 (A15); kit at a whole pixel";
const kit = "#parity-latency";

export default {
  id: "j3latency",
  route: "/components/j3latency/",
  v138: { hash: "j3latency" },
  kit: {
    fixture: "/tests/browser/parity-status-charts.ts",
    component: "J3Latency",
    props: {
      id: "parity-latency",
      label: "Sync API",
      value: 148,
      max: 500,
      items: [122, 135, 181, 115, 152, 142, 148],
    },
  },
  parts: {
    root: ":scope",
  },
  states: {
    default: {
      inventory: "The component has one state; the examples above show it.",
      drive: "rest",
      v138: "#states .usage-spec[data-example=J3Latency] > .j3-compact",
      kit,
    },
  },
  allow: [
    {
      id: "a123-default-dpr1-s2-sparkline-tile-aa",
      ruling: A123_RULING,
      cause: A123_CAUSE,
      removalTrigger: "permanent",
      state: "default",
      dpr: 1,
      scale: 2,
      pixels: {
        "w1440-dpr1-s2": {
          v138Size: "186x158",
          kitSize: "186x158",
          v138Sha256: "afaef8771feca803e68e64b4d7de0a4c5d12dc82e660c13ffb1a27aa81ab1b9b",
          kitSha256: "dfc389bd6db245dd2232c8cd64b55c78089d15134f03a4c6be94860a15581823",
          changed: 120,
          maxChannelDelta: 23,
        },
        "w1280-dpr1-s2": {
          v138Size: "186x158",
          kitSize: "186x158",
          v138Sha256: "46b24ca454e1d63654e2f4691a8ddc598a0e62c7f14c83ed6c09c973c160695b",
          kitSha256: "59a3976445465d0ec8e5148dbc3696afde1df61f77d6063c75bb6e146a01ad9e",
          changed: 128,
          maxChannelDelta: 23,
        },
        "w1024-dpr1-s2": {
          v138Size: "186x158",
          kitSize: "186x158",
          v138Sha256: "46b24ca454e1d63654e2f4691a8ddc598a0e62c7f14c83ed6c09c973c160695b",
          kitSha256: "59a3976445465d0ec8e5148dbc3696afde1df61f77d6063c75bb6e146a01ad9e",
          changed: 128,
          maxChannelDelta: 23,
        },
      },
    },
  ],
};
