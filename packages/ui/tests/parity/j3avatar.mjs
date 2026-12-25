// J3Avatar against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Analyst A33 (msg_e9a5e0202f3a): v1.38's J3Avatar has no tone prop (layout.js:341); #states card 3 ("Alt tint")
// applies the docs-only consumer demo class .alt-avatar (#1a0c0c, !important; state-demo.js:72, docs-site-v1.38.html:2083)
// excluded by A15. Drop 'Alt tint' as a component state (no new role for #1a0c0c, no prop). J3Avatar's states are
// small (24 px), medium (32 px), and presence.
// The pinned docs-site-v1.38.html#j3avatar renders live v1.38 specimens for small (#states card 1) and medium
// (#states card 2); its #examples "Avatar stack with presence ring" uses consumer demo classes (.avatar-stack > .is-online)
// rather than J3Avatar's presence prop, so no v1.38 presence-dot specimen exists on the page (all four presence dot
// shapes/colours are verified directly against v1.38's .j3-avatar .presence cascade rules in labels.spec.mjs).
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-avatar`;

export default {
  id: "j3avatar",
  route: "/components/j3avatar/",
  v138: { hash: "j3avatar" },
  kit: {
    fixture: "/tests/browser/parity-labels.ts",
    component: "J3Avatar",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    small: { inventory: "Small (24 px)", drive: "rest", v138: stateUnit(1), kit: "#pl-avatar-24" },
    medium: { inventory: "Medium (32 px)", drive: "rest", v138: stateUnit(2), kit: "#pl-avatar-32" },
  },
  allow: [],
};
