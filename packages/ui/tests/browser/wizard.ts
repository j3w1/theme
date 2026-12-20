import "../../../../fonts/fonts.css";
import { createApp, h, ref } from "vue";
import { J3Provider, J3Wizard } from "../../src/index";

const steps = ["Prepare", "Verify", "Send"];
const index = ref(0);
const incomplete = ref(0);
const disabled = ref(false);
const finished = ref(0);
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("div"));
createApp(() => h(J3Provider, { style: "width: 359px" }, () => [
  h(J3Wizard, {
    id: "flow", "aria-label": "Release", steps, modelValue: index.value,
    "onUpdate:modelValue": (value: number) => { index.value = value; },
    onFinish: () => { finished.value++; },
  }),
  h(J3Wizard, { id: "busy", "aria-label": "Validation", steps, modelValue: 1, busy: true }),
  h(J3Wizard, { id: "final", "aria-label": "Delivery", steps, modelValue: 2 }),
  h(J3Wizard, {
    "aria-label": "Incomplete", steps, modelValue: incomplete.value, disabled: disabled.value,
    "onUpdate:modelValue": (value: number) => {
      incomplete.value = value;
      disabled.value = true;
    },
  }),
  h("output", String(finished.value)),
])).mount(target);
