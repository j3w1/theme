// J3Popover against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md; Analyst A421).
// Menu, Select, Multiselect and the two pickers draw their panel through J3Popover. The open state uses the live "Filter
// options" of the main example, with its two unticked checkboxes. The still panel under it is not used: v1.38's own
// closing rule hides it (A420), and its trigger stands so close that the closed state uses the States card's "Filter".
const live = "#example .usage-spec[data-example=J3Popover] > .j3-pop";
const trigger = `${live} > .j3-anchor > button`;

export default {
  id: "j3popover",
  route: "/components/j3popover/",
  v138: { hash: "j3popover" },
  kit: {
    fixture: "/tests/browser/parity-popover.ts",
    component: "J3Popover",
    props: { label: "Filter options" },
  },
  parts: {
    root: ":scope",
    // Every part exists once in both states: the two checkboxes of the open panel, or the closed trigger's text and arrow.
    first: ":scope :is(.j3-check, .j3-checkbox):first-child > button, :scope > :is(.label, .j3-button-label)",
    last: ":scope :is(.j3-check, .j3-checkbox):last-child > button, :scope :is(.j3-chevron, .j3-popover-chevron)",
  },
  states: {
    closed: {
      inventory: "Closed trigger", drive: "rest",
      v138: "#states .state-unit:nth-child(1) > .state-render .j3-pop > .j3-anchor > button",
      kit: ".j3-popover-trigger button",
      props: { label: "Filter" },
    },
    open: {
      inventory: "Open trigger (live Example, A421)", drive: "rest", scrollLayer: true,
      v138: `${live} > .j3-fly`,
      v138Open: { trigger, selector: `${live} > .j3-fly:popover-open`, whenHidden: true },
      kit: ".j3-popover-panel",
      props: { openPanel: true },
    },
  },
  allow: [
    {
      id: "a12-touch-sheet-scrim",
      ruling: "Analyst A12 (accepted D-055): phone sheets dim the page at 65 % like every dialog and drawer; compared by value under A168 (A421)",
      cause: "v1.38's popover sheet alone carried a local #0009 (60 %) backdrop; D-055 gives every scrim the one v5 backdrop role, rgb(0 0 0 / 65%).",
      removalTrigger: "permanent",
      state: "open",
      touch: true,
      part: "::backdrop",
      property: "background-color",
      v138: "rgba(0, 0, 0, 0.6)",
      kit: "rgba(0, 0, 0, 0.65)",
    },
  ],
};
