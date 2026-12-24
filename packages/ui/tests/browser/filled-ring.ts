import { createApp, h } from "vue";
import UI, { J3Button, J3ButtonGroup, J3Checkbox, J3ConfirmDialog, J3Provider, J3SplitButton, J3Switch, J3Table, J3TimePicker, J3ToggleButton } from "../../src/index";

// #766: every place that draws the keyboard ring inside a button, with filled and unfilled buttons in it.
document.getElementById("app")!.hidden = true;
const target = document.body.appendChild(document.createElement("main"));
const split = (id: string, variant: "primary" | "danger" | "outline") =>
  h(J3SplitButton, { id, label: "Sync", variant, options: ["From a date"] });
const toggle = (id: string, variant: "primary" | "danger", modelValue: boolean) =>
  h(J3ToggleButton, { id, label: "Pin", variant, modelValue });
const cell = (child: unknown) => h("tr", null, [h("td", null, [child as never])]);

const cells = () => [
  h(J3Button, { id: "cell-secondary" }, () => "Open"),
  h(J3Button, { id: "cell-primary", variant: "primary" }, () => "Pay"),
  toggle("cell-danger-on", "danger", true),
  split("cell-split", "primary"),
  h(J3ButtonGroup, { label: "Row" }, () => [h(J3Button, { id: "cell-group-primary", variant: "primary" }, () => "Send")]),
  h(J3Checkbox, { id: "cell-checked", label: "Paid", modelValue: true }),
  h(J3Checkbox, { id: "cell-mixed", label: "Some", modelValue: false, indeterminate: true }),
  h(J3Checkbox, { id: "cell-unchecked", label: "Open", modelValue: false }),
  h(J3Switch, { id: "cell-on", label: "Live", modelValue: true }),
  h(J3Switch, { id: "cell-off", label: "Test", modelValue: false }),
  h(J3TimePicker, { mode: "range", label: "Quiet hours", days: [0] }),
];
// An open confirm dialog makes the rest of the page inert, so it has a page of its own.
const confirm = () => [h(J3ConfirmDialog, { open: true, danger: true, title: "Delete it?", confirm: "Delete" })];
const only = new URLSearchParams(location.search).get("ring") === "confirm";

createApp(() => h(J3Provider, { style: "display:grid; justify-items:start; gap:16px; padding:16px" }, () => only ? [h(J3Table, { label: "Actions" }, () => h("tbody", null, confirm().map(cell)))] : [
  split("split-primary", "primary"),
  split("split-danger", "danger"),
  split("split-outline", "outline"),
  h(J3ButtonGroup, { label: "Draft" }, () => [
    h(J3Button, { id: "group-secondary" }, () => "Undo"),
    h(J3Button, { id: "group-primary", variant: "primary" }, () => "Save"),
    toggle("group-primary-on", "primary", true),
    toggle("group-danger-on", "danger", true),
    toggle("group-primary-off", "primary", false),
    toggle("group-danger-off", "danger", false),
    // Not a toggle: a plain primary button keeps its fill whatever the app's aria-pressed says.
    h(J3Button, { id: "group-primary-unpressed", variant: "primary", "aria-pressed": "false" }, () => "Send"),
  ]),
  h(J3Table, { label: "Actions" }, () => h("tbody", null, cells().map(cell))),
])).use(UI).mount(target);
