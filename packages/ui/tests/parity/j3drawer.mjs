// J3Drawer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 23 (Overlays > Dialogs): Right side (320 px) and Left side (320 px) in #states.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample.drawer-stage > section.j3-drawer`;
const kit = "#parity-drawer";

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
  allow: [],
};
