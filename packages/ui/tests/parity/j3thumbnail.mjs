// J3Thumbnail against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 13 draws Default, Hover (border #e53935) and Focus in the page's States card.
// Rest and focus use the v1.38 Default specimen, at rest and under a real Tab. v1.38 has no :hover rule for a
// thumbnail: a real pointer leaves its border unchanged, and the card draws hover only with its held copy
// (.hold-hover). So hover compares that held copy with the kit under a real pointer.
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
    hover: { inventory: "Hover (border #e53935)", drive: { v138: "rest", kit: "hover" }, v138: `${card}.hold-hover > .j3-thumb`, kit },
    focus: { inventory: "Focus", drive: "focus", v138: specimen, kit },
  },
  // Each expected difference names its ruling; an entry that matches nothing fails the run.
  allow: [],
};
