import { createApp, h, ref } from "vue";
import UI, { J3Field, J3Provider, J3RangeSlider } from "../../src/index";

const delay = ref<[number, number]>([20, 45]);
const stepped = ref<[number, number]>([20, 80]);
const inField = ref<[number, number]>([30, 70]);

const target = document.body.appendChild(document.createElement("section"));
target.id = "range-sliders";
target.style.cssText = "padding: 24px; display: grid; gap: 20px; align-items: start; width: 420px";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() =>
  h(J3Provider, null, () => [
    h("button", { type: "button", class: "tab-anchor" }, "Before"),
    h(J3RangeSlider, {
      class: "rs-default",
      label: "Reply delay (s)",
      modelValue: delay.value,
      "onUpdate:modelValue": (next: [number, number]) => { delay.value = next; },
    }),
    h(J3RangeSlider, {
      class: "rs-stepped",
      label: "Reply delay",
      min: 0,
      max: 100,
      step: 5,
      unit: "s",
      modelValue: stepped.value,
      "onUpdate:modelValue": (next: [number, number]) => { stepped.value = next; },
    }),
    h(J3RangeSlider, {
      class: "rs-disabled",
      label: "Reply delay",
      modelValue: [30, 70],
      unit: "s",
      disabled: true,
    }),
    h(J3Field, { class: "rs-field", label: "Working window", hint: "Bounds in seconds.", required: true }, () =>
      h(J3RangeSlider, {
        modelValue: inField.value,
        unit: "s",
        "onUpdate:modelValue": (next: [number, number]) => { inField.value = next; },
      }),
    ),
    h("div", { class: "rs-reflow-host", style: "width: 100%; max-width: 320px; padding: 0; margin: 0" }, [
      h(J3RangeSlider, {
        class: "rs-reflow-endpoints",
        label: "Shipment weight",
        min: 0,
        max: 2000000,
        modelValue: [0, 2000000],
        unit: "kg",
      }),
      h(J3RangeSlider, {
        class: "rs-reflow-long",
        label: "Shipment weight",
        min: 0,
        max: 2000000,
        modelValue: [1000000, 2000000],
        unit: "kg",
      }),
    ]),
  ]),
).use(UI).mount(target);
