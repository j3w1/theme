// J3Badge against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 1: the page draws the four semantic badges (ok, warning, error, info) in #states .usage-spec;
// count badges inside J3Chip are covered in j3chip.mjs and in labels.spec.mjs.
const cluster = "#states .usage-spec[data-example=J3Badge] > .j3-cluster";

export default {
  id: "j3badge",
  route: "/components/j3badge/",
  v138: { hash: "j3badge" },
  kit: {
    fixture: "/tests/browser/parity-labels.ts",
    component: "J3Badge",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    ok: { inventory: "default: ok tone", drive: "rest", v138: `${cluster} > .j3-badge.ok`, kit: "#pl-badge-ok" },
    warn: { inventory: "default: warning tone", drive: "rest", v138: `${cluster} > .j3-badge.warn`, kit: "#pl-badge-warn" },
    danger: { inventory: "default: error tone", drive: "rest", v138: `${cluster} > .j3-badge.danger`, kit: "#pl-badge-danger" },
    info: { inventory: "default: info tone", drive: "rest", v138: `${cluster} > .j3-badge.info`, kit: "#pl-badge-info" },
  },
  allow: [],
};
