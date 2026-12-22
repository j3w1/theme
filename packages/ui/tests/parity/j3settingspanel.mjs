// J3SettingsPanel against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 19: Clean and Dirty (unsaved) in #states.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-panel`;

export default {
  id: "j3settingspanel",
  route: "/components/j3settingspanel/",
  v138: { hash: "j3settingspanel" },
  kit: {
    fixture: "/tests/browser/parity-settings-panel.ts",
    component: "J3SettingsPanel",
    width: "container",
    props: { title: "Notifications", switchLabel: "Updates", switchOn: true },
  },
  // Every part must exist in both states, so the unsaved bar is compared through the root's rectangle and pixels.
  parts: {
    root: ":scope",
    header: ":scope > :is(.j3-page-head, .j3-page-header)",
    title: ":scope h2",
    control: ':scope > [role="switch"]',
  },
  states: {
    clean: {
      inventory: "Clean",
      drive: "rest",
      v138: unit(1),
      kit: "#ps-panel",
      props: { unsaved: 0 },
    },
    dirty: {
      inventory: "Dirty (unsaved)",
      drive: "rest",
      v138: unit(2),
      kit: "#ps-panel",
      props: { unsaved: 2 },
    },
  },
  // No pins. Known cause of a difference: in the docs page `.j3-prose h2` adds 8 px above the title of both states
  // (docs-page scoped, A23.1), which is not a value of the component.
  allow: [],
};
