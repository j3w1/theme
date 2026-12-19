// J3Splitter against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 4 names "Rest handle (6 px)" and "Focused / active". The v1.38 page draws the splitter in its States
// card twice: a live specimen (ratio 45 %, limits 15 and 85, panes "Files" and "Details") and a .state-render.hold-focus
// copy. By ruling A15 the held copy is state simulation and is never compared; every state uses the live specimen and
// real input on both sides. Its card (.state-render, html:5825; .state-grid .j3-split min-width 0 and max-width 100%,
// html:5842) is page layout: the kit fixture applies the same cell layout and the cell's measured width for the
// viewport, so the splitter fills a box of the same width on both sides. The width is the cell's, never the
// component's (A15). The 6 px in the inventory names no measured part: v1.38 draws a 10 px divider column with a 1 px
// line and 4 px dots, and the kit draws the same (ruling 4: the pixels decide), so no allowance is needed for it.
//
// The tool drives a state's root (the centre of its box for the pointer, focus() then Shift+Tab and Tab for the
// keyboard), and every state shares one set of parts. The splitter's centre is in its second pane and the splitter
// itself takes no focus, so the driven states are rooted on the divider, and the parts are the root alone. The
// splitter as a whole, frame, both panes and their text, is compared at rest with its own root: its values are the
// frame's, and its crop holds every pane pixel. The divider's crop has a 4 px margin, which holds its 1 px focus ring
// 2 px outside it.
const live = "#states .state-render:not(.hold-hover, .hold-focus, .hold-pressed) > .j3-split";
const divider = `${live} > [role=separator]`;
const kit = "#parity-splitter";
const kitDivider = `${kit} > [role=separator]`;

export default {
  id: "j3splitter",
  route: "/components/j3splitter/",
  v138: { hash: "j3splitter" },
  kit: {
    fixture: "/tests/browser/parity-splitter.ts",
    component: "J3Splitter",
    props: {
      id: "parity-splitter",
      // The v1.38 live specimen's v-model, limits and pane texts (its aria-valuenow, aria-valuemin, aria-valuemax).
      modelValue: 45, min: 15, max: 85, first: "Files", second: "Details",
      // The v1.38 States card cell's width in CSS px, measured in Chromium on the pinned page at each viewport of the
      // Job C matrix ("412-touch": 412 px with touch); the same at every DPR. Page layout, applied by the fixture.
      cell: { 1440: 359, 1280: 359, 1024: 349, 412: 358, "412-touch": 362 },
    },
  },
  parts: { root: ":scope" },
  states: {
    rest: { inventory: "Rest handle (6 px)", drive: "rest", v138: live, kit },
    "rest-divider": { inventory: "Rest handle (6 px)", drive: "rest", v138: divider, kit: kitDivider },
    // v1.38 gives hover, press and drag one look: accent line 2 px wide and accent grip (html:2390-2399); hover only
    // where the screen can hover (@media (hover: hover), html:2392), as the kit does.
    hover: { inventory: "Focused / active", drive: "hover", v138: divider, kit: kitDivider },
    focus: { inventory: "Focused / active", drive: "focus", v138: divider, kit: kitDivider },
    active: { inventory: "Focused / active", drive: "pressed", v138: divider, kit: kitDivider },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
