// C1 row 3: J3SplitButton against the pinned v1.38 docs page (#j3splitbutton).
// Specimens are the real split buttons in #example:
// - nth-of-type(1): primary "Sync now" (options: From a date, Full history)
// - nth-of-type(3): outline "Study" (options: Study new, Re-study)
// Analyst A121 (j3w1/theme#388):
// - R1: the frame follows v1.38 as built (1 px structure at rest, control red only while open).
// - R2: the primary trigger under the pointer with the menu closed takes the intended active red; v1.38 paints the
//   selected fill because html:3516 outranks html:3613. Permanent named entry on the trigger's background only.
// - R3: the chevron is heading white on the primary and danger fills (html:3798); decision 223's rose chevron is
//   the outline split button's, and both specimens below check it.
// - R4: the primary main half's focus ring sits 1 px inside it (A14); v1.38 draws it 1 px outside because
//   html:1521 outranks html:3596. Permanent named entry on the ring's offset only; its colour and width must match.
// - R5 (A47.2): v1.38's page draws no danger, disabled, loading or menu-open split button. Those states are verified
//   against the v1.38 cascade values in packages/ui/tests/split-button.test.ts and
//   packages/ui/tests/browser/split-button.spec.mjs, never reported here as passing.
// - R6: the second example ("Refresh", icon-only) uses an example-local glyph (data.js exGlyph, docs content per
//   A15); the kit example uses the rotate icon. It is not compared here.
const primaryV138 = "#example .j3-split-button:nth-of-type(1)";
const outlineV138 = "#example .j3-split-button:nth-of-type(3)";
const kit = "#parity-split-button";

const primaryProps = {
  label: "Sync now",
  variant: "primary",
  options: ["From a date", "Full history"],
};
const outlineProps = {
  label: "Study",
  variant: "outline",
  options: ["Study new", "Re-study"],
};

export default {
  id: "j3splitbutton",
  route: "/components/j3splitbutton/",
  v138: { hash: "j3splitbutton" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3SplitButton",
    props: { id: "parity-split-button", ...primaryProps },
  },
  parts: {
    root: ":scope",
    main: ":scope > button:first-child",
    trigger: 'button[aria-haspopup="menu"]',
    chevron: 'button[aria-haspopup="menu"] svg',
  },
  states: {
    "primary-rest": {
      inventory: "Primary · rest",
      drive: "rest",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-hover-main": {
      inventory: "Primary · hover main half",
      drive: "hover",
      target: "main",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-pressed-main": {
      inventory: "Primary · pressed main half",
      drive: "pressed",
      target: "main",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-hover-trigger": {
      inventory: "Primary · hover trigger half (A121 R2)",
      drive: "hover",
      target: "trigger",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-pressed-trigger": {
      inventory: "Primary · pressed trigger half",
      drive: "pressed",
      target: "trigger",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-focus-main": {
      inventory: "Primary · keyboard focus main (A121 R4)",
      drive: "focus",
      target: "main",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-focus-trigger": {
      inventory: "Primary · keyboard focus trigger",
      drive: "focus",
      target: "trigger",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "outline-rest": {
      inventory: "Outline · rest",
      drive: "rest",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-hover-main": {
      inventory: "Outline · hover main half",
      drive: "hover",
      target: "main",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-hover-trigger": {
      inventory: "Outline · hover trigger half",
      drive: "hover",
      target: "trigger",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-pressed-main": {
      inventory: "Outline · pressed main half",
      drive: "pressed",
      target: "main",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-pressed-trigger": {
      inventory: "Outline · pressed trigger half",
      drive: "pressed",
      target: "trigger",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-focus-main": {
      inventory: "Outline · keyboard focus main",
      drive: "focus",
      target: "main",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-focus-trigger": {
      inventory: "Outline · keyboard focus trigger",
      drive: "focus",
      target: "trigger",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
  },
  allow: [],
};
