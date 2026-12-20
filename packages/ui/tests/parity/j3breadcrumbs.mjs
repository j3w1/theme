// J3Breadcrumbs against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 14 names "Default trail" and "Focused link". The v1.38 page's States card draws a live trail (Home
// linked, Projects plain, Theme current) and a .state-render.hold-focus copy; by ruling A15 the held copy is state
// simulation and is never compared, so both states use the live trail and real input on both sides. The trail is
// compared at rest with its own root, whose crop holds every level, separator and pixel; the link is compared at rest,
// under the pointer and on keyboard focus (focus(), then Shift+Tab and Tab), rooted on the link itself. A touch
// screen never hovers (A25 F), so a hover capture on the touch profile is reported as not reachable, never as a pass.
// The Examples section's "Overflow menu for deep paths" trail (Theme, two hidden levels, Forms, J3TimePicker) draws
// the collapse button; it sits in .case-example, which is not a docs-page container. Its menu is held for J3Menu
// (C2-12): the button is compared at rest, under the pointer and on keyboard focus, never open.
// On a touch screen v1.38 shows only the parent level (navigation.js:322, isPhone), and the kit does the same: the
// States trail's parent (Projects, no link) is a native button and the overflow trail's parent (Forms) is a link. So
// each part selector names the one control a trail shows on that profile: the link states capture Home on a desktop
// and the Projects button on touch, and the collapse-button states capture the button on a desktop and the Forms link
// on touch (v1.38: the overflow trail's only link; the kit: the link of a trail that is not collapsed).
// Each cell is page layout (A15): one grid column of the cell's width with items at the top (.state-render html:5825,
// .case-example), which the kit fixture applies with the cell's measured width for the viewport.
const card = "#states .state-render:not(.hold-hover, .hold-focus, .hold-pressed) > nav.j3-crumbs";
const overflow = "#examples .case-example > nav.j3-crumbs.crumbs-overflow";
const kit = "#parity-breadcrumbs";
const kitOverflow = "#parity-breadcrumbs-overflow";
const link = { v138: `${card} > :is(a, button)`, kit: `${kit} :is(a, button)` };
const more = {
  v138: `${overflow} :is(.crumb-more-btn, a:only-of-type)`,
  kit: `${kitOverflow} :is(.j3-breadcrumbs-more, .j3-breadcrumbs-list:not(.j3-breadcrumbs-list--collapsed) a)`,
};

export default {
  id: "j3breadcrumbs",
  route: "/components/j3breadcrumbs/",
  v138: { hash: "j3breadcrumbs" },
  kit: {
    fixture: "/tests/browser/parity-skip-breadcrumbs.ts",
    component: "J3Breadcrumbs",
    props: {
      id: "parity-breadcrumbs",
      // The v1.38 States card's live trail.
      items: [{ label: "Home", href: "#home" }, { label: "Projects" }, { label: "Theme" }],
      // The v1.38 States card cell's width in CSS px, measured in Chromium on the pinned page at each viewport of the
      // Job C matrix ("412-touch": 412 px with touch); the same at every DPR and text scale. Page layout.
      cell: { 1440: 359, 1280: 359, 1024: 349, 412: 358, "412-touch": 362 },
      // The Examples section's overflow trail (html:24660), in its .case-example cell's width.
      also: [{
        id: "parity-breadcrumbs-overflow",
        items: [
          { label: "Theme", href: "#components" },
          { hidden: [{ label: "Components", href: "#components" }, { label: "Navigation", href: "#gallery-shell" }] },
          { label: "Forms", href: "#forms" },
          { label: "J3TimePicker" },
        ],
        cell: { 1440: 734, 1280: 734, 1024: 714, 412: 358, "412-touch": 362 },
      }],
    },
  },
  parts: { root: ":scope" },
  states: {
    rest: { inventory: "Default trail", drive: "rest", v138: card, kit },
    "link-rest": { inventory: "Default trail", drive: "rest", ...link },
    "link-hover": { inventory: "Default trail", drive: "hover", ...link },
    "link-focus": { inventory: "Focused link", drive: "focus", ...link },
    "overflow-rest": { inventory: "Default trail (collapsed levels)", drive: "rest", v138: overflow, kit: kitOverflow },
    "more-rest": { inventory: "Default trail (collapse button)", drive: "rest", ...more },
    "more-hover": { inventory: "Default trail (collapse button)", drive: "hover", ...more },
    "more-focus": { inventory: "Focused link (collapse button)", drive: "focus", ...more },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
