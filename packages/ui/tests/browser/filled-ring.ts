import { createApp, h } from "vue";
import UI, { J3Button, J3ButtonGroup, J3Provider, J3SplitButton, J3Table, J3ToggleButton } from "../../src/index";

// #766: every place that draws the keyboard ring inside a button, with filled and unfilled buttons in it.
document.getElementById("app")!.hidden = true;
const target = document.body.appendChild(document.createElement("main"));
const split = (id: string, variant: "primary" | "danger" | "outline") =>
  h(J3SplitButton, { id, label: "Sync", variant, options: ["From a date"] });
const toggle = (id: string, variant: "primary" | "danger", modelValue: boolean) =>
  h(J3ToggleButton, { id, label: "Pin", variant, modelValue });
const cell = (child: unknown) => h("tr", null, [h("td", null, [child as never])]);

createApp(() => h(J3Provider, { style: "display:grid; justify-items:start; gap:16px; padding:16px" }, () => [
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
  ]),
  h(J3Table, { label: "Actions" }, () => h("tbody", null, [
    cell(h(J3Button, { id: "cell-secondary" }, () => "Open")),
    cell(h(J3Button, { id: "cell-primary", variant: "primary" }, () => "Pay")),
    cell(toggle("cell-danger-on", "danger", true)),
    cell(split("cell-split", "primary")),
    cell(h(J3ButtonGroup, { label: "Row" }, () => [h(J3Button, { id: "cell-group-primary", variant: "primary" }, () => "Send")])),
  ])),
])).use(UI).mount(target);
