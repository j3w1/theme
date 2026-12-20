// J3Stat against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 4 draws Loaded, Loading skeleton, and Error in the page's States card (#states).
// - In #states, v1.38 applies page-scoped .state-render .j3-stat.framed { width: max-content; min-width: 160px } (html:2075)
//   and .stat-skel { width: 160px } (html:6121) plus <article class="j3-prose"> small { font-size: var(--font-caption) } (html:3502,
//   11 px vs unscoped .j3-stat > small 12 px, html:1573). Per A15, docs-page .state-render / .j3-prose rules never define the component;
//   the kit follows the unscoped component cascade. Reported, not allow-listed.
// - In #states unit 2 ("Loading skeleton"), v1.38's .stat-skel wrapper also inherits prose line-height (20.8 px vs J3Provider 18 px,
//   A25 / D-061) and omits background-color: var(--canvas) while framed J3Stat sets canvas black. Reported, not allow-listed.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > :first-child`;
const kit = "#parity-stat";

export default {
  id: "j3stat",
  route: "/components/j3stat/",
  v138: { hash: "j3stat" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Stat",
    props: { id: "parity-stat", framed: true },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    loaded: {
      inventory: "Loaded",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { label: "Components", value: 70 },
    },
    loading: {
      inventory: "Loading skeleton",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { loading: true },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { error: "Unavailable" },
    },
  },
  allow: [],
};
