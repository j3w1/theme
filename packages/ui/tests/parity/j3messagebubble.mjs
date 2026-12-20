// J3MessageBubble against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C4 row 3 draws Incoming (#070303 via html:3420, Analyst A43.1), Sent and read (own #1a0908 + #6b2a28),
// and Square (controls: #actions slot with Approve/Hold and held status) in #states.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-message`;

export default {
  id: "j3messagebubble",
  route: "/components/j3messagebubble/",
  v138: { hash: "j3messagebubble" },
  kit: {
    fixture: "/tests/browser/parity-messages.ts",
    component: "J3MessageBubble",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    incoming: { inventory: "Incoming (#0d0707)", drive: "rest", v138: unit(1), kit: "#pm-bubble-incoming" },
    "own-read": { inventory: "Sent and read", drive: "rest", v138: unit(2), kit: "#pm-bubble-own-read" },
    square: { inventory: "Square (controls)", drive: "rest", v138: unit(3), kit: "#pm-bubble-square" },
  },
  allow: [],
};
