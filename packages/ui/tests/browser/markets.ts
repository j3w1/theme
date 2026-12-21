import { createApp, h, ref } from "vue";
import UI, { J3FxConverter, J3FxRate, J3Provider, J3TimeRange, type J3FxConvertPayload } from "../../src/index";

const events = {
  rateRetries: 0,
  converterRetries: 0,
  converts: [] as J3FxConvertPayload[],
  timeRanges: [] as Array<string | number>,
  customCount: 0,
};

(window as unknown as { marketsEvents?: typeof events }).marketsEvents = events;

const liveRate = ref(7.2485);
const timeRange = ref<string | number>("1M");
const customRange = ref<string | number>("1D");
const convAmount = ref(10000);
const convFrom = ref("USD");
const convTo = ref("CNY");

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
        asOf: "14:02",
        source: "Desk quote",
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
        asOf: "14:04",
        source: "SuperLongUnbrokenDeskQuoteSourceLabelForReflowCheck",
        stale: false,
      }),
    ]),
    h("div", { style: "width: 380px; max-width: 100%;" }, [
      h(J3FxConverter, {
        id: "fxc-stale",
        amount: 10000,
        from: "USD",
        to: "CNY",
        asOf: "13:20",
        source: "Desk quote",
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
        h(J3FxRate, { id: "fx-reduced", rate: liveRate.value }),
      ]),
    ),
  ]),
).use(UI).mount(host);
