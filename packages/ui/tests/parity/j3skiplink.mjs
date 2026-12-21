// J3SkipLink against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 12 names "At rest" and "Focused (first Tab)". The v1.38 page's States card draws a live skip link
// (href #components, "Skip to results") and a .state-render.hold-focus copy. By ruling A15 the held copy is state
// simulation and is never compared; both states use the live specimen and real input on both sides: at rest, and
// keyboard focus (focus(), then Shift+Tab and Tab). At rest the link is clipped to nothing, so its crop holds only the
// card around it and the comparison is its computed values.
// Its card is page layout (A15): .state-render is one grid column of the cell's width with items at the top (html:5825),
// and the card's own rules on the link (.state-render .j3-skip{position:relative}, html:5850; {inset:auto;
// max-width:100%;display:inline-flex;align-items:center}, html:5853; .state-render>.j3-skip{justify-self:start;
// width:fit-content;max-width:100%}, html:6154) take it out of its own absolute place at 4 px from the top-left of its
// positioned ancestor. The kit fixture applies the same cell and the same rules to the kit link's root; the link's
// own absolute place is asserted in packages/ui/tests/browser/skip-breadcrumbs.spec.mjs.
const live = "#states .state-render:not(.hold-hover, .hold-focus, .hold-pressed) > a.j3-skip";
const kit = "#parity-skip-link";

export default {
  id: "j3skiplink",
  route: "/components/j3skiplink/",
  v138: { hash: "j3skiplink" },
  kit: {
    fixture: "/tests/browser/parity-skip-breadcrumbs.ts",
    component: "J3SkipLink",
    props: {
      id: "parity-skip-link",
      // The v1.38 live specimen's href and text.
      href: "#components", label: "Skip to results",
      // The v1.38 States card cell's width in CSS px, measured in Chromium on the pinned page at each viewport of the
      // Job C matrix ("412-touch": 412 px with touch); the same at every DPR and text scale. Page layout.
      cell: { 1440: 359, 1280: 359, 1024: 349, 412: 358, "412-touch": 362 },
      layout: "position: relative; inset: auto; justify-self: start; width: fit-content; max-width: 100%",
    },
  },
  parts: { root: ":scope" },
  states: {
    rest: { inventory: "At rest", drive: "rest", v138: live, kit },
    focus: { inventory: "Focused (first Tab)", drive: "focus", v138: live, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
