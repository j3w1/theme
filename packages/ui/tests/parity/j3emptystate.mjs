// J3EmptyState against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 34 lists two states in the States card: Standard (28 / 16 px) and Compact inline.
// Ruling A15 / A35: the final v1.38 cascade (html:3731 .j3-action-card.j3-notice.empty) draws Standard as the
// three-track action card (12 px padding, 1 px line border, canvas fill, vertically centred via align-content: center)
// and Compact inline (html:814/945/951/1227) as the 56 px frameless inline status row.
// Standard passes 4/4 (0 changed px). Compact inline differs only by 0.015625 px on title width (104 vs 103.984375,
// 4 changed px, max channel delta 2) inherited from shipped C0 J3Status's `height: calc(9em / 11.5)` glyph; reported,
// not allow-listed (shipped C0 J3Status is reused unchanged).
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-notice.empty`;
const kit = "#parity-emptystate";

export default {
  id: "j3emptystate",
  route: "/components/j3emptystate/",
  v138: { hash: "j3emptystate" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3EmptyState",
    props: { id: "parity-emptystate" },
    width: "container",
  },
  parts: {
    root: ":scope",
    title: "strong",
  },
  states: {
    standard: {
      inventory: "Standard (28 / 16 px)",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { title: "No documents", message: "Add a document to get started." },
    },
    inline: {
      inventory: "Compact inline",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { title: "No documents", inline: true },
    },
  },
  allow: [],
};
