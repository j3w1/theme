// J3ExampleFrame against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 7: Source open in #states (#states .state-render > .example-frame).
export default {
  id: "j3exampleframe",
  route: "/components/j3exampleframe/",
  v138: { hash: "j3exampleframe" },
  kit: {
    fixture: "/tests/browser/parity-example-frame.ts",
    component: "J3ExampleFrame",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    bar: ":scope > :is(.example-bar, .j3-example-frame-bar)",
    toggle: ":scope > :is(.example-bar, .j3-example-frame-bar) > button",
    link: ":scope > :is(.example-bar, .j3-example-frame-bar) > a",
    code: ":scope > :is(.example-code, .j3-example-frame-code)",
  },
  states: {
    "source-open": {
      inventory: "Source open",
      drive: "rest",
      v138: "#states .state-render > .example-frame",
      kit: "#pe-source-open",
      props: {
        code: '<J3Status state="ok" label="Delivered" />',
        playground: "playground-j3status",
        expanded: true,
      },
    },
  },
  allow: [
    {
      id: "a71-example-frame-shiki-vue-tag-role",
      kind: "named",
      ruling: "Analyst A71 (1d) / A50.2 / decision 293: Shiki Vue grammar scopes component tag J3Status as entity.name.tag (red #f07178) and attribute quotes as punctuation.definition.string (muted #d4868b) where v1.38 regex painted them violet/green",
      cause: "Inside source-open <pre>, Shiki's Vue grammar emits entity.name.tag (#f07178) on J3Status and punctuation.definition.string (#d4868b) on attribute quotes; all values, rects, bar, toggle, link, and every pixel outside <pre> match v1.38.",
      removalTrigger: "permanent",
      scope: { states: ["source-open"] },
      count: 100,
    },
  ],
};
