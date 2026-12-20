// J3MessageBubble against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C4 row 3 draws Incoming (#070303 via html:3420, Analyst A43.1), Sent and read (own #1a0908 + #6b2a28),
// and Square (controls: #actions slot with Approve/Hold and held status) in #states.
// All 12 default captures (w1440/1280/1024/412 DPR 1 s1) match every computed value and rect: square passes with
// 0 changed pixels at w1440 and w412; 9 captures show max channel delta 1 on antialiased rounded corners (A26.2);
// own-read at w1024 shows max channel delta 17 on the diagonal clip-path tail because v1.38's 3-column state-grid
// places column 2 at x=528.328125 and wholePixel applies a -0.328125 px relative paint shift on div.state-render
// (reproducing that shift drops max channel delta to 1). Left unpinned (allow: []) pending Analyst review.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-message`;

export default {
  id: "j3messagebubble",
  route: "/components/j3messagebubble/",
  v138: { hash: "j3messagebubble" },
  kit: {
    fixture: "/tests/browser/parity-messages.ts",
    component: "J3MessageBubble",
    props: { text: "Please confirm.", time: "15:20" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    incoming: {
      inventory: "Incoming (#0d0707)",
      drive: "rest",
      v138: unit(1),
      kit: "#pm-bubble-incoming",
      props: { id: "pm-bubble-incoming" },
    },
    "own-read": {
      inventory: "Sent and read",
      drive: "rest",
      v138: unit(2),
      kit: "#pm-bubble-own-read",
      props: { id: "pm-bubble-own-read", own: true, state: "read" },
    },
    square: {
      inventory: "Square (controls)",
      drive: "rest",
      v138: unit(3),
      kit: "#pm-bubble-square",
      props: { id: "pm-bubble-square", state: "held" },
    },
  },
  allow: [],
};
