// J3Thumbnail against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 13 draws Default, Hover (border #e53935) and Focus in the page's States card.
// Ruling A15 (Dec 19): rules scoped to docs-page containers (.usage-spec, .state-render, .demo-view, .thumb-set,
// .state-render.hold-*) are page layout and state simulation and never define the component. So every state uses
// the v1.38 Default specimen and real input on both sides: at rest, under a real pointer and under a real Tab. The
// held copy (.state-render.hold-hover, border var(--active)) is not compared; v1.38 has no :hover rule for a
// thumbnail, so its real hover keeps the rest border. The Default specimen's own card rules
// (.state-render>.j3-thumb justify-self:start and max-width:100%, .state-render .j3-thumb height:auto, html:5826-5827)
// equal the unscoped cascade (max-width 100% and height auto at html:972) or are the start alignment the kit
// fixture's holder applies too, so the card adds no value on either side.
const card = "#states .state-render";
const specimen = `${card}:not(.hold-hover, .hold-focus, .hold-pressed) > .j3-thumb`;
const kit = "#parity-thumbnail";

export default {
  id: "j3thumbnail",
  route: "/components/j3thumbnail/",
  v138: { hash: "j3thumbnail" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Thumbnail",
    props: { id: "parity-thumbnail" },
    // The same image bytes and name as the v1.38 specimen.
    copy: { src: { part: "image", attribute: "src" }, alt: { part: "image", attribute: "alt" } },
  },
  parts: { root: ":scope", image: ":scope > img" },
  states: {
    rest: { inventory: "Default", drive: "rest", v138: specimen, kit },
    hover: { inventory: "Hover (border #e53935)", drive: "hover", v138: specimen, kit },
    focus: { inventory: "Focus", drive: "focus", v138: specimen, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
