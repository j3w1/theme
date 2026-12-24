import { createApp, h, ref } from "vue";
import UI, {
  J3AssetRow,
  J3FxConverter,
  J3FxRate,
  J3PriceChart,
  J3Provider,
  J3TimeRange,
  J3Watchlist,
  usePrivacyMode,
  type J3AssetRowSelectPayload,
  type J3ChoiceValue,
  type J3FxConvertPayload,
  type J3WatchlistTab,
  type J3PriceChartSelectPayload,
} from "../../src/index";

const events = {
  rateRetries: 0,
  converterRetries: 0,
  watchlistRetries: 0,
  chartRetries: 0,
  converts: [] as J3FxConvertPayload[],
  timeRanges: [] as Array<string | number>,
  customCount: 0,
  assetSelections: [] as J3AssetRowSelectPayload[],
  watchlistSelections: [] as J3AssetRowSelectPayload[],
  watchlistTabs: [] as J3WatchlistTab[],
  chartSelections: [] as J3PriceChartSelectPayload[],
  chartRanges: [] as J3ChoiceValue[],
};

(window as unknown as { marketsEvents?: typeof events }).marketsEvents = events;

const liveRate = ref(7.2485);
const timeRange = ref<string | number>("1M");
const customRange = ref<string | number>("1D");
const convAmount = ref(10000);
const convFrom = ref("USD");
const convTo = ref("CNY");
const convRates = {
  "USD/CNY": 7.2485,
  "CNY/USD": 0.13796,
  "USD/PEN": 3.742,
  "PEN/USD": 0.26724,
  "EUR/USD": 1.0842,
  "USD/EUR": 0.9223,
  "CNY/PEN": 0.5162,
  "PEN/CNY": 1.9371,
};
const watchlistTab = ref<J3WatchlistTab>("Watchlist");

const watchlistSummary = [
  { label: "USD / CNY", value: "7.2485", changePct: 0.42 },
  { label: "USD / PEN", value: "3.7420", changePct: -0.18 },
  { label: "EUR / USD", value: "1.0842", changePct: 0.15 },
];

const watchlistItems = [
  {
    code: "USD",
    name: "US Dollar Reserve",
    subtitle: "Alderstone Operating · USD",
    amount: 84240.5,
    currency: "USD",
    changePct: 1.84,
    sparkline: [81200, 82100, 81950, 83100, 83800, 84240.5],
    watched: true,
  },
  {
    code: "CNY",
    name: "Renminbi Settlement",
    subtitle: "Supplier Clearing · CNY",
    amount: 305840,
    currency: "CNY",
    changePct: 0.62,
    sparkline: [301000, 302400, 303100, 302900, 304600, 305840],
    watched: true,
  },
  {
    code: "PEN",
    name: "Sol Working Account",
    subtitle: "Retail Treasury · PEN",
    amount: 41280,
    currency: "PEN",
    changePct: -0.45,
    sparkline: [41900, 41820, 41650, 41700, 41420, 41280],
    watched: true,
  },
  {
    code: "EUR",
    name: "Euro Escrows",
    subtitle: "Freight Buffer · EUR",
    amount: 14600,
    currency: "EUR",
    changePct: -0.92,
    sparkline: [14920, 14850, 14790, 14720, 14680, 14600],
    watched: false,
  },
  {
    code: "GBP",
    name: "Sterling Hold",
    subtitle: "Sample Accounts · GBP",
    amount: 8940,
    currency: "GBP",
    changePct: 0.28,
    sparkline: [8890, 8900, 8915, 8910, 8925, 8940],
    watched: false,
  },
];
const chartRange = ref<J3ChoiceValue>("1M");

const { set: setPrivacy } = usePrivacyMode();
(window as unknown as { setMarketsPrivacy?: (v: boolean) => void }).setMarketsPrivacy = (v: boolean) => {
  setPrivacy(v);
};

const chartPoints = [
  { label: "Nov 15", value: 118200 },
  { label: "Nov 19", value: 119450 },
  { label: "Nov 23", value: 117100 },
  { label: "Nov 27", value: 116400 },
  { label: "Dec 01", value: 118900 },
  { label: "Dec 04", value: 121300 },
  { label: "Dec 07", value: 120600 },
  { label: "Dec 10", value: 123100 },
  { label: "Dec 12", value: 124250 },
  { label: "Dec 14", value: 126480 },
];

const candlePoints = [
  { label: "Dec 10", open: 7.21, high: 7.25, low: 7.19, close: 7.24 },
  { label: "Dec 11", open: 7.24, high: 7.26, low: 7.20, close: 7.21 },
  { label: "Dec 12", open: 7.21, high: 7.28, low: 7.20, close: 7.27 },
];

(window as unknown as { bumpFxRate?: (next: number) => void }).bumpFxRate = (next: number) => {
  liveRate.value = next;
};

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "markets-fixture";
host.style.cssText = "padding: 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; max-width: 100%; box-sizing: border-box;";

createApp(() =>
  h(J3Provider, null, () => [
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxRate, {
        id: "fx-live",
        base: "USD",
        quote: "CNY",
        rate: liveRate.value,
        bid: 7.2473,
        ask: 7.2497,
        changePct: 0.42,
        asOf: "14:02",
        source: "Interbank mid",
        ageMinutes: 2,
        sparkline: [7.21, 7.22, 7.218, 7.232, 7.241, 7.239, 7.2485],
      }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxRate, {
        id: "fx-stale",
        base: "EUR",
        quote: "USD",
        rate: 1.0842,
        bid: 1.0835,
        ask: 1.0849,
        changePct: -0.15,
        asOf: "13:20",
        source: "SuperLongUnbrokenInstitutionalLiquidityVenueFeedIdentifier",
        ageMinutes: 42,
        stale: true,
        sparkline: [1.081, 1.082, 1.08, 1.083, 1.0835, 1.084, 1.0842],
      }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxRate, {
        id: "fx-extreme-change",
        base: "USD",
        quote: "JPY",
        rate: 154.25,
        changePct: 1e40,
        asOf: "14:05",
        source: "Tokyo desk",
        ageMinutes: 2,
      }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxRate, { id: "fx-loading", loading: true }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxRate, { id: "fx-empty", empty: true }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxRate, {
        id: "fx-error",
        error: "Interbank feed disconnected.",
        onRetry: () => { events.rateRetries += 1; },
      }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxConverter, {
        id: "fxc-ready",
        amount: convAmount.value,
        from: convFrom.value,
        to: convTo.value,
        rates: convRates,
        feePct: 0.25,
        asOf: "14:02",
        source: "Desk quote",
        ageMinutes: 3,
        "onUpdate:amount": (v: number) => { convAmount.value = v; },
        "onUpdate:from": (v: string) => { convFrom.value = v; },
        "onUpdate:to": (v: string) => { convTo.value = v; },
        onConvert: (payload: J3FxConvertPayload) => { events.converts.push(payload); },
      }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxConverter, {
        id: "fxc-long-source",
        amount: 10000,
        from: "USD",
        to: "CNY",
        rates: convRates,
        feePct: 0.25,
        asOf: "14:04",
        source: "SuperLongUnbrokenDeskQuoteSourceLabelForReflowCheck",
        ageMinutes: 3,
        stale: false,
      }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxConverter, {
        id: "fxc-stale",
        amount: 10000,
        from: "USD",
        to: "CNY",
        rates: convRates,
        feePct: 0.25,
        asOf: "13:20",
        source: "Desk quote",
        ageMinutes: 3,
        stale: true,
      }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxConverter, { id: "fxc-loading", loading: true }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxConverter, {
        id: "fxc-error",
        error: "Desk quote timed out.",
        onRetry: () => { events.converterRetries += 1; },
      }),
    ]),
    h("div", { style: "max-width: 100%;" }, [
      h(J3TimeRange, {
        id: "tr-live",
        modelValue: timeRange.value,
        label: "Chart window",
        "onUpdate:modelValue": (v: string | number) => {
          timeRange.value = v;
          events.timeRanges.push(v);
        },
        onCustom: () => { events.customCount += 1; },
      }),
    ]),
    h("div", { style: "max-width: 100%;" }, [
      h(J3TimeRange, {
        id: "tr-custom",
        modelValue: customRange.value,
        label: "Custom reporting window",
        options: [
          "1D",
          { label: "1M", disabled: true },
          "QuarterToDateExtendedReportingWindowRangeLabel",
          "Custom",
        ],
        "onUpdate:modelValue": (v: string | number) => {
          customRange.value = v;
        },
        onCustom: () => { events.customCount += 1; },
      }),
    ]),
    h("div", { style: "max-width: 100%;" }, [
      h(J3TimeRange, {
        id: "tr-disabled",
        modelValue: "1M",
        label: "Disabled window",
        disabled: true,
      }),
    ]),
    h(J3Provider, { motion: "reduce" }, () =>
      h("div", { style: "width: 380px; max-width: 100%;" }, [
        h(J3FxRate, { id: "fx-reduced", base: "USD", quote: "CNY", rate: liveRate.value, asOf: "14:02", source: "Interbank mid", ageMinutes: 2 }),
      ]),
    ),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3AssetRow, {
        id: "ar-positive",
        code: "USD",
        name: "US Dollar Reserve",
        subtitle: "Alderstone Operating · USD",
        amount: 84240.5,
        currency: "USD",
        changePct: 1.84,
        sparkline: [81200, 82100, 81950, 83100, 83800, 84240.5],
        onSelect: (p: J3AssetRowSelectPayload) => { events.assetSelections.push(p); },
      }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3AssetRow, {
        id: "ar-selected",
        code: "PEN",
        name: "Sol Working Account",
        subtitle: "Retail Treasury · PEN",
        amount: 41280,
        currency: "PEN",
        changePct: -0.45,
        sparkline: [41900, 41820, 41650, 41700, 41420, 41280],
        selected: true,
      }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3AssetRow, {
        id: "ar-initials",
        code: "TR",
        name: "SuperLongUnbrokenTreasurySweepAccountIdentifierForReflowCheck",
        subtitle: "AlderstoneOperationalReserveHoldingUnitIdentifier",
        initials: "TS",
        amount: 18400,
        currency: "USD",
        changePct: 0.45,
      }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3AssetRow, { id: "ar-loading", loading: true }),
    ]),
    h("div", { style: "width: 640px; max-width: 100%;" }, [
      h(J3Watchlist, {
        id: "wl-live",
        tab: watchlistTab.value,
        summary: watchlistSummary,
        items: watchlistItems,
        asOf: "14:02",
        source: "Delayed 10 min",
        "onUpdate:tab": (next: J3WatchlistTab) => {
          watchlistTab.value = next;
          events.watchlistTabs.push(next);
        },
        onSelect: (p: J3AssetRowSelectPayload) => { events.watchlistSelections.push(p); },
      }),
    ]),
    h("div", { style: "width: 640px; max-width: 100%;" }, [
      h(J3Watchlist, {
        id: "wl-stale",
        "aria-label": "Stale market watchlist",
        summary: watchlistSummary,
        items: watchlistItems,
        asOf: "13:05",
        source: "Delayed 10 min",
        stale: true,
      }),
    ]),
    h("div", { style: "width: 640px; max-width: 100%;" }, [
      h(J3Watchlist, { id: "wl-loading", loading: true }),
    ]),
    h("div", { style: "width: 640px; max-width: 100%;" }, [
      h(J3Watchlist, {
        id: "wl-error",
        error: "Market quotes failed to load.",
        onRetry: () => { events.watchlistRetries += 1; },
      }),
    ]),
    h("div", { style: "width: 640px; max-width: 100%;" }, [
      h(J3PriceChart, {
        id: "pc-live",
        title: "Treasury net value",
        currency: "USD",
        points: chartPoints,
        baseline: 119000,
        range: chartRange.value,
        asOf: "14:02",
        source: "Desk mark",
        "onUpdate:range": (v: J3ChoiceValue) => {
          chartRange.value = v;
          events.chartRanges.push(v);
        },
        onSelect: (pt: J3PriceChartSelectPayload) => { events.chartSelections.push(pt); },
      }),
    ]),
    h("div", { style: "width: 640px; max-width: 100%;" }, [
      h(J3PriceChart, {
        id: "pc-candle",
        title: "USD / CNY range",
        mode: "candlestick",
        currency: "CNY",
        points: candlePoints,
        asOf: "14:02",
        source: "Desk OHLC",
      }),
    ]),
    ...(["area", "candlestick"] as const).map((mode) => h(J3PriceChart, {
      id: `pc-dates-${mode}`,
      title: "Portfolio value",
      mode,
      points: [{ label: "十一月十五日", value: 118200 }, { label: "十二月十四日", value: 126480 }],
      ranges: [],
      asOf: "14:02",
    })),
    h("div", { style: "width: 640px; max-width: 100%;" }, [
      h(J3PriceChart, {
        id: "pc-small-moves",
        title: "USD / CNY small moves",
        mode: "candlestick",
        currency: "CNY",
        points: [
          { label: "Dec 10", open: 7.2412, close: 7.2411, low: 7.19, high: 7.25 },
          { label: "Dec 11", open: 7.2411, close: 7.2412, low: 7.20, high: 7.26 },
        ],
        asOf: "14:02",
      }),
    ]),
    h("div", { style: "width: 640px; max-width: 100%;" }, [
      h(J3PriceChart, {
        id: "pc-stale",
        title: "Treasury net value",
        currency: "USD",
        points: chartPoints,
        asOf: "13:15",
        stale: true,
      }),
    ]),
    h("div", { style: "width: 640px; max-width: 100%;" }, [
      h(J3PriceChart, { id: "pc-loading", loading: true }),
    ]),
    h("div", { style: "width: 640px; max-width: 100%;" }, [
      h(J3PriceChart, { id: "pc-empty", title: "Treasury net value", points: [] }),
    ]),
    h("div", { style: "width: 640px; max-width: 100%;" }, [
      h(J3PriceChart, {
        id: "pc-error",
        error: "Series feed unavailable.",
        onRetry: () => { events.chartRetries += 1; },
      }),
    ]),
  ]),
).use(UI).mount(host);
