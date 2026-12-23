// J3Composer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C4 row 4 draws Empty · mic, Typing · send, Sending, and Disabled (38%) in #states.
const A82 = "Analyst A82 / A113.3 (.j3-prose line-height leak, permanent)";
const A82_CAUSE = "The v1.38 docs article (.j3-prose, line-height 1.6) sets the specimen root's line-height; the component keeps the 18 px UI line height. Value only: the entry allows no pixels.";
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
    field: "textarea",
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
  allow: [
    { id: "a82-root-line-height-s0-8", ruling: A82, cause: A82_CAUSE, removalTrigger: "permanent", scale: 0.8, part: "root", property: "line-height", v138: "16.64px", kit: "14.4px" },
    { id: "a82-root-line-height-s1", ruling: A82, cause: A82_CAUSE, removalTrigger: "permanent", scale: 1, part: "root", property: "line-height", v138: "20.8px", kit: "18px" },
    { id: "a82-root-line-height-s1-15", ruling: A82, cause: A82_CAUSE, removalTrigger: "permanent", scale: 1.15, part: "root", property: "line-height", v138: "23.92px", kit: "20.7px" },
    { id: "a82-root-line-height-s1-3", ruling: A82, cause: A82_CAUSE, removalTrigger: "permanent", scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" },
    { id: "a82-root-line-height-s2", ruling: A82, cause: A82_CAUSE, removalTrigger: "permanent", scale: 2, part: "root", property: "line-height", v138: "41.6px", kit: "36px" },
  ],
};
