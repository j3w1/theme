import { createApp, h, ref } from "vue";
import UI, { J3CurrencyCoin, J3Money, J3Provider } from "../../src/index";

const liveAmount = ref(100);
const liveMasked = ref(false);
const liveDisabled = ref(false);
const reducedAmount = ref(100);
const state = window as unknown as {
  setLiveAmount: (n: number) => void;
  setLiveMasked: (v: boolean) => void;
  setLiveDisabled: (v: boolean) => void;
  setReducedAmount: (n: number) => void;
};
state.setLiveAmount = (n: number) => { liveAmount.value = n; };
state.setLiveMasked = (v: boolean) => { liveMasked.value = v; };
state.setLiveDisabled = (v: boolean) => { liveDisabled.value = v; };
state.setReducedAmount = (n: number) => { reducedAmount.value = n; };

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "money";
createApp(() => h(J3Provider, null, () => h("div", { id: "body", style: "padding: 24px; display: grid; gap: 16px; justify-items: start; max-width: 100%" }, [
  // J3Money inventory states (C3 row 37).
  h("div", { id: "money-states", style: "display: flex; flex-wrap: wrap; gap: 16px; max-width: 100%" }, [
    h(J3Money, { id: "m-inflow", amount: 1240, signed: true }),
    h(J3Money, { id: "m-outflow", amount: -318.5, signed: true }),
    h(J3Money, { id: "m-zero", amount: 0, signed: true }),
    h(J3Money, { id: "m-disabled", amount: 120, disabled: true, signed: true }),
  ]),
  // Sizes, code chip, note, tint, masked, PEN.
  h("div", { id: "money-sizes", style: "display: grid; gap: 12px; justify-items: start; max-width: 100%" }, [
    h(J3Money, { id: "m-row", amount: 450, size: "row" }),
    h(J3Money, { id: "m-list-code", amount: -318.5, currency: "USD", size: "list", code: true }),
    h(J3Money, { id: "m-card", amount: 48920.5, currency: "USD", size: "card", code: true }),
    h(J3Money, {
      id: "m-hero", amount: 1234567.89, currency: "CNY", size: "hero", kind: "balance", code: true,
      change: { pct: 2.4, amount: 1240, currency: "CNY" },
      sparkline: [118200, 119450, 121300, 126480.5],
    }),
    h(J3Money, { id: "m-pen", amount: 41280.5, currency: "PEN", kind: "balance", code: true }),
    h(J3Money, { id: "m-masked", amount: 1240, masked: true }),
    h(J3Money, { id: "m-unmasked", amount: 1240 }),
    h(J3Money, { id: "m-tint", amount: 88, tint: true, note: "fee" }),
    h(J3Money, { id: "m-live", amount: liveAmount.value, masked: liveMasked.value, disabled: liveDisabled.value }),
    h(J3Money, { id: "m-disabled-code", amount: 120, currency: "USD", disabled: true, code: true }),
    h(J3Provider, { motion: "reduce" }, () => h(J3Money, { id: "m-reduced", amount: reducedAmount.value })),
    // Regression fixtures for a2.2, a2.5, a2.6, a2.7, a2.9.
    h(J3Money, {
      id: "m-hero-down", amount: 9420.5, currency: "USD", size: "hero", kind: "balance",
      change: { pct: -4.2, amount: -120, currency: "USD" },
    }),
    h("div", { id: "m-rtl-wrap", dir: "rtl" }, [
      h(J3Money, { id: "m-rtl", amount: -318.5, currency: "USD", signed: true, code: true }),
    ]),
    h(J3Money, { id: "m-masked-jpy", amount: 0, currency: "JPY", masked: true }),
    h("div", { id: "m-hero-reflow-wrap", style: "width: 320px; max-width: 100%; box-sizing: border-box;" }, [
      h(J3Money, {
        id: "m-hero-reflow", amount: 987654321.1, currency: "USD", size: "hero", kind: "balance", code: true,
        change: { pct: 12.4, amount: 10000000000, currency: "USD" },
      }),
    ]),
    h("div", { id: "m-ancestor-disabled", "aria-disabled": "true" }, [
      h(J3Money, { id: "m-disabled-ancestor-inflow", amount: 1240, signed: true }),
    ]),
    // Regression fixtures for #501 (Analyst A125: integer digits must never split mid-number).
    h("div", { id: "m-narrow-col", style: "width: 104px; max-width: 100%; box-sizing: border-box; display: grid; gap: 8px;" }, [
      h(J3Money, { id: "m-narrow-long-code", amount: 1234567.89, currency: "USD", signed: true, code: true }),
      h(J3Money, { id: "m-narrow-short-code", amount: 60, currency: "USD", signed: true, code: true }),
      h(J3Money, { id: "m-narrow-long-note", amount: -1234567.89, currency: "USD", signed: true, note: "est." }),
      h(J3Money, { id: "m-narrow-masked", amount: 1234567.89, currency: "USD", signed: true, masked: true }),
    ]),
  ]),
  // J3CurrencyCoin inventory states (C3 row 38) + showCode + currencies.
  h("div", { id: "coin-states", style: "display: flex; flex-wrap: wrap; gap: 16px; align-items: center; max-width: 100%" }, [
    h(J3CurrencyCoin, { id: "c-usd", code: "USD", size: 24 }),
    h(J3CurrencyCoin, { id: "c-pair", code: "USD", quote: "CNY", size: 24 }),
    h(J3CurrencyCoin, { id: "c-fallback", code: "XTS", quote: "XXX", size: 32 }),
    h(J3CurrencyCoin, { id: "c-pen-code", code: "PEN", size: 24, showCode: true }),
    h(J3CurrencyCoin, { id: "c-eur-gbp", code: "EUR", quote: "GBP", size: 24 }),
    h(J3CurrencyCoin, { id: "c-hkd", code: "HKD", size: 28 }),
  ]),
]))).use(UI).mount(target);
