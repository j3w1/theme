// J3Dialog against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 21 (Overlays > Dialogs): Standard (400 px) and Submitting (busy) in #states.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample > section.inline-dialog`;
const kit = "#parity-dialog";
const A50_PROSE_LH =
  "Analyst A15 + A25 + A50.1 + A53 + A73(1): v1.38 section.inline-dialog and .dialog-content inherit line-height 1.6 from docs article.j3-prose (html:3113) while kit inherits J3Provider body line-height (18px at s1); neither holds direct text (0 changed pixels)";
const A50_CAUSE =
  "Inline dialog root and content wrapper inherit J3Provider body line-height instead of v1.38 docs article .j3-prose 1.6 line-height; neither holds direct text (0 changed pixels).";
const LINE_HEIGHT_SCALES = [
  [0.8, "s0-8", "16.64px", "14.4px"],
  [1, "s1", "20.8px", "18px"],
  [1.15, "s1-15", "23.92px", "20.7px"],
  [1.3, "s1-3", "27.04px", "23.4px"],
  [2, "s2", "41.6px", "36px"],
];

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
