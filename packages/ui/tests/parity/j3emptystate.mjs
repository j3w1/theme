// J3EmptyState against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 34 lists two states in the States card: Action card (decision 258 / A35) and Compact inline.
// Ruling A15 / A35: the final v1.38 cascade (html:3731 .j3-action-card.j3-notice.empty) draws Standard as the
// three-track action card (12 px padding, 1 px line border, canvas fill, vertically centred via align-content: center)
// and Compact inline (html:814/945/951/1227) as the 56 px frameless inline status row.
// Full matrix (200 captures): Standard passes 100/100 (0 changed px). Compact inline passes 80/100 (0 changed px
// across scales 0.8, 1, 1.15, 1.3); the 20 scale-2 captures differ only in title.height (16 vs 23) because a2.5 sets
// height: auto; min-height: 16px on .j3-status inside state titles so wrapped and 200%-scaled titles do not clip or
// overlap (reported, not allow-listed).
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
      inventory: "Action card (decision 258 / A35)",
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
