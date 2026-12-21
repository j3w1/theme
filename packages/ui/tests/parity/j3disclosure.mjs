// J3Disclosure against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 17 draws, in the page's States card: Closed, Open and Disabled (38%), each Details with
// body "No unresolved changes.". Hover and keyboard focus are driven by real input on the Closed specimen.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-fold`;
const kit = "#parity-disclosure";

export default {
  id: "j3disclosure",
  route: "/components/j3disclosure/",
  v138: { hash: "j3disclosure" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Disclosure",
    width: "container",
    props: { id: "parity-disclosure", label: "Details", open: false, disabled: false },
    slot: "No unresolved changes.",
  },
  parts: {
    root: ":scope",
    button: ":scope > button",
    title: ":scope > button > span:first-child",
    chevron: ":scope > button > span:last-child",
  },
  states: {
    closed: { inventory: "Closed", drive: "rest", v138: unit(1), kit },
    open: { inventory: "Open", drive: "rest", v138: unit(2), kit, props: { open: true } },
    hover: { inventory: "Hover on trigger (Closed specimen)", drive: "hover", target: "button", v138: unit(1), kit },
    focus: { inventory: "Focus on trigger (Closed specimen)", drive: "focus", target: "button", v138: unit(1), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
  },
  allow: [],
};
