// C1 row 6. A15: use the live button for hover, pressed and keyboard focus, never the
// page's hold-* pictures. The button itself is the focus target and the crop root.
// P5 reads each state's props. The earlier runner can drive the four icon-only input states.
const specimen = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-copy > button`;
const states = {};
for (const showLabel of [false, true]) {
  const prefix = showLabel ? "label" : "icon";
  const name = showLabel ? "Labelled" : "Icon-only";
  const start = showLabel ? 7 : 1;
  const props = showLabel ? { showLabel, text: "# Page" } : {};
  const add = (key, description, index, drive, extra = {}) => {
    states[`${prefix}-${key}`] = {
      inventory: `${name} · ${description}`, drive, v138: specimen(start + index), kit: "#parity-copy > button",
      props: { ...props, ...extra },
    };
  };
  add("rest", "rest", 0, "rest");
  add("hover", "hover", 0, "hover");
  add("pressed", "pressed", 0, "pressed");
  add("focus", "keyboard focus", 0, "focus");
  add("copied", showLabel ? "copied (no tooltip)" : "copied", 3, "rest", { state: "copied" });
  add("failed", "failed", 4, "rest", { state: "error" });
  add("disabled", "disabled (38%)", 5, "rest", { disabled: true });
}

export default {
  id: "j3copybutton",
  route: "/components/j3copybutton/",
  v138: { hash: "j3copybutton" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3CopyButton",
    props: { id: "parity-copy", text: "var(--color-v5-primary)" },
    copy: { label: { part: "root", attribute: "aria-label" } },
    // A15, A73.3: the kit fills the same States cell as v1.38.
    width: "container",
  },
  parts: { root: ":scope", icon: "svg" },
  states,
  allow: [],
};
