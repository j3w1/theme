import { createSSRApp, defineComponent, h, provide, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3CurrencyCoin, J3Money, J3Provider, J3_PRIVACY_KEY, setPrivacyStorage } from "../../src/index";

setPrivacyStorage(() => window.sessionStorage);

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
  providePrivacy?: boolean;
  includeUnscopedSibling?: boolean;
  initialSsrHtml?: string;
};
const ScopedMoneyRow = defineComponent({
  setup() {
    if (typeof state.providePrivacy === "boolean") {
      provide(J3_PRIVACY_KEY, ref(state.providePrivacy));
    }
    return () => h("div", { id: "ssr-money-row" }, [
      h(J3Money, { id: "ssr-inflow", amount: 1240, signed: true }),
      h(J3Money, {
        id: "ssr-hero", amount: 1234567.89, currency: "CNY", size: "hero", kind: "balance", code: true,
        change: { pct: 2.4, amount: 1240, currency: "CNY" }, sparkline: [100, 120, 140],
      }),
      h(J3CurrencyCoin, { id: "ssr-coin", code: "USD", quote: "CNY", size: 24 }),
    ]);
  },
});
const tree = () => defineComponent({
  setup() {
    return () => h(J3Provider, null, () => [
      h(ScopedMoneyRow),
      state.includeUnscopedSibling
        ? h(J3Money, { id: "ssr-unscoped", amount: 980, signed: true })
        : null,
    ]);
  },
});
document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "money-ssr";
host.innerHTML = state.ssrHtml = state.initialSsrHtml ?? await renderToString(createSSRApp(tree()).use(UI));
state.hydrate = () => {
  createSSRApp(tree()).use(UI).mount(host);
  state.ssrHydrated = true;
};
