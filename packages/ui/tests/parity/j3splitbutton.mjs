// C1 row 3: J3SplitButton against the pinned v1.38 docs page (#j3splitbutton).
// Specimens are the real split buttons in #example:
// - nth-of-type(1): primary "Sync now" (options: From a date, Full history)
// - nth-of-type(3): outline "Study" (options: Study new, Re-study)
// Note: nth-of-type(2) ("Refresh", icon="refresh", icon-only) uses an icon present in v1.38's extra
// icon table that is not yet in @j3w1/ui's paths.json, and v1.38 has CSS specificity leaks on primary
// trigger hover (html:3516 beats :3613) and primary main focus offset (html:1521 beats :3596);
// menu-open popup wiring lands in part 2 after J3Menu (#465). Those states are tested directly in
// packages/ui/tests/browser/split-button.spec.mjs.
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
