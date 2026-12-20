// J3ActivityRow against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 8: rest and hover states of the real #example J3ActivityRow specimen (failed state with Retry button).
//
// Ruling (Analyst A47):
// 1. The temporary C0 J3Status glyph allowance was removed once its trigger j3w1/theme#324 landed on v5 (613314a3);
//    J3ActivityRow now targets 0 diff across the full matrix with allow: [].
// 2. `unread` has no standalone specimen in docs-site-v1.38.html and is verified against the v1.38 CSS cascade in unit
//    tests (packages/ui/tests/lists.test.ts) and Chromium Playwright specs (packages/ui/tests/browser/lists.spec.mjs).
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
    actions: ".j3-row-actions",
  },
  states: {
    rest: { inventory: "rest", drive: "rest", v138: v138Row, kit: kitRow },
    hover: { inventory: "hover", drive: "hover", v138: v138Row, kit: kitRow },
  },
  allow: [],
};
