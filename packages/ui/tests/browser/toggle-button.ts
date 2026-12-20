import { createApp, h, ref } from "vue";
import UI, { J3Button, J3ButtonGroup, J3Provider, J3ToggleButton } from "../../src/index";

document.getElementById("app")!.hidden = true;
const target = document.body.appendChild(document.createElement("main"));
const checked = ref(false);
const action = ref("");
const click = (name: string) => () => { action.value = name; };
createApp(() => h(J3Provider, { style: "display:grid; justify-items:start; gap:16px; padding:16px" }, () => [
  h(J3ToggleButton, { label: "Check", modelValue: checked.value, "onUpdate:modelValue": (v: boolean) => { checked.value = v; } }),
  h(J3ToggleButton, { label: "Locked", disabled: true, variant: "danger" }),
  h(J3ButtonGroup, { label: "History" }, () => [
    h(J3Button, { onClick: click("Back") }, () => "Back"),
    h(J3Button, { disabled: true, onClick: click("Next") }, () => "Next"),
    h(J3Button, { loading: true, onClick: click("Reload") }, () => "Reload"),
    h(J3ToggleButton, { label: "Pin", modelValue: true }),
  ]),
  h(J3ButtonGroup, { label: "Draft" }, () => [
    h(J3Button, null, () => "Undo"),
    h(J3Button, null, () => "Redo"),
    h(J3Button, { variant: "primary" }, () => "Save"),
  ]),
  h("output", action.value),
])).use(UI).mount(target);
