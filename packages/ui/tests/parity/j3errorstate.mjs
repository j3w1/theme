// J3ErrorState against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 35 lists two states in the States card: Block (details closed) and Inline one-line.
// Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways with 32 ch measure (v1.38 html:4491
// targeted .j3-error:not(.inline) while the docs demo rendered .j3-notice.error); exact parity allow entry is
// recorded after the host load hold lifts. Inline one-line matches v1.38 unchanged.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-notice.error`;
const kit = "#parity-errorstate";

export default {
  id: "j3errorstate",
  route: "/components/j3errorstate/",
  v138: { hash: "j3errorstate" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3ErrorState",
    props: { id: "parity-errorstate" },
    width: "container",
  },
  parts: {
    root: ":scope",
    icon: "svg",
    retry: "button:first-of-type",
  },
  states: {
    block: {
      inventory: "Block (details closed)",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { title: "Request failed", message: "Check the connection.", details: "504 Gateway Timeout", retry: true },
    },
    inline: {
      inventory: "Inline one-line",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { title: "Could not load metrics", inline: true, retry: true },
    },
  },
  allow: [],
};
