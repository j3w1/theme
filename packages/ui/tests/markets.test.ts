import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "vue/server-renderer";
import { J3FxConverter, J3FxRate, J3Provider, J3TimeRange } from "../src/index";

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

    for (const rate of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const bad = mount(J3FxRate, { props: { rate } });
      expect(bad.classes()).toContain("j3-fx-rate--empty");
      expect(bad.text()).toContain("No rate quoted");
      expect(bad.text()).not.toMatch(/NaN|Infinity/);
      bad.unmount();
    }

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

    const overflow = mount(J3FxConverter, {
      props: { amount: 1e308, feePct: 250, rates: { "USD/CNY": 1e308 } },
    });
    expect(overflow.text()).not.toMatch(/NaN|Infinity/);
    overflow.unmount();

    const inputWrap = mount(J3FxConverter, { props: { amount: 0 } });
    const input = inputWrap.find("input.j3-fxc-amt-input");
    await input.trigger("focus");
    (input.element as HTMLInputElement).value = "12345.67abc";
    await input.trigger("input");
    expect(inputWrap.emitted("update:amount")?.at(-1)).toEqual([12345.67]);
    (input.element as HTMLInputElement).value = "9".repeat(400);
    await input.trigger("input");
    expect(inputWrap.emitted("update:amount")?.at(-1)).toEqual([0]);
    expect(inputWrap.text()).not.toMatch(/NaN|Infinity/);
    inputWrap.unmount();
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

    const html = await renderToString(
      createSSRApp(() => h(J3Provider, null, () => h(J3TimeRange, { modelValue: "1M" }))),
    );
    expect(html).toContain('data-j3-cmp="J3TimeRange"');
    expect(html).toContain("j3-time-range");
  });
});

describe("C3-15 static source invariants", () => {
  it("contains zero module-scope side-effecting allocations and zero raw colour literals", () => {
    for (const rel of [
      "src/metadata/markets.ts",
      "src/components/J3FxRate.vue",
      "src/components/J3FxConverter.vue",
      "src/components/J3TimeRange.vue",
    ]) {
      const src = readFileSync(path.join(pkgRoot, rel), "utf8");
      expect(src).not.toMatch(/new\s+(?:Map|Set|WeakMap|Intl\.)/);
      expect(src).not.toMatch(/default:\s*\w+Defaults\./);
    }
    for (const rel of [
      "src/styles/components/j3fxrate.css",
      "src/styles/components/j3fxconverter.css",
      "src/styles/components/j3timerange.css",
    ]) {
      const css = readFileSync(path.join(pkgRoot, rel), "utf8");
      expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
    }
  });
});
