// J3MessageList against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C4 row 2 draws Typing indicator (D-070 color.v5.typing-pill #0d0707) and Jump to latest
// (D-071 color.v5.latest-count #9e1d1a on #f4eeee) in #states.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-messages`;
const kit = "#parity-message-list";
const sampleMessages = [{ id: 1, sender: "Lin", text: "Ships today.", time: "09:11" }];

export default {
  id: "j3messagelist",
  route: "/components/j3messagelist/",
  v138: { hash: "j3messagelist" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3MessageList",
    props: { id: "parity-message-list", height: 150, messages: sampleMessages },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    typing: {
      inventory: "Typing indicator",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { typing: "Lin" },
    },
    latest: {
      inventory: "Jump to latest",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { unreadCount: 3 },
    },
  },
  allow: [],
};
