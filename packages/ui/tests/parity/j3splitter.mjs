// J3Splitter against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 4 names "Rest handle (6 px)" and "Focused / active". The v1.38 page draws the splitter in its States
// card twice: a live specimen (ratio 45 %, limits 15 and 85, panes "Files" and "Details") and a .state-render.hold-focus
// copy. By ruling A15 the held copy is state simulation and is never compared; every state uses the live specimen and
// real input on both sides. Its card (.state-render, html:5825; .state-grid .j3-split min-width 0 and max-width 100%,
// html:5842) is page layout: the splitter stretches to its container, so kit.width "container" gives the kit holder the
// measured width of the specimen's parent content box per capture (A15). The 6 px in the inventory names no measured
// part: v1.38 draws a 10 px divider column with a 1 px line and 4 px dots, and the kit draws the same (ruling 4: the
// pixels decide), so no allowance is needed for it.
//
// Every state compares the whole splitter (frame, both panes and divider) and its divider part, with hover, focus and
// pressed driven on the divider part (P5 state.target). The crop's 4 px margin holds the divider's 1 px focus ring
// 2 px outside the divider (2 px outside the splitter's 1 px border).
const live = "#states .state-render:not(.hold-hover, .hold-focus, .hold-pressed) > .j3-split";
const kit = "#parity-splitter";

export default {
  id: "j3splitter",
  route: "/components/j3splitter/",
  v138: { hash: "j3splitter" },
  kit: {
    fixture: "/tests/browser/parity-splitter.ts",
    component: "J3Splitter",
    width: "container",
    props: {
      id: "parity-splitter",
      // The v1.38 live specimen's v-model, limits and pane texts (its aria-valuenow, aria-valuemin, aria-valuemax).
      modelValue: 45, min: 15, max: 85, first: "Files", second: "Details",
    },
  },
  parts: { root: ":scope", divider: ":scope > [role=separator]" },
  states: {
    rest: { inventory: "Rest handle (6 px)", drive: "rest", v138: live, kit },
    // v1.38 gives hover, press and drag one look: accent line 2 px wide and accent grip (html:2390-2399); hover only
    // where the screen can hover (@media (hover: hover), html:2392), as the kit does.
    hover: { inventory: "Focused / active", drive: "hover", target: "divider", v138: live, kit },
    focus: { inventory: "Focused / active", drive: "focus", target: "divider", v138: live, kit },
    active: { inventory: "Focused / active", drive: "pressed", target: "divider", v138: live, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  // The 12 captures at DPR 1.25 scale 2 (widths 1440, 1280, 1024) with 1-step gradient dither (equal values and rects,
  // maxChannelDelta 1, <= 0.32% of crop) pass under A48 fractional-DPR raster-only (re-verified on v5 ccc7a0b7).
  allow: [],
};
