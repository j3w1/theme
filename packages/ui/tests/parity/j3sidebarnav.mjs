// J3SidebarNav against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 11 (j3w1/theme#231): Active row; Hover (#0d0707 lift); Disabled (38%). Specimens are the real navs of
// the v1.38 j3sidebarnav page (#j3sidebarnav), in their own contexts (A15):
// - States card: the Active row list (Overview current) and the Disabled list (Overview disabled, Tasks current), each
//   in its .state-render cell, whose rules are layout only. The Hover card is a held copy (.state-render.hold-hover),
//   never compared: hover is driven by a real pointer on the Active row list's rows instead.
// - Examples: the Labels, Orders, Receipts list (#examples is not a docs-page container).
// - Usage: the list of groups (Usage.vue) inside .usage-spec > .side-usage, a docs-page cell of width max-content, so
//   the nav shrinks to its content (127 px at scale 1); the kit fixture shrinks it the same way and sets nothing else.
// Each state compares a nav or one of its rows as the root. Touch profiles do not hover (A25 F): a hover state there
// is reported as not reachable, never as a pass. A disabled flat row under the pointer is not an inventory state; v1.38
// lifts it there (.j3-side > :is(a, button):hover) and the kit does not, which is reported for a ruling.
const active = "#states .state-unit:nth-child(1) > .state-render > nav.j3-side";
const disabled = "#states .state-unit:nth-child(3) > .state-render > nav.j3-side";
const usage = ".usage-spec .side-usage > nav.docnav";

export default {
  id: "j3sidebarnav",
  route: "/components/j3sidebarnav/",
  v138: { hash: "j3sidebarnav" },
  kit: {
    fixture: "/tests/browser/parity-sidebar-nav.ts",
    component: "J3SidebarNav",
  },
  parts: { root: ":scope" },
  states: {
    "active-row": { inventory: "Active row", drive: "rest", v138: active, kit: "#ps-active" },
    "active-row-current": { inventory: "Active row (the current row)", drive: "rest", v138: `${active} > button:nth-child(1)`, kit: "#ps-active > button:nth-child(1)" },
    hover: { inventory: "Hover (#0d0707 lift)", drive: "hover", v138: `${active} > button:nth-child(2)`, kit: "#ps-active > button:nth-child(2)" },
    "hover-current": { inventory: "Hover (#0d0707 lift), the current row", drive: "hover", v138: `${active} > button:nth-child(1)`, kit: "#ps-active > button:nth-child(1)" },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: disabled, kit: "#ps-disabled" },
    "disabled-row": { inventory: "Disabled (38%), the row", drive: "rest", v138: `${disabled} > button:nth-child(1)`, kit: "#ps-disabled > button:nth-child(1)" },
    "disabled-row-hover": { inventory: "Disabled (38%), under the pointer", drive: "hover", v138: `${disabled} > button:nth-child(1)`, kit: "#ps-disabled > button:nth-child(1)" },
    examples: { inventory: "Active row (Examples)", drive: "rest", v138: "#examples nav.j3-side", kit: "#ps-examples" },
    groups: { inventory: "Active row (groups)", drive: "rest", v138: usage, kit: "#ps-groups" },
    "groups-title-hover": { inventory: "Hover (#0d0707 lift), a group title", drive: "hover", v138: `${usage} > .navgroup:nth-child(1) > .group-title`, kit: "#ps-groups > .j3-sidebar-nav-group:nth-child(1) > .j3-sidebar-nav-title" },
    "groups-item-hover": { inventory: "Hover (#0d0707 lift), a grouped item", drive: "hover", v138: `${usage} > .navgroup:nth-child(1) > .group-rows > button:nth-of-type(2)`, kit: "#ps-groups > .j3-sidebar-nav-group:nth-child(1) > .j3-sidebar-nav-rows > button:nth-of-type(2)" },
  },
  allow: [],
};
