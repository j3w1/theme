// J3Skeleton against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 33 draws Text lines and Avatar + pill in the page's States card (#states). Both sides run under the
// visual settings' reducedMotion: "reduce", where v1.38 and the kit stop the 2 s sweep and draw a static #160b0b base
// (D-057, A17, A25 G). With P5 (#221) kit.width: "container", the kit holder takes each .state-render cell's measured
// width across viewports. In the States card v1.38's root inherits the docs prose line-height (20.8 px) where
// J3Provider sets 18 px (A25 / D-061): exact entries in allow (A513), measured in hosted run 51670593041.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-skeleton`;
const kit = "#parity-skeleton";

const LINE_RULING = "Analyst A513 / A512.1 / A131(a) (permanent)";
const LINE_CAUSE =
  "v1.38's States card passes on the docs prose line height (A15/A53); the kit has J3Provider's 18 (A25/D-061)";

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
  allow: [
    { id: "a513-lines-root-line-height-s0-8", ruling: LINE_RULING, cause: LINE_CAUSE, removalTrigger: "permanent", state: "lines", scale: 0.8, part: "root", property: "line-height", v138: "16.64px", kit: "14.4px" },
    { id: "a513-avatar-root-line-height-s0-8", ruling: LINE_RULING, cause: LINE_CAUSE, removalTrigger: "permanent", state: "avatar", scale: 0.8, part: "root", property: "line-height", v138: "16.64px", kit: "14.4px" },
    { id: "a513-lines-root-line-height-s1", ruling: LINE_RULING, cause: LINE_CAUSE, removalTrigger: "permanent", state: "lines", scale: 1, part: "root", property: "line-height", v138: "20.8px", kit: "18px" },
    { id: "a513-avatar-root-line-height-s1", ruling: LINE_RULING, cause: LINE_CAUSE, removalTrigger: "permanent", state: "avatar", scale: 1, part: "root", property: "line-height", v138: "20.8px", kit: "18px" },
    { id: "a513-lines-root-line-height-s1-15", ruling: LINE_RULING, cause: LINE_CAUSE, removalTrigger: "permanent", state: "lines", scale: 1.15, part: "root", property: "line-height", v138: "23.92px", kit: "20.7px" },
    { id: "a513-avatar-root-line-height-s1-15", ruling: LINE_RULING, cause: LINE_CAUSE, removalTrigger: "permanent", state: "avatar", scale: 1.15, part: "root", property: "line-height", v138: "23.92px", kit: "20.7px" },
    { id: "a513-lines-root-line-height-s1-3", ruling: LINE_RULING, cause: LINE_CAUSE, removalTrigger: "permanent", state: "lines", scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" },
    { id: "a513-avatar-root-line-height-s1-3", ruling: LINE_RULING, cause: LINE_CAUSE, removalTrigger: "permanent", state: "avatar", scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" },
    { id: "a513-lines-root-line-height-s2", ruling: LINE_RULING, cause: LINE_CAUSE, removalTrigger: "permanent", state: "lines", scale: 2, part: "root", property: "line-height", v138: "41.6px", kit: "36px" },
    { id: "a513-avatar-root-line-height-s2", ruling: LINE_RULING, cause: LINE_CAUSE, removalTrigger: "permanent", state: "avatar", scale: 2, part: "root", property: "line-height", v138: "41.6px", kit: "36px" },
  ],
};
