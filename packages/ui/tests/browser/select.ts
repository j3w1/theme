import { createApp, h, ref } from "vue";
import { J3Field, J3Provider, J3Select } from "../../src/index";

const options = ["Lin", { label: "Chen", disabled: true }, "Yu", "Café", "York"];
const model = ref<string | number | object>("Lin");
const branch = ref<string | number | object>();
const host = document.body.appendChild(document.createElement("section"));
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => h("div", { style: "display:grid;gap:16px;padding:16px" }, [
  h(J3Select, { id: "supplier", label: "Supplier", options, modelValue: model.value,
    "onUpdate:modelValue": (value: typeof model.value) => { model.value = value; } }),
  h(J3Select, { id: "invalid", label: "Supplier", options, error: "Check this value." }),
  h(J3Select, { id: "disabled", label: "Supplier", options, disabled: true, modelValue: "Lin" }),
  h(J3Field, { label: "City", required: true, hint: "Choose a city" }, () =>
    h(J3Select, { options, searchable: true, modelValue: model.value,
      "onUpdate:modelValue": (value: typeof model.value) => { model.value = value; } })),
  h(J3Select, { id: "long", label: "Branch", options: Array.from({ length: 80 }, (_, n) => "Branch " + n),
    modelValue: branch.value, "onUpdate:modelValue": (value: typeof model.value) => { branch.value = value; } }),
]))).mount(host);
