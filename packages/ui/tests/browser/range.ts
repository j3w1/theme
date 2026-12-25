import { createApp, h, ref } from "vue";
import UI, { J3Field, J3Provider, J3Range } from "../../src/index";

const volume = ref(40);
const stepped = ref(50);
const inField = ref(60);

const target = document.body.appendChild(document.createElement("section"));
target.id = "ranges";
target.style.cssText = "padding: 24px; display: grid; gap: 20px; align-items: start; width: 420px";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() =>
  h(J3Provider, null, () => [
    h("button", { type: "button", class: "tab-anchor" }, "Before"),
    h(J3Range, {
      class: "rg-default",
      label: "Preview volume",
      modelValue: volume.value,
      "onUpdate:modelValue": (n: number) => { volume.value = n; },
    }),
    h(J3Range, {
      class: "rg-stepped",
      label: "Alert level",
      min: 0,
      max: 100,
      step: 5,
      unit: "%",
      modelValue: stepped.value,
      "onUpdate:modelValue": (n: number) => { stepped.value = n; },
    }),
    h(J3Range, {
      class: "rg-disabled",
      label: "Preview volume",
      modelValue: 40,
      disabled: true,
    }),
    h(J3Range, {
      class: "rg-readonly",
      label: "Locked gain",
      modelValue: 35,
      readonly: true,
    }),
    h(J3Range, {
      class: "rg-invalid",
      label: "Threshold",
      modelValue: 5,
      error: "Minimum threshold is 10.",
    }),
    h(J3Field, { class: "rg-field", label: "Field volume", hint: "0 to 100 %.", required: true }, () =>
      h(J3Range, {
        modelValue: inField.value,
        unit: "%",
        "onUpdate:modelValue": (n: number) => { inField.value = n; },
      }),
    ),
    h("div", { class: "rg-reflow-host", style: "width: 100%; max-width: 320px; padding: 0; margin: 0" }, [
      h(J3Range, {
        class: "rg-reflow-max",
        label: "Payload mass",
        min: 0,
        max: 2000000,
        modelValue: 2000000,
        unit: "kg",
      }),
      h(J3Range, {
        class: "rg-reflow-min",
        label: "Payload mass",
        min: 0,
        max: 2000000,
        modelValue: 0,
        unit: "kg",
      }),
    ]),
  ]),
).use(UI).mount(target);
