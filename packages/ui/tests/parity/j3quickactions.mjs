// J3QuickActions against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 41 draws Default row and Disabled (38%) in the page's States card (#states).
// With P5 (#221) kit.width: "container", the kit holder takes each .state-render cell's measured width
// across viewports and text scales.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-quick-actions`;
const kit = "#parity-quick-actions";

export default {
  id: "j3quickactions",
  route: "/components/j3quickactions/",
  v138: { hash: "j3quickactions" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3QuickActions",
    props: { id: "parity-quick-actions" },
    width: "container",
  },
  parts: {
    root: ":scope",
    // A212: the Request button, its icon circle and its label.
    request: ":scope > button:nth-child(4)",
    requestIcon: ":scope > button:nth-child(4) .j3-fin-icon",
    requestLabel: ":scope > button:nth-child(4) :is(.qa-label, .j3-quick-actions-label)",
  },
  states: {
    default: {
      inventory: "Default row",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {},
    },
    disabled: {
      inventory: "Disabled (38%)",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { disabled: true },
    },
  },
  allow: [],
};
