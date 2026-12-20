// J3ListRow against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 7: rest, hover (#0d0707 lift), and keyboard focus on the real #example J3ListRow specimen.
//
// Ruling (Analyst A47): standalone J3ListRow `selected` (`active`) has no `#j3listrow` specimen in docs-site-v1.38.html
// (only inside `#j3list`, covered by j3list.mjs). Standalone `selected` (`active`) is verified against the v1.38 CSS
// cascade in unit tests (packages/ui/tests/lists.test.ts) and Chromium Playwright specs (packages/ui/tests/browser/lists.spec.mjs).
//
// Full-matrix parity observation (A48 / #267): 207/216 captures pass at 0 changed px and all 216/216 have equal
// computed values and rects. The remaining 9 captures (w1440/1280/1600-dpr1.5-s2 across rest/hover/focus) are a
// half-physical-pixel border/meta raster flip caused by v138.placement shifting div.usage-spec by dy: 0.421875 at DPR 1.5;
// left unpinned per Analyst A48 (#267).
const v138Row = "#example .usage-spec[data-example=J3ListRow] > .j3-data-row";
const kitRow = "#parity-listrow";

export default {
  id: "j3listrow",
  route: "/components/j3listrow/",
  v138: { hash: "j3listrow" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3ListRow",
    props: {
      id: "parity-listrow",
      title: "Order R14",
      meta: "18 labels · Today",
      value: "$84",
      interactive: true,
    },
    width: "container",
  },
  parts: {
    root: ":scope",
    title: ".j3-row-content > strong",
    meta: ".j3-row-content > small",
    end: ".j3-end",
    action: ".j3-row-action",
  },
  states: {
    rest: { inventory: "rest", drive: "rest", v138: v138Row, kit: kitRow },
    hover: { inventory: "hover", drive: "hover", target: "action", v138: v138Row, kit: kitRow },
    focus: { inventory: "keyboard focus", drive: "focus", target: "action", v138: v138Row, kit: kitRow },
  },
  allow: [],
};
