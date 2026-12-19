// J3Button against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 1 (j3w1/theme#200): every level at rest, hover, focus-visible and pressed, disabled, loading, the
// with-icon and icon-only forms, and the row look (A18 B1).
// Specimens are the real buttons of the v1.38 j3button page (#j3button), never a constructed copy, in their own
// contexts (A15): #examples is not a docs-page container, and its only rules on a button are the start alignment and
// max-width of .case-example > .btn, which the kit holder applies too.
// - Variants: the four levels in a cluster with 8 px gaps (primary with the save icon, danger with the trash icon),
//   so each is in a row (in-action-row) and shows the row look; driven at rest, hover, focus and pressed.
// - With an icon: a secondary button with the download icon, alone, so it shows the standalone look.
// - Standalone primary: the States card's Default specimen (.state-render, html:5826 justify-self:start and
//   max-width:100%, layout only, as for J3Thumbnail). The held copies and the anatomy figure (.hold-*) are not compared.
// - Busy: the four levels and an icon-only secondary in a row, at rest. The arc's turn is one infinite animation;
//   the tool's screenshot cancels it to its first frame on both sides and the kit stops it under the run's reduced
//   motion, so the crop compares the arc at its start position and the values compare the root.
// - Disabled: the four levels and an icon-only secondary in a row, at rest and under the pointer (A18 B2). A disabled
//   button takes no focus and no press.
// The page has no enabled icon-only J3Button: its enabled icon-only buttons sit in the code bars (.source-bar
// .code-actions), whose rules make them 20 px squares, so they are not specimens. The icon-only form is compared busy
// and disabled. The pressed drive is the tool's held mouse button; Space held is in button.spec.mjs.
const examples = "#examples .case-example";
const variants = `${examples} > div.j3-cluster:nth-of-type(1)`;
const busy = `${examples} > div.j3-cluster:nth-of-type(2)`;
const disabled = `${examples} > div.j3-cluster:nth-of-type(3)`;
const B2 = "A18 B2: a disabled button keeps its look under the pointer";
const levels = ["primary", "secondary", "tertiary", "danger"];
const live = ["rest", "hover", "focus", "pressed"];

const inventory = { rest: "Default", hover: "Hover", focus: "Focus-visible", pressed: "Pressed" };
const states = {};
const add = (name, label, drive, v138, kit) => { states[name] = { inventory: label, drive, v138, kit }; };
for (const level of levels) {
  for (const drive of live) add(`row-${level}-${drive}`, `${inventory[drive]}, ${level}, in a row`, drive, `${variants} > .btn.${level}`, `#pb-row-${level}`);
}
for (const drive of live) {
  add(`alone-secondary-${drive}`, `${inventory[drive]}, secondary with an icon, standalone`, drive, `${examples} > button.btn.secondary`, "#pb-alone-secondary");
  add(`alone-primary-${drive}`, `${inventory[drive]}, primary, standalone`, drive,
    "#states .state-render:not(.hold-hover, .hold-focus, .hold-pressed) > .btn.primary", "#pb-alone-primary");
}
for (const level of levels) {
  add(`busy-${level}`, `Loading, ${level}, in a row`, "rest", `${busy} > .btn.${level}:not(.icon-only)`, `#pb-busy-${level}`);
}
add("busy-icon-only", "Loading, icon-only secondary, in a row", "rest", `${busy} > .btn.secondary.icon-only`, "#pb-busy-icon");
for (const level of levels) {
  for (const drive of ["rest", "hover"]) {
    add(`disabled-${level}-${drive}`, `Disabled${drive === "hover" ? " under the pointer" : ""}, ${level}, in a row`, drive,
      `${disabled} > .btn.${level}:not(.icon-only)`, `#pb-disabled-${level}`);
  }
}
for (const drive of ["rest", "hover"]) {
  add(`disabled-icon-only-${drive}`, `Disabled${drive === "hover" ? " under the pointer" : ""}, icon-only secondary, in a row`, drive,
    `${disabled} > .btn.secondary.icon-only`, "#pb-disabled-icon");
}

export default {
  id: "j3button",
  route: "/components/j3button/",
  v138: { hash: "j3button" },
  kit: {
    // The v1.38 specimens' own markup is rebuilt there with J3Button, with their labels and icons.
    fixture: "/tests/browser/parity-button.ts",
    component: "J3Button",
    props: {},
  },
  parts: { root: ":scope" },
  states,
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  // A18 B2: v1.38's .btn:disabled:hover turns a disabled secondary or danger label rose under the pointer (a mockup
  // leak); the kit keeps the disabled look, as spec button.states says (no fill or hover when disabled).
  allow: [
    ...["disabled-secondary-hover", "disabled-icon-only-hover"].map(state => (
      { ruling: B2, state, part: "root", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(255, 162, 167)" })),
    { ruling: B2, state: "disabled-danger-hover", part: "root", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(240, 113, 120)" },
  ],
};
