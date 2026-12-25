// A15: live Check instances, never a simulated hold. The usage wrapper only aligns the button.
// v1.38 has no standalone latched Check. The Names toggle in j3buttongroup covers on at rest,
// and toggle-button.spec.mjs drives Check through on, hover and press after a real click.
const kit = "#parity-toggle";
const check = drive => ({ inventory: "Off, " + drive, drive, v138: "#example .j3-toggle-button", kit });

export default {
  id: "j3togglebutton",
  route: "/components/j3togglebutton/",
  v138: { hash: "j3togglebutton" },
  kit: { fixture: "/tests/browser/parity-actions.ts", component: "J3ToggleButton", props: { id: "parity-toggle" } },
  parts: { root: ":scope" },
  states: {
    off: check("rest"),
    hover: check("hover"),
    pressed: check("pressed"),
    focus: check("focus"),
    disabled: { inventory: "Disabled", drive: "rest", v138: "#states .j3-toggle-button", kit: kit + "-disabled" },
  },
  allow: [],
};
