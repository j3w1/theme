import { createSSRApp, defineComponent, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3AmountField, J3BalanceHero, J3Provider, J3QuickActions } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const tree = () =>
  defineComponent({
    setup() {
      return () =>
        h(J3Provider, null, () =>
          h("div", { id: "ssr-c254" }, [
            h(J3BalanceHero, {
              id: "ssr-bh",
              label: "Treasury balance",
              amount: 126480.5,
              currency: "USD",
              approxAmount: 916793.9,
              approxCurrency: "CNY",
              change: { pct: 2.4, amount: 2960 },
              sparkline: [118200, 126480.5],
              asOf: "14:02",
            }),
            h(J3AmountField, {
              id: "ssr-af",
              modelValue: 12500,
              currency: "USD",
              label: "Transfer amount",
              max: 50000,
              quickAmounts: [2500, 10000],
            }),
            h(J3QuickActions, { id: "ssr-qa", stickyMobile: true }),
          ]),
        );
    },
  });

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "balance-hero-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree()).use(UI));
state.hydrate = () => {
  createSSRApp(tree()).use(UI).mount(host);
  state.ssrHydrated = true;
};
