// J3NodeChip against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 21 has one state rendered via #states .usage-spec[data-example=J3NodeChip] > button.j3-node
// (Usage.vue:507-511: density="compact", state="working", selected=false, with title/state/time/meta/counts slots).
const v138 = "#states .usage-spec[data-example=J3NodeChip] > button.j3-node";
const kit = "#pg-nodechip";

export default {
  id: "j3nodechip",
  route: "/components/j3nodechip/",
  v138: { hash: "j3nodechip" },
  kit: {
    fixture: "/tests/browser/parity-graph.ts",
    component: "J3NodeChip",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
    body: ".j3-node-body, .j3-node-chip-body",
  },
  states: {
    default: {
      inventory: "Default",
      drive: "rest",
      v138,
      kit,
    },
  },
  allow: [],
};
