import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import UI, {
  J3Chart,
  J3Provider,
  J3Sparkline,
  type J3ChartItem,
} from "../src/index";
import { CHART_SERIES_PALETTE, PLOT_SERIES_PALETTE } from "../src/metadata/charts";

const SAMPLE_SERIES: J3ChartItem[] = [14, 27, null, 33, 22, 36, 40].map((value, i) => ({
  value,
  label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i],
  series: i === 6 ? 1 : 0,
}));

const WEEKLY_GROUPED: J3ChartItem[] = [
  { label: "Mon", track: 72, bars: [{ value: 11, forecast: 16 }, { value: 8 }] },
  { label: "Tue", track: 81, bars: [{ value: 14, forecast: 19 }, { value: 11 }] },
  { label: "Wed", track: 62, bars: [{ value: 17, forecast: 22 }, { value: 13 }] },
];

describe("J3Chart & J3Sparkline (C3-05)", () => {
  it("uses a warm-only series palette with zero blue/sky/cyan tokens (colour.charts-no-blue, star 314)", () => {
    expect(CHART_SERIES_PALETTE).toEqual([
      "var(--color-v5-accent)",
      "var(--color-v5-gold)",
      "var(--color-v5-green)",
      "var(--color-v5-violet)",
      "var(--color-v5-bright)",
      "var(--color-v5-text)",
    ]);
    for (const token of [...CHART_SERIES_PALETTE, ...PLOT_SERIES_PALETTE]) {
      expect(token).toMatch(/^var\(--color-v5-/);
      expect(token).not.toMatch(/sky|blue|cyan|info/i);
    }
  });

  it("renders populated bar chart with plot header, View as table toggle, missing-value dash, and warm fills", () => {
    const wrapper = mount(J3Chart, {
      props: {
        items: SAMPLE_SERIES,
        type: "bar",
        label: "Daily orders",
        height: 130,
      },
    });
    expect(wrapper.find(".j3-plot").exists()).toBe(true);
    expect(wrapper.find(".j3-plot-title").text()).toBe("Daily orders");
    const toggle = wrapper.find("button.j3-plot-toggle");
    expect(toggle.exists()).toBe(true);
    expect(toggle.text()).toBe("View as table");
    expect(toggle.attributes("aria-pressed")).toBe("false");

    const svg = wrapper.find("svg.j3-point");
    expect(svg.exists()).toBe(true);
    expect(svg.attributes("role")).toBe("slider");
    expect(svg.attributes("tabindex")).toBe("0");
    expect(svg.attributes("aria-label")).toBe("Daily orders");
    expect(svg.attributes("aria-valuemin")).toBe("1");
    expect(svg.attributes("aria-valuemax")).toBe("7");
    expect(svg.attributes("aria-valuenow")).toBe("1");
    expect(svg.attributes("aria-valuetext")).toBe("Mon · 14");

    // 6 non-null bars + 1 missing dash ("—")
    const bars = svg.findAll("rect[data-bar]");
    expect(bars).toHaveLength(6);
    expect(bars[0]!.attributes("fill")).toBe("var(--color-v5-accent)");
    expect(bars[5]!.attributes("fill")).toBe("var(--color-v5-gold)");
    expect(svg.text()).toContain("—");

    // Axis labels
    const axisLabels = wrapper.findAll(".j3-axis > small").map((n) => n.text());
    expect(axisLabels).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    wrapper.unmount();
  });

  it("toggles between chart and accessible table view via View as table button", async () => {
    const wrapper = mount(J3Chart, {
      props: {
        items: SAMPLE_SERIES,
        type: "bar",
        label: "Daily orders",
        unit: "orders",
      },
    });
    const toggle = wrapper.find("button.j3-plot-toggle");
    await toggle.trigger("click");
    expect(toggle.text()).toBe("View as chart");
    expect(toggle.attributes("aria-pressed")).toBe("true");
    expect(wrapper.find("svg.j3-point").exists()).toBe(false);

    const table = wrapper.find("table.j3-plot-table");
    expect(table.exists()).toBe(true);
    const headers = table.findAll("thead th").map((th) => th.text());
    expect(headers).toEqual(["Period", "Value (orders)"]);
    const rows = table.findAll("tbody tr");
    expect(rows).toHaveLength(7);
    expect(rows[0]!.findAll("td").map((td) => td.text())).toEqual(["Mon", "14"]);
    expect(rows[2]!.findAll("td").map((td) => td.text())).toEqual(["Wed", "—"]);

    await toggle.trigger("click");
    expect(toggle.text()).toBe("View as table");
    expect(toggle.attributes("aria-pressed")).toBe("false");
    expect(wrapper.find("svg.j3-point").exists()).toBe(true);
    wrapper.unmount();
  });

  it("supports keyboard stepping (ArrowRight, ArrowLeft, Home, End) with aria-live output and Enter/Space select", async () => {
    const wrapper = mount(J3Chart, {
      props: {
        items: SAMPLE_SERIES,
        type: "bar",
        label: "Daily orders",
      },
    });
    const svg = wrapper.find("svg.j3-point");
    const output = wrapper.find("figcaption output");
    expect(output.attributes("aria-live")).toBe("polite");
    expect(output.text()).toBe("");

    await svg.trigger("focus");
    expect(output.text()).toBe("Mon · 14");
    expect(svg.attributes("aria-valuenow")).toBe("1");

    await svg.trigger("keydown", { key: "ArrowRight" });
    expect(output.text()).toBe("Tue · 27");
    expect(svg.attributes("aria-valuenow")).toBe("2");

    await svg.trigger("keydown", { key: "ArrowRight" });
    expect(output.text()).toBe("Wed · No data");

    await svg.trigger("keydown", { key: "End" });
    expect(output.text()).toBe("Sun · 40");
    expect(svg.attributes("aria-valuenow")).toBe("7");

    await svg.trigger("keydown", { key: "Home" });
    expect(output.text()).toBe("Mon · 14");

    await svg.trigger("keydown", { key: "ArrowLeft" });
    expect(output.text()).toBe("Sun · 40");

    await svg.trigger("keydown", { key: "Enter" });
    await svg.trigger("keydown", { key: " " });
    const emitted = wrapper.emitted("select");
    expect(emitted).toHaveLength(2);
    expect(emitted![0]).toEqual([SAMPLE_SERIES[6], 6, 0]);

    await svg.trigger("blur");
    expect(output.text()).toBe("");
    wrapper.unmount();
  });

  it("renders #detail slot when a point is active", async () => {
    const wrapper = mount(J3Chart, {
      props: {
        items: [{ label: "Jan", value: 120 }, { label: "Feb", value: 180 }],
        type: "line",
        label: "Monthly",
      },
      slots: {
        detail: ({ item, index }: { item?: J3ChartItem; index: number }) =>
          index >= 0 ? `Custom #${index}: ${(item as { label?: string })?.label}` : "",
      },
    });
    const svg = wrapper.find("svg.j3-point");
    await svg.trigger("focus");
    expect(wrapper.find("figcaption output").text()).toBe("Custom #0: Jan");
    await svg.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.find("figcaption output").text()).toBe("Custom #1: Feb");
    wrapper.unmount();
  });

  it("delegates loading to J3Skeleton, error to J3ErrorState (with retry), and empty to J3EmptyState", async () => {
    const loading = mount(J3Chart, { props: { loading: true, label: "Daily orders" } });
    expect(loading.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(true);
    expect(loading.find('[role="status"]').attributes("aria-label")).toBe("Loading Daily orders");
    expect(loading.findAll(".j3-skeleton-line")).toHaveLength(4);
    loading.unmount();

    const errored = mount(J3Chart, { props: { error: "Metrics feed timed out." } });
    expect(errored.find('[data-j3-cmp="J3ErrorState"]').exists()).toBe(true);
    expect(errored.text()).toContain("Data unavailable");
    expect(errored.text()).toContain("Metrics feed timed out.");
    await errored.find("button.j3-error-state-retry").trigger("click");
    expect(errored.emitted("retry")).toHaveLength(1);
    errored.unmount();

    const empty = mount(J3Chart, { props: { items: [], label: "Daily orders" } });
    expect(empty.find('[data-j3-cmp="J3EmptyState"]').exists()).toBe(true);
    expect(empty.text()).toContain("No observations");
    expect(empty.text()).toContain("Choose another period.");
    empty.unmount();
  });

  it("supports grouped, area, forecast, scatter, donut, treemap, hbar, gauge, multi-line, combo, waterfall, stacked, and histogram types", async () => {
    const grouped = mount(J3Chart, {
      props: { items: WEEKLY_GROUPED, type: "grouped", series: ["Built", "Reviewed"], showValues: true, axis: true, track: true, label: "Daily throughput" },
    });
    expect(grouped.findAll(".j3-plot-key > span")).toHaveLength(2);
    expect(grouped.findAll(".j3-forecast-cap").length).toBeGreaterThan(0);
    expect(grouped.findAll(".j3-chart-track")).toHaveLength(3);
    grouped.unmount();

    const area = mount(J3Chart, { props: { items: [8, 13, 12, 24, 15], type: "area", label: "Area" } });
    expect(area.find("linearGradient").exists()).toBe(true);
    expect(area.find("polygon").exists()).toBe(true);
    area.unmount();

    const forecast = mount(J3Chart, { props: { items: [10, 14, 18, 22, 26], type: "forecast", label: "Forecast" } });
    expect(forecast.findAll('line[stroke-dasharray="6 4"]').length).toBeGreaterThan(0);
    forecast.unmount();

    const scatter = mount(J3Chart, { props: { items: [10, 25, 18], type: "scatter", label: "Scatter" } });
    expect(scatter.findAll("line")).toHaveLength(0);
    expect(scatter.findAll("circle")).toHaveLength(3);
    scatter.unmount();

    const donut = mount(J3Chart, { props: { items: [{ label: "A", value: 60 }, { label: "B", value: 40 }], type: "donut", label: "Split" } });
    expect(donut.find(".j3-chart--donut").exists()).toBe(true);
    expect(donut.findAll(".j3-donut-key button")).toHaveLength(2);
    await donut.findAll(".j3-donut-key button")[1]!.trigger("click");
    expect(donut.emitted("select")?.[0]?.[1]).toBe(1);
    donut.unmount();

    const treemap = mount(J3Chart, { props: { items: [{ label: "Photos", value: 48 }, { label: "Logs", value: 26 }, { label: "Cache", value: 16 }], type: "treemap", label: "Storage" } });
    expect(treemap.find(".j3-treemap").exists()).toBe(true);
    expect(treemap.findAll(".j3-treemap button")).toHaveLength(3);
    await treemap.findAll(".j3-treemap button")[0]!.trigger("click");
    expect(treemap.emitted("select")?.[0]?.[1]).toBe(0);
    treemap.unmount();

    const hbar = mount(J3Chart, { props: { items: [{ label: "Current", value: 31480 }, { label: "1-30 d", value: 15840 }], type: "hbar", label: "Aging" } });
    expect(hbar.find(".j3-chart-hbar").exists()).toBe(true);
    expect(hbar.findAll("button.j3-hbar")).toHaveLength(2);
    await hbar.findAll("button.j3-hbar")[1]!.trigger("click");
    expect(hbar.emitted("select")?.[0]?.[1]).toBe(1);
    hbar.unmount();

    const gauge = mount(J3Chart, { props: { items: [{ value: 72, detail: "72 / 100" }], type: "gauge", max: 100, label: "Quota" } });
    expect(gauge.find('[role="meter"]').attributes("aria-valuenow")).toBe("72");
    expect(gauge.text()).toContain("72%");
    gauge.unmount();

    for (const specialType of ["multi-line", "combo", "waterfall", "stacked", "histogram"] as const) {
      const items = specialType === "waterfall"
        ? [{ label: "Open", value: 42 }, { label: "Add", value: 18 }, { label: "Fee", value: -7 }, { label: "Close", value: 53, total: true }]
        : [{ label: "Jan", bars: [10, 15] }, { label: "Feb", bars: [14, 12] }];
      const w = mount(J3Chart, { props: { items, type: specialType, label: specialType } });
      expect(w.find("svg.j3-plot-svg").exists()).toBe(true);
      const body = w.find('.j3-plot-body[role="slider"]');
      expect(body.exists()).toBe(true);
      await body.trigger("focus");
      expect(w.find("output.j3-plot-tip").exists()).toBe(true);
      await body.trigger("keydown", { key: "Enter" });
      expect(w.emitted("select")).toHaveLength(1);
      w.unmount();
    }
  });

  it("renders J3Sparkline inventory states (up, down, flat, bar, empty) and forwards select", async () => {
    const up = mount(J3Sparkline, { props: { label: "Orders", items: [4, 6, 9, 14] } });
    expect(up.find("figure.j3-chart--compact.j3-sparkline").exists()).toBe(true);
    expect(up.find(".j3-plot").exists()).toBe(false);
    expect(up.findAll("svg.j3-point line")).toHaveLength(3);
    const svg = up.find("svg.j3-point");
    await svg.trigger("focus");
    await svg.trigger("keydown", { key: "Enter" });
    expect(up.emitted("select")).toEqual([[4, 0, 0]]);
    up.unmount();

    const down = mount(J3Sparkline, { props: { label: "Errors", items: [14, 10, 7, 3] } });
    expect(down.findAll("svg.j3-point line")).toHaveLength(3);
    down.unmount();

    const flat = mount(J3Sparkline, { props: { label: "Steady", items: [8, 8, 8, 8] } });
    expect(flat.findAll("svg.j3-point line")).toHaveLength(3);
    flat.unmount();

    const bar = mount(J3Sparkline, { props: { label: "Orders", type: "bar", items: [4, 8, 6, 10] } });
    expect(bar.findAll("svg.j3-point rect[data-bar]")).toHaveLength(4);
    bar.unmount();

    const empty = mount(J3Sparkline, { props: { label: "Empty", items: [] } });
    expect(empty.find('[data-j3-cmp="J3EmptyState"]').exists()).toBe(true);
    empty.unmount();
  });

  it("disconnects ResizeObserver cleanly on unmount and survives SSR without ResizeObserver", async () => {
    const disconnect = vi.fn();
    const observe = vi.fn();
    const origRO = globalThis.ResizeObserver;
    class MockRO {
      observe = observe;
      disconnect = disconnect;
      unobserve = vi.fn();
    }
    vi.stubGlobal("ResizeObserver", MockRO);
    try {
      const wrapper = mount(J3Chart, { props: { items: SAMPLE_SERIES, type: "bar", label: "Daily orders" } });
      await wrapper.vm.$nextTick();
      expect(observe).toHaveBeenCalled();
      wrapper.unmount();
      expect(disconnect).toHaveBeenCalled();
    } finally {
      vi.stubGlobal("ResizeObserver", origRO);
    }

    // SSR without ResizeObserver + client hydration without warnings
    const savedRO = globalThis.ResizeObserver;
    vi.stubGlobal("ResizeObserver", undefined);
    let html = "";
    const tree = () =>
      h(J3Provider, null, () => [
        h(J3Chart, { items: SAMPLE_SERIES, type: "bar", label: "Daily orders", height: 130 }),
        h(J3Sparkline, { items: [4, 8, 6, 10], label: "Orders", type: "bar" }),
        h(J3Chart, { items: [], label: "Empty" }),
        h(J3Chart, { loading: true, label: "Loading" }),
      ]);
    try {
      html = await renderToString(createSSRApp(tree).use(UI));
      expect(html).toContain("Daily orders");
      expect(html).toContain("View as table");
      expect(html).not.toMatch(/NaN|Infinity/);
    } finally {
      vi.stubGlobal("ResizeObserver", savedRO);
    }

    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const warnings: string[] = [];
    const app = createSSRApp(tree).use(UI);
    app.config.warnHandler = (msg) => warnings.push(msg);
    app.mount(host);
    expect(warnings).toEqual([]);
    app.unmount();
    host.remove();
  });

  // --- Red-first regression tests for review a2 (a2.1 – a2.15) ---

  it("a2.1: renders variant-specific table columns, cells, and slider readings for candlestick, waterfall, and ragged multi-series", async () => {
    // Candlestick: Period / Open / High / Low / Close
    const candleItems = [
      { label: "Mon", open: 10, high: 15, low: 8, close: 12 },
      { label: "Tue", open: 12, high: 18, low: 11, close: 16 },
    ];
    const candle = mount(J3Chart, {
      props: { items: candleItems, type: "candlestick", label: "FX OHLC" },
    });
    const candleSlider = candle.find('.j3-plot-body[role="slider"]');
    expect(candleSlider.attributes("aria-valuetext")).toContain("Open 10");
    expect(candleSlider.attributes("aria-valuetext")).toContain("High 15");
    expect(candleSlider.attributes("aria-valuetext")).toContain("Low 8");
    expect(candleSlider.attributes("aria-valuetext")).toContain("Close 12");
    await candle.find("button.j3-plot-toggle").trigger("click");
    const candleHeaders = candle.findAll("table.j3-plot-table thead th").map((th) => th.text());
    expect(candleHeaders).toEqual(["Period", "Open", "High", "Low", "Close"]);
    const candleRows = candle.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()));
    expect(candleRows).toEqual([
      ["Mon", "10", "15", "8", "12"],
      ["Tue", "12", "18", "11", "16"],
    ]);
    candle.unmount();

    // Waterfall: positive in Increase, negative in Decrease, total in Total
    const waterItems = [
      { label: "Open", value: 42 },
      { label: "Fee", value: -7 },
      { label: "Close", value: 35, total: true },
    ];
    const water = mount(J3Chart, {
      props: { items: waterItems, type: "waterfall", label: "Bridge" },
    });
    const waterSlider = water.find('.j3-plot-body[role="slider"]');
    await waterSlider.trigger("focus");
    await waterSlider.trigger("keydown", { key: "ArrowRight" });
    expect(waterSlider.attributes("aria-valuetext")).toContain("Decrease");
    expect(waterSlider.attributes("aria-valuetext")).not.toContain("Increase");
    await water.find("button.j3-plot-toggle").trigger("click");
    const waterHeaders = water.findAll("table.j3-plot-table thead th").map((th) => th.text());
    expect(waterHeaders).toEqual(["Period", "Increase", "Decrease", "Total"]);
    const waterRows = water.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()));
    expect(waterRows).toEqual([
      ["Open", "42", "—", "—"],
      ["Fee", "—", "−7", "—"],
      ["Close", "—", "—", "35"],
    ]);
    water.unmount();

    // Ragged multi-series: rectangular table with missing cells as "—"
    const ragged = mount(J3Chart, {
      props: {
        items: [[1, 2], [null, 4], [4]],
        type: "multi-line",
        series: ["A", "B"],
        label: "Ragged",
      },
    });
    await ragged.find("button.j3-plot-toggle").trigger("click");
    const raggedRows = ragged.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()));
    expect(raggedRows).toEqual([
      ["1", "1", "2"],
      ["2", "—", "4"],
      ["3", "4", "—"],
    ]);
    ragged.unmount();
  });

  it("a2.2: normalizes NaN, ±Infinity, and sparse multi-line samples as missing with zero NaN SVG coords and no fallback to series 0", async () => {
    const core = mount(J3Chart, {
      props: {
        items: [
          { label: "A", value: 10 },
          { label: "B", value: Number.NaN },
          { label: "C", value: Number.POSITIVE_INFINITY },
          { label: "D", value: Number.NEGATIVE_INFINITY },
          { label: "E", value: 30 },
        ],
        type: "bar",
        label: "Non-finite",
      },
    });
    const svgHtml = core.find("svg.j3-point").html();
    expect(svgHtml).not.toMatch(/NaN|Infinity/);
    // Only 2 finite bars (A and E), 3 missing dashes
    expect(core.findAll("svg.j3-point rect[data-bar]")).toHaveLength(2);
    const svg = core.find("svg.j3-point");
    await svg.trigger("focus");
    await svg.trigger("keydown", { key: "ArrowRight" });
    expect(core.find("figcaption output").text()).toBe("B · No data");
    await core.find("button.j3-plot-toggle").trigger("click");
    const coreRows = core.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()));
    expect(coreRows).toEqual([
      ["A", "10"],
      ["B", "—"],
      ["C", "—"],
      ["D", "—"],
      ["E", "30"],
    ]);
    core.unmount();

    // Sparse multi-line: [[1, 2], [null, 4], [4]] has 2 points in series 0 and 2 points in series 1 (total 4 circles, not 6)
    const multi = mount(J3Chart, {
      props: {
        items: [[1, 2], [null, 4], [4]],
        type: "multi-line",
        label: "Sparse multi-line",
      },
    });
    const multiSvg = multi.find("svg.j3-plot-svg");
    expect(multiSvg.html()).not.toMatch(/NaN|Infinity/);
    expect(multiSvg.findAll("circle")).toHaveLength(4);
    multi.unmount();
  });

  it("a2.3: scales negative signed domains meaningfully and clamps/filters negative donut segments", () => {
    const spark = mount(J3Sparkline, {
      props: { items: [-1, -9, -3], label: "Negative trend" },
    });
    const lines = spark.findAll("svg.j3-point line");
    expect(lines).toHaveLength(2);
    const ys = [
      Number(lines[0]!.attributes("y1")),
      Number(lines[0]!.attributes("y2")),
      Number(lines[1]!.attributes("y2")),
    ];
    // -1, -9, -3 must map to distinct vertical positions (not all clamped to the same baseline)
    expect(ys[0]).toBeLessThan(ys[1]!);
    expect(ys[2]).toBeLessThan(ys[1]!);
    expect(ys[0]).toBeLessThan(ys[2]!);
    spark.unmount();

    const negBar = mount(J3Chart, {
      props: { items: [-1, -9, -3], type: "bar", label: "Negative bars" },
    });
    const heights = negBar.findAll("svg.j3-point rect[data-bar]").map((r) => Number(r.attributes("height")));
    expect(heights).toHaveLength(3);
    expect(heights[1]!).toBeGreaterThan(heights[2]!);
    expect(heights[2]!).toBeGreaterThan(heights[0]!);
    negBar.unmount();

    const donut = mount(J3Chart, {
      props: {
        items: [
          { label: "Neg", value: -20 },
          { label: "Zero", value: 0 },
          { label: "Pos", value: 50 },
          { label: "Bad", value: Number.NaN },
        ],
        type: "donut",
        label: "Bounded donut",
      },
    });
    const circles = donut.findAll("svg.j3-point circle");
    expect(circles.length).toBeGreaterThan(0);
    for (const c of circles) {
      const dash = c.attributes("stroke-dasharray") ?? "";
      for (const part of dash.split(/\s+/)) {
        const val = Number(part);
        expect(Number.isFinite(val)).toBe(true);
        expect(val).toBeGreaterThanOrEqual(0);
      }
    }
    donut.unmount();
  });

  it("a2.4: computes stacked chart domain from both positive and negative cumulative extents", () => {
    const stacked = mount(J3Chart, {
      props: { items: [[8, -5]], type: "stacked", label: "Mixed stacked" },
    });
    const svg = stacked.find("svg.j3-plot-svg");
    const rects = svg.findAll("rect");
    expect(rects.length).toBeGreaterThanOrEqual(2);
    const viewBox = svg.attributes("viewBox")!.split(" ").map(Number);
    const hgt = viewBox[3]!;
    for (const r of rects) {
      const y = Number(r.attributes("y"));
      const height = Number(r.attributes("height"));
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y + height).toBeLessThanOrEqual(hgt);
    }
    stacked.unmount();
  });

  it("a2.5: handles 70,000-point series without throwing RangeError from argument spreads", () => {
    const big = Array.from({ length: 70_000 }, (_, i) => (i % 100) + 1);
    const w = mount(J3Chart, {
      props: { items: big, type: "bar", compact: true, label: "Large series" },
    });
    expect(w.find("svg.j3-point").exists()).toBe(true);
    w.unmount();
  });

  it("a2.6: renders a visible stationary circle at rest for a 1-point J3Sparkline", () => {
    const single = mount(J3Sparkline, {
      props: { items: [42], label: "Single point" },
    });
    const circles = single.findAll("svg.j3-point circle");
    expect(circles).toHaveLength(1);
    expect(Number.isFinite(Number(circles[0]!.attributes("cx")))).toBe(true);
    expect(Number.isFinite(Number(circles[0]!.attributes("cy")))).toBe(true);
    single.unmount();
  });

  it("a2.7: re-evaluates #detail slot reactively with stable props and invokes #detail on special charts", async () => {
    const { ref: vueRef, defineComponent } = await import("vue");
    const useSecond = vueRef(false);
    const stableItems = [{ label: "Jan", value: 10 }, { label: "Feb", value: 20 }];
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3Chart,
            { items: stableItems, type: "bar", label: "Stable" },
            useSecond.value
              ? { detail: ({ index }: { index: number }) => (index >= 0 ? `Second:${index}` : "") }
              : { detail: ({ index }: { index: number }) => (index >= 0 ? `First:${index}` : "") },
          );
      },
    });
    const w = mount(Host);
    await w.find("svg.j3-point").trigger("focus");
    expect(w.find("figcaption output").text()).toBe("First:0");
    useSecond.value = true;
    await w.vm.$nextTick();
    expect(w.find("figcaption output").text()).toBe("Second:0");
    w.unmount();

    const special = mount(J3Chart, {
      props: {
        items: [{ label: "Open", value: 42 }, { label: "Fee", value: -7 }],
        type: "waterfall",
        label: "Bridge",
      },
      slots: {
        detail: ({ index }: { index: number }) => `Special detail #${index}`,
      },
    });
    await special.find('.j3-plot-body[role="slider"]').trigger("focus");
    expect(special.find("output.j3-plot-tip").text()).toBe("Special detail #0");
    special.unmount();
  });

  it("a2.8: suppresses click after Escape cancel, cancels drag on mid-drag items replacement, and hit-tests special charts within plot bounds", async () => {
    // 1. Escape cancels drag and suppresses trailing click on core chart
    const core = mount(J3Chart, {
      props: { items: [14, 27], type: "bar", label: "Core drag" },
    });
    const svg = core.find("svg.j3-point");
    vi.spyOn(svg.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 200, height: 160, right: 200, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
    });
    svg.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 40, clientY: 80, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    svg.element.dispatchEvent(new MouseEvent("click", { clientX: 40, clientY: 80, bubbles: true }));
    expect(core.emitted("select")).toBeUndefined();
    core.unmount();

    // 2. Data replacement mid-drag must cancel transaction and never emit stale item
    const special = mount(J3Chart, {
      props: {
        items: [{ label: "A", value: 14 }, { label: "B", value: 27 }],
        type: "waterfall",
        label: "Mid-drag replace",
      },
    });
    const body = special.find('.j3-plot-body[role="slider"]');
    vi.spyOn(body.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 480, height: 184, right: 480, bottom: 184, x: 0, y: 0, toJSON: () => ({}),
    });
    body.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: 100, clientY: 80, bubbles: true }));
    await special.setProps({
      items: [{ label: "X", value: 118 }, { label: "Y", value: 299 }],
    });
    body.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 2, clientX: 100, clientY: 80, bubbles: true }));
    body.element.dispatchEvent(new MouseEvent("click", { clientX: 100, clientY: 80, bubbles: true }));
    expect(special.emitted("select")).toBeUndefined();
    special.unmount();

    // 3. Special chart hit-testing uses actual plot bounds (respecting Y-axis margin), not equal fractions of full body
    const boundedPlot = mount(J3Chart, {
      props: {
        items: [
          { label: "Q1", value: 100000 },
          { label: "Q2", value: 200000 },
          { label: "Q3", value: 300000 },
          { label: "Q4", value: 400000 },
        ],
        type: "histogram",
        label: "Bounds test",
      },
    });
    const plotBody = boundedPlot.find('.j3-plot-body[role="slider"]');
    const plotSvg = boundedPlot.find("svg.j3-plot-svg");
    const rect = { left: 0, top: 0, width: 480, height: 184, right: 480, bottom: 184, x: 0, y: 0, toJSON: () => ({}) };
    vi.spyOn(plotBody.element, "getBoundingClientRect").mockReturnValue(rect);
    vi.spyOn(plotSvg.element, "getBoundingClientRect").mockReturnValue(rect);
    // With 480px width and "400,000" (7 chars -> left = 10 + 49 = 59, right = 472, step = 103.25),
    // clientX = 140 is inside column 0 ([59, 162.25]), whereas equal-body-fraction (140/480*4 = 1.16) wrongly hits column 1.
    plotBody.element.dispatchEvent(new PointerEvent("pointermove", { clientX: 140, clientY: 90, bubbles: true }));
    await boundedPlot.vm.$nextTick();
    expect(plotBody.attributes("aria-valuenow")).toBe("1");
    expect(plotSvg.findAll("[data-plot-index]").length).toBeGreaterThanOrEqual(4);
    boundedPlot.unmount();
  });

  it("a2.9: treemap preserves distinct indices and labels for duplicate primitive values [4, 4]", async () => {
    const tm = mount(J3Chart, {
      props: { items: [4, 4], type: "treemap", label: "Dupes" },
    });
    const tiles = tm.findAll(".j3-treemap button");
    expect(tiles).toHaveLength(2);
    expect(tiles[0]!.text()).toContain("1 · 4");
    expect(tiles[1]!.text()).toContain("2 · 4");
    await tiles[1]!.trigger("click");
    expect(tm.emitted("select")).toEqual([[4, 1, 0]]);
    tm.unmount();
  });

  it("a2.10: omits unimplemented heatmap/gantt from chart metadata and routes compact special charts cleanly", async () => {
    const { chartMetadata } = await import("../src/metadata/charts");
    expect(chartMetadata.props.type.type).not.toContain("heatmap");
    expect(chartMetadata.props.type.type).not.toContain("gantt");

    const compactWater = mount(J3Chart, {
      props: {
        items: [{ label: "Open", value: 42 }, { label: "Fee", value: -7 }, { label: "Close", value: 35, total: true }],
        type: "waterfall",
        compact: true,
        label: "Compact bridge",
      },
    });
    // Must render the special waterfall plot SVG, not fall back to unrelated single-series bar rects
    expect(compactWater.find("svg.j3-plot-svg").exists()).toBe(true);
    expect(compactWater.find("svg.j3-point").exists()).toBe(false);
    expect(compactWater.find(".j3-plot-top").exists()).toBe(false);
    compactWater.unmount();
  });

  it("a2.11: rejects arbitrary CSS color strings like blue and resolves only approved v5 role keys", () => {
    const bar = mount(J3Chart, {
      props: {
        items: [
          { label: "Bad", value: 5, color: "blue" as never },
          { label: "Good", value: 8, color: "gold" },
        ],
        type: "bar",
        label: "Color roles",
      },
    });
    const barRects = bar.findAll("svg.j3-point rect[data-bar]");
    expect(barRects[0]!.attributes("fill")).not.toBe("blue");
    expect(barRects[0]!.attributes("fill")).toMatch(/^var\(--color-v5-/);
    expect(barRects[1]!.attributes("fill")).toBe("var(--color-v5-gold)");
    bar.unmount();

    const hbar = mount(J3Chart, {
      props: {
        items: [
          { label: "Bad", value: 5, color: "blue" as never },
          { label: "Good", value: 8, color: "green" },
        ],
        type: "hbar",
        label: "Hbar roles",
      },
    });
    const fills = hbar.findAll(".j3-hbar-track > i");
    expect(fills[0]!.attributes("style")).not.toContain("blue");
    expect(fills[0]!.attributes("style")).toContain("var(--color-v5-");
    expect(fills[1]!.attributes("style")).toContain("var(--color-v5-green)");
    hbar.unmount();
  });

  it("a2.12: adds non-colour patterns on grouped/stacked bars and stroke-dasharray on multi-line series while keeping single-series parity bars untouched", () => {
    const single = mount(J3Chart, {
      props: { items: SAMPLE_SERIES, type: "bar", label: "Single parity" },
    });
    expect(single.findAll("rect.j3-chart-pattern")).toHaveLength(0);
    single.unmount();

    const grouped = mount(J3Chart, {
      props: { items: WEEKLY_GROUPED, type: "grouped", series: ["Built", "Reviewed"], label: "Grouped" },
    });
    expect(grouped.findAll("rect.j3-chart-pattern").length).toBeGreaterThan(0);
    for (const overlay of grouped.findAll("rect.j3-chart-pattern")) {
      expect(overlay.attributes("fill")).toMatch(/^url\(#.+\)$/);
    }
    grouped.unmount();

    const multi = mount(J3Chart, {
      props: {
        items: [[10, 14, 18], [16, 12, 20]],
        type: "multi-line",
        series: ["S1", "S2", "S3"],
        label: "Multi-line",
      },
    });
    const polylines = multi.findAll("svg.j3-plot-svg polyline");
    expect(polylines).toHaveLength(3);
    expect(polylines[0]!.attributes("stroke-dasharray")).toBeUndefined();
    expect(polylines[1]!.attributes("stroke-dasharray")).toBeTruthy();
    expect(polylines[2]!.attributes("stroke-dasharray")).toBeTruthy();
    expect(polylines[1]!.attributes("stroke-dasharray")).not.toBe(polylines[2]!.attributes("stroke-dasharray"));
    multi.unmount();
  });

  it("a2.14: sets tabindex=0 on scrolling table wrapper only when overflowing", async () => {
    const w = mount(J3Chart, {
      props: { items: SAMPLE_SERIES, type: "bar", label: "Overflow table" },
    });
    await w.find("button.j3-plot-toggle").trigger("click");
    const wrap = w.find(".j3-plot-table-wrap");
    expect(wrap.attributes("tabindex")).toBeUndefined();
    Object.defineProperty(wrap.element, "scrollHeight", { value: 500, configurable: true });
    Object.defineProperty(wrap.element, "clientHeight", { value: 320, configurable: true });
    await w.setProps({ items: [...SAMPLE_SERIES, { label: "Extra", value: 12 }] });
    await w.vm.$nextTick();
    expect(w.find(".j3-plot-table-wrap").attributes("tabindex")).toBe("0");
    w.unmount();
  });
});
