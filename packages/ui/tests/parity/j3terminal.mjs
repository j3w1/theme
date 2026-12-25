// J3Terminal against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 15: Running (3 px bar), Exit 0 and Exit 1 in #states.
// All 300 captures match with 0 changed pixels and equal rects; only two ruled value-only root diffs exist (A41/D-069 and A50).
const stateUnit = (n, sel) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > ${sel}`;
const A41_COLOR =
  "Analyst A41 (D-069) + A50: v1.38 .j3-terminal sets #f2d6d8 while every rendered line uses #f6c1c3; v5 uses color.v5.terminal-text (#f6c1c3) for both with 0 changed pixels";
const A50_WRAP_LINE_HEIGHT =
  "Analyst A50 (A15 + A25): v1.38 .j3-terminal-wrap sets only position:relative and inherits line-height:1.6 from docs-page article.j3-prose (html:3113) while kit inherits J3Provider's A25 body line-height (18px at s1); wrapper holds no text, 0 changed pixels";

export default {
  id: "j3terminal",
  route: "/components/j3terminal/",
  v138: { hash: "j3terminal" },
  kit: {
    fixture: "/tests/browser/parity-diff-terminal.ts",
    component: "J3Terminal",
    width: "container",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    running: { inventory: "Running (3 px bar)", drive: "rest", v138: stateUnit(1, ".j3-terminal-wrap"), kit: "#pd-term-running" },
    "exit-0": { inventory: "Exit 0", drive: "rest", v138: stateUnit(2, ".j3-terminal"), kit: "#pd-term-exit-0" },
    "exit-1": { inventory: "Exit 1", drive: "rest", v138: stateUnit(3, ".j3-terminal"), kit: "#pd-term-exit-1" },
  },
  allow: [
    ...["exit-0", "exit-1"].map((state) => ({
      id: `a41-${state}-root-color`,
      ruling: A41_COLOR,
      cause: "Terminal root uses color.v5.terminal-text (#f6c1c3) matching every rendered line instead of v1.38's unused #f2d6d8 root colour (0 changed pixels).",
      removalTrigger: "permanent",
      state,
      part: "root",
      property: "color",
      v138: "rgb(242, 214, 216)",
      kit: "rgb(246, 193, 195)",
    })),
    ...[
      [0.8, "s0-8", "16.64px", "14.4px"],
      [1, "s1", "20.8px", "18px"],
      [1.15, "s1-15", "23.92px", "20.7px"],
      [1.3, "s1-3", "27.04px", "23.4px"],
      [2, "s2", "41.6px", "36px"],
    ].map(([scale, slug, v138, kit]) => ({
      id: `a50-running-wrap-line-height-${slug}`,
      ruling: A50_WRAP_LINE_HEIGHT,
      cause: "Running terminal wrapper inherits J3Provider body line-height instead of v1.38's docs article .j3-prose 1.6 line-height; wrapper holds no direct text (0 changed pixels).",
      removalTrigger: "permanent",
      state: "running",
      scale,
      part: "root",
      property: "line-height",
      v138,
      kit,
    })),
  ],
};
