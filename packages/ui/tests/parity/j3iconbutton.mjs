// J3IconButton against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 2 (j3w1/theme#220): Default, Hover (#0d0707 lift), Focus, Pressed, Busy (12 px arc), Disabled (38%).
// Specimens are the real buttons of the v1.38 j3iconbutton page (#j3iconbutton), never a constructed copy, in their
// own contexts (A15):
// - Standalone: the States card's Default (driven at rest, hover, focus and pressed), Busy (a secondary) and Disabled
//   specimens (.state-render, html:5826 justify-self:start and max-width:100%, layout only). The held copies
//   (.hold-hover, .hold-focus, .hold-pressed) are not compared.
// - Pressed as v1.38 draws it on its Pressed card is the toggled look (aria-pressed true): the Examples' standalone
//   toggle in its tooltip, driven at rest, hover, focus and pressed.
// - In a row (A18 B1): the Example's cluster with 8 px gaps (tertiary, secondary, a tertiary toggle at rest, tertiary
//   busy and tertiary disabled). Its holder is .usage-spec, layout only: no .usage-spec rule reaches a .btn's values.
// The busy arc's turn is one infinite animation; the tool's screenshot cancels it to its first frame on both sides.
// A disabled button takes no focus and no press.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .btn`;
const row = label => `#example .usage-spec .j3-cluster > .btn[aria-label="${label}"]`;
const live = ["rest", "hover", "focus", "pressed"];
const inventory = { rest: "Default", hover: "Hover (#0d0707 lift)", focus: "Focus", pressed: "Pressed" };

const states = {};
const add = (name, label, drive, v138, kit) => { states[name] = { inventory: label, drive, v138, kit }; };
for (const drive of live) add(`alone-${drive}`, `${inventory[drive]}, tertiary, standalone`, drive, unit(1), "#pib-default");
for (const drive of ["rest", "hover"]) {
  add(`busy-${drive}`, `Busy (12 px arc), secondary, standalone${drive === "hover" ? ", under the pointer" : ""}`, drive, unit(5), "#pib-busy");
  add(`disabled-${drive}`, `Disabled (38%), tertiary, standalone${drive === "hover" ? ", under the pointer" : ""}`, drive, unit(6), "#pib-disabled");
}
for (const drive of live) add(`toggle-${drive}`, `Pressed (toggled), ${inventory[drive].toLowerCase()}, standalone`, drive, "#examples .tip-example .btn", "#pib-toggle");
for (const [id, label, variant] of [["refresh", "Refresh", "tertiary"], ["copy", "Copy link", "secondary"]]) {
  for (const drive of live) add(`row-${id}-${drive}`, `${inventory[drive]}, ${variant}, in a row`, drive, row(label), `#pib-row-${id}`);
}
add("row-pin-rest", "Pressed (toggle off), tertiary, in a row", "rest", row("Pin panel"), "#pib-row-pin");
for (const drive of ["rest", "hover"]) {
  add(`row-busy-${drive}`, `Busy (12 px arc), tertiary, in a row${drive === "hover" ? ", under the pointer" : ""}`, drive, row("Saving"), "#pib-row-busy");
  add(`row-disabled-${drive}`, `Disabled (38%), tertiary, in a row${drive === "hover" ? ", under the pointer" : ""}`, drive, row("Unavailable"), "#pib-row-disabled");
}

export default {
  id: "j3iconbutton",
  route: "/components/j3iconbutton/",
  v138: { hash: "j3iconbutton" },
  kit: {
    // The v1.38 specimens' own markup is rebuilt there with J3IconButton, with their labels and icons.
    fixture: "/tests/browser/parity-icon-button.ts",
    component: "J3IconButton",
    props: {},
  },
  parts: { root: ":scope" },
  states,
  allow: [],
};
