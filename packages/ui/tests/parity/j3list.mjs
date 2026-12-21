// J3List against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 6: Clickable hover (#0d0707 lift) driven live on the real interactive row (never comparing the held
// .is-hover simulation, per A15), Current / selected, and Disabled (38%). Disabled under pointer (A31) cannot be
// driven by parity.mjs because v1.38 sets inert="" on disabled rows; it is verified directly in list.spec.mjs.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-list`;
const exList = "#example .usage-spec[data-example=J3List] > .j3-list";

export default {
  id: "j3list",
  route: "/components/j3list/",
  v138: { hash: "j3list" },
  kit: {
    fixture: "/tests/browser/parity-lists.ts",
    component: "J3List",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
    title: ":scope > :is(.j3-sort-row:nth-child(2), .j3-data-row) .j3-row-content > strong",
    action: ":scope > :is(.j3-sort-row:nth-child(2), .j3-data-row) .j3-row-action",
  },
  states: {
    active: { inventory: "Current / selected", drive: "rest", props: { specimen: "active" }, v138: stateUnit(2), kit: "#pl-list-active" },
    disabled: { inventory: "Disabled (38%)", drive: "rest", props: { specimen: "disabled" }, v138: stateUnit(3), kit: "#pl-list-disabled" },
    "list-rest": { inventory: "Sortable list (rest)", drive: "rest", props: { specimen: "example-row" }, v138: exList, kit: "#pl-list-example" },
    "list-hover": { inventory: "Clickable hover (#0d0707 lift)", drive: "hover", target: "action", props: { specimen: "example-row" }, v138: exList, kit: "#pl-list-example" },
    "list-focus": { inventory: "Clickable row (focus)", drive: "focus", target: "action", props: { specimen: "example-row" }, v138: exList, kit: "#pl-list-example" },
  },
  allow: [],
};
