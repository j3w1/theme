// J3DescriptionList against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 9 draws Default (selectable="all" on hashes) and Loading skeleton in the page's States card (#states),
// plus the clean 4-row #example specimen without docs-page state classes.
// - In #states unit 1 ("Default"), v1.38 adds the docs-only class .dl-v119 (html:6413, .dl-v119 dd:last-of-type { color: var(--green) })
//   on "✓ verified"; per A15, docs-page demo classes never define the component (the component cascade sets .j3-facts dd to var(--text),
//   html:3017, verified at 0 changed px on #example). Reported, not allow-listed.
// - In #states unit 2 ("Loading skeleton"), v1.38's root inherits the docs prose line-height (20.8 px) where J3Provider sets 18 px
//   (A25 / D-061), matching j3skeleton.mjs (0 changed px). Reported, not allow-listed.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > :first-child`;
const example = "#example .usage-spec[data-example=J3DescriptionList] > .j3-facts";
const kit = "#parity-description-list";

export default {
  id: "j3descriptionlist",
  route: "/components/j3descriptionlist/",
  v138: { hash: "j3descriptionlist" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3DescriptionList",
    props: { id: "parity-description-list" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    example: {
      inventory: 'Default (selectable="all" on hashes): #example',
      drive: "rest",
      v138: example,
      kit,
      props: {
        items: {
          Package: "@j3w1/ui · 5.0.0 proposal",
          Tarball: "j3w1-ui-5.0.0.tgz",
          Format: "Vue 3.5 components",
          Dependencies: "Vue ^3.5 peer",
        },
        selectable: "all",
      },
    },
    default: {
      inventory: 'Default (selectable="all" on hashes)',
      drive: "rest",
      v138: unit(1),
      kit,
      props: { items: { Commit: "cd721daf", Status: "✓ verified" }, selectable: "all" },
    },
    loading: {
      inventory: "Loading skeleton",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { loading: true },
    },
  },
  allow: [],
};
