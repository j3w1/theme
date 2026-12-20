// J3Skeleton against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 33 draws Text lines and Avatar + pill in the page's States card (#states). Both sides run under the
// visual settings' reducedMotion: "reduce", where v1.38 and the kit stop the 2 s sweep and draw a static #160b0b base
// (D-057, A17, A25 G). On this pre-P5 parity harness, .state-render width varies by viewport while the fixture sizes
// the block to 359 px (the 1440 px cell width) until P5 passes containerWidth.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-skeleton`;

export default {
  id: "j3skeleton",
  route: "/components/j3skeleton/",
  v138: { hash: "j3skeleton" },
  kit: {
    fixture: "/tests/browser/parity-progress.ts",
    component: "J3Skeleton",
    props: {},
  },
  parts: {
    root: ":scope",
    line1: ":scope > div > span:nth-child(1)",
  },
  states: {
    lines: { inventory: "Text lines", drive: "rest", v138: unit(1), kit: "#pp-skel-lines" },
    avatar: { inventory: "Avatar + pill", drive: "rest", v138: unit(2), kit: "#pp-skel-avatar" },
  },
  allow: [],
};
