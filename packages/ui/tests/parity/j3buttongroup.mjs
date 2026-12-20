// A15: v1.38 state-demo.js renders live History groups. The state card aligns each at the start.
// The Visible labels example also compares the on and off toggle faces in the joined row.
const history = (index, name) => ({
  inventory: name + " member", drive: "rest",
  v138: `#states .state-unit:nth-child(${index}) > .state-render > .j3-button-group`,
  kit: "#parity-group-" + name,
});

export default {
  id: "j3buttongroup",
  route: "/components/j3buttongroup/",
  v138: { hash: "j3buttongroup" },
  kit: { fixture: "/tests/browser/parity-actions.ts", component: "J3ButtonGroup", props: { id: "parity-group" } },
  parts: { root: ":scope", first: ":scope > button:first-child", last: ":scope > button:last-child" },
  states: {
    default: history(1, "default"),
    disabled: history(2, "disabled"),
    busy: history(3, "busy"),
    toggles: { inventory: "On and off", drive: "rest", v138: "#examples .j3-button-group.toggle-sample", kit: "#parity-group-toggles" },
  },
  allow: [],
};
