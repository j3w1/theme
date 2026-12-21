// J3Thumbnail against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 13 draws Default, Hover (border #e53935) and Focus in the page's States card.
// Ruling A15 (Dec 19): rules scoped to docs-page containers (.usage-spec, .state-render, .demo-view, .thumb-set,
// .state-render.hold-*) are page layout and state simulation and never define the component. So every state uses
// the v1.38 Default specimen and real input on both sides: at rest, under a real pointer and under a real Tab. The
// held copy (.state-render.hold-hover, border var(--active)) is not compared; v1.38 has no :hover rule for a
// thumbnail, so its real hover keeps the rest border, and the kit keeps the inventory's red hover (A18 B4, entries below). The Default specimen's own card rules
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
  // A18 B4 (Dec 19): the inventory's hover border (#e53935, v5 active) stays, a named difference against the live
  // cascade only. v1.38 has no :hover rule for a thumbnail, so under a real pointer it keeps the line border. Touch
  // has no hover, so the entries are scoped to touch false. The pixel pins are the crops at every desktop profile and text scale.
  allow: [
    { id: "a18-b4-hover-border-top", ruling: "A18 B4: J3Thumbnail keeps the inventory's red hover border (v5 active); v1.38's real pointer keeps the line border", cause: "The inventory keeps a red hover border; v1.38 has no hover rule for a thumbnail, so its real pointer keeps the line border.", removalTrigger: "permanent", state: "hover", touch: false, part: "root", property: "border-top-color", v138: "rgb(72, 43, 43)", kit: "rgb(229, 57, 53)" },
    { id: "a18-b4-hover-border-right", ruling: "A18 B4: J3Thumbnail keeps the inventory's red hover border (v5 active); v1.38's real pointer keeps the line border", cause: "The inventory keeps a red hover border; v1.38 has no hover rule for a thumbnail, so its real pointer keeps the line border.", removalTrigger: "permanent", state: "hover", touch: false, part: "root", property: "border-right-color", v138: "rgb(72, 43, 43)", kit: "rgb(229, 57, 53)" },
    { id: "a18-b4-hover-border-bottom", ruling: "A18 B4: J3Thumbnail keeps the inventory's red hover border (v5 active); v1.38's real pointer keeps the line border", cause: "The inventory keeps a red hover border; v1.38 has no hover rule for a thumbnail, so its real pointer keeps the line border.", removalTrigger: "permanent", state: "hover", touch: false, part: "root", property: "border-bottom-color", v138: "rgb(72, 43, 43)", kit: "rgb(229, 57, 53)" },
    { id: "a18-b4-hover-border-left", ruling: "A18 B4: J3Thumbnail keeps the inventory's red hover border (v5 active); v1.38's real pointer keeps the line border", cause: "The inventory keeps a red hover border; v1.38 has no hover rule for a thumbnail, so its real pointer keeps the line border.", removalTrigger: "permanent", state: "hover", touch: false, part: "root", property: "border-left-color", v138: "rgb(72, 43, 43)", kit: "rgb(229, 57, 53)" },
    { id: "a20-b5-touch-height", ruling: "A20 B5: on a coarse pointer v1.38's hit-area rule (mobile.css:243) makes the root 120.5 px tall; the kit keeps the exact 4:3 box (j3w1 rule 223), so the bottom edge's row differs", cause: "v1.38's coarse-pointer hit area makes the thumbnail 120.5 px tall; the kit keeps the exact 4:3 box.", removalTrigger: "permanent", touch: true, part: "root", property: "height", v138: 120.5, kit: 120 },
  ],
};
