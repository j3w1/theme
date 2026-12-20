// J3Prose against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 7 draws Standard (68 ch) and Compact (cards) in the page's States card: two article specimens
// holding the same sentence, the second with the unscoped .held-compact rule (12 / 18 px, 6 px padding), which is
// the component's own compact look, not a docs-page simulation. The kit side copies the sentence into the default
// slot and the class into the compact prop (parity-prose.ts, P5 parityInputs ["v138Class", "cell", "usage"]). Both
// specimens fill their States card cell (.state-render, html:5825), which is page layout (A15): the fixture applies
// the cell's layout and its measured width for the viewport, so the prose fills a box of the same width on both sides.
// Standard and Compact pass with equal values, equal rects and 0 changed pixels across the full Job C matrix
// (all 5 scales 0.8, 1, 1.15, 1.3, 2). Markdown renders fenced code through J3Code (A25.3(c), #296 closed).
// parts stays { root: ":scope" } because scripts/tooling/parity.mjs requires every listed part to match 1 node in
// every state, and Standard/Compact hold only text with zero child elements.
const card = "#states .state-render";
const kit = "#parity .j3-prose";

export default {
  id: "j3prose",
  route: "/components/j3prose/",
  v138: { hash: "j3prose" },
  kit: {
    fixture: "/tests/browser/parity-prose.ts",
    component: "J3Prose",
    props: {
      // The v1.38 States card cell's width in CSS px, measured in Chromium on the pinned page at each viewport of the
      // Job C matrix ("412-touch": 412 px with touch); the same at every DPR and at scales 0.8, 1 and 2.
      cell: { 1600: 359, 1440: 359, 1280: 359, 1024: 349, 412: 358, "412-touch": 362 },
      // The usage frame's content width (.usage-spec, one grid column), measured the same way.
      usage: { 1600: 734, 1440: 734, 1280: 734, 1024: 714, 412: 366, "412-touch": 362 },
    },
    copy: { slot: { part: "root", text: true }, v138Class: { part: "root", attribute: "class" } },
  },
  parts: { root: ":scope" },
  states: {
    standard: { inventory: "Standard (68 ch)", drive: "rest", v138: `${card} > .j3-prose:not(.held-compact)`, kit },
    compact: { inventory: "Compact (cards)", drive: "rest", v138: `${card} > .j3-prose.held-compact`, kit },
    // The Standard state with Markdown: v1.38's usage sample (heading, emphasis, links, list, inline code, quote,
    // fenced code, table, callout) in its usage frame; no v1.38 specimen holds a task item or a rule.
    markdown: { inventory: "Standard (68 ch)", drive: "rest", v138: "#example .usage-spec > .j3-prose", kit },
  },
  allow: [
    {
      id: "a25-3b-markdown-w412-s2-not-comparable",
      kind: "named",
      ruling: "A25.3(b) / A32.4: capture taller than the viewport",
      cause: "Not comparable (crop exceeds viewport): the 6 Markdown captures w412-dpr1-s2, w412-dpr1.25-s2, w412-dpr1.5-s2, w412-dpr2-s2, w412-touch-dpr1-s2, and w412-touch-dpr2-s2 are taller than the viewport, are reported apart, and never count as passing.",
      removalTrigger: "permanent",
      scope: { states: ["markdown"], widths: [412], dprs: [1, 1.25, 1.5, 2], scales: [2], touch: [false, true] },
      count: 6,
    },
  ],
};
