import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { compileTemplate, parse } from "vue/compiler-sfc";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick, ref } from "vue";
import { renderToString } from "vue/server-renderer";
import {
  J3AssetRow,
  J3FxConverter,
  J3FxRate,
  J3Provider,
  J3TimeRange,
  J3Watchlist,
  usePrivacyMode,
} from "../src/index";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("J3FxRate", () => {
  it("renders live currency pair, fixed-pixel coins, tabular rate, bid/ask spread, change pill, and sparkline", () => {
    const wrapper = mount(J3FxRate, {
      props: {
        base: "USD",
        quote: "CNY",
        rate: 7.2485,
        bid: 7.2473,
        ask: 7.2497,
        changePct: 0.42,
        asOf: "14:02",
        source: "Interbank mid",
        ageMinutes: 2,
        sparkline: [7.21, 7.22, 7.218, 7.232, 7.241, 7.239, 7.2485],
      },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3FxRate");
    expect(wrapper.attributes("data-pair")).toBe("USD/CNY");
    expect(wrapper.find(".j3-fx-code").text()).toBe("USD / CNY");
    expect(wrapper.find(".j3-fx-fresh").text()).toBe("As of 14:02 · Interbank mid");
    expect(wrapper.find(".j3-fx-main").text()).toBe("7");
    expect(wrapper.find(".j3-fx-dec").text()).toBe(".2485");
    expect(wrapper.find(".j3-fx-quote").attributes("aria-label")).toBe("USD to CNY rate 7.2485");
    expect(wrapper.find(".j3-fx-spread").text()).toContain("Bid 7.2473");
    expect(wrapper.find(".j3-fx-spread").text()).toContain("Ask 7.2497");
    expect(wrapper.find(".j3-fx-spread-val").text()).toBe("Spread 24.0 bp");
    expect(wrapper.find(".j3-change-pill").exists()).toBe(true);
    expect(wrapper.find("svg.j3-mini-spark").exists()).toBe(true);
    const coins = wrapper.findAll(".j3-currency-coin-mark");
    expect(coins).toHaveLength(2);
    expect(coins[0].attributes("style")).toContain("width: 24px");
    wrapper.unmount();
  });

  it("formats thousands with commas (never spaces) and clamps decimals to 2..6", () => {
    const w = mount(J3FxRate, {
      props: { base: "USD", quote: "COP", rate: 4125.5, decimals: 1 },
    });
    expect(w.find(".j3-fx-main").text()).toBe("4,125");
    expect(w.find(".j3-fx-dec").text()).toBe(".50");
    expect(w.find(".j3-fx-quote").text()).not.toContain(" ");
    w.unmount();

    const w6 = mount(J3FxRate, { props: { rate: 1.12345678, decimals: 9 } });
    expect(w6.find(".j3-fx-dec").text()).toBe(".123457");
    w6.unmount();

    const wZero = mount(J3FxRate, { props: { rate: 1.25, decimals: 0 } });
    expect(wZero.find(".j3-fx-dec").text()).toBe(".2500");
    wZero.unmount();
  });

  it("switches to stale warning when stale is true or ageMinutes > 15", () => {
    const fresh = mount(J3FxRate, { props: { ageMinutes: 15 } });
    expect(fresh.classes()).not.toContain("j3-fx-rate--stale");
    fresh.unmount();

    const staleByAge = mount(J3FxRate, { props: { ageMinutes: 16, asOf: "13:20", source: "Reference feed" } });
    expect(staleByAge.classes()).toContain("j3-fx-rate--stale");
    expect(staleByAge.find(".j3-fx-fresh").classes()).toContain("j3-fx-fresh--stale");
    expect(staleByAge.find(".j3-fx-fresh").text()).toContain("Stale · as of 13:20 · Reference feed");
    staleByAge.unmount();
  });

  it("flashes for 600 ms and announces rate changes politely, suppressing flash under reduced motion", async () => {
    vi.useFakeTimers();
    const wrapper = mount(J3FxRate, { props: { rate: 7.2485 } });
    await wrapper.setProps({ rate: 7.251 });
    await nextTick();
    expect(wrapper.classes()).toContain("j3-fx-rate--flash-up");
    expect(wrapper.find(".j3-fx-sr").text()).toBe("USD/CNY up to 7.2510");

    vi.advanceTimersByTime(600);
    await nextTick();
    expect(wrapper.classes()).not.toContain("j3-fx-rate--flash-up");

    await wrapper.setProps({ rate: 7.24 });
    await nextTick();
    expect(wrapper.classes()).toContain("j3-fx-rate--flash-down");
    expect(wrapper.find(".j3-fx-sr").text()).toBe("USD/CNY down to 7.2400");
    wrapper.unmount();

    const reduced = mount(J3Provider, {
      props: { motion: "reduce" },
      slots: { default: () => h(J3FxRate, { rate: 7.2485 }) },
    });
    const fx = reduced.findComponent(J3FxRate);
    await reduced.setProps({ motion: "reduce" });
    const reducedDirect = mount(
      {
        props: { rate: Number },
        setup(p: { rate: number }) {
          return () => h(J3Provider, { motion: "reduce" }, () => h(J3FxRate, { rate: p.rate }));
        },
      },
      { props: { rate: 7.2485 } },
    );
    await reducedDirect.setProps({ rate: 7.3 });
    await nextTick();
    expect(reducedDirect.find(".j3-fx-rate").classes()).not.toContain("j3-fx-rate--flash-up");
    expect(reducedDirect.find(".j3-fx-sr").text()).toBe("USD/CNY up to 7.3000");
    void fx;
    reduced.unmount();
    reducedDirect.unmount();
  });

  it("resets flash, timer, live announcement, and baseline when the currency pair changes (a6.1)", async () => {
    vi.useFakeTimers();
    const wrapper = mount(J3FxRate, {
      props: { base: "USD", quote: "CNY", rate: 7.2485 },
    });

    // Trigger an active flash and announcement on USD/CNY first
    await wrapper.setProps({ rate: 7.26 });
    await nextTick();
    expect(wrapper.classes()).toContain("j3-fx-rate--flash-up");
    expect(wrapper.find(".j3-fx-sr").text()).toBe("USD/CNY up to 7.2600");

    // Switching pair (USD/CNY -> EUR/USD 1.0842) resets flash, liveMsg, and comparison baseline
    await wrapper.setProps({ base: "EUR", quote: "USD", rate: 1.0842 });
    await nextTick();
    expect(wrapper.attributes("data-pair")).toBe("EUR/USD");
    expect(wrapper.classes()).not.toContain("j3-fx-rate--flash-up");
    expect(wrapper.classes()).not.toContain("j3-fx-rate--flash-down");
    expect(wrapper.find(".j3-fx-sr").text()).toBe("");

    // Subsequent rate movement on EUR/USD compares cleanly against 1.0842
    await wrapper.setProps({ rate: 1.091 });
    await nextTick();
    expect(wrapper.classes()).toContain("j3-fx-rate--flash-up");
    expect(wrapper.find(".j3-fx-sr").text()).toBe("EUR/USD up to 1.0910");

    vi.advanceTimersByTime(600);
    await nextTick();
    expect(wrapper.classes()).not.toContain("j3-fx-rate--flash-up");

    await wrapper.setProps({ rate: 1.08 });
    await nextTick();
    expect(wrapper.classes()).toContain("j3-fx-rate--flash-down");
    expect(wrapper.find(".j3-fx-sr").text()).toBe("EUR/USD down to 1.0800");

    // Direct initial-pair switch (USD/CNY 7.2485 -> EUR/USD 1.0842) never flashes or announces
    const freshSwitch = mount(J3FxRate, {
      props: { base: "USD", quote: "CNY", rate: 7.2485 },
    });
    await freshSwitch.setProps({ base: "EUR", quote: "USD", rate: 1.0842 });
    await nextTick();
    expect(freshSwitch.classes()).not.toContain("j3-fx-rate--flash-up");
    expect(freshSwitch.classes()).not.toContain("j3-fx-rate--flash-down");
    expect(freshSwitch.find(".j3-fx-sr").text()).toBe("");
    await freshSwitch.setProps({ rate: 1.0895 });
    await nextTick();
    expect(freshSwitch.classes()).toContain("j3-fx-rate--flash-up");
    expect(freshSwitch.find(".j3-fx-sr").text()).toBe("EUR/USD up to 1.0895");

    wrapper.unmount();
    freshSwitch.unmount();
  });

  it("handles loading, error (with retry), empty, sparse sparklines, and non-finite/extreme values safely", async () => {
    const loading = mount(J3FxRate, { props: { loading: true } });
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(true);
    loading.unmount();

    const error = mount(J3FxRate, { props: { error: "Feed offline" } });
    expect(error.find('[data-j3-cmp="J3ErrorState"]').exists()).toBe(true);
    await error.find("button.j3-error-state-retry").trigger("click");
    expect(error.emitted("retry")).toHaveLength(1);
    error.unmount();

    for (const rate of [0, -7, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const bad = mount(J3FxRate, { props: { rate } });
      expect(bad.classes()).toContain("j3-fx-rate--empty");
      expect(bad.text()).toContain("No rate quoted");
      expect(bad.text()).not.toContain("0.0000");
      expect(bad.text()).not.toContain("-7.0000");
      expect(bad.text()).not.toMatch(/NaN|Infinity/);
      bad.unmount();
    }

    // Transitioning to or from <= 0 must never announce a bogus rate update, flash, or replay stale liveMsg (a4.1)
    const zeroCheck = mount(J3FxRate, { props: { rate: 7 } });
    await zeroCheck.setProps({ rate: 8 });
    await nextTick();
    expect(zeroCheck.find(".j3-fx-sr").text()).toBe("USD/CNY up to 8.0000");
    await zeroCheck.setProps({ rate: 0 });
    await nextTick();
    expect(zeroCheck.classes()).toContain("j3-fx-rate--empty");
    expect(zeroCheck.classes()).not.toContain("j3-fx-rate--flash-down");
    await zeroCheck.setProps({ rate: -7 });
    await nextTick();
    expect(zeroCheck.classes()).toContain("j3-fx-rate--empty");
    await zeroCheck.setProps({ rate: 9 });
    await nextTick();
    expect(zeroCheck.find(".j3-fx-main").text()).toBe("9");
    expect(zeroCheck.find(".j3-fx-dec").text()).toBe(".0000");
    expect(zeroCheck.classes()).not.toContain("j3-fx-rate--flash-up");
    expect(zeroCheck.find(".j3-fx-sr").text()).toBe("");
    // Subsequent valid rate update after recovery announces cleanly against 9
    await zeroCheck.setProps({ rate: 9.5 });
    await nextTick();
    expect(zeroCheck.find(".j3-fx-sr").text()).toBe("USD/CNY up to 9.5000");
    // Unavailability via loading/empty/error also clears liveMsg and previous rate tracking
    await zeroCheck.setProps({ loading: true });
    await nextTick();
    await zeroCheck.setProps({ loading: false, rate: 10 });
    await nextTick();
    expect(zeroCheck.find(".j3-fx-sr").text()).toBe("");
    zeroCheck.unmount();

    const sparse: number[] = [];
    sparse[0] = 7.21;
    sparse[2] = Number.NaN;
    sparse[4] = 7.25;
    const withSparse = mount(J3FxRate, {
      props: { rate: 7.25, bid: -1e308, ask: 1e308, changePct: Number.NaN, sparkline: sparse },
    });
    expect(withSparse.find("svg.j3-mini-spark").exists()).toBe(true);
    expect(withSparse.find(".j3-change-pill").exists()).toBe(false);
    expect(withSparse.find(".j3-fx-spread-val").text()).toBe("Spread — bp");
    expect(withSparse.text()).not.toMatch(/NaN|Infinity/);
    withSparse.unmount();
  });

  it("forwards safe root attrs while protecting internal identity, pair, and state attrs including dynamic mixed-case updates (a4.4)", async () => {
    const extraAttrs = ref<Record<string, unknown>>({
      id: "fx-custom",
      class: "caller-card",
      style: "margin-top: 4px",
      "aria-label": "EUR USD quote",
      "data-test": "fx-ok",
      "data-j3-cmp": "Spoof",
      "data-j3-selectable": "false",
      "data-pair": "FAKE/PAIR",
      "data-state": "tampered",
    });
    const live = mount({
      setup() {
        return () => h(J3FxRate, { base: "EUR", quote: "USD", rate: 1.0842, selectable: true, ...extraAttrs.value });
      },
    });
    expect(live.attributes("id")).toBe("fx-custom");
    expect(live.classes()).toContain("j3-fx-rate");
    expect(live.classes()).toContain("caller-card");
    expect(live.attributes("style")).toContain("margin-top: 4px");
    expect(live.attributes("aria-label")).toBe("EUR USD quote");
    expect(live.attributes("data-test")).toBe("fx-ok");
    expect(live.attributes("data-j3-cmp")).toBe("J3FxRate");
    expect(live.attributes("data-j3-selectable")).toBe("true");
    expect(live.attributes("data-pair")).toBe("EUR/USD");
    expect(live.attributes("data-state")).toBeUndefined();

    // Dynamic mixed-case attribute updates after mount must never overwrite protected markers
    extraAttrs.value = {
      "data-paiR": "SPOOF/PAIR",
      "data-j3-selectablE": "false",
      "data-j3-cmP": "FakeCmp",
      "data-StatE": "hacked",
      "data-j3-StatE": "hacked",
      "data-Safe": "kept",
    };
    await nextTick();
    expect(live.attributes("data-pair")).toBe("EUR/USD");
    expect(live.attributes("data-j3-selectable")).toBe("true");
    expect(live.attributes("data-j3-cmp")).toBe("J3FxRate");
    expect(live.attributes("data-state")).toBeUndefined();
    expect(live.attributes("data-j3-state")).toBeUndefined();
    expect(live.attributes("data-safe")).toBe("kept");
    live.unmount();

    const loadingAttrs = ref<Record<string, unknown>>({
      "aria-busy": "false",
      "data-pair": "FAKE/PAIR",
      "data-j3-cmp": "Spoof",
    });
    const loading = mount({
      setup() {
        return () => h(J3FxRate, { loading: true, ...loadingAttrs.value });
      },
    });
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.attributes("data-pair")).toBeUndefined();
    expect(loading.attributes("data-j3-cmp")).toBe("J3FxRate");
    loadingAttrs.value = { "aria-Busy": "false", "data-paiR": "FAKE/PAIR", "data-j3-cmP": "Spoof" };
    await nextTick();
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.attributes("data-pair")).toBeUndefined();
    expect(loading.attributes("data-j3-cmp")).toBe("J3FxRate");
    loading.unmount();
  });

  it("renders cleanly under SSR with zero NaN/Infinity", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3FxRate, {
            base: "USD",
            quote: "CNY",
            rate: 7.2485,
            changePct: 0.42,
            sparkline: [7.21, 7.22, 7.2485],
          }),
        ),
      ),
    );
    expect(html).toContain('data-j3-cmp="J3FxRate"');
    expect(html).toContain("USD / CNY");
    expect(html).not.toMatch(/NaN|Infinity/);
  });
});

describe("J3FxConverter", () => {
  it("computes live fee and recipient amount, swaps currencies, and emits convert payload", async () => {
    const wrapper = mount(J3FxConverter, {
      props: { amount: 10000, from: "USD", to: "CNY", feePct: 0.25, asOf: "14:02", source: "Desk quote" },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3FxConverter");
    expect((wrapper.find("input.j3-fxc-amt-input").element as HTMLInputElement).value).toBe("10,000.00");
    expect(wrapper.find(".j3-fxc-rate-line strong").text()).toBe("1 USD = 7.2485 CNY");
    expect(wrapper.find(".j3-fxc-fee").text()).toContain("Desk fee (0.25%):");
    expect(wrapper.find(".j3-fxc-fee").text()).toContain("25.00");
    expect(wrapper.find(".j3-fxc-result-val").text()).toContain("72,303.79");
    expect(wrapper.find("button.j3-fxc-submit").text()).toBe("Lock & convert");

    await wrapper.find("button.j3-fxc-submit").trigger("click");
    expect(wrapper.emitted("convert")?.[0]?.[0]).toEqual({
      amount: 10000,
      from: "USD",
      to: "CNY",
      rate: 7.2485,
      converted: 72303.79,
      fee: 25,
    });

    await wrapper.find("button.j3-fxc-swap").trigger("click");
    expect(wrapper.emitted("update:from")?.[0]).toEqual(["CNY"]);
    expect(wrapper.emitted("update:to")?.[0]).toEqual(["USD"]);
    expect(wrapper.find("button.j3-fxc-swap").attributes("aria-label")).toBe("Swap CNY and USD");
    expect(wrapper.find(".j3-fxc-rate-line strong").text()).toBe("1 CNY = 0.1380 USD");
    wrapper.unmount();
  });

  it("derives inverse pairs and safely guards NaN, Infinity, negative, and extreme values", async () => {
    const inv = mount(J3FxConverter, {
      props: { amount: 1900, from: "JPY", to: "GBP", rates: { "GBP/JPY": 190 }, feePct: 0 },
    });
    expect(inv.find(".j3-fxc-rate-line strong").text()).toBe("1 JPY = 0.0053 GBP");
    expect(inv.find(".j3-fxc-result-val").text()).toContain("10.00");
    inv.unmount();

    for (const badAmount of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -250, 0]) {
      const w = mount(J3FxConverter, {
        props: {
          amount: badAmount,
          feePct: Number.NaN,
          rates: { "USD/CNY": Number.POSITIVE_INFINITY },
        },
      });
      expect(w.find("button.j3-fxc-submit").attributes("disabled")).toBeDefined();
      expect(w.text()).not.toMatch(/NaN|Infinity/);
      w.unmount();
    }

    // Invalid cross-currency rate (0) must never substitute rate = 1 or allow convert
    const badCross = mount(J3FxConverter, {
      props: { amount: 3, from: "USD", to: "CNY", rates: { "USD/CNY": 0 }, feePct: 0.25 },
    });
    expect(badCross.find(".j3-fxc-rate-line strong").text()).toBe("1 USD = — CNY");
    expect(badCross.find(".j3-fxc-unavailable").text()).toBe("Quote unavailable");
    expect(badCross.find(".j3-fxc-result-val .j3-money").exists()).toBe(false);
    expect(badCross.find("button.j3-fxc-submit").attributes("disabled")).toBeDefined();
    await badCross.find("button.j3-fxc-submit").trigger("click");
    expect(badCross.emitted("convert")).toBeUndefined();
    badCross.unmount();

    // Same-currency still keeps rate = 1 even with an empty rates table
    const sameCur = mount(J3FxConverter, {
      props: { amount: 100, from: "USD", to: "USD", rates: {}, feePct: 0 },
    });
    expect(sameCur.find(".j3-fxc-rate-line strong").text()).toBe("1 USD = 1.0000 USD");
    expect(sameCur.find("button.j3-fxc-submit").attributes("disabled")).toBeUndefined();
    await sameCur.find("button.j3-fxc-submit").trigger("click");
    expect(sameCur.emitted("convert")?.[0]?.[0]).toEqual({
      amount: 100,
      from: "USD",
      to: "USD",
      rate: 1,
      converted: 100,
      fee: 0,
    });
    sameCur.unmount();

    // Number.MAX_VALUE and result overflow render unavailable-result state and disable convert
    const maxVal = mount(J3FxConverter, {
      props: { amount: Number.MAX_VALUE, from: "USD", to: "CNY" },
    });
    expect(maxVal.find(".j3-fxc-unavailable").text()).toBe("Amount out of range");
    expect(maxVal.find("button.j3-fxc-submit").attributes("disabled")).toBeDefined();
    await maxVal.find("button.j3-fxc-submit").trigger("click");
    expect(maxVal.emitted("convert")).toBeUndefined();
    expect(maxVal.text()).not.toMatch(/NaN|Infinity/);
    maxVal.unmount();

    const resultOverflow = mount(J3FxConverter, {
      props: { amount: 1e12, from: "USD", to: "CNY", rates: { "USD/CNY": 100 }, feePct: 0 },
    });
    expect(resultOverflow.find(".j3-fxc-unavailable").text()).toBe("Amount out of range");
    expect(resultOverflow.find("button.j3-fxc-submit").attributes("disabled")).toBeDefined();
    await resultOverflow.find("button.j3-fxc-submit").trigger("click");
    expect(resultOverflow.emitted("convert")).toBeUndefined();
    resultOverflow.unmount();

    const overflow = mount(J3FxConverter, {
      props: { amount: 1e308, feePct: 250, rates: { "USD/CNY": 1e308 } },
    });
    expect(overflow.find("button.j3-fxc-submit").attributes("disabled")).toBeDefined();
    expect(overflow.text()).not.toMatch(/NaN|Infinity/);
    overflow.unmount();

    // Validate input BEFORE stripping sign/exponent/invalid characters, with consistent supported range
    const inputWrap = mount(J3FxConverter, { props: { amount: 0 } });
    const input = inputWrap.find("input.j3-fxc-amt-input");
    await input.trigger("focus");

    (input.element as HTMLInputElement).value = "-123.45";
    await input.trigger("input");
    expect(inputWrap.emitted("update:amount")?.at(-1)).toEqual([0]);
    expect(inputWrap.find("button.j3-fxc-submit").attributes("disabled")).toBeDefined();

    (input.element as HTMLInputElement).value = "1e+21";
    await input.trigger("input");
    expect(inputWrap.emitted("update:amount")?.at(-1)).toEqual([0]);

    (input.element as HTMLInputElement).value = "12345.67abc";
    await input.trigger("input");
    expect(inputWrap.emitted("update:amount")?.at(-1)).toEqual([0]);

    const pasteEvent = { clipboardData: { getData: () => "1e+21" } };
    // D-088: text refused as a number keeps the field's text and amount and emits nothing.
    const emittedBefore = inputWrap.emitted("update:amount")!.length;
    await input.trigger("paste", pasteEvent);
    expect(inputWrap.emitted("update:amount")).toHaveLength(emittedBefore);
    expect((input.element as HTMLInputElement).value).toBe("12345.67abc");

    const validPaste = { clipboardData: { getData: () => "1,234.56" } };
    await input.trigger("paste", validPaste);
    expect(inputWrap.emitted("update:amount")?.at(-1)).toEqual([1234.56]);
    expect((input.element as HTMLInputElement).value).toBe("1,234.56");

    // Validate comma grouping on paste: reject decimal-comma / malformed comma pastes without reinterpreting (a6.2)
    const emittedValid = inputWrap.emitted("update:amount")!.length;
    for (const badCommaPaste of ["1,23", "1,2345", ",500", "1,,000", "1,234,"]) {
      await input.trigger("paste", { clipboardData: { getData: () => badCommaPaste } });
      expect(inputWrap.emitted("update:amount")).toHaveLength(emittedValid);
      expect((input.element as HTMLInputElement).value).toBe("1,234.56");
      expect(inputWrap.find("button.j3-fxc-submit").attributes("disabled")).toBeDefined();
    }
    expect(inputWrap.emitted("update:amount")?.flat()).not.toContain(123);

    await input.trigger("paste", { clipboardData: { getData: () => "1234.56" } });
    expect(inputWrap.emitted("update:amount")?.at(-1)).toEqual([1234.56]);
    expect((input.element as HTMLInputElement).value).toBe("1,234.56");

    await input.trigger("paste", { clipboardData: { getData: () => "  1,234.56  " } });
    expect(inputWrap.emitted("update:amount")?.at(-1)).toEqual([1234.56]);
    expect((input.element as HTMLInputElement).value).toBe("1,234.56");

    // Ordinary typing edits preserve live comma reformatting
    (input.element as HTMLInputElement).value = "12345";
    await input.trigger("input");
    expect(inputWrap.emitted("update:amount")?.at(-1)).toEqual([12345]);
    expect((input.element as HTMLInputElement).value).toBe("12,345");

    (input.element as HTMLInputElement).value = "10,00";
    await input.trigger("input");
    expect(inputWrap.emitted("update:amount")?.at(-1)).toEqual([1000]);
    expect((input.element as HTMLInputElement).value).toBe("1,000");

    (input.element as HTMLInputElement).value = "9".repeat(400);
    await input.trigger("input");
    expect(inputWrap.emitted("update:amount")?.at(-1)).toEqual([0]);
    expect(inputWrap.find(".j3-fxc-unavailable").exists()).toBe(true);
    expect(inputWrap.text()).not.toMatch(/NaN|Infinity/);
    inputWrap.unmount();

    // Over-limit initial prop is rejected consistently (not accepted on mount then reset on blur)
    const overProp = mount(J3FxConverter, { props: { amount: 1e14 } });
    expect((overProp.find("input.j3-fxc-amt-input").element as HTMLInputElement).value).toBe("");
    expect(overProp.find(".j3-fxc-unavailable").exists()).toBe(true);
    expect(overProp.find("button.j3-fxc-submit").attributes("disabled")).toBeDefined();
    await overProp.find("input.j3-fxc-amt-input").trigger("focus");
    await overProp.find("input.j3-fxc-amt-input").trigger("blur");
    expect(overProp.emitted("update:amount")).toBeUndefined();
    expect(overProp.find(".j3-fxc-unavailable").exists()).toBe(true);
    overProp.unmount();
  });

  it("syncs draft on genuine external updates, bounds echoes to the same tick, and preserves v-model overflow/decimal state (a4.2, a4.3)", async () => {
    const ext = mount(J3FxConverter, { props: { amount: 123.45 } });
    const extInput = ext.find("input.j3-fxc-amt-input");
    await extInput.trigger("focus");
    expect((extInput.element as HTMLInputElement).value).toBe("123.45");

    // External parent update from 123.45 -> 5 while focused must update input immediately
    await ext.setProps({ amount: 5 });
    await nextTick();
    expect((extInput.element as HTMLInputElement).value).toBe("5.00");

    // Blurring must NOT re-emit stale 123.45
    await extInput.trigger("blur");
    expect(ext.emitted("update:amount")).toBeUndefined();
    expect((extInput.element as HTMLInputElement).value).toBe("5.00");
    ext.unmount();

    // Real v-model:amount parent: normal echo preserves in-progress decimal drafts ("12.", "12.0")
    const vModelAmount = ref(100);
    const vModelHost = mount({
      setup() {
        return () =>
          h(J3FxConverter, {
            amount: vModelAmount.value,
            "onUpdate:amount": (v: number) => {
              vModelAmount.value = v;
            },
          });
      },
    });
    const echoInput = vModelHost.find("input.j3-fxc-amt-input");
    await echoInput.trigger("focus");
    (echoInput.element as HTMLInputElement).value = "12.";
    await echoInput.trigger("input");
    await nextTick();
    expect(vModelAmount.value).toBe(12);
    expect((echoInput.element as HTMLInputElement).value).toBe("12.");

    (echoInput.element as HTMLInputElement).value = "12.0";
    await echoInput.trigger("input");
    await nextTick();
    expect(vModelAmount.value).toBe(12);
    expect((echoInput.element as HTMLInputElement).value).toBe("12.0");

    // Subsequent genuine external update after echo still syncs immediately
    vModelAmount.value = 5;
    await nextTick();
    expect((echoInput.element as HTMLInputElement).value).toBe("5.00");
    vModelHost.unmount();

    // Real v-model:amount parent: out-of-range input echo preserves amtOverflow and unavailable result (a4.2)
    const overflowInputAmount = ref(10);
    const overflowInputHost = mount({
      setup() {
        return () =>
          h(J3FxConverter, {
            amount: overflowInputAmount.value,
            "onUpdate:amount": (v: number) => {
              overflowInputAmount.value = v;
            },
          });
      },
    });
    const ovInput = overflowInputHost.find("input.j3-fxc-amt-input");
    await ovInput.trigger("focus");
    (ovInput.element as HTMLInputElement).value = "100000000000001";
    await ovInput.trigger("input");
    await nextTick();
    expect(overflowInputAmount.value).toBe(0);
    expect(overflowInputHost.find(".j3-fxc-unavailable").text()).toBe("Amount out of range");
    expect(overflowInputHost.find(".j3-fxc-result-val .j3-money").exists()).toBe(false);
    expect(overflowInputHost.find("button.j3-fxc-submit").attributes("disabled")).toBeDefined();
    await ovInput.trigger("blur");
    await nextTick();
    expect(overflowInputHost.find(".j3-fxc-unavailable").text()).toBe("Amount out of range");
    expect(overflowInputHost.find(".j3-fxc-result-val .j3-money").exists()).toBe(false);
    overflowInputHost.unmount();

    // Real v-model:amount parent: out-of-range paste echo preserves amtOverflow and unavailable result (a4.2)
    const overflowPasteAmount = ref(10);
    const overflowPasteHost = mount({
      setup() {
        return () =>
          h(J3FxConverter, {
            amount: overflowPasteAmount.value,
            "onUpdate:amount": (v: number) => {
              overflowPasteAmount.value = v;
            },
          });
      },
    });
    const ovPasteInput = overflowPasteHost.find("input.j3-fxc-amt-input");
    await ovPasteInput.trigger("focus");
    await ovPasteInput.trigger("paste", { clipboardData: { getData: () => "100000000000001" } });
    await nextTick();
    expect(overflowPasteAmount.value).toBe(0);
    expect(overflowPasteHost.find(".j3-fxc-unavailable").text()).toBe("Amount out of range");
    expect(overflowPasteHost.find(".j3-fxc-result-val .j3-money").exists()).toBe(false);
    expect(overflowPasteHost.find("button.j3-fxc-submit").attributes("disabled")).toBeDefined();
    await ovPasteInput.trigger("blur");
    await nextTick();
    expect(overflowPasteHost.find(".j3-fxc-unavailable").text()).toBe("Amount out of range");
    expect(overflowPasteHost.find(".j3-fxc-result-val .j3-money").exists()).toBe(false);
    // Recovering with a valid amount restores J3Money and submit
    await ovPasteInput.trigger("focus");
    (ovPasteInput.element as HTMLInputElement).value = "25";
    await ovPasteInput.trigger("input");
    await nextTick();
    expect(overflowPasteAmount.value).toBe(25);
    expect(overflowPasteHost.find(".j3-fxc-unavailable").exists()).toBe(false);
    expect(overflowPasteHost.find(".j3-fxc-result-val .j3-money").exists()).toBe(true);
    expect(overflowPasteHost.find("button.j3-fxc-submit").attributes("disabled")).toBeUndefined();
    overflowPasteHost.unmount();

    // Late external reset while focused must NOT be mistaken for an echo of an ignored edit (a4.3)
    const ignored = mount(J3FxConverter, { props: { amount: 10 } });
    const ignoredInput = ignored.find("input.j3-fxc-amt-input");
    await ignoredInput.trigger("focus");
    (ignoredInput.element as HTMLInputElement).value = "-5";
    await ignoredInput.trigger("input");
    await nextTick();
    expect(ignored.emitted("update:amount")?.at(-1)).toEqual([0]);
    expect((ignoredInput.element as HTMLInputElement).value).toBe("-5");
    // Parent ignored emitted 0, then externally resets amount to 0 after the edit flushed
    await ignored.setProps({ amount: 0 });
    await nextTick();
    expect((ignoredInput.element as HTMLInputElement).value).toBe("");
    ignored.unmount();
  });

  it("forwards safe root attrs while protecting internal identity and state attrs including dynamic mixed-case updates (a4.4)", async () => {
    const extraAttrs = ref<Record<string, unknown>>({
      id: "fxc-custom",
      class: "caller-fxc",
      style: "padding: 8px",
      "aria-label": "FX desk",
      "data-test": "fxc-ok",
      "data-j3-cmp": "Spoof",
      "data-j3-selectable": "false",
      "data-pair": "FAKE/PAIR",
      "data-state": "tampered",
    });
    const w = mount({
      setup() {
        return () => h(J3FxConverter, { amount: 100, selectable: true, ...extraAttrs.value });
      },
    });
    expect(w.attributes("id")).toBe("fxc-custom");
    expect(w.classes()).toContain("j3-fx-converter");
    expect(w.classes()).toContain("caller-fxc");
    expect(w.attributes("style")).toContain("padding: 8px");
    expect(w.attributes("aria-label")).toBe("FX desk");
    expect(w.attributes("data-test")).toBe("fxc-ok");
    expect(w.attributes("data-j3-cmp")).toBe("J3FxConverter");
    expect(w.attributes("data-j3-selectable")).toBe("true");
    expect(w.attributes("data-pair")).toBeUndefined();
    expect(w.attributes("data-state")).toBeUndefined();

    // Dynamic mixed-case attribute updates after mount must never overwrite protected markers
    extraAttrs.value = {
      "data-j3-cmP": "FakeConverter",
      "data-j3-selectablE": "false",
      "data-paiR": "SPOOF/PAIR",
      "data-StatE": "hacked",
      "data-Safe": "ok",
    };
    await nextTick();
    expect(w.attributes("data-j3-cmp")).toBe("J3FxConverter");
    expect(w.attributes("data-j3-selectable")).toBe("true");
    expect(w.attributes("data-pair")).toBeUndefined();
    expect(w.attributes("data-state")).toBeUndefined();
    expect(w.attributes("data-safe")).toBe("ok");
    w.unmount();

    const loadingAttrs = ref<Record<string, unknown>>({ "aria-busy": "false", "data-j3-cmp": "Spoof" });
    const loading = mount({
      setup() {
        return () => h(J3FxConverter, { loading: true, ...loadingAttrs.value });
      },
    });
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.attributes("data-j3-cmp")).toBe("J3FxConverter");
    loadingAttrs.value = { "aria-Busy": "false", "data-j3-cmP": "Spoof" };
    await nextTick();
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.attributes("data-j3-cmp")).toBe("J3FxConverter");
    loading.unmount();
  });

  it("handles stale, loading, error (with retry), and SSR cleanly", async () => {
    const stale = mount(J3FxConverter, { props: { stale: true, asOf: "13:20" } });
    expect(stale.find("button.j3-fxc-submit").text()).toBe("Refresh quote");
    expect(stale.find(".j3-fxc-fresh").text()).toBe("⚠ Stale · as of 13:20");
    stale.unmount();

    const loading = mount(J3FxConverter, { props: { loading: true } });
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(true);
    loading.unmount();

    const err = mount(J3FxConverter, { props: { error: "Quote timed out" } });
    await err.find("button.j3-error-state-retry").trigger("click");
    expect(err.emitted("retry")).toHaveLength(1);
    err.unmount();

    const html = await renderToString(
      createSSRApp(() => h(J3Provider, null, () => h(J3FxConverter, { amount: 10000, from: "USD", to: "CNY" }))),
    );
    expect(html).toContain('data-j3-cmp="J3FxConverter"');
    expect(html).toContain("10,000.00");
    expect(html).not.toMatch(/NaN|Infinity/);
  });
});

describe("J3TimeRange", () => {
  it("renders standard finance options, emits update:modelValue and custom, and supports keyboard navigation", async () => {
    const wrapper = mount(J3TimeRange, { props: { modelValue: "1M" } });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3TimeRange");
    expect(wrapper.attributes("role")).toBe("radiogroup");
    expect(wrapper.attributes("aria-label")).toBe("Time range");
    const buttons = wrapper.findAll("button[role='radio']");
    expect(buttons.map((b) => b.text())).toEqual(["1D", "7D", "1M", "3M", "6M", "YTD", "1Y", "All", "Custom"]);
    expect(buttons[2].attributes("aria-checked")).toBe("true");
    expect(buttons[2].attributes("tabindex")).toBe("0");

    await buttons[2].trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["3M"]);
    expect(wrapper.emitted("custom")).toBeUndefined();

    await buttons[2].trigger("keydown", { key: "End" });
    expect(wrapper.emitted("update:modelValue")?.[1]).toEqual(["Custom"]);
    expect(wrapper.emitted("custom")).toHaveLength(1);

    await buttons[2].trigger("keydown", { key: "Home" });
    expect(wrapper.emitted("update:modelValue")?.[2]).toEqual(["1D"]);
    wrapper.unmount();
  });

  it("supports disabled groups, disabled custom options, sparse arrays, and blocks attr clobbering", async () => {
    const sparse: Array<string | { label: string; disabled?: boolean }> = [];
    sparse[0] = "1D";
    sparse[2] = { label: "1M", disabled: true };
    sparse[4] = "Custom";
    const wrapper = mount(J3TimeRange, {
      props: { modelValue: "1D", options: sparse },
      attrs: { items: ["SHOULD_NOT_CLOBBER"], "data-j3-cmp": "Spoof", "data-test": "tr" },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3TimeRange");
    expect(wrapper.attributes("data-test")).toBe("tr");
    const buttons = wrapper.findAll("button[role='radio']");
    expect(buttons.map((b) => b.text())).toEqual(["1D", "1M", "Custom"]);
    expect(buttons[1].attributes("disabled")).toBeDefined();

    await buttons[0].trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["Custom"]);
    expect(wrapper.emitted("custom")).toHaveLength(1);
    wrapper.unmount();

    const off = mount(J3TimeRange, { props: { modelValue: "1M", disabled: true } });
    for (const btn of off.findAll("button[role='radio']")) {
      expect(btn.attributes("disabled")).toBeDefined();
    }
    off.unmount();

    // Deduplicate options by optionValue (first-occurrence rule) so keys, checked state, and roving arrows stay unique
    const dupes = mount(J3TimeRange, {
      props: { modelValue: "1M", options: ["1M", "1M", "Custom"] },
    });
    const dupeButtons = dupes.findAll("button[role='radio']");
    expect(dupeButtons.map((b) => b.text())).toEqual(["1M", "Custom"]);
    expect(dupeButtons.filter((b) => b.attributes("aria-checked") === "true")).toHaveLength(1);
    expect(dupeButtons.filter((b) => b.attributes("tabindex") === "0")).toHaveLength(1);
    await dupeButtons[0].trigger("keydown", { key: "ArrowRight" });
    expect(dupes.emitted("update:modelValue")?.[0]).toEqual(["Custom"]);
    expect(dupes.emitted("custom")).toHaveLength(1);
    dupes.unmount();

    const firstWins = mount(J3TimeRange, {
      props: { modelValue: "1M", options: [{ label: "1 Month", value: "1M" }, "1M", "Custom"] },
    });
    expect(firstWins.findAll("button[role='radio']").map((b) => b.text())).toEqual(["1 Month", "Custom"]);
    firstWins.unmount();

    // Dynamic mixed-case protected attrs cannot overwrite J3TimeRange markers
    const trAttrs = ref<Record<string, unknown>>({ "data-j3-cmP": "Spoof", "data-j3-selectablE": "true", "data-Safe": "tr" });
    const trDynamic = mount({
      setup() {
        return () => h(J3TimeRange, { modelValue: "1M", ...trAttrs.value });
      },
    });
    expect(trDynamic.attributes("data-j3-cmp")).toBe("J3TimeRange");
    expect(trDynamic.attributes("data-j3-selectable")).toBe("false");
    expect(trDynamic.attributes("data-safe")).toBe("tr");
    trAttrs.value = { "data-j3-CMP": "Spoof2", "data-j3-SELECTABLE": "true" };
    await nextTick();
    expect(trDynamic.attributes("data-j3-cmp")).toBe("J3TimeRange");
    expect(trDynamic.attributes("data-j3-selectable")).toBe("false");
    trDynamic.unmount();

    const html = await renderToString(
      createSSRApp(() => h(J3Provider, null, () => h(J3TimeRange, { modelValue: "1M" }))),
    );
    expect(html).toContain('data-j3-cmp="J3TimeRange"');
    expect(html).toContain("j3-time-range");
  });
});

// The watchlist needs two per-update indexes. Reject allocations anywhere else,
// including a second, module-level script in the same Vue file.
function hasOnlyLocalWatchlistMaps(source: string): boolean {
  const { descriptor, errors } = parse(source);
  if (errors.length || !descriptor.scriptSetup || descriptor.script) return false;
  const setup = descriptor.scriptSetup;
  const outside = source.slice(0, setup.loc.start.offset) + source.slice(setup.loc.end.offset);
  if (/new\s+(?:Map|Set|WeakMap|Intl\.)/.test(outside)) return false;
  // Vue decodes entities and rewrites directives, bindings and slot expressions.
  // Inspect the emitted render function so alternate syntax is checked too.
  if (descriptor.template) {
    const render = compileTemplate({ source: descriptor.template.content, filename: "J3Watchlist.vue", id: "watchlist" });
    if (render.errors.length) return false;
    const template = ts.createSourceFile("render.js", render.code, ts.ScriptTarget.ES2023, true);
    function createsCollection(node: ts.Node): boolean {
      if (ts.isNewExpression(node)) return true;
      if (ts.isPropertyAccessExpression(node) && node.name.text === "groupBy") return true;
      if (ts.isElementAccessExpression(node) && ts.isStringLiteral(node.argumentExpression) &&
          node.argumentExpression.text === "groupBy") return true;
      return ts.forEachChild(node, createsCollection) === true;
    }
    if (createsCollection(template)) return false;
  }
  const code = setup.content;
  const file = ts.createSourceFile("watchlist.ts", code, ts.ScriptTarget.ES2023, true);
  const indexes = file.statements.filter(ts.isFunctionDeclaration).filter((fn) => fn.name?.text === "indexRows");
  const body = indexes[0]?.body;
  if (indexes.length !== 1 || !body) return false;
  const allocations: ts.NewExpression[] = [];
  function visit(node: ts.Node): void {
    if (ts.isNewExpression(node)) allocations.push(node);
    ts.forEachChild(node, visit);
  }
  visit(file);
  return allocations.length === 2 && allocations.every((node) =>
    ts.isIdentifier(node.expression) && node.expression.text === "Map" &&
    ts.isVariableDeclaration(node.parent) && ts.findAncestor(node, ts.isBlock) === body,
  );
}

describe("C3-15 & C3-16 static source invariants", () => {
  it("rejects an import-time Map even alongside the two local watchlist indexes", () => {
    const local = "function indexRows() { const one = new Map(); const two = new Map(); }";
    const fixture = (code: string) => `<script setup lang="ts">${code}</script>`;
    expect(hasOnlyLocalWatchlistMaps(fixture(local))).toBe(true);
    expect(hasOnlyLocalWatchlistMaps(fixture(local + " const leaked = new Map();"))).toBe(false);
    expect(hasOnlyLocalWatchlistMaps(fixture("const leaked = new Map(); " + local))).toBe(false);
  });

  it("rejects allocations inside the watchlist template", () => {
    const source = readFileSync(path.join(pkgRoot, "src/components/J3Watchlist.vue"), "utf8");
    const changed = source.replace('v-if="summaryTiles.length"', 'v-if="new Set(summaryTiles).size"');
    expect(changed).not.toBe(source);
    expect(hasOnlyLocalWatchlistMaps(changed)).toBe(false);
  });

  it.each([
    '<div v-if="new (Set)(items).size" />',
    '<div v-for="item in new/**/Set(items)" :key="item.id" />',
    '<div v-bind="{ rows: new&#32;Map() }" />',
    '<Panel><template #default="{ items }">{{ new (Set)(items).size }}</template></Panel>',
    '<div v-if="Map.groupBy(items, keyOf).size" />',
  ])("rejects collection creation in compiled template %s", (template) => {
    const local = "function indexRows() { const one = new Map(); const two = new Map(); }";
    expect(hasOnlyLocalWatchlistMaps(`<script setup lang="ts">${local}</script><template>${template}</template>`)).toBe(false);
  });

  it("contains zero module-scope side-effecting allocations and zero raw colour literals", () => {
    for (const rel of [
      "src/metadata/markets.ts",
      "src/components/J3FxRate.vue",
      "src/components/J3FxConverter.vue",
      "src/components/J3TimeRange.vue",
      "src/components/J3AssetRow.vue",
      "src/components/J3Watchlist.vue",
    ]) {
      const src = readFileSync(path.join(pkgRoot, rel), "utf8");
      if (rel === "src/components/J3Watchlist.vue") {
        expect(hasOnlyLocalWatchlistMaps(src)).toBe(true);
        expect(src).not.toContain("Map.groupBy");
      } else {
        expect(src).not.toMatch(/new\s+(?:Map|Set|WeakMap|Intl\.)/);
      }
      expect(src).not.toMatch(/default:\s*\w+Defaults\./);
      expect(src).not.toMatch(/Math\.(?:min|max)\(\s*\.\.\./);
    }
    for (const rel of [
      "src/styles/components/j3fxrate.css",
      "src/styles/components/j3fxconverter.css",
      "src/styles/components/j3timerange.css",
      "src/styles/components/j3assetrow.css",
      "src/styles/components/j3watchlist.css",
    ]) {
      const css = readFileSync(path.join(pkgRoot, rel), "utf8");
      expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
    }
  });
});

describe("J3AssetRow", () => {
  afterEach(() => {
    usePrivacyMode().set(false);
  });

  it("gives the press fill precedence over hover for an unselected interactive row", () => {
    const css = readFileSync(path.join(pkgRoot, "src/styles/components/j3assetrow.css"), "utf8");
    const hover = css.indexOf(".j3-asset-row--interactive:hover:not(:disabled)");
    const press = css.indexOf(".j3-asset-row--interactive:active:not(:disabled)");
    expect(hover).toBeGreaterThan(-1);
    expect(press).toBeGreaterThan(hover);
    expect(css.slice(press).split("}")[0]).toContain("var(--color-v5-select)");
  });

  it("uses the D-061 caption size inside the fixed initials badge", () => {
    const css = readFileSync(path.join(pkgRoot, "src/styles/components/j3assetrow.css"), "utf8");
    const badge = css.match(/\.j3-asset-row > \.j3-asset-initials \{([^}]*)\}/)?.[1];
    expect(badge).toContain("font-size: var(--v5-type-font-caption)");
  });

  it("renders interactive coin row, emits select payload, and reflects selected aria-pressed", async () => {
    const wrapper = mount(J3AssetRow, {
      props: {
        code: "USD",
        name: "US Dollar Reserve",
        subtitle: "Alderstone Operating · USD",
        amount: 84240.5,
        currency: "USD",
        changePct: 1.84,
        sparkline: [81200, 82100, 81950, 83100, 83800, 84240.5],
        selected: true,
      },
    });
    expect(wrapper.element.tagName).toBe("BUTTON");
    expect(wrapper.attributes("type")).toBe("button");
    expect(wrapper.attributes("aria-pressed")).toBe("true");
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3AssetRow");
    expect(wrapper.find(".j3-asset-name").text()).toBe("US Dollar Reserve");
    expect(wrapper.find(".j3-asset-code").text()).toBe("Alderstone Operating · USD");
    expect(wrapper.find(".j3-currency-coin").exists()).toBe(true);
    expect(wrapper.find("svg.j3-mini-spark").exists()).toBe(true);
    expect(wrapper.find(".j3-change-pill").text()).toContain("1.84%");

    await wrapper.trigger("click");
    expect(wrapper.emitted("select")).toEqual([[{ code: "USD", name: "US Dollar Reserve", amount: 84240.5 }]]);
  });

  it("supports initials fallback, static non-interactive div mode, and loading skeleton", () => {
    const initRow = mount(J3AssetRow, {
      props: {
        code: "TR",
        name: "Treasury Sweep",
        initials: "ts-extra",
        amount: Number.NaN,
        currency: "USD",
        interactive: false,
      },
    });
    expect(initRow.element.tagName).toBe("DIV");
    expect(initRow.attributes("aria-pressed")).toBeUndefined();
    expect(initRow.find(".j3-asset-initials").text()).toBe("TS");
    expect(initRow.find(".j3-asset-code").text()).toBe("TR");
    expect(initRow.text()).toContain("$0.00");

    const loadingRow = mount(J3AssetRow, { props: { loading: true } });
    expect(loadingRow.attributes("aria-busy")).toBe("true");
    expect(loadingRow.find(".j3-skeleton").exists()).toBe(true);
  });

  it("skips sparse sparkline holes, masks amount under privacy mode, and protects internal root attrs", async () => {
    const sparse: number[] = [];
    sparse[0] = 100;
    sparse[3] = Number.NaN;
    sparse[5] = 110;

    const wrapper = mount(J3AssetRow, {
      props: {
        code: "USD",
        name: "Reserve",
        amount: 5000,
        sparkline: sparse,
        selected: false,
      },
      attrs: {
        "DATA-J3-CMP": "Fake",
        "ARIA-PRESSED": "true",
        "data-testid": "asset-row-safe",
      },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3AssetRow");
    expect(wrapper.attributes("aria-pressed")).toBe("false");
    expect(wrapper.attributes("data-testid")).toBe("asset-row-safe");
    expect(wrapper.find("svg.j3-mini-spark").exists()).toBe(true);

    usePrivacyMode().set(true);
    await nextTick();
    expect(wrapper.find(".j3-money-mask").text()).toBe("••••");
  });
});

describe("J3Watchlist", () => {
  const sampleSummary = [
    { label: "USD / CNY", value: "7.2485", changePct: 0.42 },
    { label: "USD / PEN", value: "3.7420", changePct: -0.18 },
    { label: "EUR / USD", value: "1.0842", changePct: 0.15 },
    { label: "EXTRA", value: "9.9999", changePct: 1.0 },
  ];
  const sampleItems = [
    { code: "USD", name: "US Dollar Reserve", amount: 84240.5, currency: "USD", changePct: 1.84, watched: true },
    { code: "CNY", name: "Renminbi Settlement", amount: 305840, currency: "CNY", changePct: 0.62, watched: true },
    { code: "PEN", name: "Sol Working Account", amount: 41280, currency: "PEN", changePct: -0.45, watched: true },
    { code: "EUR", name: "Euro Escrows", amount: 14600, currency: "EUR", changePct: -0.92, watched: false },
  ];

  it.each([{ currency: "USD" }, { initials: "US" }, { subtitle: "USD" }])(
    "retains an unchanged account when its display defaults or badge change: %o",
    async (update) => {
      const row = ref({ code: "USD", name: "US Dollar Reserve", amount: 8450 });
      const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { items: [row.value] } });
      try {
        const button = wrapper.get<HTMLButtonElement>(".j3-asset-row").element;
        button.focus();
        Object.assign(row.value, update);
        await nextTick();
        expect(document.activeElement === button).toBe(true);
        button.click();
        expect(wrapper.emitted("select")).toEqual([[{ code: "USD", name: row.value.name, amount: 8450 }]]);
      } finally {
        wrapper.unmount();
      }
    },
  );

  it("retains selection focus for a copied sparkline but not a changed quote", async () => {
    const reserve = { ...sampleItems[0], sparkline: [1, 2, 3] };
    const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { items: [reserve] } });
    try {
      const button = wrapper.get<HTMLButtonElement>(".j3-asset-row").element;
      button.focus();
      await wrapper.setProps({ items: [{ ...reserve, selected: true, sparkline: [...reserve.sparkline] }] });
      expect(button.getAttribute("aria-pressed")).toBe("true");
      expect(document.activeElement === button).toBe(true);
      await wrapper.setProps({ items: [{ ...reserve, selected: true, sparkline: [1, 2, 4] }] });
      expect(button.isConnected).toBe(false);
      expect(document.activeElement).toBe(document.body);
    } finally {
      wrapper.unmount();
    }
  });

  it.each([NaN, Infinity, -Infinity, undefined])("ignores skipped sparkline points on a selection clone (%s)", async (point) => {
    const sparkline = [1, point ?? 0, 2, 3];
    if (point === undefined) delete sparkline[1];
    const row = { ...sampleItems[0], sparkline };
    const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { items: [row] } });
    try {
      const button = wrapper.get<HTMLButtonElement>(".j3-asset-row").element;
      button.focus();
      sparkline.splice(1, 1);
      await wrapper.setProps({ items: [{ ...row, selected: true }] });
      expect(document.activeElement === button).toBe(true);
      expect(button.getAttribute("aria-pressed")).toBe("true");
      await wrapper.setProps({ items: [{ ...row, sparkline: [1, 2] }] });
      expect(button.isConnected).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it("retains the focused account when another instrument is inserted before it", async () => {
    const items = sampleItems.slice(1, 3).map((item) => ({ ...item, id: item.code }));
    const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { items } });
    try {
      const pen = wrapper.findAll<HTMLButtonElement>(".j3-asset-row")[1].element;
      pen.focus();
      expect(document.activeElement).toBe(pen);
      await wrapper.setProps({ items: [{ ...sampleItems[0], id: "USD" }, ...items] });
      expect(document.activeElement === pen).toBe(true);
      expect(wrapper.findAll(".j3-asset-row")[2].element).toBe(pen);
    } finally {
      wrapper.unmount();
    }
  });

  it.each(["Gainers", "Losers"])("keeps focus through a %s feed reorder until the account leaves", async (tab) => {
    const sign = tab === "Gainers" ? 1 : -1;
    const eur = { ...sampleItems[3], id: "EUR", changePct: sign * 1.5 };
    const pen = { ...sampleItems[2], id: "PEN", changePct: sign };
    const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { tab, items: [eur, pen] } });
    try {
      const button = wrapper.findAll<HTMLButtonElement>(".j3-asset-row")[1].element;
      button.focus();
      await wrapper.setProps({ items: [eur, { ...pen, changePct: sign * 2, amount: 42000 }] });
      expect(wrapper.get(".j3-asset-row").element).toBe(button);
      expect(document.activeElement === button).toBe(true);
      button.click();
      expect(wrapper.emitted("select")).toEqual([[{ code: "PEN", name: pen.name, amount: 42000 }]]);
      await wrapper.setProps({ items: [eur, { ...pen, changePct: 0 }] });
      expect(button.isConnected).toBe(false);
      expect(document.activeElement).toBe(document.body);
    } finally {
      wrapper.unmount();
    }
  });

  it("keeps the Operating account focused when a same-name Escrow account is prepended without IDs", async () => {
    const operating = { ...sampleItems[0], subtitle: "Operating", amount: 8450 };
    const escrow = { ...operating, subtitle: "Escrow", amount: 150 };
    const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { items: [operating] } });
    try {
      const button = wrapper.get<HTMLButtonElement>(".j3-asset-row").element;
      button.focus();
      await wrapper.setProps({ items: [escrow, { ...operating }] });
      expect(button.textContent).toContain("Operating");
      expect(document.activeElement === button).toBe(true);
      button.click();
      expect(wrapper.emitted("select")).toEqual([[{ code: "USD", name: operating.name, amount: 8450 }]]);
    } finally {
      wrapper.unmount();
    }
  });

  it.each([undefined, "duplicate"])("never reassigns focus by position for indistinguishable rows (id %s)", async (id) => {
    const first = { ...sampleItems[0], id, amount: 8450 };
    const second = { ...first, amount: 150 };
    const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { items: [first, second] } });
    try {
      const button = wrapper.get<HTMLButtonElement>(".j3-asset-row").element;
      button.focus();
      await wrapper.setProps({ items: [{ ...second }, { ...first }] });
      expect(button.isConnected).toBe(false);
      expect(document.activeElement).toBe(document.body);
      expect(wrapper.findAll(".j3-asset-row")).toHaveLength(2);
    } finally {
      wrapper.unmount();
    }
  });

  it("drops focus when a different ID-less reserve replaces the only account", async () => {
    const reserve = { ...sampleItems[0], subtitle: "Reserve", amount: 8450 };
    const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { items: [reserve] } });
    try {
      const button = wrapper.get<HTMLButtonElement>(".j3-asset-row").element;
      button.focus();
      await wrapper.setProps({ items: [{ ...reserve, amount: 150 }] });
      expect(button.isConnected).toBe(false);
      expect(document.activeElement).toBe(document.body);
    } finally {
      wrapper.unmount();
    }
  });

  it.each([undefined, "duplicate"])("drops focus when a reactive object changes accounts without a unique ID (id %s)", async (id) => {
    const reserve = ref({ ...sampleItems[0], id, amount: 8450 });
    const items = [reserve.value, ...(id ? [{ ...sampleItems[1], id }] : [])];
    const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { items } });
    try {
      const button = wrapper.get<HTMLButtonElement>(".j3-asset-row").element;
      button.focus();
      expect(document.activeElement).toBe(button);
      Object.assign(reserve.value, { code: "EUR", name: "Euro Reserve", currency: "EUR", amount: 150 });
      await nextTick();
      expect(wrapper.get(".j3-asset-name").text()).toBe("Euro Reserve");
      expect(button.isConnected).toBe(false);
      expect(document.activeElement).toBe(document.body);
      expect(wrapper.emitted("select")).toBeUndefined();
    } finally {
      wrapper.unmount();
    }
  });

  it("keeps focus when the parent selects an otherwise unchanged ID-less clone", async () => {
    const reserve = ref({ ...sampleItems[0], amount: 8450, selected: false });
    const select = vi.fn(() => { reserve.value = { ...reserve.value, selected: true }; });
    const wrapper = mount({
      render: () => h(J3Watchlist, { items: [reserve.value], onSelect: select }),
    }, { attachTo: document.body });
    try {
      const button = wrapper.get<HTMLButtonElement>(".j3-asset-row").element;
      button.focus();
      expect(button.getAttribute("aria-pressed")).toBe("false");
      button.click();
      await nextTick();
      expect(select).toHaveBeenCalledWith({ code: "USD", name: reserve.value.name, amount: 8450 });
      expect(wrapper.get(".j3-asset-row").attributes("aria-pressed")).toBe("true");
      expect(button.isConnected).toBe(true);
      expect(document.activeElement).toBe(button);
    } finally {
      wrapper.unmount();
    }
  });

  it("keeps the same ID-less object through a quote update and emits its latest amount", async () => {
    const reserve = ref({ ...sampleItems[0], amount: 8450 });
    const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { items: [reserve.value] } });
    try {
      const button = wrapper.get<HTMLButtonElement>(".j3-asset-row").element;
      button.focus();
      reserve.value.amount = 8460;
      await nextTick();
      expect(document.activeElement).toBe(button);
      button.click();
      expect(wrapper.emitted("select")).toEqual([[{ code: "USD", name: reserve.value.name, amount: 8460 }]]);
    } finally {
      wrapper.unmount();
    }
  });

  it("does not choose a focused occurrence when one account reference is repeated", async () => {
    const reserve = { ...sampleItems[0], amount: 8450 };
    const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { items: [reserve] } });
    try {
      const button = wrapper.get<HTMLButtonElement>(".j3-asset-row").element;
      button.focus();
      await wrapper.setProps({ items: [reserve, reserve] });
      expect(wrapper.findAll(".j3-asset-row")).toHaveLength(2);
      expect(button.isConnected).toBe(false);
      expect(document.activeElement).toBe(document.body);
    } finally {
      wrapper.unmount();
    }
  });

  it.each([undefined, "duplicate"])("keeps a surviving reserve through unrelated quotes and collisions (id %s)", async (id) => {
    const reserve = { ...sampleItems[0], id, subtitle: "Reserve", amount: 8450 };
    const other = { ...reserve, amount: 150 };
    const pen = { ...sampleItems[2], changePct: 1 };
    const wrapper = mount(J3Watchlist, { attachTo: document.body, props: { tab: "Gainers", items: [reserve, other, pen] } });
    try {
      const button = wrapper.get<HTMLButtonElement>(".j3-asset-row").element;
      button.focus();
      await wrapper.setProps({ items: [reserve, other, { ...pen, amount: 42000 }] });
      expect(document.activeElement === button).toBe(true);
      await wrapper.setProps({ items: [pen, reserve] });
      expect(document.activeElement === button).toBe(true);
      await wrapper.setProps({ items: [other, reserve, pen] });
      expect(document.activeElement === button).toBe(true);
      button.click();
      expect(wrapper.emitted("select")).toEqual([[{ code: "USD", name: reserve.name, amount: 8450 }]]);
    } finally {
      wrapper.unmount();
    }
  });

  it.each(["restore", "inside", "outside"])("handles shadow-root focus during a Gainers reorder (%s)", async (target) => {
    const host = document.body.appendChild(document.createElement("div"));
    const shadow = host.attachShadow({ mode: "open" });
    const other = (target === "inside" ? shadow : document.body).appendChild(document.createElement("button"));
    const eur = { ...sampleItems[3], id: "EUR", changePct: 1.5 };
    const pen = { ...sampleItems[2], id: "PEN", changePct: 1 };
    const wrapper = mount(J3Watchlist, {
      attachTo: shadow.appendChild(document.createElement("div")),
      props: { tab: "Gainers", items: [eur, pen] },
    });
    try {
      const button = wrapper.findAll<HTMLButtonElement>(".j3-asset-row")[1].element;
      button.focus();
      expect(document.activeElement === host && shadow.activeElement === button).toBe(true);
      const list = button.parentElement!;
      const insert = list.insertBefore.bind(list);
      vi.spyOn(list, "insertBefore").mockImplementation((child, before) => {
        const result = insert(child, before);
        if (target !== "restore") other.focus();
        return result;
      });
      await wrapper.setProps({ items: [eur, { ...pen, changePct: 2, amount: 42000 }] });
      expect(wrapper.get(".j3-asset-row").element).toBe(button);
      const active = target === "outside" ? document.activeElement : shadow.activeElement;
      expect(active === (target === "restore" ? button : other)).toBe(true);
    } finally {
      wrapper.unmount();
      host.remove();
      other.remove();
    }
  });

  it("marks non-finite summary values unavailable and preserves string precision", () => {
    const wrapper = mount(J3Watchlist, { props: { summary: [
      { label: "Missing quote", value: Number.NaN },
      { label: "Zero denominator", value: Infinity },
      { label: "USD / PEN", value: "3.7420" },
    ] } });
    expect(wrapper.findAll(".j3-watchlist-tile-val").map((tile) => tile.text())).toEqual(["—", "—", "3.7420"]);
    wrapper.unmount();
  });

  it("caps summary tiles at 3, filters and sorts tabs cleanly, and emits update:tab and select", async () => {
    const wrapper = mount(J3Watchlist, {
      props: {
        summary: sampleSummary,
        items: sampleItems,
        asOf: "14:02",
        source: "Delayed 10 min",
      },
    });
    expect(wrapper.findAll(".j3-watchlist-tile")).toHaveLength(3);
    expect(wrapper.findAll(".j3-asset-row")).toHaveLength(3);

    const tabs = wrapper.findAll('button[role="tab"]');
    await tabs.find((t) => t.text() === "Losers")!.trigger("click");
    expect(wrapper.emitted("update:tab")).toEqual([["Losers"]]);
    expect(wrapper.findAll(".j3-asset-name").map((n) => n.text())).toEqual(["Euro Escrows", "Sol Working Account"]);

    await tabs.find((t) => t.text() === "Gainers")!.trigger("click");
    expect(wrapper.findAll(".j3-asset-name").map((n) => n.text())).toEqual(["US Dollar Reserve", "Renminbi Settlement"]);

    await tabs.find((t) => t.text() === "All")!.trigger("click");
    expect(wrapper.findAll(".j3-asset-row")).toHaveLength(4);

    await wrapper.find(".j3-asset-row").trigger("click");
    expect(wrapper.emitted("select")).toEqual([[{ code: "USD", name: "US Dollar Reserve", amount: 84240.5 }]]);
  });

  it("renders stale gold indicator, loading skeleton, J3ErrorState with retry, empty state, and sparse/duplicate safety", async () => {
    const sparseItems: typeof sampleItems = [];
    sparseItems[0] = { code: "USD", name: "Dup", amount: 100, currency: "USD", changePct: Number.NaN, watched: true };
    sparseItems[2] = { code: "USD", name: "Dup", amount: 200, currency: "USD", changePct: 0, watched: true };

    const emptyGainers = mount(J3Watchlist, {
      props: { items: sparseItems, tab: "Gainers", stale: true, asOf: "13:05" },
    });
    expect(emptyGainers.find(".j3-watchlist-fresh--stale").text()).toContain("Stale · as of 13:05");
    expect(emptyGainers.find(".j3-fin-empty-title").text()).toBe("No gainers items");

    const loading = mount(J3Watchlist, { props: { loading: true } });
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.find(".j3-skeleton").exists()).toBe(true);

    const errored = mount(J3Watchlist, { props: { error: "Market quotes failed to load." } });
    expect(errored.find('[data-j3-cmp="J3ErrorState"]').exists()).toBe(true);
    await errored.find("button.j3-error-state-retry").trigger("click");
    expect(errored.emitted("retry")).toEqual([[]]);
  });

  it("renders SSR cleanly for J3AssetRow and J3Watchlist and keeps stylesheets free of blue tokens (star 314)", async () => {
    const app = createSSRApp({
      render: () =>
        h(J3Provider, null, () => [
          h(J3AssetRow, { code: "USD", name: "US Dollar Reserve", amount: 84240.5, changePct: 1.84, sparkline: [1, 2, 3] }),
          h(J3Watchlist, {
            summary: [{ label: "USD / CNY", value: "7.2485", changePct: 0.42 }],
            items: [{ code: "USD", name: "US Dollar Reserve", amount: 84240.5, changePct: 1.84, watched: true }],
          }),
        ]),
    });
    const html = await renderToString(app);
    expect(html).toContain('data-j3-cmp="J3AssetRow"');
    expect(html).toContain('data-j3-cmp="J3Watchlist"');
    expect(html).not.toMatch(/NaN|Infinity/);

    for (const file of ["j3assetrow.css", "j3watchlist.css"]) {
      const css = readFileSync(path.join(pkgRoot, "src/styles/components", file), "utf8");
      expect(css).not.toMatch(/--color-v5-sky|--color-status-info/i);
    }
  });
});
