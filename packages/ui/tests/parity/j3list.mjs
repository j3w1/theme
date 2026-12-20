// J3List against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 6: Clickable hover (#0d0707 lift) driven live on the real interactive row (never comparing the held
// .is-hover simulation, per A15), Current / selected, and Disabled (38%). Disabled under pointer (A31) cannot be
// driven by parity.mjs because v1.38 sets inert="" on disabled rows; it is verified directly in lists.spec.mjs.
//
// Ruling A15 (page-layout context): the v1.38 docs page wraps the article inside .scroll.j3-scroll.main:has(>.gutter),
// triggering line 1713 (.scroll:has(>.gutter) .j3-list .j3-data-row { padding-inline-end: 12px }). Outside a
// J3ScrollArea, J3List rows keep their 8 px end padding (4 px wider title box, 0 changed pixels across all 20 captures).
// Inside a J3ScrollArea with a gutter, index.css applies the same 12 px end padding.
//
// Full-matrix parity observations (pending Analyst ruling / A48 #267):
// - Equal-value/equal-rect raster-only captures at s1 fractional DPRs (maxDelta <= 1) fit Analyst A48 (#267) and are
//   left unpinned.
// - Inherited shipped C1 J3Button fixed 24 px height on .j3-sort-grip (vertical glyph shift at s0.8 and 24 px vs
//   v1.38 34.5 px height at s2) and A15 +4 px title width extensions for 1600/touch/s0.8/s2 are documented pending
//   Analyst ruling.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-list`;
const exList = "#example .usage-spec[data-example=J3List] > .j3-list";
const scrollGutterRuling = "A15 docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone; 0 changed pixels)";

export default {
  id: "j3list",
  route: "/components/j3list/",
  v138: { hash: "j3list" },
  kit: {
    fixture: "/tests/browser/parity-lists.ts",
    component: "J3List",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
    title: ":scope > :is(.j3-sort-row:nth-child(2), .j3-data-row) .j3-row-content > strong",
    action: ":scope > :is(.j3-sort-row:nth-child(2), .j3-data-row) .j3-row-action",
  },
  states: {
    active: { inventory: "Current / selected", drive: "rest", props: { specimen: "active" }, v138: stateUnit(2), kit: "#pl-list-active" },
    disabled: { inventory: "Disabled (38%)", drive: "rest", props: { specimen: "disabled" }, v138: stateUnit(3), kit: "#pl-list-disabled" },
    "list-rest": { inventory: "Sortable list (rest)", drive: "rest", props: { specimen: "example-row" }, v138: exList, kit: "#pl-list-example" },
    "list-hover": { inventory: "Clickable hover (#0d0707 lift)", drive: "hover", target: "action", props: { specimen: "example-row" }, v138: exList, kit: "#pl-list-example" },
    "list-focus": { inventory: "Clickable row (focus)", drive: "focus", target: "action", props: { specimen: "example-row" }, v138: exList, kit: "#pl-list-example" },
  },
  allow: [
    { ruling: scrollGutterRuling, state: "active", width: 1440, part: "title", property: "width", v138: 184.015625, kit: 188.015625 },
    { ruling: scrollGutterRuling, state: "active", width: 1280, part: "title", property: "width", v138: 184.015625, kit: 188.015625 },
    { ruling: scrollGutterRuling, state: "active", width: 1024, part: "title", property: "width", v138: 177.34375, kit: 181.34375 },
    { ruling: scrollGutterRuling, state: "active", width: 412, part: "title", property: "width", v138: 308.015625, kit: 312.015625 },
    { ruling: scrollGutterRuling, state: "disabled", width: 1440, part: "title", property: "width", v138: 182.015625, kit: 186.015625 },
    { ruling: scrollGutterRuling, state: "disabled", width: 1280, part: "title", property: "width", v138: 182.015625, kit: 186.015625 },
    { ruling: scrollGutterRuling, state: "disabled", width: 1024, part: "title", property: "width", v138: 175.34375, kit: 179.34375 },
    { ruling: scrollGutterRuling, state: "disabled", width: 412, part: "title", property: "width", v138: 306.015625, kit: 310.015625 },
    { ruling: scrollGutterRuling, state: "list-rest", part: "title", property: "width", v138: 258.015625, kit: 262.015625 },
    { ruling: scrollGutterRuling, state: "list-hover", part: "title", property: "width", v138: 258.015625, kit: 262.015625 },
    { ruling: scrollGutterRuling, state: "list-focus", part: "title", property: "width", v138: 258.015625, kit: 262.015625 },
  ],
};
