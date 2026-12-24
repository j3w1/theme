import { createApp, h, ref } from "vue";
import UI, { J3NumberField, J3Provider } from "../../src/index";

const limit = ref(1234);
const saved = ref<number>();

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));

// The form's data attributes choose how the app treats a reset.
function onReset(event: Event) {
  const { cancel, stop } = (event.target as HTMLFormElement).dataset;
  if (stop) event.stopPropagation();
  if (cancel) event.preventDefault();
  else if (saved.value !== undefined) limit.value = saved.value;
}

createApp(() =>
  h(J3Provider, null, () => h("form", { id: "limits", onReset }, [
    h(J3NumberField, { name: "limit", label: "Limit", min: -5000, max: 5000, modelValue: limit.value, "onUpdate:modelValue": (next: number) => { limit.value = next; } }),
    h(J3NumberField, { name: "boxes", label: "Boxes", min: 2, max: 9 }),
    h("button", { type: "reset" }, "Reset"),
    h("button", { type: "button", onClick: () => { saved.value = 2000; } }, "Save 2000"),
    h("output", { id: "model" }, String(limit.value)),
  ])),
).use(UI).mount(host);
