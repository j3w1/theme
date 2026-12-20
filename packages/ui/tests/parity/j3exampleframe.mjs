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
      ruling: "Analyst A71 (1d) / A50.2 / decision 293: Shiki Vue grammar scopes component tag J3Status as entity.name.tag (red #f07178) where v1.38 regex painted it violet (#d9a6ff)",
      cause: "Inside source-open <pre>, Shiki's Vue grammar emits entity.name.tag (#f07178) on J3Status (maxChannelDelta 135) where v1.38's regex painted it violet (#d9a6ff); all computed values, rects, bar, link, quotes, and attributes match v1.38.",
      removalTrigger: "permanent",
      scope: { states: ["source-open"] },
      count: 100,
    },
    {
      id: "a71-example-frame-touch-scrollbar",
      kind: "named",
      ruling: "Analyst A71 (2)+(3) / decision 134: J3ScrollArea hides its coarse-pointer horizontal scroll indicator at rest instead of v1.38's red rest thumb",
      cause: "On w412-touch scales 1.15/1.3/2 where source-open <pre> overflows horizontally, v1.38 painted a 4 px red thumb at rest below <pre> (maxChannelDelta 193) whereas J3ScrollArea hides its touch indicator until scrolled (decision 134); scrollbar-strip pixels only.",
      removalTrigger: "permanent",
      scope: { states: ["source-open"], widths: [412], scales: [1.15, 1.3, 2], touch: [true] },
      count: 12,
    },
    {
      id: "a78-example-frame-toggle-icon-dpr",
      kind: "named",
      ruling: "A78 (#430): J3Button omits v1.38's inner .label flex wrapper around its code SVG icon, shifting 2–3 anti-aliased edge pixels on the left point of the toggle's code icon at fractional DPR 1.25 and 1.5",
      cause: "Because J3Button places J3Icon outside the label span (#430, A78), the leftmost vertex of the toggle's code icon shifts by 2–3 sub-pixel edge pixels on DPR 1.25 and 1.5 captures (0 changed icon pixels at DPR 1 and 2).",
      removalTrigger: 430,
      scope: { states: ["source-open"], dprs: [1.25, 1.5] },
      count: 50,
    },
  ],
};
