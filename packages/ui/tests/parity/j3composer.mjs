// J3Composer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C4 row 4 draws Empty · mic, Typing · send, Sending, and Disabled (38%) in #states.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-compose`;

export default {
  id: "j3composer",
  route: "/components/j3composer/",
  v138: { hash: "j3composer" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Composer",
    props: { id: "parity-composer" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    "empty-mic": {
      inventory: "Empty · mic",
      drive: "rest",
      v138: unit(1),
      kit: "#parity-composer",
      props: {
        modelValue: "",
        emoji: true,
        attach: true,
        camera: true,
        voice: true,
      },
    },
    "typing-send": {
      inventory: "Typing · send",
      drive: "rest",
      v138: unit(2),
      kit: "#parity-composer",
      props: {
        modelValue: "Las cajas salen hoy.",
        emoji: true,
        attach: true,
        camera: true,
        voice: true,
      },
    },
    sending: {
      inventory: "Sending",
      drive: "rest",
      v138: unit(3),
      kit: "#parity-composer",
      props: {
        modelValue: "Las cajas salen hoy.",
        loading: true,
        attach: true,
      },
    },
    disabled: {
      inventory: "Disabled (38%)",
      drive: "rest",
      v138: unit(4),
      kit: "#parity-composer",
      props: {
        modelValue: "",
        disabled: true,
        attach: true,
        voice: true,
      },
    },
  },
  allow: [],
};
