// J3Skeleton against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 33 draws Text lines and Avatar + pill in the page's States card (#states). Both sides run under the
// visual settings' reducedMotion: "reduce", where v1.38 and the kit stop the 2 s sweep and draw a static #160b0b base
// (D-057, A17, A25 G). With P5 (#221) kit.width: "container", the kit holder takes each .state-render cell's measured
// width across viewports. In the States card v1.38's root inherits the docs prose line-height (20.8 px) where
// J3Provider sets 18 px (A25 / D-061); reported, not allow-listed.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-skeleton`;
const kit = "#parity-skeleton";

export default {
  id: "j3skeleton",
  route: "/components/j3skeleton/",
  v138: { hash: "j3skeleton" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Skeleton",
    props: { id: "parity-skeleton", lines: 3 },
    width: "container",
  },
  parts: {
    root: ":scope",
    line1: ":scope > div > span:nth-child(1)",
  },
  states: {
    lines: { inventory: "Text lines", drive: "rest", v138: unit(1), kit },
    avatar: { inventory: "Avatar + pill", drive: "rest", v138: unit(2), kit, props: { avatar: true } },
  },
  allow: [],
};
