// J3WaitState against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 36 lists one state: waiting (centred), governed by decision 287 (centred both ways).
// In docs-site-v1.38.html, html:4491 tried to centre .j3-wait while layout.js:68 rendered .j3-notice.wait,
// leaving the v1.38 specimen left-aligned.
const v138 = "#states .usage-spec[data-example=J3WaitState] > .j3-notice.wait";
const kit = "#parity-waitstate";

export default {
  id: "j3waitstate",
  route: "/components/j3waitstate/",
  v138: { hash: "j3waitstate" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3WaitState",
    props: { id: "parity-waitstate" },
    width: "container",
  },
  parts: {
    root: ":scope",
    status: ".j3-status",
    message: "strong + span",
  },
  states: {
    waiting: {
      inventory: "waiting (centred)",
      drive: "rest",
      v138,
      kit,
      props: { state: "waiting", title: "Awaiting confirmation", message: "Lin is reviewing the shipment." },
    },
  },
  allow: [],
};
