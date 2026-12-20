// J3ActivityRow against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 8: rest and hover states of the real #example J3ActivityRow specimen (failed state with Retry button).
//
// Ruling (Analyst A47):
// 1. The temporary C0 J3Status glyph allowance was removed once its trigger j3w1/theme#324 landed on v5 (613314a3);
//    J3ActivityRow now runs with allow: [] (74/144 full-matrix captures at 0 changed px, including 44/48 s1 and 14/16
//    w412-touch s0.8/s1).
// 2. `unread` has no standalone specimen in docs-site-v1.38.html and is verified against the v1.38 CSS cascade in unit
//    tests (packages/ui/tests/lists.test.ts) and Chromium Playwright specs (packages/ui/tests/browser/lists.spec.mjs).
//
// Full-matrix parity observations (allow kept empty pending Analyst rulings / A48 #267):
// - Equal-value/equal-rect raster-only captures (10 A26.2 maxDelta<=2 at w412/w412-touch-dpr1.5-s1 and
//   w1440/1280/1600-dpr2-s0.8; 12 fractional-DPR s0.8 Retry glyph AA captures with delta<=15) fit Analyst A48 (#267)
//   and are left unpinned.
// - Two value/height buckets at scale 2 are pending Analyst ruling: (a) narrow w412/w412-touch s2 title wrapping
//   (69 px / 103.5 px from a2.15 WCAG 1.4.4 reflow vs v1.38's 1-line 34.5 px ellipsis clip) and (b) inherited shipped
//   C1 J3Button fixed 24 px height inside #actions vs v1.38 .btn 34.5 px height at s2.
const v138Row = "#example .usage-spec[data-example=J3ActivityRow] > .j3-data-row";
const kitRow = "#pl-activity-failed";

export default {
  id: "j3activityrow",
  route: "/components/j3activityrow/",
  v138: { hash: "j3activityrow" },
  kit: {
    fixture: "/tests/browser/parity-lists.ts",
    component: "J3ActivityRow",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
    title: ".j3-row-content > strong",
    meta: ".j3-row-content > small",
    end: ".j3-end",
    time: ".j3-end > small",
  },
  states: {
    rest: { inventory: "rest", drive: "rest", v138: v138Row, kit: kitRow },
    hover: { inventory: "hover", drive: "hover", v138: v138Row, kit: kitRow },
  },
  allow: [],
};
