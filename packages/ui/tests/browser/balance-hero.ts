import { createApp, h, ref } from "vue";
import UI, {
  J3AmountField,
  J3BalanceHero,
  J3Money,
  J3Provider,
  J3QuickActions,
  setPrivacyStorage,
  type J3QuickActionItem,
} from "../../src/index";

setPrivacyStorage(() => window.sessionStorage);

const editableAmount = ref(12500);
const editableCurrency = ref("USD");
const privacyLog = ref<boolean[]>([]);
const retryCount = ref(0);
const quickLog = ref<string[]>([]);

const state = window as unknown as {
  getEditableAmount: () => number;
  getEditableCurrency: () => string;
  getPrivacyLog: () => boolean[];
  getRetryCount: () => number;
  getQuickLog: () => string[];
};
state.getEditableAmount = () => editableAmount.value;
state.getEditableCurrency = () => editableCurrency.value;
state.getPrivacyLog = () => [...privacyLog.value];
state.getRetryCount = () => retryCount.value;
state.getQuickLog = () => [...quickLog.value];

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "balance-hero-fixture";

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { id: "body", style: "padding: 24px; display: grid; gap: 16px; max-width: 100%" }, [
      // J3BalanceHero inventory states (C3 row 39).
      h("div", { id: "hero-states", style: "display: grid; gap: 12px; max-width: 100%" }, [
        h(
          J3BalanceHero,
          {
            id: "bh-live",
            label: "Treasury balance",
            amount: 126480.5,
            currency: "USD",
            approxAmount: 916793.9,
            approxCurrency: "CNY",
            change: { pct: 2.4, amount: 2960 },
            sparkline: [118200, 119450, 121300, 126480.5],
            asOf: "14:02",
            onPrivacy: (masked: boolean) => { privacyLog.value.push(masked); },
          },
          {
            actions: () => h(J3QuickActions, {
              id: "bh-footer-actions",
              onSelect: (item: J3QuickActionItem) => { quickLog.value.push(`footer:${item.id}`); },
            }),
          },
        ),
        h(J3Money, { id: "bh-sibling-money", amount: 850, currency: "USD", signed: true }),
        h(J3BalanceHero, {
          id: "bh-stale",
          label: "Treasury balance",
          amount: 126480.5,
          currency: "USD",
          asOf: "13:10",
          stale: true,
        }),
        h(J3BalanceHero, { id: "bh-loading", loading: true }),
        h(J3BalanceHero, { id: "bh-empty", empty: true }),
        h(J3BalanceHero, {
          id: "bh-error",
          error: "Could not refresh balances.",
          onRetry: () => { retryCount.value += 1; },
        }),
      ]),

      // J3AmountField inventory states (C3 row 40) + fixed single currency.
      h("div", { id: "amount-states", style: "display: grid; gap: 12px; max-width: 100%" }, [
        h("div", { id: "af-editable-wrap" }, [
          h(J3AmountField, {
            id: "af-editable",
            modelValue: editableAmount.value,
            "onUpdate:modelValue": (v: number) => { editableAmount.value = v; },
            currency: editableCurrency.value,
            "onUpdate:currency": (c: string) => { editableCurrency.value = c; },
            label: "Transfer amount",
            max: 50000,
            quickAmounts: [2500, 10000, 25000],
            hint: "Same-day wire cut-off is 16:00.",
          }),
        ]),
        h("div", { id: "af-invalid-wrap" }, [
          h(J3AmountField, {
            id: "af-invalid",
            modelValue: 64000,
            currency: "USD",
            label: "Transfer amount",
            max: 50000,
          }),
        ]),
        h("div", { id: "af-disabled-wrap" }, [
          h(J3AmountField, {
            id: "af-disabled",
            modelValue: 5000,
            currency: "USD",
            label: "Transfer amount",
            disabled: true,
          }),
        ]),
        h("div", { id: "af-loading-wrap" }, [
          h(J3AmountField, { loading: true }),
        ]),
        h("div", { id: "af-fixed-wrap" }, [
          h(J3AmountField, {
            id: "af-fixed",
            modelValue: 450,
            currency: "PEN",
            currencies: ["PEN"],
            label: "Sol settlement",
          }),
        ]),
      ]),

      // J3QuickActions inventory states (C3 row 41) + stickyMobile.
      h("div", { id: "qa-states", style: "display: grid; gap: 12px; max-width: 100%" }, [
        h(J3QuickActions, {
          id: "qa-default",
          onSelect: (item: J3QuickActionItem) => { quickLog.value.push(item.id); },
        }),
        h(J3QuickActions, {
          id: "qa-disabled",
          disabled: true,
          onSelect: (item: J3QuickActionItem) => { quickLog.value.push(`disabled:${item.id}`); },
        }),
        h(J3QuickActions, {
          id: "qa-sticky",
          stickyMobile: true,
          onSelect: (item: J3QuickActionItem) => { quickLog.value.push(`sticky:${item.id}`); },
        }),
      ]),
    ]),
  ),
).use(UI).mount(target);
