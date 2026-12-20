// J3Dialog against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 21 (Overlays > Dialogs): Standard (400 px) and Submitting (busy) in #states.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample > section.inline-dialog`;
const kit = "#parity-dialog";

export default {
  id: "j3dialog",
  route: "/components/j3dialog/",
  v138: { hash: "j3dialog" },
  kit: {
    fixture: "/tests/browser/parity-dialog-drawer.ts",
    component: "J3Dialog",
    width: "container",
    props: {
      id: "parity-dialog",
      open: true,
      stage: "dialog-state",
    },
  },
  parts: {
    root: ":scope",
    content: ":scope > div",
    header: ":scope > div > header",
    title: ":scope > div > header > h3",
    close: ":scope > div > header > button",
    body: ":is(.scrolled, .j3-scroll-area-content)",
    footer: ":scope > div > footer",
    cancel: ":scope > div > footer > button:first-child",
    confirm: ":scope > div > footer > button:last-child",
  },
  states: {
    standard: {
      inventory: "Standard (400 px)",
      drive: "rest",
      v138: stateUnit(1),
      kit,
      props: {
        title: "Save draft?",
        body: "Review the draft before saving.",
        cancelLabel: "Cancel",
        confirmLabel: "Save",
        confirmBusy: false,
      },
    },
    submitting: {
      inventory: "Submitting (busy)",
      drive: "rest",
      v138: stateUnit(2),
      kit,
      props: {
        title: "Publishing release",
        body: "Uploading j3w1-ui-5.0.0.tgz.",
        cancelLabel: "Cancel",
        confirmLabel: "Publish",
        confirmBusy: true,
      },
    },
  },
  allow: [],
};
