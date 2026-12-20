// J3Drawer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 23 (Overlays > Dialogs): Right side (320 px) and Left side (320 px) in #states.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample.drawer-stage > section.j3-drawer`;
const kit = "#parity-drawer";
const A50_PROSE_LH =
  "Analyst A15 + A25 + A50.1 + A53 + A73(1): v1.38 section.inline-dialog.j3-drawer and .dialog-content inherit line-height 1.6 from docs article.j3-prose (html:3113) while kit inherits J3Provider body line-height (18px at s1); neither holds direct text (0 changed pixels)";
const A50_CAUSE =
  "Inline drawer root and content wrapper inherit J3Provider body line-height instead of v1.38 docs article .j3-prose 1.6 line-height; neither holds direct text (0 changed pixels).";
const LINE_HEIGHT_SCALES = [
  [0.8, "s0-8", "16.64px", "14.4px"],
  [1, "s1", "20.8px", "18px"],
  [1.15, "s1-15", "23.92px", "20.7px"],
  [1.3, "s1-3", "27.04px", "23.4px"],
  [2, "s2", "41.6px", "36px"],
];

export default {
  id: "j3drawer",
  route: "/components/j3drawer/",
  v138: { hash: "j3drawer" },
  kit: {
    fixture: "/tests/browser/parity-dialog-drawer.ts",
    component: "J3Drawer",
    width: "container",
    props: {
      id: "parity-drawer",
      open: true,
      body: "320 px",
      bodyKind: "small",
      stage: "drawer-state",
    },
  },
  parts: {
    root: ":scope",
    content: ":scope > div",
    header: ":scope > div > header",
    title: ":scope > div > header > h3",
    close: ":scope > div > header > button",
    body: ":is(.scrolled, .j3-scroll-area-content)",
    text: ":is(.scrolled, .j3-scroll-area-content) > small",
  },
  states: {
    rightSide: {
      inventory: "Right side (320 px)",
      drive: "rest",
      v138: stateUnit(1),
      kit,
      props: {
        side: "right",
        title: "Right",
      },
    },
    leftSide: {
      inventory: "Left side (320 px)",
      drive: "rest",
      v138: stateUnit(2),
      kit,
      props: {
        side: "left",
        title: "Left",
      },
    },
  },
  allow: [
    ...["root", "content"].flatMap((part) =>
      LINE_HEIGHT_SCALES.map(([scale, slug, v138, kitVal]) => ({
        id: `a50-prose-${part}-line-height-${slug}`,
        ruling: A50_PROSE_LH,
        cause: A50_CAUSE,
        removalTrigger: "permanent",
        state: "*",
        scale,
        part,
        property: "line-height",
        v138,
        kit: kitVal,
      })),
    ),
  ],
};
