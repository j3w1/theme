import { createSSRApp, h, ref } from "vue";
import { renderToString } from "vue/server-renderer";
import UI, {
  J3AssetRow,
  J3FxConverter,
  J3FxRate,
  J3PriceChart,
  J3Provider,
  J3TimeRange,
  J3Watchlist,
  type J3WatchlistTab,
} from "../../src/index";

function buildApp() {
  const period = ref<string | number>("1M");
  const wlTab = ref<J3WatchlistTab>("Watchlist");
  const pcRange = ref<string | number>("1M");
  return createSSRApp({
    setup() {
      return () =>
        h(J3Provider, null, () => [
          h(J3FxRate, {
            id: "ssr-fx-rate",
            base: "USD",
            quote: "CNY",
            rate: 7.2485,
            bid: 7.2473,
            ask: 7.2497,
            changePct: 0.42,
            asOf: "14:02",
            source: "Interbank mid",
            ageMinutes: 2,
            sparkline: [7.21, 7.22, 7.2485],
          }),
          h(J3FxConverter, {
            id: "ssr-fx-converter",
            amount: 10000,
            from: "USD",
            to: "CNY",
            rates: { "USD/CNY": 7.2485 },
            feePct: 0.25,
            asOf: "14:02",
            source: "Desk quote",
            ageMinutes: 3,
          }),
          h(J3TimeRange, {
            id: "ssr-time-range",
            modelValue: period.value,
            label: "SSR time range",
            "onUpdate:modelValue": (v: string | number) => { period.value = v; },
          }),
          h(J3AssetRow, {
            id: "ssr-asset-row",
            code: "USD",
            name: "US Dollar Reserve",
            subtitle: "Alderstone Operating · USD",
            amount: 84240.5,
            currency: "USD",
            changePct: 1.84,
            sparkline: [81200, 82100, 84240.5],
          }),
          h(J3Watchlist, {
            id: "ssr-watchlist",
            tab: wlTab.value,
            summary: [{ label: "USD / CNY", value: "7.2485", changePct: 0.42 }],
            items: [
              { code: "USD", name: "US Dollar Reserve", amount: 84240.5, currency: "USD", changePct: 1.84, watched: true },
              { code: "EUR", name: "Euro Escrows", amount: 14600, currency: "EUR", changePct: -0.92, watched: false },
            ],
            asOf: "14:02",
            source: "Delayed 10 min",
            "onUpdate:tab": (v: J3WatchlistTab) => { wlTab.value = v; },
          }),
          h(J3PriceChart, {
            id: "ssr-price-chart",
            title: "Treasury net value",
            currency: "USD",
            points: [
              { label: "Nov 15", value: 118200 },
              { label: "Nov 19", value: 119450 },
              { label: "Dec 14", value: 126480 },
            ],
            baseline: 119000,
            asOf: "14:02",
            range: pcRange.value,
            "onUpdate:range": (v: string | number) => { pcRange.value = v; },
          }),
        ]);
    },
  }).use(UI);
}

const ssrHtml = await renderToString(buildApp());
document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "markets-ssr-host";
host.innerHTML = ssrHtml;

const win = window as unknown as { ssrHtml?: string; ssrHydrated?: boolean; hydrate?: () => void };
win.ssrHtml = ssrHtml;
win.ssrHydrated = false;
win.hydrate = () => {
  buildApp().mount(host);
  win.ssrHydrated = true;
};
