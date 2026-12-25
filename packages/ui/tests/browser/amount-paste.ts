import { createApp, h, ref } from "vue";
import UI, { J3AmountField, J3FxConverter, J3Provider } from "../../src/index";

const amount = ref(45);
const converted = ref(45);
(window as unknown as { getPasted: () => number[] }).getPasted = () => [amount.value, converted.value];

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.createElement("div");
target.id = "amount-paste-fixture";
document.body.append(target);

createApp(() => h(J3Provider, null, () => h("div", { style: "display: grid; gap: 16px; max-width: 360px; padding: 16px" }, [
  h("div", { id: "paste-amount" }, [h(J3AmountField, {
    modelValue: amount.value,
    currency: "EUR",
    pasteLocale: "de-DE",
    "onUpdate:modelValue": (value: number) => { amount.value = value; },
  })]),
  h("div", { id: "paste-converter" }, [h(J3FxConverter, {
    amount: converted.value,
    from: "EUR",
    to: "EUR",
    feePct: 0.25,
    asOf: "14:02",
    source: "Desk quote",
    ageMinutes: 3,
    pasteLocale: "de-DE",
    "onUpdate:amount": (value: number) => { converted.value = value; },
  })]),
]))).use(UI).mount(target);
