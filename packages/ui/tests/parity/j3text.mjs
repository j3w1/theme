// J3Text against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 6 lists one state, default (layout only); the page draws it as three specimens, Standard, Bright and
// Violet (span.j3-text normal, bright, violet), and each is compared at rest. J3Text is not interactive, so it has no
// hover, focus or pressed state. Ruling A15: the specimens sit in the States card's .usage-spec, whose grid and
// padding are page layout; the tool places the kit span at the v1.38 span's own point, and both spans inherit their
// text size from where they sit (the .usage-spec 1rem / 1.384615rem body text, the provider's body text in the kit).
// The fixture parity-text.ts gives J3Text the tone the copied v1.38 class names, and the copied text.
const card = "#states .usage-spec[data-example=J3Text] > .j3-cluster";
const kit = "#parity-text";

export default {
  id: "j3text",
  route: "/components/j3text/",
  v138: { hash: "j3text" },
  kit: {
    fixture: "/tests/browser/parity-text.ts",
    component: "J3Text",
    props: { id: "parity-text" },
    copy: { text: { part: "root", text: true }, v138Class: { part: "root", attribute: "class" } },
  },
  parts: { root: ":scope" },
  states: {
    standard: { inventory: "default (layout only): Standard, tone normal", drive: "rest", v138: `${card} > .j3-text.normal`, kit },
    bright: { inventory: "default (layout only): Bright, tone bright", drive: "rest", v138: `${card} > .j3-text.bright`, kit },
    violet: { inventory: "default (layout only): Violet, tone violet", drive: "rest", v138: `${card} > .j3-text.violet`, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
