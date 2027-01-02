import { readFileSync } from "node:fs";
import path from "node:path";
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
import { CHART_COLOR_ROLES, CHART_SERIES_PALETTE, PLOT_SERIES_PALETTE } from "../src/metadata/charts";
import { moneyFill } from "../src/primitives/money";
import {
  axisLabelBox,
  badgeBoxHeight,
  badgeBoxWidth,
  colorsRepeat,
  computeCoreExtents,
  estimateTextEmWidth,
  formatCssFlexGrow,
  formatScaledTick,
  normalizeFlexWeights,
  normalizePlotData,
  plotAxes,
  sanitizeSvgDimension,
  truncateTextToEmWidth,
} from "../src/primitives/charts";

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

describe("J3Chart (C3-05)", () => {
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
    expect(empty.text()).not.toContain("Choose another period.");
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

  it("renders compact sparkline mode (up, down, flat, bar, empty) and forwards select", async () => {
    const up = mount(J3Chart, { props: { label: "Orders", type: "sparkline", compact: true, items: [4, 6, 9, 14] } });
    expect(up.find("figure.j3-chart--compact").exists()).toBe(true);
    expect(up.find(".j3-plot").exists()).toBe(false);
    expect(up.findAll("svg.j3-point line")).toHaveLength(3);
    const svg = up.find("svg.j3-point");
    await svg.trigger("focus");
    await svg.trigger("keydown", { key: "Enter" });
    expect(up.emitted("select")).toEqual([[4, 0, 0]]);
    up.unmount();

    const down = mount(J3Chart, { props: { label: "Errors", type: "sparkline", compact: true, items: [14, 10, 7, 3] } });
    expect(down.findAll("svg.j3-point line")).toHaveLength(3);
    down.unmount();

    const flat = mount(J3Chart, { props: { label: "Steady", type: "sparkline", compact: true, items: [8, 8, 8, 8] } });
    expect(flat.findAll("svg.j3-point line")).toHaveLength(3);
    flat.unmount();

    const bar = mount(J3Chart, { props: { label: "Orders", type: "bar", compact: true, items: [4, 8, 6, 10] } });
    expect(bar.findAll("svg.j3-point rect[data-bar]")).toHaveLength(4);
    bar.unmount();

    const empty = mount(J3Chart, { props: { label: "Empty", type: "sparkline", compact: true, items: [] } });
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
        h(J3Chart, { items: [4, 8, 6, 10], label: "Orders", type: "bar", compact: true }),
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

    // Sparse multi-line: [[1, 2], [null, 4], [4]] has 2 points in series 0 and 2 points in series 1 (total 4 marks, not 6)
    const multi = mount(J3Chart, {
      props: {
        items: [[1, 2], [null, 4], [4]],
        type: "multi-line",
        label: "Sparse multi-line",
      },
    });
    const multiSvg = multi.find("svg.j3-plot-svg");
    expect(multiSvg.html()).not.toMatch(/NaN|Infinity/);
    expect(multiSvg.findAll(".j3-plot-mark")).toHaveLength(4);
    expect(multiSvg.findAll('.j3-plot-mark[data-series="0"]')).toHaveLength(2);
    expect(multiSvg.findAll('.j3-plot-mark[data-series="1"]')).toHaveLength(2);
    multi.unmount();
  });

  it("a2.3: scales negative signed domains meaningfully and clamps/filters negative donut segments", () => {
    const spark = mount(J3Chart, {
      props: { items: [-1, -9, -3], type: "sparkline", compact: true, label: "Negative trend" },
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

  it("a2.5 / a4.10: handles 70,000-point series without throwing RangeError from argument spreads (fast deterministic proof)", () => {
    const big = Array.from({ length: 70_000 }, (_, i) => (i % 100) + 1);
    const norm = normalizePlotData({ items: big, type: "bar" });
    expect(norm.bars).toHaveLength(70_000);
    expect(norm.labels).toHaveLength(70_000);
    const extents = computeCoreExtents(big.map((v) => ({ v, num: v })));
    expect(extents.minVal).toBe(1);
    expect(extents.maxVal).toBe(100);
    const axes = plotAxes(480, 184, extents.minVal, extents.maxVal, norm.labels);
    expect(axes.grid.length).toBeGreaterThan(0);

    // Plus normal-sized DOM mount verification
    const w = mount(J3Chart, {
      props: { items: big.slice(0, 200), type: "bar", compact: true, label: "Large series" },
    });
    expect(w.find("svg.j3-point").exists()).toBe(true);
    expect(w.findAll("svg.j3-point rect[data-bar]")).toHaveLength(200);
    w.unmount();
  });

  it("A477: starts the plot at 10 px plus 7 px for each tick character at 11 px text, and keeps larger ticks clear of it", () => {
    for (const [high, chars, left] of [[8, 1, 17], [80, 2, 24], [800, 3, 31], [12.5, 4, 38]] as const) {
      const ticks = [0, high / 2, high].map((v) => formatScaledTick(v));
      expect(Math.max(...ticks.map((tick) => tick.length)), ticks.join(" ")).toBe(chars);
      // The browser gives 11.000002 px for the axis text.
      for (const font of [11, 16 * 0.687500125]) {
        expect(plotAxes(480, 184, 0, high, ["P1"], undefined, 1, font).left, `${chars} characters at ${font}px`).toBe(left);
      }
      const large = plotAxes(480, 184, 0, high, ["P1"], undefined, 1, 22);
      const box = axisLabelBox(large.left - 8, 40, ticks[2]!, "end", 22);
      expect(box.x - box.w / 2, `${chars} characters start inside at 22px`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w / 2, `${chars} characters end before the plot at 22px`).toBeLessThan(large.left);
    }
  });

  it("a2.6: renders a visible stationary circle at rest for a 1-point compact sparkline J3Chart", () => {
    const single = mount(J3Chart, {
      props: { items: [42], type: "sparkline", compact: true, label: "Single point" },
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
    // A bar without an approved colour of its own carries none inline: the stylesheet paints it rose.
    expect(fills[0]!.attributes("style")).not.toContain("background");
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

  // --- Red-first regression tests for review a4 (a4.1 – a4.9) ---

  it("a4.1: uses one variant-specific normalized value source for single-series core, rejects [null] coercion, and limits gauge table to active reading", async () => {
    const core = mount(J3Chart, {
      props: {
        items: [{ label: "A", value: 7, bars: [99] }, [null] as unknown as J3ChartItem],
        type: "bar",
        label: "Single source",
      },
    });
    // Only 1 bar (value 7); [null] must be missing (not coerced to 0)
    expect(core.findAll("svg.j3-point rect[data-bar]")).toHaveLength(1);
    const svg = core.find("svg.j3-point");
    await svg.trigger("focus");
    expect(core.find("figcaption output").text()).toBe("A · 7");
    await svg.trigger("keydown", { key: "ArrowRight" });
    expect(core.find("figcaption output").text()).toBe("2 · No data");

    await core.find("button.j3-plot-toggle").trigger("click");
    const rows = core.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()));
    expect(rows).toEqual([
      ["A", "7"],
      ["2", "—"],
    ]);
    core.unmount();

    const gauge = mount(J3Chart, {
      props: {
        items: [
          { label: "Quota", value: 72 },
          { label: "Unused", value: 99 },
        ],
        type: "gauge",
        max: 100,
        label: "Quota",
      },
    });
    await gauge.find("button.j3-plot-toggle").trigger("click");
    const gaugeRows = gauge.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()));
    expect(gaugeRows).toEqual([["Quota", "72"]]);
    gauge.unmount();
  });

  it("a4.2: aligns combo legend/table/slider to 2 rendered series and preserves unit suffix in multi-series, candlestick, and waterfall", async () => {
    const combo = mount(J3Chart, {
      props: {
        items: [
          [1, 2, 3],
          [4, 5, 6],
        ],
        type: "combo",
        series: ["Bars", "Line", "Phantom"],
        unit: "ms",
        label: "Combo 3-col",
      },
    });
    expect(combo.findAll(".j3-plot-key > span").map((s) => s.text())).toEqual(["Bars", "Line"]);
    const comboSlider = combo.find('.j3-plot-body[role="slider"]');
    expect(comboSlider.attributes("aria-valuetext")).toContain("Bars 1 ms");
    expect(comboSlider.attributes("aria-valuetext")).toContain("Line 2 ms");
    expect(comboSlider.attributes("aria-valuetext")).not.toContain("Phantom");
    expect(comboSlider.attributes("aria-valuetext")).not.toContain("3");
    await combo.find("button.j3-plot-toggle").trigger("click");
    expect(combo.findAll("table.j3-plot-table thead th").map((th) => th.text())).toEqual([
      "Period",
      "Bars (ms)",
      "Line (ms)",
    ]);
    expect(combo.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()))).toEqual([
      ["1", "1", "2"],
      ["2", "4", "5"],
    ]);
    combo.unmount();

    const multi = mount(J3Chart, {
      props: {
        items: [{ label: "Jan", bars: [10, 15] }],
        type: "multi-line",
        series: ["A", "B"],
        unit: "%",
        label: "Multi unit",
      },
    });
    expect(multi.find('.j3-plot-body[role="slider"]').attributes("aria-valuetext")).toContain("A 10%");
    expect(multi.find('.j3-plot-body[role="slider"]').attributes("aria-valuetext")).toContain("B 15%");
    multi.unmount();

    const candle = mount(J3Chart, {
      props: {
        items: [{ label: "Mon", open: 10, high: 15, low: 8, close: 12 }],
        type: "candlestick",
        unit: "USD",
        label: "Candle unit",
      },
    });
    const candleText = candle.find('.j3-plot-body[role="slider"]').attributes("aria-valuetext");
    expect(candleText).toContain("Open 10 USD");
    expect(candleText).toContain("High 15 USD");
    expect(candleText).toContain("Low 8 USD");
    expect(candleText).toContain("Close 12 USD");
    candle.unmount();

    const water = mount(J3Chart, {
      props: {
        items: [
          { label: "Open", value: 42 },
          { label: "Fee", value: -7 },
          { label: "Close", value: 35, total: true },
        ],
        type: "waterfall",
        unit: "k",
        label: "Waterfall unit",
      },
    });
    const waterSlider = water.find('.j3-plot-body[role="slider"]');
    expect(waterSlider.attributes("aria-valuetext")).toContain("Increase 42 k");
    await waterSlider.trigger("focus");
    await waterSlider.trigger("keydown", { key: "ArrowRight" });
    expect(waterSlider.attributes("aria-valuetext")).toContain("Decrease −7 k");
    await waterSlider.trigger("keydown", { key: "ArrowRight" });
    expect(waterSlider.attributes("aria-valuetext")).toContain("Total 35 k");
    water.unmount();
  });

  it("a4.3: guards extreme MAX_VALUE domains, stacked/waterfall sums, and donut totals against Infinity and NaN", () => {
    for (const type of ["line", "bar"] as const) {
      const w = mount(J3Chart, {
        props: { items: [-Number.MAX_VALUE, Number.MAX_VALUE], type, axis: true, label: `Extreme ${type}` },
      });
      expect(w.find("svg.j3-point").html()).not.toMatch(/NaN|Infinity/);
      w.unmount();
    }

    const candle = mount(J3Chart, {
      props: {
        items: [{ label: "Max", open: -Number.MAX_VALUE, high: Number.MAX_VALUE, low: -Number.MAX_VALUE, close: Number.MAX_VALUE }],
        type: "candlestick",
        label: "Extreme candle",
      },
    });
    expect(candle.find("svg.j3-plot-svg").html()).not.toMatch(/NaN|Infinity/);
    candle.unmount();

    const stacked = mount(J3Chart, {
      props: { items: [[Number.MAX_VALUE, Number.MAX_VALUE]], type: "stacked", label: "Overflow stacked" },
    });
    expect(stacked.find("svg.j3-plot-svg").html()).not.toMatch(/NaN|Infinity/);
    stacked.unmount();

    const waterfall = mount(J3Chart, {
      props: { items: [Number.MAX_VALUE, Number.MAX_VALUE], type: "waterfall", label: "Overflow waterfall" },
    });
    expect(waterfall.find("svg.j3-plot-svg").html()).not.toMatch(/NaN|Infinity/);
    waterfall.unmount();

    const donut = mount(J3Chart, {
      props: { items: [Number.MAX_VALUE, Number.MAX_VALUE], type: "donut", label: "Overflow donut" },
    });
    const donutSvg = donut.find("svg.j3-point");
    expect(donutSvg.html()).not.toMatch(/NaN|Infinity/);
    const circles = donutSvg.findAll("circle");
    expect(circles).toHaveLength(2);
    expect(circles[0]!.attributes("stroke-dasharray")).toBe("50 50");
    expect(circles[1]!.attributes("stroke-dasharray")).toBe("50 50");
    donut.unmount();
  });

  it("a4.4: scales negative hbar values with a signed zero baseline and distinct proportional widths", () => {
    const neg = mount(J3Chart, {
      props: { items: [-1, -9, -3], type: "hbar", label: "Negative hbar" },
    });
    const widths = neg.findAll(".j3-hbar-track > i").map((el) => {
      const m = el.attributes("style")?.match(/width:\s*([\d.]+)%/);
      return m ? Number(m[1]) : 0;
    });
    expect(widths).toHaveLength(3);
    expect(widths[0]!).toBeGreaterThan(0);
    expect(widths[1]!).toBeGreaterThan(widths[2]!);
    expect(widths[2]!).toBeGreaterThan(widths[0]!);
    expect(widths[1]!).toBeCloseTo(100, 1);
    expect(widths[2]!).toBeCloseTo(100 / 3, 1);
    expect(widths[0]!).toBeCloseTo(100 / 9, 1);
    neg.unmount();

    const mixed = mount(J3Chart, {
      props: { items: [-5, 10], type: "hbar", label: "Mixed hbar" },
    });
    expect(mixed.findAll(".j3-hbar-zero").length).toBe(2);
    const mixedWidths = mixed.findAll(".j3-hbar-track > i").map((el) => {
      const m = el.attributes("style")?.match(/width:\s*([\d.]+)%/);
      return m ? Number(m[1]) : 0;
    });
    expect(mixedWidths[0]!).toBeCloseTo(100 / 3, 1);
    expect(mixedWidths[1]!).toBeCloseTo(200 / 3, 1);
    mixed.unmount();
  });

  it("a4.5: all-invalid donut returns no-hit and never emits select when tapped or clicked", () => {
    const donut = mount(J3Chart, {
      props: { items: [-5, 0, Number.NaN], type: "donut", label: "Empty donut" },
    });
    const svg = donut.find("svg.j3-point");
    vi.spyOn(svg.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 160, height: 160, right: 160, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
    });
    svg.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 9, clientX: 80, clientY: 20, bubbles: true }));
    svg.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 9, clientX: 80, clientY: 20, bubbles: true }));
    svg.element.dispatchEvent(new MouseEvent("click", { clientX: 80, clientY: 20, bubbles: true }));
    expect(donut.emitted("select")).toBeUndefined();
    donut.unmount();
  });

  it("a4.6: renders #detail slot output visibly and reactively for hbar and treemap", async () => {
    const { ref: vueRef, defineComponent } = await import("vue");

    for (const type of ["hbar", "treemap"] as const) {
      const prefix = vueRef("V1");
      const items = [{ label: "Alpha", value: 40 }, { label: "Beta", value: 20 }];
      const Host = defineComponent({
        setup() {
          return () =>
            h(
              J3Chart,
              { items, type, label: `Detail ${type}` },
              {
                detail: ({ item, index }: { item?: J3ChartItem; index: number }) =>
                  index >= 0 ? `${prefix.value}:${index}:${(item as { label?: string })?.label}` : "",
              },
            );
        },
      });
      const w = mount(Host);
      const btn = type === "hbar" ? w.findAll("button.j3-hbar")[1]! : w.findAll(".j3-treemap button")[1]!;
      await btn.trigger("focus");
      expect(w.find("figcaption output").text()).toBe("V1:1:Beta");
      prefix.value = "V2";
      await w.vm.$nextTick();
      expect(w.find("figcaption output").text()).toBe("V2:1:Beta");
      w.unmount();
    }
  });

  it("a4.7: cancels pointer transactions on in-place array mutations (replace, reverse) and loading/error transitions", async () => {
    const { ref: vueRef, defineComponent } = await import("vue");

    // 1. In-place row replacement mid-drag
    const items1 = vueRef<J3ChartItem[]>([{ label: "A", value: 14 }, { label: "B", value: 27 }]);
    const selected1: unknown[] = [];
    const w1 = mount(
      defineComponent({
        setup: () => () =>
          h(J3Chart, {
            items: items1.value,
            type: "bar",
            label: "Replace in place",
            onSelect: (it, i, s) => selected1.push([it, i, s]),
          }),
      }),
    );
    const svg1 = w1.find("svg.j3-point");
    vi.spyOn(svg1.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 200, height: 160, right: 200, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
    });
    svg1.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 11, clientX: 40, clientY: 80, bubbles: true }));
    items1.value[0] = { label: "Z", value: 99 };
    await w1.vm.$nextTick();
    svg1.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 11, clientX: 40, clientY: 80, bubbles: true }));
    svg1.element.dispatchEvent(new MouseEvent("click", { clientX: 40, clientY: 80, bubbles: true }));
    expect(selected1).toEqual([]);
    w1.unmount();

    // 2. In-place reverse() mid-drag
    const items2 = vueRef<J3ChartItem[]>([{ label: "A", value: 14 }, { label: "B", value: 27 }]);
    const selected2: unknown[] = [];
    const w2 = mount(
      defineComponent({
        setup: () => () =>
          h(J3Chart, {
            items: items2.value,
            type: "bar",
            label: "Reverse in place",
            onSelect: (it, i, s) => selected2.push([it, i, s]),
          }),
      }),
    );
    const svg2 = w2.find("svg.j3-point");
    vi.spyOn(svg2.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 200, height: 160, right: 200, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
    });
    svg2.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 12, clientX: 40, clientY: 80, bubbles: true }));
    items2.value.reverse();
    await w2.vm.$nextTick();
    svg2.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 12, clientX: 40, clientY: 80, bubbles: true }));
    svg2.element.dispatchEvent(new MouseEvent("click", { clientX: 40, clientY: 80, bubbles: true }));
    expect(selected2).toEqual([]);
    w2.unmount();

    // 3. Loading and error transitions mid-drag
    const w3 = mount(J3Chart, {
      props: { items: [{ label: "A", value: 14 }, { label: "B", value: 27 }], type: "bar", label: "Loading mid-drag" },
    });
    const svg3 = w3.find("svg.j3-point");
    vi.spyOn(svg3.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 200, height: 160, right: 200, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
    });
    svg3.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 13, clientX: 40, clientY: 80, bubbles: true }));
    await w3.setProps({ loading: true });
    svg3.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 13, clientX: 40, clientY: 80, bubbles: true }));
    expect(w3.emitted("select")).toBeUndefined();
    w3.unmount();

    const w4 = mount(J3Chart, {
      props: { items: [{ label: "A", value: 14 }, { label: "B", value: 27 }], type: "bar", label: "Error mid-drag" },
    });
    const svg4 = w4.find("svg.j3-point");
    vi.spyOn(svg4.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 200, height: 160, right: 200, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
    });
    svg4.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 14, clientX: 40, clientY: 80, bubbles: true }));
    await w4.setProps({ error: "Feed unavailable" });
    svg4.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 14, clientX: 40, clientY: 80, bubbles: true }));
    expect(w4.emitted("select")).toBeUndefined();
    w4.unmount();
  });

  it("a4.8: carries non-colour encoding into legend swatches and distinct marker shapes for isolated multi-line points", () => {
    // Grouped bar legend swatches carry pattern overlay for series >= 1
    const grouped = mount(J3Chart, {
      props: { items: WEEKLY_GROUPED, type: "grouped", series: ["Built", "Reviewed"], label: "Grouped swatches" },
    });
    const groupedSwatches = grouped.findAll(".j3-plot-key svg.j3-plot-swatch");
    expect(groupedSwatches).toHaveLength(2);
    expect(groupedSwatches[0]!.find("rect.j3-chart-pattern").exists()).toBe(false);
    expect(groupedSwatches[1]!.find("rect.j3-chart-pattern").attributes("fill")).toMatch(/^url\(#.+\)$/);
    grouped.unmount();

    // Multi-line legend swatches carry dasharray + distinct marker shapes, and isolated points use distinct shapes
    const multi = mount(J3Chart, {
      props: {
        items: [
          [null, 5, 9],
          [10, null, null],
          [null, null, null],
        ],
        type: "multi-line",
        series: ["Primary", "Baseline", "Target"],
        label: "Isolated markers",
      },
    });
    const lineSwatches = multi.findAll(".j3-plot-key svg.j3-plot-swatch");
    expect(lineSwatches).toHaveLength(3);
    expect(lineSwatches[0]!.find("line.j3-plot-line").attributes("stroke-dasharray")).toBeUndefined();
    expect(lineSwatches[1]!.find("line.j3-plot-line").attributes("stroke-dasharray")).toBeTruthy();
    expect(lineSwatches[2]!.find("line.j3-plot-line").attributes("stroke-dasharray")).toBeTruthy();
    expect(lineSwatches[1]!.find("line.j3-plot-line").attributes("stroke-dasharray")).not.toBe(
      lineSwatches[2]!.find("line.j3-plot-line").attributes("stroke-dasharray"),
    );

    const swatchShapes = lineSwatches.map((s) => s.find(".j3-plot-mark").attributes("data-marker"));
    expect(swatchShapes).toEqual(["circle", "square", "diamond"]);

    // Isolated points in SVG (zero polylines) still have 3 distinct marker shapes
    expect(multi.findAll("svg.j3-plot-svg polyline")).toHaveLength(0);
    const pointMarks = multi.findAll("svg.j3-plot-svg .j3-plot-mark");
    expect(pointMarks).toHaveLength(3);
    const shapesBySeries = new Map(pointMarks.map((m) => [m.attributes("data-series"), m.attributes("data-marker")]));
    expect(shapesBySeries.get("0")).toBe("circle");
    expect(shapesBySeries.get("1")).toBe("square");
    expect(shapesBySeries.get("2")).toBe("diamond");
    expect(multi.find('svg.j3-plot-svg .j3-plot-mark[data-series="0"]').element.tagName.toLowerCase()).toBe("circle");
    expect(multi.find('svg.j3-plot-svg .j3-plot-mark[data-series="1"]').element.tagName.toLowerCase()).toBe("rect");
    expect(multi.find('svg.j3-plot-svg .j3-plot-mark[data-series="2"]').element.tagName.toLowerCase()).toBe("polygon");
    multi.unmount();

    // Combo legend swatches match bar (series 0) and dashed line + square marker (series 1)
    const combo = mount(J3Chart, {
      props: { items: [[10, 14], [16, 12]], type: "combo", series: ["Volume", "Rate"], label: "Combo swatches" },
    });
    const comboSwatches = combo.findAll(".j3-plot-key svg.j3-plot-swatch");
    expect(comboSwatches).toHaveLength(2);
    expect(comboSwatches[0]!.attributes("data-swatch")).toBe("bar");
    expect(comboSwatches[1]!.attributes("data-swatch")).toBe("line");
    expect(comboSwatches[1]!.find("line.j3-plot-line").attributes("stroke-dasharray")).toBeTruthy();
    expect(comboSwatches[1]!.find(".j3-plot-mark").attributes("data-marker")).toBe("square");
    combo.unmount();
  });

  it("a4.9: observes inner table element and recomputes table overflow when a series label grows without changing items", async () => {
    const observed: Element[] = [];
    const origRO = globalThis.ResizeObserver;
    class TrackingRO {
      observe(el: Element) {
        observed.push(el);
      }
      disconnect() {}
      unobserve() {}
    }
    vi.stubGlobal("ResizeObserver", TrackingRO);
    try {
      const w = mount(J3Chart, {
        props: {
          items: WEEKLY_GROUPED,
          type: "grouped",
          series: ["A", "B"],
          label: "Wide header",
        },
      });
      await w.find("button.j3-plot-toggle").trigger("click");
      await w.vm.$nextTick();
      const wrap = w.find(".j3-plot-table-wrap");
      const table = w.find("table.j3-plot-table");
      expect(observed).toContain(wrap.element);
      expect(observed).toContain(table.element);
      expect(wrap.attributes("tabindex")).toBeUndefined();

      Object.defineProperty(wrap.element, "scrollWidth", { value: 640, configurable: true });
      Object.defineProperty(wrap.element, "clientWidth", { value: 320, configurable: true });
      await w.setProps({ series: ["SuperLongUnbrokenSeriesLabelWithoutSpacesForOverflow", "B"] });
      await w.vm.$nextTick();
      expect(w.find(".j3-plot-table-wrap").attributes("tabindex")).toBe("0");
      w.unmount();
    } finally {
      vi.stubGlobal("ResizeObserver", origRO);
    }
  });

  // --- Red-first regression tests for review a6 (a6.1 – a6.9) ---

  it("a6.1: restricts grouped/multi-series normalization to multi-series chart types so hbar, treemap, and histogram agree across geometry, detail, legend, and table", async () => {
    const mixedItems: J3ChartItem[] = [
      { label: "Alpha", value: 7, bars: [99, 20] },
      { label: "Beta", value: 14, bars: [10, 5] },
    ];

    // hbar + grouped must use scalar value (7, 14) everywhere
    const hbar = mount(J3Chart, {
      props: { items: mixedItems, type: "hbar", grouped: true, series: ["S1", "S2"], label: "Grouped hbar" },
    });
    expect(hbar.find(".j3-plot-key").exists()).toBe(false);
    expect(hbar.findAll(".j3-hbar-value").map((el) => el.text())).toEqual(["7", "14"]);
    const hbarWidths = hbar.findAll(".j3-hbar-track > i").map((el) => {
      const m = el.attributes("style")?.match(/width:\s*([\d.]+)%/);
      return m ? Number(m[1]) : 0;
    });
    expect(hbarWidths[0]).toBeCloseTo(50, 1);
    expect(hbarWidths[1]).toBeCloseTo(100, 1);
    await hbar.findAll("button.j3-hbar")[0]!.trigger("focus");
    expect(hbar.find("figcaption output").text()).toBe("Alpha · 7");
    await hbar.find("button.j3-plot-toggle").trigger("click");
    expect(hbar.findAll("table.j3-plot-table thead th").map((th) => th.text())).toEqual(["Period", "Value"]);
    expect(hbar.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()))).toEqual([
      ["Alpha", "7"],
      ["Beta", "14"],
    ]);
    hbar.unmount();

    // treemap + grouped must use scalar value (7, 14) everywhere
    const treemap = mount(J3Chart, {
      props: { items: mixedItems, type: "treemap", grouped: true, series: ["S1", "S2"], label: "Grouped treemap" },
    });
    expect(treemap.find(".j3-plot-key").exists()).toBe(false);
    expect(treemap.findAll(".j3-treemap button").map((el) => el.text())).toEqual(["Alpha · 7", "Beta · 14"]);
    await treemap.findAll(".j3-treemap button")[0]!.trigger("focus");
    expect(treemap.find("figcaption output").text()).toBe("Alpha · 7");
    await treemap.find("button.j3-plot-toggle").trigger("click");
    expect(treemap.findAll("table.j3-plot-table thead th").map((th) => th.text())).toEqual(["Period", "Value"]);
    expect(treemap.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()))).toEqual([
      ["Alpha", "7"],
      ["Beta", "14"],
    ]);
    treemap.unmount();

    // histogram + grouped must remain single-series (no extra series in legend, readout, or table)
    const histItems: J3ChartItem[] = [
      { label: "Bin 1", value: 7, bars: [99, 20] },
      { label: "Bin 2", bars: [14, 5] },
    ];
    const hist = mount(J3Chart, {
      props: { items: histItems, type: "histogram", grouped: true, series: ["S1", "S2"], label: "Grouped histogram" },
    });
    expect(hist.find(".j3-plot-key").exists()).toBe(false);
    const histSlider = hist.find('.j3-plot-body[role="slider"]');
    expect(histSlider.attributes("aria-valuetext")).toBe("Bin 1 · Value 7");
    await histSlider.trigger("focus");
    await histSlider.trigger("keydown", { key: "ArrowRight" });
    expect(histSlider.attributes("aria-valuetext")).toBe("Bin 2 · Value 14");
    await hist.find("button.j3-plot-toggle").trigger("click");
    expect(hist.findAll("table.j3-plot-table thead th").map((th) => th.text())).toEqual(["Period", "Value"]);
    expect(hist.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()))).toEqual([
      ["Bin 1", "7"],
      ["Bin 2", "14"],
    ]);
    hist.unmount();

    // type="bar" + grouped: true remains a valid grouped bar chart across all surfaces
    const groupedBar = mount(J3Chart, {
      props: { items: mixedItems, type: "bar", grouped: true, series: ["S1", "S2"], label: "Bar grouped" },
    });
    expect(groupedBar.findAll(".j3-plot-key > span").map((s) => s.text())).toEqual(["S1", "S2"]);
    expect(groupedBar.findAll("svg.j3-point rect[data-bar]")).toHaveLength(4);
    await groupedBar.find("svg.j3-point").trigger("focus");
    expect(groupedBar.find("figcaption output").text()).toBe("Alpha · S1 · 99");
    await groupedBar.find("button.j3-plot-toggle").trigger("click");
    expect(groupedBar.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()))).toEqual([
      ["Alpha", "99", "20"],
      ["Beta", "10", "5"],
    ]);
    groupedBar.unmount();
  });

  it("a6.2: exposes a named missing state for null gauges without fabricating aria-valuenow=0 and clamps over-range aria-valuenow while preserving source reading", async () => {
    const missing = mount(J3Chart, {
      props: { items: [[null]] as unknown as J3ChartItem[], type: "gauge", max: 100, label: "Quota" },
    });
    const missingSvg = missing.find(".j3-chart-gauge svg");
    expect(missingSvg.exists()).toBe(true);
    expect(missingSvg.attributes("aria-valuenow")).toBeUndefined();
    expect(missingSvg.attributes("role")).toBe("img");
    expect(missingSvg.attributes("aria-label")).toContain("Quota");
    expect(missingSvg.attributes("aria-label")).toContain("No data");
    expect(missingSvg.attributes("data-gauge-state")).toBe("missing");
    expect(missingSvg.text()).toContain("—");
    await missing.find("button.j3-plot-toggle").trigger("click");
    expect(missing.findAll("table.j3-plot-table tbody tr td").map((td) => td.text())).toEqual(["1", "—"]);
    missing.unmount();

    const over = mount(J3Chart, {
      props: { items: [{ label: "Quota", value: 120 }], type: "gauge", max: 100, label: "Quota" },
    });
    const meter = over.find('[role="meter"]');
    expect(meter.exists()).toBe(true);
    expect(meter.attributes("aria-valuemin")).toBe("0");
    expect(meter.attributes("aria-valuemax")).toBe("100");
    expect(meter.attributes("aria-valuenow")).toBe("100");
    expect(meter.attributes("aria-valuetext")).toContain("120");
    expect(meter.text()).toContain("120");
    await over.find("button.j3-plot-toggle").trigger("click");
    expect(over.findAll("table.j3-plot-table tbody tr td").map((td) => td.text())).toEqual(["Quota", "120"]);
    over.unmount();
  });

  it("a6.3: formats stacked and waterfall overflow axis ticks in original scaled units rather than misleading 1 or 2", () => {
    const stacked = mount(J3Chart, {
      props: { items: [[Number.MAX_VALUE, Number.MAX_VALUE]], type: "stacked", label: "Overflow stacked" },
    });
    const stackedSvg = stacked.find("svg.j3-plot-svg");
    expect(stackedSvg.html()).not.toMatch(/NaN|Infinity/);
    const stackedTicks = stackedSvg.findAll('text[text-anchor="end"]').map((t) => t.text());
    expect(stackedTicks).toHaveLength(3);
    expect(stackedTicks).not.toContain("1");
    expect(stackedTicks).not.toContain("2");
    expect(stackedTicks[0]).toBe("0");
    expect(stackedTicks[1]).toMatch(/e\+308$/);
    expect(stackedTicks[2]).toMatch(/e\+308$/);
    stacked.unmount();

    const water = mount(J3Chart, {
      props: { items: [Number.MAX_VALUE, Number.MAX_VALUE], type: "waterfall", label: "Overflow waterfall" },
    });
    const waterSvg = water.find("svg.j3-plot-svg");
    expect(waterSvg.html()).not.toMatch(/NaN|Infinity/);
    const waterTicks = waterSvg.findAll('text[text-anchor="end"]').map((t) => t.text());
    expect(waterTicks).toHaveLength(3);
    expect(waterTicks).not.toContain("1");
    expect(waterTicks).not.toContain("2");
    expect(waterTicks[0]).toBe("0");
    expect(waterTicks[1]).toMatch(/e\+308$/);
    expect(waterTicks[2]).toMatch(/e\+308$/);
    water.unmount();
  });

  it("a6.4: shares aligned grid track columns across hbar rows with unequal labels and values so zero lines align", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const css = readFileSync(resolve(process.cwd(), "src/styles/components/j3chart.css"), "utf8");
    const hbarsRule = css.match(/\.j3-hbars\s*\{[^}]*\}/)?.[0] ?? "";
    const hbarRule = css.match(/\.j3-hbar\s*\{[^}]*\}/)?.[0] ?? "";
    expect(hbarsRule).toContain("display: grid");
    expect(hbarRule).toContain("grid-column: 1 / -1");
    expect(hbarRule).toContain("grid-template-columns: subgrid");

    const w = mount(J3Chart, {
      props: {
        items: [
          { label: "A", value: -50 },
          { label: "Extremely Long Category Name", value: 50 },
          { label: "Mid", value: -25 },
        ],
        type: "hbar",
        label: "Signed aligned hbar",
      },
    });
    const zeros = w.findAll(".j3-hbar-zero").map((el) => el.attributes("style"));
    expect(zeros).toHaveLength(3);
    expect(new Set(zeros).size).toBe(1);
    const bars = w.findAll(".j3-hbar-track > i").map((el) => el.attributes("style") ?? "");
    // Equal magnitudes (-50 and +50) must have equal percentage widths on opposite sides of the 50% zero axis
    expect(bars[0]).toContain("width: 50%");
    expect(bars[0]).toContain("margin-inline-start: 0%");
    expect(bars[1]).toContain("width: 50%");
    expect(bars[1]).toContain("margin-inline-start: 50%");
    w.unmount();
  });

  it("a6.5: clamps extreme hbar values to domain before ratio multiplication so [ -1, 1e308 ] with max=1 renders on the positive side at 100% of positive span", () => {
    const w = mount(J3Chart, {
      props: { items: [-1, 1e308], type: "hbar", max: 1, label: "Clamped hbar" },
    });
    const fills = w.findAll(".j3-hbar-track > i");
    expect(fills).toHaveLength(2);
    expect(fills[0]!.attributes("data-negative")).toBe("true");
    expect(fills[0]!.attributes("style")).toContain("width: 50%");
    expect(fills[0]!.attributes("style")).toContain("margin-inline-start: 0%");
    expect(fills[1]!.attributes("data-negative")).toBeUndefined();
    expect(fills[1]!.attributes("style")).toContain("width: 50%");
    expect(fills[1]!.attributes("style")).toContain("margin-inline-start: 50%");
    w.unmount();

    const pos = mount(J3Chart, {
      props: { items: [1e308], type: "hbar", max: 1, label: "Clamped positive hbar" },
    });
    expect(pos.find(".j3-hbar-track > i").attributes("style")).toContain("width: 100%");
    pos.unmount();
  });

  it("a6.6: disables non-drawable donut slices across SVG keyboard activation and legend buttons", async () => {
    const emptyDonut = mount(J3Chart, {
      props: { items: [-5, 0, Number.NaN], type: "donut", label: "No slices" },
    });
    const svg = emptyDonut.find("svg.j3-point");
    await svg.trigger("focus");
    await svg.trigger("keydown", { key: "Enter" });
    await svg.trigger("keydown", { key: " " });
    await svg.trigger("keydown", { key: "ArrowRight" });
    await svg.trigger("keydown", { key: "Enter" });
    expect(emptyDonut.emitted("select")).toBeUndefined();

    const keyButtons = emptyDonut.findAll(".j3-donut-key button");
    expect(keyButtons).toHaveLength(3);
    for (const btn of keyButtons) {
      expect(btn.attributes("disabled")).toBeDefined();
      await btn.trigger("click");
    }
    expect(emptyDonut.emitted("select")).toBeUndefined();
    emptyDonut.unmount();

    const mixedDonut = mount(J3Chart, {
      props: {
        items: [
          { label: "Neg", value: -5 },
          { label: "Valid", value: 40 },
          { label: "Zero", value: 0 },
        ],
        type: "donut",
        label: "Mixed slices",
      },
    });
    const mixedBtns = mixedDonut.findAll(".j3-donut-key button");
    expect(mixedBtns[0]!.attributes("disabled")).toBeDefined();
    expect(mixedBtns[1]!.attributes("disabled")).toBeUndefined();
    expect(mixedBtns[2]!.attributes("disabled")).toBeDefined();
    await mixedBtns[0]!.trigger("click");
    await mixedBtns[2]!.trigger("click");
    expect(mixedDonut.emitted("select")).toBeUndefined();
    await mixedDonut.find("svg.j3-point").trigger("focus");
    await mixedDonut.find("svg.j3-point").trigger("keydown", { key: "Enter" });
    expect(mixedDonut.emitted("select")).toHaveLength(1);
    expect(mixedDonut.emitted("select")![0]![1]).toBe(1);
    mixedDonut.unmount();
  });

  it("a6.7: cancels active drag on sub-0.001 numeric mutations and on forecast/track geometry changes", async () => {
    const { ref: vueRef, defineComponent } = await import("vue");

    // 1. Mutating items[0].value from 1 to 1.0001 mid-drag must cancel
    const items1 = vueRef<J3ChartItem[]>([{ label: "A", value: 1 }, { label: "B", value: 2 }]);
    const selected1: unknown[] = [];
    const w1 = mount(
      defineComponent({
        setup: () => () =>
          h(J3Chart, {
            items: items1.value,
            type: "bar",
            label: "Small delta",
            onSelect: (it, i, s) => selected1.push([it, i, s]),
          }),
      }),
    );
    const svg1 = w1.find("svg.j3-point");
    vi.spyOn(svg1.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 200, height: 160, right: 200, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
    });
    svg1.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 21, clientX: 40, clientY: 80, bubbles: true }));
    (items1.value[0] as { value: number }).value = 1.0001;
    await w1.vm.$nextTick();
    svg1.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 21, clientX: 40, clientY: 80, bubbles: true }));
    svg1.element.dispatchEvent(new MouseEvent("click", { clientX: 40, clientY: 80, bubbles: true }));
    expect(selected1).toEqual([]);
    w1.unmount();

    // 2. Mutating item.forecast mid-drag must cancel
    const items2 = vueRef<J3ChartItem[]>([{ label: "A", value: 10, forecast: 14 }, { label: "B", value: 20 }]);
    const selected2: unknown[] = [];
    const w2 = mount(
      defineComponent({
        setup: () => () =>
          h(J3Chart, {
            items: items2.value,
            type: "bar",
            label: "Forecast mutate",
            onSelect: (it, i, s) => selected2.push([it, i, s]),
          }),
      }),
    );
    const svg2 = w2.find("svg.j3-point");
    vi.spyOn(svg2.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 200, height: 160, right: 200, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
    });
    svg2.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 22, clientX: 40, clientY: 80, bubbles: true }));
    (items2.value[0] as { forecast: number }).forecast = 18;
    await w2.vm.$nextTick();
    svg2.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 22, clientX: 40, clientY: 80, bubbles: true }));
    svg2.element.dispatchEvent(new MouseEvent("click", { clientX: 40, clientY: 80, bubbles: true }));
    expect(selected2).toEqual([]);
    w2.unmount();

    // 3. Mutating item.track AND toggling track prop mid-drag must cancel
    const items3 = vueRef<J3ChartItem[]>([{ label: "A", value: 10, track: 50 }, { label: "B", value: 20, track: 80 }]);
    const showTrack = vueRef(true);
    const selected3: unknown[] = [];
    const w3 = mount(
      defineComponent({
        setup: () => () =>
          h(J3Chart, {
            items: items3.value,
            type: "bar",
            track: showTrack.value,
            label: "Track mutate",
            onSelect: (it, i, s) => selected3.push([it, i, s]),
          }),
      }),
    );
    const svg3 = w3.find("svg.j3-point");
    vi.spyOn(svg3.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 200, height: 160, right: 200, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
    });
    svg3.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 23, clientX: 40, clientY: 80, bubbles: true }));
    (items3.value[0] as { track: number }).track = 75;
    await w3.vm.$nextTick();
    svg3.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 23, clientX: 40, clientY: 80, bubbles: true }));
    svg3.element.dispatchEvent(new MouseEvent("click", { clientX: 40, clientY: 80, bubbles: true }));
    expect(selected3).toEqual([]);

    svg3.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 24, clientX: 40, clientY: 80, bubbles: true }));
    showTrack.value = false;
    await w3.vm.$nextTick();
    svg3.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 24, clientX: 40, clientY: 80, bubbles: true }));
    svg3.element.dispatchEvent(new MouseEvent("click", { clientX: 40, clientY: 80, bubbles: true }));
    expect(selected3).toEqual([]);
    w3.unmount();

    // 4. Changing forecastFrom prop mid-drag must cancel
    const w4 = mount(J3Chart, {
      props: { items: [10, 14, 18, 22], type: "line", forecastFrom: 3, label: "ForecastFrom prop" },
    });
    const svg4 = w4.find("svg.j3-point");
    vi.spyOn(svg4.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 200, height: 160, right: 200, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
    });
    svg4.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 25, clientX: 40, clientY: 80, bubbles: true }));
    await w4.setProps({ forecastFrom: 2 });
    svg4.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 25, clientX: 40, clientY: 80, bubbles: true }));
    svg4.element.dispatchEvent(new MouseEvent("click", { clientX: 40, clientY: 80, bubbles: true }));
    expect(w4.emitted("select")).toBeUndefined();
    w4.unmount();
  });

  it("a6.8: gives 6-series grouped, stacked, and multi-line charts 6 unique non-colour encodings across plot and legend key", () => {
    const sixSeries = ["S1", "S2", "S3", "S4", "S5", "S6"];
    const sixItems: J3ChartItem[] = [
      { label: "Jan", bars: [10, 12, 14, 16, 18, 20] },
      { label: "Feb", bars: [11, 13, 15, 17, 19, 21] },
    ];

    // 1. 6-series grouped bar chart: 6 unique encodings (solid + 5 unique pattern defs with distinct geometry) in plot and key
    const grouped = mount(J3Chart, {
      props: { items: sixItems, type: "grouped", series: sixSeries, label: "Six grouped" },
    });
    const groupedPlotFills = Array.from({ length: 6 }, (_, s) => {
      const overlay = grouped.find(`svg.j3-point rect.j3-chart-pattern[data-series="${s}"]`);
      return overlay.exists() ? overlay.attributes("fill")! : "solid";
    });
    expect(new Set(groupedPlotFills).size).toBe(6);
    const groupedDefGeometries = groupedPlotFills
      .filter((fill) => fill.startsWith("url(#"))
      .map((fill) => {
        const id = fill.slice(5, -1);
        const pat = grouped.element.querySelector(`pattern[id="${CSS.escape(id)}"]`);
        expect(pat).toBeTruthy();
        return pat!.innerHTML;
      });
    expect(new Set(groupedDefGeometries).size).toBe(5);
    const groupedKeyPatterns = grouped.findAll(".j3-plot-key svg.j3-plot-swatch").map((sw) => sw.attributes("data-pattern"));
    expect(groupedKeyPatterns).toHaveLength(6);
    expect(new Set(groupedKeyPatterns).size).toBe(6);
    grouped.unmount();

    // 2. 6-series stacked bar chart: 6 unique encodings in plot and key
    const stacked = mount(J3Chart, {
      props: { items: sixItems, type: "stacked", series: sixSeries, label: "Six stacked" },
    });
    const stackedPlotFills = Array.from({ length: 6 }, (_, s) => {
      const overlay = stacked.find(`svg.j3-plot-svg rect.j3-chart-pattern[data-series="${s}"]`);
      return overlay.exists() ? overlay.attributes("fill")! : "solid";
    });
    expect(new Set(stackedPlotFills).size).toBe(6);
    const stackedKeyPatterns = stacked.findAll(".j3-plot-key svg.j3-plot-swatch").map((sw) => sw.attributes("data-pattern"));
    expect(stackedKeyPatterns).toHaveLength(6);
    expect(new Set(stackedKeyPatterns).size).toBe(6);
    stacked.unmount();

    // 3. 6-series multi-line chart: 6 unique (marker, dash) pairs in plot and key
    const multi = mount(J3Chart, {
      props: { items: sixItems, type: "multi-line", series: sixSeries, label: "Six multi-line" },
    });
    const plotPairs = Array.from({ length: 6 }, (_, s) => {
      const line = multi.find(`svg.j3-plot-svg polyline[data-series="${s}"]`);
      const mark = multi.find(`svg.j3-plot-svg .j3-plot-mark[data-series="${s}"]`);
      return `${mark.attributes("data-marker")}|${line.attributes("stroke-dasharray") ?? "solid"}`;
    });
    expect(new Set(plotPairs).size).toBe(6);
    const keyPairs = multi.findAll(".j3-plot-key svg.j3-plot-swatch").map((sw) => {
      const line = sw.find("line.j3-plot-line");
      const mark = sw.find(".j3-plot-mark");
      return `${mark.attributes("data-marker")}|${line.attributes("stroke-dasharray") ?? "solid"}`;
    });
    expect(keyPairs).toEqual(plotPairs);
    expect(new Set(keyPairs).size).toBe(6);
    multi.unmount();
  });

  it("A345: starts the plot where v1.38 does for the longest axis number", () => {
    // The highest value and its half are axis numbers: 8 and 4, 24 and 12, 200 and 100, 25 and 12.5.
    for (const [max, longest, start] of [[8, "8", 19], [24, "24", 26], [200, "200", 33], [25, "12.5", 40]] as const) {
      for (const type of ["bar", "line"] as const) {
        const w = mount(J3Chart, { props: { items: [max / 2, max], type, axis: true, label: `Axis ${max}` } });
        const svg = w.find("svg.j3-point");
        const ticks = svg.findAll('text[text-anchor="end"]').map((el) => el.text());
        expect(ticks, `${type} ${max}`).toContain(longest);
        const starts = svg.findAll("path").map((el) => el.attributes("d")).filter((d) => /^M\S+ \S+H/.test(d ?? "")).map((d) => Number(d!.slice(1).split(" ")[0]));
        expect(new Set(starts), `${type} ${max}`).toEqual(new Set([start]));
        w.unmount();
      }
    }
  });

  it("A345: keeps the room enlarged axis numbers need, and never gives them more than 40 % of the width", async () => {
    const starts = (w: ReturnType<typeof mount>) =>
      new Set(w.find("svg.j3-point").findAll("path").map((el) => el.attributes("d")).filter((d) => /^M\S+ \S+H/.test(d ?? "")).map((d) => Number(d!.slice(1).split(" ")[0])));
    const before = document.documentElement.style.fontSize;
    document.documentElement.style.fontSize = "32px";
    try {
      const large = mount(J3Chart, { props: { items: [100, 200], type: "bar", axis: true, label: "Large text" } });
      await large.vm.$nextTick();
      // Three characters of 22 px text need 44 px; 12 + 7 x 3 would leave them 33 in all.
      expect(starts(large)).toEqual(new Set([54]));
      large.unmount();
    } finally {
      document.documentElement.style.fontSize = before;
    }
    const origRO = globalThis.ResizeObserver;
    const callbacks: ResizeObserverCallback[] = [];
    vi.stubGlobal("ResizeObserver", class {
      constructor(cb: ResizeObserverCallback) { callbacks.push(cb); }
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    try {
      const narrow = mount(J3Chart, { props: { items: [4, 8], type: "bar", axis: true, label: "Narrow" } });
      await narrow.vm.$nextTick();
      const target = narrow.find("figure.j3-chart").element;
      for (const cb of callbacks) cb([{ target, contentRect: { width: 44, height: 160 } } as unknown as ResizeObserverEntry], {} as ResizeObserver);
      await narrow.vm.$nextTick();
      // One character asks for 19 px, and 40 % of 44 px is 17.
      expect(starts(narrow)).toEqual(new Set([17]));
      narrow.unmount();
    } finally {
      vi.stubGlobal("ResizeObserver", origRO);
    }
  });

  it("A309: numbers series in palette colours only from the first repeat, and gives each a round legend dot", () => {
    const chart = (type: "grouped" | "stacked" | "multi-line", count: number) => {
      const row = Array.from({ length: count }, (_, s) => 10 + s * 4);
      const w = mount(J3Chart, {
        props: { items: [{ label: "Jan", bars: row }, { label: "Feb", bars: row }], type, series: row.map((_, s) => `S${s + 1}`), label: type },
      });
      const dots = w.findAll<HTMLElement>(".j3-plot-key .j3-plot-key-dot").map((dot) => dot.element.style.backgroundColor);
      const seen = { dots: dots.length, colours: new Set(dots).size, numbers: w.findAll(".j3-plot-key .j3-plot-series-index").length, badges: w.findAll("text.j3-plot-series-badge").length > 0 };
      w.unmount();
      return seen;
    };
    // Grouped, stacked, and multi-line charts all share the six-colour CHART_SERIES_PALETTE (red first, D-104).
    for (const type of ["grouped", "stacked", "multi-line"] as const) {
      expect(chart(type, 6)).toEqual({ dots: 6, colours: 6, numbers: 0, badges: false });
      expect(chart(type, 7)).toEqual({ dots: 7, colours: 6, numbers: 7, badges: true });
    }
  });

  it("A309: numbers series that share a colour below the palette size", () => {
    const numbers = (props: Record<string, unknown>) => {
      const w = mount(J3Chart, { props: { label: "Shared colours", ...props } as never });
      const seen = { key: w.findAll(".j3-plot-key .j3-plot-series-index").length, badges: w.findAll("text.j3-plot-series-badge").length > 0 };
      w.unmount();
      return seen;
    };
    const items = [{ label: "Jan", bars: [20, 14] }, { label: "Feb", bars: [24, 12] }];
    const income = [{ label: "Salary", money: "in" }, { label: "Freelance", money: "in" }];
    const numbered = { key: 2, badges: true };
    const plain = { key: 0, badges: false };
    for (const type of ["grouped", "stacked", "multi-line", "combo"]) {
      expect(numbers({ type, items, series: income }), type).toEqual(numbered);
      expect(numbers({ type, items, series: ["Built", "Reviewed"] }), type).toEqual(plain);
    }
    // The first palette colour and money out are two nearly equal reds (A370).
    expect(numbers({ type: "grouped", items, series: ["Built", { label: "Spent", money: "out" }] })).toEqual(numbered);
    expect(numbers({ type: "grouped", items, series: ["Built", { label: "Earned", money: "in" }] })).toEqual(plain);
    // The own colour of the first series is the palette colour of the second.
    expect(numbers({ type: "grouped", items, series: [{ label: "Built", color: "gold" }, "Reviewed"] })).toEqual(numbered);
    // Two roles with the same value: money in and green.
    expect(numbers({ type: "stacked", items, series: [{ label: "A", color: "green" }, { label: "B", money: "in" }] })).toEqual(numbered);
    // The money of an item paints its whole group alike.
    expect(numbers({ type: "grouped", items: [{ ...items[0], money: "out" }, items[1]], series: ["Built", "Reviewed"] })).toEqual(numbered);
  });

  it("A309: knows every pair of chart colours that have the same value, and the one nearly equal pair", () => {
    const css = readFileSync(path.resolve(__dirname, "../../../exports/tokens.css"), "utf8");
    const names = [...new Set([...Object.values(CHART_COLOR_ROLES), ...CHART_SERIES_PALETTE, ...PLOT_SERIES_PALETTE, ...["in", "out", "bill"].map((money) => moneyFill({ money })!)])];
    const value = (name: string) => {
      const hex = css.match(new RegExp(`${name.slice(4, -1)}:\\s*(#[0-9a-f]+);`))?.[1];
      expect(hex, name).toBeTruthy();
      return hex;
    };
    // The one named exception: two reds that differ in value but not to a reader (A370).
    const reds = ["var(--color-v5-accent)", "var(--color-v5-money-out-fill)"];
    expect(names).toEqual(expect.arrayContaining(reds));
    const nearlyEqual = (a: string, b: string) => reds.includes(a) && reds.includes(b);
    for (const a of names) for (const b of names) expect(colorsRepeat([a, b]), `${a} and ${b}`).toBe(value(a) === value(b) || nearlyEqual(a, b));
  });

  it("a6.9: normalizes treemap weights so [MAX_VALUE, MAX_VALUE, MAX_VALUE] yields finite flex-grow styles", () => {
    const tm = mount(J3Chart, {
      props: {
        items: [Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE],
        type: "treemap",
        label: "Extreme treemap",
      },
    });
    const html = tm.find(".j3-treemap").html();
    expect(html).not.toMatch(/Infinity|NaN/);
    const rows = tm.findAll(".j3-treemap > div");
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      const m = row.attributes("style")?.match(/flex-grow:\s*([^;]+)/);
      expect(m).toBeTruthy();
      expect(Number.isFinite(Number(m![1]))).toBe(true);
      expect(Number(m![1])).toBeGreaterThan(0);
    }
    const tiles = tm.findAll(".j3-treemap button");
    expect(tiles).toHaveLength(3);
    for (const tile of tiles) {
      const m = tile.attributes("style")?.match(/flex-grow:\s*([^;]+)/);
      expect(m).toBeTruthy();
      expect(Number.isFinite(Number(m![1]))).toBe(true);
      expect(Number(m![1])).toBeGreaterThan(0);
    }
    tm.unmount();
  });

  // --- Red-first regression tests for review a8 (a8.1 – a8.9) ---

  it("a8.1: preserves forecast cap and colour role on scalar grouped items while keeping normalized value consistent", async () => {
    const w = mount(J3Chart, {
      props: {
        items: [{ label: "A", value: 7, forecast: 12, color: "gold" }],
        type: "grouped",
        label: "Scalar grouped",
      },
    });
    const bar = w.find('svg.j3-point rect[data-bar="0-0"]');
    const cap = w.find("svg.j3-point rect.j3-forecast-cap");
    expect(bar.exists()).toBe(true);
    expect(cap.exists()).toBe(true);
    expect(bar.attributes("fill")).toBe("var(--color-v5-gold)");
    expect(cap.attributes("fill")).toBe("var(--color-v5-gold)");

    const barY = Number(bar.attributes("y"));
    const barH = Number(bar.attributes("height"));
    const capY = Number(cap.attributes("y"));
    const capH = Number(cap.attributes("height"));
    expect(barH).toBeGreaterThan(0);
    expect(capH).toBeGreaterThan(0);
    expect(capY + capH).toBeCloseTo(barY, 2);
    expect(barH / (barH + capH)).toBeCloseTo(7 / 12, 2);

    await w.find("svg.j3-point").trigger("focus");
    expect(w.find("figcaption output").text()).toBe("A · Series 1 · 7");

    await w.find("button.j3-plot-toggle").trigger("click");
    expect(w.findAll("table.j3-plot-table thead th").map((th) => th.text())).toEqual(["Period", "Series 1"]);
    expect(w.findAll("table.j3-plot-table tbody tr").map((tr) => tr.findAll("td").map((td) => td.text()))).toEqual([
      ["A", "7"],
    ]);
    w.unmount();
  });

  it("a8.2: renders explicit source reading alongside custom gauge detail without substring detection in aria-valuetext", () => {
    const w = mount(J3Chart, {
      props: {
        items: [{ value: 120, detail: "Target 1,120" }],
        type: "gauge",
        max: 1,
        compact: true,
        label: "Over-range compact gauge",
      },
    });
    const meter = w.find('[role="meter"]');
    expect(meter.exists()).toBe(true);
    expect(meter.attributes("aria-valuemin")).toBe("0");
    expect(meter.attributes("aria-valuemax")).toBe("1");
    expect(meter.attributes("aria-valuenow")).toBe("1");
    expect(meter.attributes("aria-valuetext")).toBe("120 · Target 1,120");
    // The ring draws the detail only (A497); the spoken text keeps both.
    expect(meter.findAll("text").map((t) => t.text())).toEqual(["100%", "Target 1,120"]);
    expect(w.find("figcaption.j3-chart-gauge-meta").exists()).toBe(false);
    w.unmount();
  });

  it("a8.3: bounds hbar label and value columns and reserves positive track width on narrow long-label fixtures", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const css = readFileSync(resolve(process.cwd(), "src/styles/components/j3chart.css"), "utf8");
    const hbarsRule = css.match(/\.j3-hbars\s*\{[^}]*\}/)?.[0] ?? "";
    const hbarNameRule = css.match(/\.j3-hbar-name\s*\{[^}]*\}/)?.[0] ?? "";
    const hbarValueRule = css.match(/\.j3-hbar-value\s*\{[^}]*\}/)?.[0] ?? "";
    expect(hbarsRule).toContain("grid-template-columns: fit-content(36%) minmax(min(48px, 25%), 1fr) fit-content(24%)");
    expect(hbarsRule).toContain("container-type: inline-size");
    expect(hbarNameRule).toContain("min-width: min(8ch, 36cqi)");
    expect(hbarNameRule).toContain("overflow-wrap: anywhere");
    expect(hbarValueRule).toContain("min-width: 0");
    expect(hbarValueRule).toContain("overflow-wrap: anywhere");

    const w = mount(J3Chart, {
      props: {
        items: [
          { label: "Short", value: 50 },
          { label: "ExtremelyLongUnbrokenCategoryLabelThatMustNotCollapseTheSharedTrackColumn", value: 100 },
        ],
        type: "hbar",
        compact: true,
        label: "Narrow long-label hbar",
      },
    });
    expect(w.findAll("button.j3-hbar")).toHaveLength(2);
    expect(w.findAll(".j3-hbar-name")).toHaveLength(2);
    expect(w.findAll(".j3-hbar-track")).toHaveLength(2);
    expect(w.findAll(".j3-hbar-value").map((el) => el.text())).toEqual(["50", "100"]);
    const widths = w.findAll(".j3-hbar-track > i").map((el) => {
      const m = el.attributes("style")?.match(/width:\s*([\d.]+)%/);
      return m ? Number(m[1]) : 0;
    });
    expect(widths[0]).toBeCloseTo(50, 1);
    expect(widths[1]).toBeCloseTo(100, 1);
    w.unmount();
  });

  it("a8.4: excludes zero-rendered-arc donut slices from drawing, hit-testing, keyboard stops, and enabled legend buttons", async () => {
    const w = mount(J3Chart, {
      props: {
        items: [
          { label: "Tiny", value: Number.MIN_VALUE },
          { label: "Huge", value: Number.MAX_VALUE },
        ],
        type: "donut",
        label: "Underflow slice donut",
      },
    });
    const svg = w.find("svg.j3-point");
    const circles = svg.findAll("circle");
    expect(circles).toHaveLength(1);
    expect(circles[0]!.attributes("stroke-dasharray")).toBe("100 0");

    expect(svg.attributes("role")).toBe("slider");
    expect(svg.attributes("aria-valuemin")).toBe("1");
    expect(svg.attributes("aria-valuemax")).toBe("1");
    expect(svg.attributes("aria-valuenow")).toBe("1");
    expect(svg.attributes("aria-valuetext")).toContain("Huge");
    expect(svg.attributes("aria-valuetext")).not.toContain("Tiny");

    await svg.trigger("focus");
    await svg.trigger("keydown", { key: "Enter" });
    await svg.trigger("keydown", { key: "ArrowRight" });
    await svg.trigger("keydown", { key: " " });
    expect(w.emitted("select")).toHaveLength(2);
    expect(w.emitted("select")![0]![1]).toBe(1);
    expect(w.emitted("select")![1]![1]).toBe(1);

    // Clicking at 12 o'clock (theta === 0) must still hit the drawn slice (index 1), never the zero-length slice (index 0)
    vi.spyOn(svg.element, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 160, height: 160, right: 160, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
    });
    svg.element.dispatchEvent(new MouseEvent("click", { clientX: 80, clientY: 20, bubbles: true }));
    expect(w.emitted("select")).toHaveLength(3);
    expect(w.emitted("select")![2]![1]).toBe(1);

    const btns = w.findAll(".j3-donut-key button");
    expect(btns).toHaveLength(2);
    expect(btns[0]!.attributes("disabled")).toBeDefined();
    expect(btns[1]!.attributes("disabled")).toBeUndefined();
    await btns[0]!.trigger("click");
    expect(w.emitted("select")).toHaveLength(3);
    await btns[1]!.trigger("click");
    expect(w.emitted("select")).toHaveLength(4);
    expect(w.emitted("select")![3]![1]).toBe(1);
    w.unmount();
  });

  it("a8.5: cancels active pointer drag on ResizeObserver container width changes (coreWidth and plotWidth)", async () => {
    const observers: Array<{ cb: ResizeObserverCallback; targets: Element[] }> = [];
    const origRO = globalThis.ResizeObserver;
    class ControllableRO {
      cb: ResizeObserverCallback;
      targets: Element[] = [];
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        observers.push(this);
      }
      observe(el: Element) {
        this.targets.push(el);
      }
      unobserve(el: Element) {
        this.targets = this.targets.filter((t) => t !== el);
      }
      disconnect() {
        this.targets = [];
      }
    }
    const triggerResize = (el: Element, width: number) => {
      for (const obs of observers) {
        if (obs.targets.includes(el)) {
          obs.cb(
            [{ target: el, contentRect: { width } } as unknown as ResizeObserverEntry],
            obs as unknown as ResizeObserver,
          );
        }
      }
    };

    vi.stubGlobal("ResizeObserver", ControllableRO);
    try {
      // 1. Core chart: coreWidth resize mid-drag cancels drag and suppresses pointerup + click select
      const core = mount(J3Chart, {
        props: { items: [14, 27], type: "bar", compact: true, label: "Resize core drag" },
      });
      await core.vm.$nextTick();
      const figure = core.find("figure.j3-chart").element;
      triggerResize(figure, 200);
      await core.vm.$nextTick();
      const svg = core.find("svg.j3-point");
      vi.spyOn(svg.element, "getBoundingClientRect").mockReturnValue({
        left: 0, top: 0, width: 200, height: 44, right: 200, bottom: 44, x: 0, y: 0, toJSON: () => ({}),
      });
      svg.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 31, clientX: 40, clientY: 20, bubbles: true }));
      triggerResize(figure, 320);
      await core.vm.$nextTick();
      svg.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 31, clientX: 40, clientY: 20, bubbles: true }));
      svg.element.dispatchEvent(new MouseEvent("click", { clientX: 40, clientY: 20, bubbles: true }));
      expect(core.emitted("select")).toBeUndefined();
      core.unmount();

      // 2. Special chart: plotWidth resize mid-drag cancels drag and suppresses pointerup + click select
      const special = mount(J3Chart, {
        props: {
          items: [{ label: "Open", value: 42 }, { label: "Fee", value: -7 }],
          type: "waterfall",
          label: "Resize special drag",
        },
      });
      await special.vm.$nextTick();
      const plotHost = special.find(".j3-plot").element;
      triggerResize(plotHost, 480);
      await special.vm.$nextTick();
      const body = special.find('.j3-plot-body[role="slider"]');
      vi.spyOn(body.element, "getBoundingClientRect").mockReturnValue({
        left: 0, top: 0, width: 480, height: 184, right: 480, bottom: 184, x: 0, y: 0, toJSON: () => ({}),
      });
      body.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 32, clientX: 120, clientY: 80, bubbles: true }));
      triggerResize(plotHost, 320);
      await special.vm.$nextTick();
      body.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 32, clientX: 120, clientY: 80, bubbles: true }));
      body.element.dispatchEvent(new MouseEvent("click", { clientX: 120, clientY: 80, bubbles: true }));
      expect(special.emitted("select")).toBeUndefined();
      special.unmount();
    } finally {
      vi.stubGlobal("ResizeObserver", origRO);
    }
  });

  it("a8.6: renders matching direct plot and legend series badges when 10-series stacked/grouped or 8-series sparse multi-line wrap encodings", () => {
    const tenSeries = Array.from({ length: 10 }, (_, idx) => `Series ${idx + 1}`);
    const tenItems: J3ChartItem[] = [{ label: "Q1", bars: Array.from({ length: 10 }, () => 10) }];

    // 1. 10-series stacked chart: wrapped indices 1 and 9 carry distinct matching plot and legend badges ("2" vs "10")
    const stacked = mount(J3Chart, {
      props: { items: tenItems, type: "stacked", series: tenSeries, label: "Ten stacked" },
    });
    const stackedKeyBadges = stacked.findAll(".j3-plot-key .j3-plot-series-index").map((el) => el.text());
    expect(stackedKeyBadges).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);
    const stackedPlotBadges = stacked.findAll("svg.j3-plot-svg text.j3-plot-series-badge");
    expect(stackedPlotBadges).toHaveLength(10);
    for (const badge of stackedPlotBadges) {
      expect(badge.attributes("aria-hidden")).toBe("true");
    }
    expect(stacked.find('svg.j3-plot-svg text.j3-plot-series-badge[data-series="1"]').text()).toBe("2");
    expect(stacked.find('svg.j3-plot-svg text.j3-plot-series-badge[data-series="9"]').text()).toBe("10");
    expect(stacked.find('.j3-plot-key .j3-plot-series-index[data-series="1"]').text()).toBe("2");
    expect(stacked.find('.j3-plot-key .j3-plot-series-index[data-series="9"]').text()).toBe("10");
    stacked.unmount();

    // 2. 10-series grouped chart: matching plot and legend badges
    const grouped = mount(J3Chart, {
      props: { items: tenItems, type: "grouped", series: tenSeries, label: "Ten grouped" },
    });
    expect(grouped.findAll(".j3-plot-key .j3-plot-series-index").map((el) => el.text())).toEqual([
      "1", "2", "3", "4", "5", "6", "7", "8", "9", "10",
    ]);
    const groupedPlotBadges = grouped.findAll("svg.j3-point text.j3-plot-series-badge");
    expect(groupedPlotBadges).toHaveLength(10);
    expect(grouped.find('svg.j3-point text.j3-plot-series-badge[data-series="1"]').text()).toBe("2");
    expect(grouped.find('svg.j3-point text.j3-plot-series-badge[data-series="9"]').text()).toBe("10");
    grouped.unmount();

    // 3. 8-series sparse multi-line chart (zero connecting polylines): wrapped indices 1 and 7 carry distinct badges ("2" vs "8")
    const eightSeries = Array.from({ length: 8 }, (_, idx) => `Line ${idx + 1}`);
    const sparseEightItems: J3ChartItem[] = Array.from({ length: 8 }, (_, row) => ({
      label: `P${row + 1}`,
      bars: Array.from({ length: 8 }, (_, col) => (col === row ? 10 + row * 5 : null)),
    }));
    const multi = mount(J3Chart, {
      props: { items: sparseEightItems, type: "multi-line", series: eightSeries, label: "Eight sparse multi-line" },
    });
    expect(multi.findAll("svg.j3-plot-svg polyline")).toHaveLength(0);
    expect(multi.findAll(".j3-plot-key .j3-plot-series-index").map((el) => el.text())).toEqual([
      "1", "2", "3", "4", "5", "6", "7", "8",
    ]);
    const multiPlotBadges = multi.findAll("svg.j3-plot-svg text.j3-plot-series-badge");
    expect(multiPlotBadges).toHaveLength(8);
    for (const badge of multiPlotBadges) {
      expect(badge.attributes("aria-hidden")).toBe("true");
    }
    expect(multi.find('svg.j3-plot-svg text.j3-plot-series-badge[data-series="1"]').text()).toBe("2");
    expect(multi.find('svg.j3-plot-svg text.j3-plot-series-badge[data-series="7"]').text()).toBe("8");
    expect(multi.find('.j3-plot-key .j3-plot-series-index[data-series="1"]').text()).toBe("2");
    expect(multi.find('.j3-plot-key .j3-plot-series-index[data-series="7"]').text()).toBe("8");
    multi.unmount();
  });

  it("a8.7: normalizes treemap weights per sibling group so positive rows fill >= 1 and zero tiles stay strictly minimal", () => {
    const parseGrow = (style?: string): number => {
      const m = style?.match(/flex-grow:\s*([^;]+)/);
      expect(m).toBeTruthy();
      return Number(m![1]);
    };

    const mixed = mount(J3Chart, {
      props: { items: [100, 0, 20, 10], type: "treemap", label: "Mixed treemap" },
    });
    const mixedRows = mixed.findAll(".j3-treemap > div");
    expect(mixedRows).toHaveLength(2);
    const rowGrows = mixedRows.map((r) => parseGrow(r.attributes("style")));
    expect(rowGrows[0]! + rowGrows[1]!).toBeGreaterThanOrEqual(1);
    expect(rowGrows[0]! / rowGrows[1]!).toBeCloseTo(100 / 30, 2);

    const row0Tiles = mixedRows[0]!.findAll("button").map((t) => parseGrow(t.attributes("style")));
    const row1Tiles = mixedRows[1]!.findAll("button").map((t) => parseGrow(t.attributes("style")));
    // Tile 100 must be vastly larger than zero tile (never equal to 1)
    expect(row0Tiles[0]!).toBe(1);
    expect(row0Tiles[1]!).toBeLessThan(0.01);
    expect(row0Tiles[0]! / row0Tiles[1]!).toBeGreaterThanOrEqual(100);
    // Row 2 ([20, 10]) must preserve 2:1 ratio AND sum >= 1 so flexbox fills full width
    expect(row1Tiles[0]! / row1Tiles[1]!).toBeCloseTo(2, 5);
    expect(row1Tiles[0]! + row1Tiles[1]!).toBeGreaterThanOrEqual(1);
    mixed.unmount();

    const extreme = mount(J3Chart, {
      props: { items: [Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE], type: "treemap", label: "Max treemap" },
    });
    const extremeRows = extreme.findAll(".j3-treemap > div");
    const extremeRowGrows = extremeRows.map((r) => parseGrow(r.attributes("style")));
    expect(extremeRowGrows.every((g) => Number.isFinite(g) && g > 0)).toBe(true);
    expect(extremeRowGrows[0]! + extremeRowGrows[1]!).toBeGreaterThanOrEqual(1);

    const extremeRow0 = extremeRows[0]!.findAll("button").map((t) => parseGrow(t.attributes("style")));
    const extremeRow1 = extremeRows[1]!.findAll("button").map((t) => parseGrow(t.attributes("style")));
    expect(extremeRow0).toEqual([1, 1]);
    expect(extremeRow1).toEqual([1]);
    expect(extremeRow0[0]! + extremeRow0[1]!).toBeGreaterThanOrEqual(1);
    expect(extremeRow1[0]!).toBeGreaterThanOrEqual(1);
    extreme.unmount();
  });

  it("a8.8 / a8.9: removes unused chartDefaults export and qualifies donut focus selectors", async () => {
    const chartsMeta = await import("../src/metadata/charts");
    expect("chartDefaults" in chartsMeta).toBe(false);

    const { focusRings } = await import("../src/metadata/focus");
    const donutSelectors = focusRings.J3Chart.map((entry) => entry.selector);
    expect(donutSelectors).toContain('figure.j3-chart--donut > svg.j3-point[role="slider"]');
    expect(donutSelectors).toContain(".j3-donut-key > .j3-button:not(:disabled)");
  });

  // --- Red-first regression tests for review a10 (a10.1 – a10.9) ---

  it("a10.1: uses zero literal px font-size or line-height declarations anywhere in j3chart.css (D-061)", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const css = readFileSync(resolve(process.cwd(), "src/styles/components/j3chart.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const textSizes = [...css.matchAll(/(font-size|line-height):\s*([^;]+);/g)].map((m) => `${m[1]}: ${m[2]}`);
    expect(textSizes.filter((entry) => /\dpx/.test(entry))).toEqual([]);
    const badgeRule = css.match(/\.j3-plot-series-badge\s*\{[^}]*\}/)?.[0] ?? "";
    expect(badgeRule).toContain("font-size: var(--v5-type-font-caption)");
    expect(badgeRule).not.toMatch(/0\.692308rem|\dpx/);
  });

  it("a10.2: renders a gauge detail too long for the ring in a wrapping caption without SVG text clipping in compact and normal modes", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const css = readFileSync(resolve(process.cwd(), "src/styles/components/j3chart.css"), "utf8");
    const metaRule = css.match(/\.j3-chart\.j3-chart-gauge\s*>\s*\.j3-chart-gauge-meta\s*\{[^}]*\}/)?.[0] ?? "";
    expect(metaRule).toContain("overflow-wrap: anywhere");
    expect(metaRule).toContain("word-break: break-word");

    for (const compact of [false, true]) {
      const w = mount(J3Chart, {
        props: {
          items: [{ value: 123456789012345, detail: "Quarterly ceiling for the whole region" }],
          type: "gauge",
          max: 100,
          compact,
          label: "Ceiling gauge",
        },
      });
      const meter = w.find('[role="meter"]');
      expect(meter.exists()).toBe(true);
      expect(meter.attributes("aria-valuenow")).toBe("100");
      expect(meter.attributes("aria-valuetext")).toBe("123,456,789,012,345 · Quarterly ceiling for the whole region");
      // The ring keeps the percentage only; the long detail wraps below it.
      expect(meter.findAll("text").map((t) => t.text())).toEqual(["100%"]);
      expect(w.find("figcaption.j3-chart-gauge-meta").text()).toBe("Quarterly ceiling for the whole region");
      w.unmount();
    }
  });

  it("A497: draws a gauge reading of up to 20 characters inside the ring, a longer one below it, the same on server and browser", async () => {
    const cases: Array<{ item: J3ChartItem; inside: string[]; below: string | null }> = [
      { item: { value: 41.2 }, inside: ["68%", "41.2 / 60 KB"], below: null },
      { item: { value: 41.2, detail: "12345678901234567890" }, inside: ["68%", "12345678901234567890"], below: null },
      { item: { value: 41.2, detail: "123456789012345678901" }, inside: ["68%"], below: "123456789012345678901" },
      { item: { value: 41.2, detail: "已用四成一共六十千字" }, inside: ["68%", "已用四成一共六十千字"], below: null },
      { item: { value: 41.2, detail: "已用四成一共六十千字节" }, inside: ["68%"], below: "已用四成一共六十千字节" },
      { item: { value: null }, inside: ["—"], below: null },
      { item: { value: null, detail: "No reading yet" }, inside: ["—", "No reading yet"], below: null },
    ];
    for (const { item, inside, below } of cases) {
      const props = { items: [item], type: "gauge" as const, max: 60, unit: "KB", label: "Budget" };
      const w = mount(J3Chart, { props });
      const server = document.createElement("div");
      server.innerHTML = await renderToString(createSSRApp({ render: () => h(J3Chart, props) }));
      for (const root of [w.element as Element, server]) {
        const gauge = root.matches(".j3-chart-gauge") ? root : root.querySelector(".j3-chart-gauge")!;
        expect([...gauge.querySelectorAll("svg text")].map((t) => t.textContent)).toEqual(inside);
        expect(gauge.querySelector("figcaption")?.textContent ?? null).toBe(below);
      }
      w.unmount();
    }
    const missing = mount(J3Chart, { props: { items: [{ value: null, detail: "No reading yet" }], type: "gauge", label: "Budget" } });
    expect(missing.find(".j3-chart-gauge svg").attributes("aria-label")).toBe("Budget · No data · No reading yet");
    missing.unmount();
  });

  it("a10.3: scales short and long hbar tracks and aligns the zero lines in compact mode", () => {
    // 1. Short-label ordinary hbar keeps shared label/track/value grid structure
    const shortHbar = mount(J3Chart, {
      props: {
        items: [{ label: "A", value: 40 }, { label: "B", value: 80 }],
        type: "hbar",
        label: "Short labels",
      },
    });
    expect(shortHbar.findAll(".j3-hbar-name").map((el) => el.text())).toEqual(["A", "B"]);
    expect(shortHbar.findAll(".j3-hbar-track")).toHaveLength(2);
    const shortWidths = shortHbar.findAll(".j3-hbar-track > i").map((el) => Number(el.attributes("style")?.match(/width:\s*([\d.]+)%/)?.[1] ?? 0));
    expect(shortWidths[0]).toBeCloseTo(50, 1);
    expect(shortWidths[1]).toBeCloseTo(100, 1);
    shortHbar.unmount();

    // 2. Narrow long-label hbar retains positive track width and shared alignment
    const longHbar = mount(J3Chart, {
      props: {
        items: [
          { label: "A", value: -30 },
          { label: "VeryLongUnbrokenCategoryLabelExceedingCompactContainerWidth", value: 60 },
        ],
        type: "hbar",
        compact: true,
        label: "Narrow long labels",
      },
    });
    const zeros = longHbar.findAll(".j3-hbar-zero").map((el) => el.attributes("style"));
    expect(zeros).toHaveLength(2);
    expect(new Set(zeros).size).toBe(1);
    const longWidths = longHbar.findAll(".j3-hbar-track > i").map((el) => Number(el.attributes("style")?.match(/width:\s*([\d.]+)%/)?.[1] ?? 0));
    expect(longWidths[0]).toBeCloseTo(100 / 3, 1);
    expect(longWidths[1]).toBeCloseTo(200 / 3, 1);
    longHbar.unmount();
  });

  it("a10.4: cancels active pointer drag on raw unrounded/unclamped ResizeObserver width changes (200.1 -> 200.4 core, 110 -> 100 special)", async () => {
    const observers: Array<{ cb: ResizeObserverCallback; targets: Element[] }> = [];
    const origRO = globalThis.ResizeObserver;
    class RawRO {
      cb: ResizeObserverCallback;
      targets: Element[] = [];
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        observers.push(this);
      }
      observe(el: Element) {
        this.targets.push(el);
      }
      unobserve(el: Element) {
        this.targets = this.targets.filter((t) => t !== el);
      }
      disconnect() {
        this.targets = [];
      }
    }
    const triggerResize = (el: Element, width: number) => {
      for (const obs of observers) {
        if (obs.targets.includes(el)) {
          obs.cb(
            [{ target: el, contentRect: { width, height: 160 } } as unknown as ResizeObserverEntry],
            obs as unknown as ResizeObserver,
          );
        }
      }
    };

    vi.stubGlobal("ResizeObserver", RawRO);
    try {
      // 1. Core chart sub-pixel resize 200.1 -> 200.4 (Math.round stays 200) must cancel active drag
      const core = mount(J3Chart, {
        props: { items: [14, 27], type: "bar", compact: true, label: "Subpixel core resize" },
      });
      await core.vm.$nextTick();
      const figure = core.find("figure.j3-chart").element;
      triggerResize(figure, 200.1);
      await core.vm.$nextTick();

      const svg = core.find("svg.j3-point");
      vi.spyOn(svg.element, "getBoundingClientRect").mockReturnValue({
        left: 0, top: 0, width: 200.1, height: 44, right: 200.1, bottom: 44, x: 0, y: 0, toJSON: () => ({}),
      });
      svg.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 41, clientX: 40, clientY: 20, bubbles: true }));
      triggerResize(figure, 200.4);
      await core.vm.$nextTick();
      svg.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 41, clientX: 40, clientY: 20, bubbles: true }));
      svg.element.dispatchEvent(new MouseEvent("click", { clientX: 40, clientY: 20, bubbles: true }));
      expect(core.emitted("select")).toBeUndefined();
      core.unmount();

      // 2. Special chart clamped resize 110 -> 100 (Math.max(120, floor) stays 120) must cancel active drag
      const special = mount(J3Chart, {
        props: {
          items: [{ label: "Open", value: 42 }, { label: "Fee", value: -7 }],
          type: "waterfall",
          label: "Clamped special resize",
        },
      });
      await special.vm.$nextTick();
      const plotHost = special.find(".j3-plot").element;
      triggerResize(plotHost, 110);
      await special.vm.$nextTick();

      const body = special.find('.j3-plot-body[role="slider"]');
      vi.spyOn(body.element, "getBoundingClientRect").mockReturnValue({
        left: 0, top: 0, width: 110, height: 184, right: 110, bottom: 184, x: 0, y: 0, toJSON: () => ({}),
      });
      body.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 42, clientX: 40, clientY: 80, bubbles: true }));
      triggerResize(plotHost, 100);
      await special.vm.$nextTick();
      body.element.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 42, clientX: 40, clientY: 80, bubbles: true }));
      body.element.dispatchEvent(new MouseEvent("click", { clientX: 40, clientY: 80, bubbles: true }));
      expect(special.emitted("select")).toBeUndefined();
      special.unmount();
    } finally {
      vi.stubGlobal("ResizeObserver", origRO);
    }
  });

  it("a10.5: preserves keyboard slider cursor and Enter selection across container width-only resize when no drag is active", async () => {
    const observers: Array<{ cb: ResizeObserverCallback; targets: Element[] }> = [];
    const origRO = globalThis.ResizeObserver;
    class ResizeTestRO {
      cb: ResizeObserverCallback;
      targets: Element[] = [];
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        observers.push(this);
      }
      observe(el: Element) {
        this.targets.push(el);
      }
      unobserve(el: Element) {
        this.targets = this.targets.filter((t) => t !== el);
      }
      disconnect() {
        this.targets = [];
      }
    }
    const triggerResize = (el: Element, width: number) => {
      for (const obs of observers) {
        if (obs.targets.includes(el)) {
          obs.cb(
            [{ target: el, contentRect: { width, height: 160 } } as unknown as ResizeObserverEntry],
            obs as unknown as ResizeObserver,
          );
        }
      }
    };

    vi.stubGlobal("ResizeObserver", ResizeTestRO);
    try {
      // 1. Core chart keyboard cursor survives width resize
      const core = mount(J3Chart, {
        props: { items: [{ label: "Mon", value: 14 }, { label: "Tue", value: 27 }, { label: "Wed", value: 33 }], type: "bar", label: "Keyboard resize core" },
      });
      await core.vm.$nextTick();
      const svg = core.find("svg.j3-point");
      const figure = core.find("figure.j3-chart").element;
      await svg.trigger("focus");
      await svg.trigger("keydown", { key: "ArrowRight" });
      expect(svg.attributes("aria-valuenow")).toBe("2");

      triggerResize(figure, 320);
      await core.vm.$nextTick();
      expect(svg.attributes("aria-valuenow")).toBe("2");
      await svg.trigger("keydown", { key: "Enter" });
      expect(core.emitted("select")).toHaveLength(1);
      expect(core.emitted("select")![0]![1]).toBe(1);
      core.unmount();

      // 2. Special chart keyboard cursor survives width resize
      const special = mount(J3Chart, {
        props: {
          items: [{ label: "Open", value: 42 }, { label: "Fee", value: -7 }, { label: "Close", value: 35, total: true }],
          type: "waterfall",
          label: "Keyboard resize special",
        },
      });
      await special.vm.$nextTick();
      const body = special.find('.j3-plot-body[role="slider"]');
      const plotHost = special.find(".j3-plot").element;
      await body.trigger("focus");
      await body.trigger("keydown", { key: "ArrowRight" });
      expect(body.attributes("aria-valuenow")).toBe("2");

      triggerResize(plotHost, 320);
      await special.vm.$nextTick();
      expect(body.attributes("aria-valuenow")).toBe("2");
      await body.trigger("keydown", { key: "Enter" });
      expect(special.emitted("select")).toHaveLength(1);
      expect(special.emitted("select")![0]![1]).toBe(1);
      special.unmount();
    } finally {
      vi.stubGlobal("ResizeObserver", origRO);
    }
  });

  it("a10.6: offsets coincident sparse multi-line badges so equal readings at the same period never collide", () => {
    const eightSeries = Array.from({ length: 8 }, (_, idx) => `Metric ${idx + 1}`);
    // Series 1 ("2") and series 7 ("8") share the exact same value (25) at P1 with no connecting segments.
    const items: J3ChartItem[] = [
      { label: "P1", bars: [null, 25, null, null, null, null, null, 25] },
      { label: "P2", bars: [10, null, 30, null, 40, null, 50, null] },
      { label: "P3", bars: [null, null, null, 20, null, 35, null, null] },
    ];
    for (const compact of [false, true]) {
      const w = mount(J3Chart, {
        props: { items, type: "multi-line", series: eightSeries, compact, label: "Coincident sparse multi-line" },
      });
      expect(w.findAll("svg.j3-plot-svg polyline")).toHaveLength(0);
      const b2 = w.find('svg.j3-plot-svg text.j3-plot-series-badge[data-plot-index="0"][data-series="1"]');
      const b8 = w.find('svg.j3-plot-svg text.j3-plot-series-badge[data-plot-index="0"][data-series="7"]');
      expect(b2.exists()).toBe(true);
      expect(b8.exists()).toBe(true);
      expect(b2.text()).toBe("2");
      expect(b8.text()).toBe("8");
      const x2 = Number(b2.attributes("x"));
      const y2 = Number(b2.attributes("y"));
      const x8 = Number(b8.attributes("x"));
      const y8 = Number(b8.attributes("y"));
      expect(Number.isFinite(x2) && Number.isFinite(y2)).toBe(true);
      expect(Number.isFinite(x8) && Number.isFinite(y8)).toBe(true);
      const dist = Math.hypot(x2 - x8, y2 - y8);
      expect(dist).toBeGreaterThanOrEqual(10);
      w.unmount();
    }
  });

  it("a10.7: renders a compact visible numbered series key whenever compact multi-line, stacked, or grouped charts emit plot badges", () => {
    // 1. Compact 8-series multi-line exposes visible mapping 1..8 -> series name
    const eightSeries = Array.from({ length: 8 }, (_, idx) => `Region ${idx + 1}`);
    const eightItems: J3ChartItem[] = [
      { label: "P1", bars: [10, 12, 14, 16, 18, 20, 22, 24] },
      { label: "P2", bars: [11, 13, 15, 17, 19, 21, 23, 25] },
    ];
    const compactMulti = mount(J3Chart, {
      props: { items: eightItems, type: "multi-line", series: eightSeries, compact: true, label: "Compact 8-line" },
    });
    expect(compactMulti.find(".j3-plot-top").exists()).toBe(false);
    expect(compactMulti.find(".j3-plot-key.j3-plot-key--compact").exists()).toBe(true);
    const multiEntries = compactMulti.findAll(".j3-plot-key--compact > span");
    expect(multiEntries).toHaveLength(8);
    for (let s = 0; s < 8; s++) {
      expect(multiEntries[s]!.find(".j3-plot-series-index").text()).toBe(String(s + 1));
      expect(multiEntries[s]!.text()).toContain(`Region ${s + 1}`);
    }
    compactMulti.unmount();

    // 2. Compact 10-series stacked exposes visible mapping 1..10 -> series name
    const tenSeries = Array.from({ length: 10 }, (_, idx) => `Bucket ${idx + 1}`);
    const tenItems: J3ChartItem[] = [{ label: "Q1", bars: Array.from({ length: 10 }, () => 10) }];
    const compactStacked = mount(J3Chart, {
      props: { items: tenItems, type: "stacked", series: tenSeries, compact: true, label: "Compact 10-stacked" },
    });
    expect(compactStacked.find(".j3-plot-top").exists()).toBe(false);
    const stackedEntries = compactStacked.findAll(".j3-plot-key--compact > span");
    expect(stackedEntries).toHaveLength(10);
    for (let s = 0; s < 10; s++) {
      expect(stackedEntries[s]!.find(".j3-plot-series-index").text()).toBe(String(s + 1));
      expect(stackedEntries[s]!.text()).toContain(`Bucket ${s + 1}`);
    }
    compactStacked.unmount();

    // 3. Compact 10-series grouped bar exposes visible mapping 1..10 -> series name
    const compactGrouped = mount(J3Chart, {
      props: { items: tenItems, type: "grouped", series: tenSeries, compact: true, label: "Compact 10-grouped" },
    });
    expect(compactGrouped.find(".j3-plot-top").exists()).toBe(false);
    const groupedEntries = compactGrouped.findAll(".j3-plot-key--compact > span");
    expect(groupedEntries).toHaveLength(10);
    for (let s = 0; s < 10; s++) {
      expect(groupedEntries[s]!.find(".j3-plot-series-index").text()).toBe(String(s + 1));
      expect(groupedEntries[s]!.text()).toContain(`Bucket ${s + 1}`);
    }
    compactGrouped.unmount();

    // 4. Compact 2-series multi-line (no wrap badges) omits the compact key
    const compactTwo = mount(J3Chart, {
      props: { items: [[10, 12], [14, 16]], type: "multi-line", series: ["A", "B"], compact: true, label: "Compact 2-line" },
    });
    expect(compactTwo.find(".j3-plot-key").exists()).toBe(false);
    compactTwo.unmount();
  });

  it("a10.8: distinguishes positive underflow (MIN_VALUE) from zero/missing in treemap tile and row flex-grow normalization", () => {
    const parseGrow = (style?: string): number => {
      const m = style?.match(/flex-grow:\s*([^;]+)/);
      expect(m).toBeTruthy();
      return Number(m![1]);
    };

    // Direct sibling normalization for [MAX_VALUE, MIN_VALUE, 0]
    const siblingWeights = normalizeFlexWeights([Number.MAX_VALUE, Number.MIN_VALUE, 0]);
    expect(siblingWeights.every((w) => Number.isFinite(w) && w > 0)).toBe(true);
    expect(siblingWeights[0]!).toBeGreaterThan(siblingWeights[1]!);
    expect(siblingWeights[1]!).toBeGreaterThan(siblingWeights[2]!);

    // Same-row treemap [MAX_VALUE, MIN_VALUE, 0, ...] verifies tile flex-grow ordering directly in DOM
    const sameRowTm = mount(J3Chart, {
      props: {
        items: [Number.MAX_VALUE, Number.MIN_VALUE, 0, 20, 10, 5],
        type: "treemap",
        label: "Underflow same-row treemap",
      },
    });
    const row0Tiles = sameRowTm.findAll(".j3-treemap-row")[0]!.findAll("button").map((t) => parseGrow(t.attributes("style")));
    expect(row0Tiles.every((g) => Number.isFinite(g) && g > 0)).toBe(true);
    expect(row0Tiles[0]!).toBeGreaterThan(row0Tiles[1]!);
    expect(row0Tiles[1]!).toBeGreaterThan(row0Tiles[2]!);
    sameRowTm.unmount();

    // 3-item treemap [MAX_VALUE, MIN_VALUE, 0]: row0=[MAX_VALUE, MIN_VALUE], row1=[0]
    const threeTm = mount(J3Chart, {
      props: {
        items: [Number.MAX_VALUE, Number.MIN_VALUE, 0],
        type: "treemap",
        label: "Three-item underflow treemap",
      },
    });
    const threeRows = threeTm.findAll(".j3-treemap-row");
    expect(threeRows).toHaveLength(2);
    const threeRowGrows = threeRows.map((r) => parseGrow(r.attributes("style")));
    const threeRow0Tiles = threeRows[0]!.findAll("button").map((t) => parseGrow(t.attributes("style")));
    expect(threeRowGrows.every((g) => Number.isFinite(g) && g > 0)).toBe(true);
    expect(threeRow0Tiles[0]!).toBeGreaterThan(threeRow0Tiles[1]!);
    expect(threeRow0Tiles[1]!).toBeGreaterThan(threeRowGrows[1]!);
    expect(threeRowGrows[0]!).toBeGreaterThan(threeRowGrows[1]!);
    threeTm.unmount();

    // Row-level underflow: row [MIN_VALUE, 0] gets strictly larger row flex-grow than row [0, 0]
    const posUnderflowRow = mount(J3Chart, {
      props: { items: [Number.MAX_VALUE, 0, Number.MIN_VALUE, 0], type: "treemap", label: "Positive underflow row" },
    });
    const zeroRow = mount(J3Chart, {
      props: { items: [Number.MAX_VALUE, 0, 0, 0], type: "treemap", label: "Zero row" },
    });
    const posRowGrow = parseGrow(posUnderflowRow.findAll(".j3-treemap-row")[1]!.attributes("style"));
    const zeroRowGrow = parseGrow(zeroRow.findAll(".j3-treemap-row")[1]!.attributes("style"));
    expect(Number.isFinite(posRowGrow) && Number.isFinite(zeroRowGrow)).toBe(true);
    expect(posRowGrow).toBeGreaterThan(zeroRowGrow);
    expect(zeroRowGrow).toBeGreaterThan(0);
    posUnderflowRow.unmount();
    zeroRow.unmount();
  });

  it("a10.9: prevents zero-value treemap row overlap via bounded fallback class and overflow:hidden while positive rows stay proportional", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const css = readFileSync(resolve(process.cwd(), "src/styles/components/j3chart.css"), "utf8");
    const rowRule = css.match(/\.j3-treemap\s*>\s*div,\s*\.j3-treemap\s*>\s*\.j3-treemap-row\s*\{[^}]*\}/)?.[0] ?? "";
    expect(rowRule).toContain("overflow: hidden");
    expect(rowRule).toContain("min-height: 0");
    expect(rowRule).not.toContain("2rem");
    const fallbackRule = css.match(/\.j3-treemap\s*>\s*\.j3-treemap-row--fallback\s*\{[^}]*\}/)?.[0] ?? "";
    expect(fallbackRule).toContain("flex-basis: auto");
    expect(fallbackRule).toContain("max-height: min(2.25rem, 35%)");
    const btnRule = css.match(/\.j3-treemap\s+button\s*\{[^}]*\}/)?.[0] ?? "";
    expect(btnRule).toContain("min-height: 0");
    expect(btnRule).toContain("overflow: hidden");

    const parseGrow = (style?: string): number => {
      const m = style?.match(/flex-grow:\s*([^;]+)/);
      expect(m).toBeTruthy();
      return Number(m![1]);
    };

    const tm = mount(J3Chart, {
      props: { items: [0, 0, 20, 10], type: "treemap", label: "Zero-row treemap" },
    });
    const rows = tm.findAll(".j3-treemap > .j3-treemap-row");
    expect(rows).toHaveLength(2);
    const rowGrows = rows.map((r) => parseGrow(r.attributes("style")));
    expect(rowGrows[1]!).toBeGreaterThan(rowGrows[0]!);
    expect(rowGrows[1]!).toBe(1);
    expect(rowGrows[0]!).toBeGreaterThan(0);
    expect(rowGrows[0]!).toBeLessThan(0.01);
    const row1Tiles = rows[1]!.findAll("button").map((b) => parseGrow(b.attributes("style")));
    expect(row1Tiles[0]! / row1Tiles[1]!).toBeCloseTo(2, 5);
    tm.unmount();
  });

  // --- Red-first regression tests for review a12 (a12.1 – a12.4) ---

  it("a12.1: avoids cross-group multi-line series badge collisions across all buckets in normal and compact plots", () => {
    const eightSeries = Array.from({ length: 8 }, (_, idx) => `Series ${idx + 1}`);
    const checkMultiLineBadges = (props: {
      items: J3ChartItem[];
      height: number;
      compact?: boolean;
      label: string;
    }) => {
      const wrapper = mount(J3Chart, {
        props: {
          ...props,
          type: "multi-line",
          series: eightSeries,
        },
      });
      const boxes = wrapper.findAll("svg.j3-plot-svg text.j3-plot-series-badge").map((el) => {
        const text = el.text();
        const x = Number(el.attributes("x"));
        const y = Number(el.attributes("y"));
        expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
        return {
          text,
          plotIndex: el.attributes("data-plot-index"),
          series: el.attributes("data-series"),
          x,
          y,
          w: Math.max(10, text.length * 6.5),
          h: 11,
        };
      });
      expect(boxes.length).toBeGreaterThanOrEqual(6);
      for (let a = 0; a < boxes.length; a++) {
        for (let b = a + 1; b < boxes.length; b++) {
          const ba = boxes[a]!;
          const bb = boxes[b]!;
          const overlaps =
            Math.abs(ba.x - bb.x) < (ba.w + bb.w) / 2 &&
            Math.abs(ba.y - bb.y) < (ba.h + bb.h) / 2;
          expect(overlaps, `badges ${ba.text} (${ba.x},${ba.y}) and ${bb.text} (${bb.x},${bb.y}) overlap`).toBe(false);
        }
      }
      const b3 = boxes.find((b) => b.plotIndex === "0" && b.series === "2");
      const b8 = boxes.find((b) => b.plotIndex === "0" && b.series === "7");
      expect(b3).toBeDefined();
      expect(b8).toBeDefined();
      const b3b8Overlap =
        Math.abs(b3!.x - b8!.x) < (b3!.w + b8!.w) / 2 &&
        Math.abs(b3!.y - b8!.y) < (b3!.h + b8!.h) / 2;
      expect(b3b8Overlap).toBe(false);
      wrapper.unmount();
    };

    // Counterexample (a): 8 series, height 150, P1 [null, 25, 35, null, null, null, null, 25], P2 [0, null, null, 100, null, 10, null, null]
    checkMultiLineBadges({
      items: [
        { label: "P1", bars: [null, 25, 35, null, null, null, null, 25] },
        { label: "P2", bars: [0, null, null, 100, null, 10, null, null] },
      ],
      height: 150,
      label: "Cross-bucket normal multi-line",
    });

    // Counterexample (b): compact height 80 with P1 series 3 at 52.5
    checkMultiLineBadges({
      items: [
        { label: "P1", bars: [null, 25, 52.5, null, null, null, null, 25] },
        { label: "P2", bars: [0, null, null, 100, null, 10, null, null] },
      ],
      compact: true,
      height: 80,
      label: "Cross-bucket compact multi-line",
    });
  });

  it("a12.2 / a14.3 / a16.1: uses comparable fractional box metrics on first and subsequent ResizeObserver deliveries for both core bar and multi-line drags", async () => {
    const observers: Array<{ cb: ResizeObserverCallback; targets: Element[] }> = [];
    const origRO = globalThis.ResizeObserver;
    class InitialRO {
      cb: ResizeObserverCallback;
      targets: Element[] = [];
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        observers.push(this);
      }
      observe(el: Element) {
        this.targets.push(el);
      }
      unobserve(el: Element) {
        this.targets = this.targets.filter((t) => t !== el);
      }
      disconnect() {
        this.targets = [];
      }
    }
    const triggerResize = (el: Element, width: number, height = 160) => {
      for (const obs of observers) {
        if (obs.targets.includes(el)) {
          obs.cb(
            [{ target: el, contentRect: { width, height } } as unknown as ResizeObserverEntry],
            obs as unknown as ResizeObserver,
          );
        }
      }
    };
    const mockObservedBox = (el: Element, logicalW: number, logicalH: number, transformScale = 1) => {
      Object.defineProperty(el, "clientWidth", { value: Math.round(logicalW), configurable: true });
      Object.defineProperty(el, "clientHeight", { value: Math.round(logicalH), configurable: true });
      vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
        left: 0,
        top: 0,
        width: logicalW * transformScale,
        height: logicalH * transformScale,
        right: logicalW * transformScale,
        bottom: logicalH * transformScale,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });
    };

    const mountDragSubject = async (kind: "core" | "multi-line", title: string) => {
      const wrapper =
        kind === "core"
          ? mount(J3Chart, {
              props: { items: [14, 27], type: "bar", label: title },
            })
          : mount(J3Chart, {
              props: {
                items: [
                  { label: "Jan", bars: [10, 14] },
                  { label: "Feb", bars: [16, 12] },
                ],
                type: "multi-line",
                series: ["Primary", "Baseline"],
                label: title,
              },
            });
      await wrapper.vm.$nextTick();
      const observedEl =
        kind === "core"
          ? wrapper.find("figure.j3-chart").element
          : wrapper.find(".j3-plot").element;
      const dragSurface =
        kind === "core"
          ? wrapper.find("svg.j3-point").element
          : wrapper.find('.j3-plot-body[role="slider"]').element;
      return { wrapper, observedEl, dragSurface };
    };

    vi.stubGlobal("ResizeObserver", InitialRO);
    try {
      let nextPointerId = 51;
      for (const kind of ["core", "multi-line"] as const) {
        // 1. Unchanged first ResizeObserver delivery (under scale(0.9) transform where bcr != contentRect) MUST NOT cancel drag.
        {
          const { wrapper, observedEl, dragSurface } = await mountDragSubject(kind, `${kind} unchanged first RO`);
          mockObservedBox(observedEl, 560, 160, 0.9);
          vi.spyOn(dragSurface, "getBoundingClientRect").mockReturnValue({
            left: 0, top: 0, width: 504, height: 144, right: 504, bottom: 144, x: 0, y: 0, toJSON: () => ({}),
          });
          const pid = nextPointerId++;
          dragSurface.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));
          triggerResize(observedEl, 560, 160);
          await wrapper.vm.$nextTick();
          dragSurface.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));
          expect(wrapper.emitted("select"), `${kind} unchanged first RO`).toHaveLength(1);
          wrapper.unmount();
        }

        // 2. Real 560 -> 590 layout change arriving on the FIRST ResizeObserver delivery DOES cancel drag.
        {
          const { wrapper, observedEl, dragSurface } = await mountDragSubject(kind, `${kind} changed first RO`);
          mockObservedBox(observedEl, 560, 160, 0.9);
          vi.spyOn(dragSurface, "getBoundingClientRect").mockReturnValue({
            left: 0, top: 0, width: 504, height: 144, right: 504, bottom: 144, x: 0, y: 0, toJSON: () => ({}),
          });
          const pid = nextPointerId++;
          dragSurface.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));
          mockObservedBox(observedEl, 590, 160, 0.9);
          triggerResize(observedEl, 590, 160);
          await wrapper.vm.$nextTick();
          dragSurface.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));
          dragSurface.dispatchEvent(new MouseEvent("click", { clientX: 120, clientY: 80, bubbles: true }));
          expect(wrapper.emitted("select"), `${kind} 560->590 first RO cancels`).toBeUndefined();
          wrapper.unmount();
        }

        // 3. Real fractional 559.7 -> 560 subsequent resize (same rounded clientWidth=560) DOES cancel drag.
        {
          const { wrapper, observedEl, dragSurface } = await mountDragSubject(kind, `${kind} fractional 559.7->560`);
          mockObservedBox(observedEl, 559.7, 160, 0.9);
          vi.spyOn(dragSurface, "getBoundingClientRect").mockReturnValue({
            left: 0, top: 0, width: 559.7 * 0.9, height: 144, right: 559.7 * 0.9, bottom: 144, x: 0, y: 0, toJSON: () => ({}),
          });
          triggerResize(observedEl, 559.7, 160);
          await wrapper.vm.$nextTick();
          const pid = nextPointerId++;
          dragSurface.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));
          mockObservedBox(observedEl, 560, 160, 0.9);
          triggerResize(observedEl, 560, 160);
          await wrapper.vm.$nextTick();
          dragSurface.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));
          dragSurface.dispatchEvent(new MouseEvent("click", { clientX: 120, clientY: 80, bubbles: true }));
          expect(wrapper.emitted("select"), `${kind} fractional 559.7->560 cancels`).toBeUndefined();
          wrapper.unmount();
        }

        // 4. Late-delivered 560.3px pre-press layout (500 -> 560.3 before press; live box already 560.3px) MUST NOT cancel drag.
        {
          const { wrapper, observedEl, dragSurface } = await mountDragSubject(kind, `${kind} late pre-press 560.3`);
          mockObservedBox(observedEl, 500, 160, 0.9);
          triggerResize(observedEl, 500, 160);
          await wrapper.vm.$nextTick();
          mockObservedBox(observedEl, 560.3, 160, 0.9);
          vi.spyOn(dragSurface, "getBoundingClientRect").mockReturnValue({
            left: 0, top: 0, width: 560.3 * 0.9, height: 144, right: 560.3 * 0.9, bottom: 144, x: 0, y: 0, toJSON: () => ({}),
          });
          const pid = nextPointerId++;
          dragSurface.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));
          triggerResize(observedEl, 560.3, 160);
          await wrapper.vm.$nextTick();
          dragSurface.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));
          expect(wrapper.emitted("select"), `${kind} late pre-press 560.3 preserved`).toHaveLength(1);
          wrapper.unmount();
        }
      }
    } finally {
      vi.stubGlobal("ResizeObserver", origRO);
    }
  });

  it("a12.3: marks only all-zero/missing mixed treemap rows with .j3-treemap-row--fallback while keeping positive rows proportional", () => {
    const parseGrow = (style?: string): number => {
      const m = style?.match(/flex-grow:\s*([^;]+)/);
      expect(m).toBeTruthy();
      return Number(m![1]);
    };

    // [0, 0, 20, 10]: row 0 is all-zero fallback, row 1 is positive proportional
    const zeroRow = mount(J3Chart, {
      props: { items: [0, 0, 20, 10], type: "treemap", label: "Fallback zero row" },
    });
    const zeroRows = zeroRow.findAll(".j3-treemap > .j3-treemap-row");
    expect(zeroRows).toHaveLength(2);
    expect(zeroRows[0]!.classes()).toContain("j3-treemap-row--fallback");
    expect(zeroRows[1]!.classes()).not.toContain("j3-treemap-row--fallback");
    zeroRow.unmount();

    // [1, 0, 20, 10]: row 0 has positive value 1 -> NOT fallback, preserves genuine 1:30 flex-grow proportion
    const posRow = mount(J3Chart, {
      props: { items: [1, 0, 20, 10], type: "treemap", label: "Proportional positive row" },
    });
    const posRows = posRow.findAll(".j3-treemap > .j3-treemap-row");
    expect(posRows).toHaveLength(2);
    expect(posRows[0]!.classes()).not.toContain("j3-treemap-row--fallback");
    expect(posRows[1]!.classes()).not.toContain("j3-treemap-row--fallback");
    const posGrows = posRows.map((r) => parseGrow(r.attributes("style")));
    expect(posGrows[0]! / posGrows[1]!).toBeCloseTo(1 / 30, 5);
    expect(posGrows[0]! + posGrows[1]!).toBeGreaterThanOrEqual(1);
    posRow.unmount();

    // [0, 0, 0, 0]: all-zero treemap shares height equally without marking either row as mixed fallback
    const allZero = mount(J3Chart, {
      props: { items: [0, 0, 0, 0], type: "treemap", label: "All-zero treemap" },
    });
    const allZeroRows = allZero.findAll(".j3-treemap > .j3-treemap-row");
    expect(allZeroRows).toHaveLength(2);
    expect(allZeroRows[0]!.classes()).not.toContain("j3-treemap-row--fallback");
    expect(allZeroRows[1]!.classes()).not.toContain("j3-treemap-row--fallback");
    expect(allZeroRows.map((r) => parseGrow(r.attributes("style")))).toEqual([1, 1]);
    allZero.unmount();
  });

  it("a12.4: maintains monotonic positive treemap weights from Number.MIN_VALUE through 1e300 to Number.MAX_VALUE", () => {
    const parseGrow = (style?: string): number => {
      const m = style?.match(/flex-grow:\s*([^;]+)/);
      expect(m).toBeTruthy();
      return Number(m![1]);
    };

    const sibling = normalizeFlexWeights([0, Number.MIN_VALUE, 1e300, 1e304, Number.MAX_VALUE]);
    expect(sibling.every((w) => Number.isFinite(w) && w > 0)).toBe(true);
    expect(sibling[0]!).toBeLessThan(sibling[1]!);
    expect(sibling[1]!).toBeLessThanOrEqual(sibling[2]!);
    expect(sibling[2]!).toBeLessThan(sibling[3]!);
    expect(sibling[3]!).toBeLessThan(sibling[4]!);

    const zeroTm = mount(J3Chart, {
      props: { items: [Number.MAX_VALUE, 0, 0, 0], type: "treemap", label: "Zero second row" },
    });
    const minTm = mount(J3Chart, {
      props: { items: [Number.MAX_VALUE, 0, Number.MIN_VALUE, 0], type: "treemap", label: "MIN_VALUE second row" },
    });
    const e300Tm = mount(J3Chart, {
      props: { items: [Number.MAX_VALUE, 0, 1e300, 0], type: "treemap", label: "1e300 second row" },
    });
    const e304Tm = mount(J3Chart, {
      props: { items: [Number.MAX_VALUE, 0, 1e304, 0], type: "treemap", label: "1e304 second row" },
    });

    const wZero = parseGrow(zeroTm.findAll(".j3-treemap-row")[1]!.attributes("style"));
    const wMin = parseGrow(minTm.findAll(".j3-treemap-row")[1]!.attributes("style"));
    const wE300 = parseGrow(e300Tm.findAll(".j3-treemap-row")[1]!.attributes("style"));
    const wE304 = parseGrow(e304Tm.findAll(".j3-treemap-row")[1]!.attributes("style"));

    expect(wZero).toBeGreaterThan(0);
    expect(wMin).toBeGreaterThan(wZero);
    expect(wE300).toBeGreaterThanOrEqual(wMin);
    expect(wE304).toBeGreaterThan(wE300);
    expect(wE304).toBeLessThan(1);

    zeroTm.unmount();
    minTm.unmount();
    e300Tm.unmount();
    e304Tm.unmount();
  });

  // --- Red-first regression tests for review a14 (a14.1 – a14.5) + formatCssFlexGrow ---

  it("a14.1 / a16.2: keeps all rendered multi-line badges strictly inside a compact 170x44 SVG without overlap and prioritizes one badge per series", () => {
    const sevenSeries = Array.from({ length: 7 }, (_, idx) => `Series ${idx + 1}`);
    const denseItems: J3ChartItem[] = Array.from({ length: 8 }, (_, period) => ({
      label: `P${period + 1}`,
      bars: Array.from({ length: 7 }, (_, s) => 10 + ((period + s) % 5) * 4),
    }));
    const w = mount(J3Chart, {
      props: {
        items: denseItems,
        type: "multi-line",
        series: sevenSeries,
        compact: true,
        height: 44,
        label: "Dense compact multi-line",
      },
    });
    const svg = w.find("svg.j3-plot-svg");
    const viewBox = (svg.attributes("viewBox") ?? "").split(/\s+/).map(Number);
    expect(viewBox).toEqual([0, 0, 170, 44]);
    const [, , svgW, svgH] = viewBox as [number, number, number, number];

    const badges = svg.findAll("text.j3-plot-series-badge");
    expect(badges.length).toBeGreaterThanOrEqual(7);
    // 56 badges cannot all fit collision-free inside 170x44; excess badges are omitted rather than spilled outside
    expect(badges.length).toBeLessThan(56);

    // Every series (all 7 distinct series) receives at least 1 in-bounds badge before earlier series claim extra slots (a16.2)
    const seriesWithBadges = new Set(badges.map((el) => Number(el.attributes("data-series"))));
    expect(seriesWithBadges.size).toBe(7);
    for (let s = 0; s < 7; s++) {
      expect(seriesWithBadges.has(s), `series ${s + 1} has at least one on-plot badge`).toBe(true);
    }

    const boxes = badges.map((el) => {
      const label = el.text();
      const x = Number(el.attributes("x"));
      const y = Number(el.attributes("y"));
      const bw = Math.max(18, label.length * 8 + 8);
      const bh = 16;
      expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
      expect(el.attributes("font-size")).toBe("11");
      expect(el.attributes("dominant-baseline")).toBe("central");
      // Strictly inside [0, svgW] x [0, svgH] — never spilling below y = svgH
      expect(x - bw / 2).toBeGreaterThanOrEqual(0);
      expect(x + bw / 2).toBeLessThanOrEqual(svgW);
      expect(y - bh / 2).toBeGreaterThanOrEqual(0);
      expect(y + bh / 2).toBeLessThanOrEqual(svgH);
      return { label, x, y, w: bw, h: bh };
    });

    for (let a = 0; a < boxes.length; a++) {
      for (let b = a + 1; b < boxes.length; b++) {
        const ba = boxes[a]!;
        const bb = boxes[b]!;
        const overlaps =
          Math.abs(ba.x - bb.x) < (ba.w + bb.w) / 2 &&
          Math.abs(ba.y - bb.y) < (ba.h + bb.h) / 2;
        expect(overlaps, `badges ${ba.label} (${ba.x},${ba.y}) and ${bb.label} (${bb.x},${bb.y}) overlap`).toBe(false);
      }
    }
    w.unmount();
  });

  it("a14.2: terminates immediately and emits only finite SVG coordinates for height=Number.MAX_VALUE and height=Infinity with 20 all-zero series", () => {
    const twentySeries = Array.from({ length: 20 }, (_, idx) => `S${idx + 1}`);
    const zeroPeriod: J3ChartItem[] = [{ label: "P1", bars: Array.from({ length: 20 }, () => 0) }];

    expect(sanitizeSvgDimension(Number.MAX_VALUE, 184, 144)).toBe(16384);
    expect(sanitizeSvgDimension(Infinity, 184, 144)).toBe(184);
    expect(sanitizeSvgDimension(-50, 184, 144)).toBe(184);
    expect(sanitizeSvgDimension(Number.NaN, 184, 144)).toBe(184);

    const axes = plotAxes(Infinity, Number.MAX_VALUE, 0, 10, ["P1"]);
    expect(Number.isFinite(axes.left) && Number.isFinite(axes.right)).toBe(true);
    expect(Number.isFinite(axes.top) && Number.isFinite(axes.bottom)).toBe(true);
    expect(Number.isFinite(axes.x(0)) && Number.isFinite(axes.y(0))).toBe(true);

    for (const extremeHeight of [Number.MAX_VALUE, Infinity]) {
      const w = mount(J3Chart, {
        props: {
          items: zeroPeriod,
          type: "multi-line",
          series: twentySeries,
          height: extremeHeight,
          label: `Extreme height ${String(extremeHeight)}`,
        },
      });
      const svgEl = w.find("svg.j3-plot-svg");
      expect(svgEl.exists()).toBe(true);
      const html = svgEl.html();
      expect(html.includes("NaN")).toBe(false);
      expect(html.includes("Infinity")).toBe(false);
      const vb = (svgEl.attributes("viewBox") ?? "").split(/\s+/).map(Number);
      expect(vb).toHaveLength(4);
      expect(vb.every((n) => Number.isFinite(n) && n >= 0 && n <= 16384)).toBe(true);
      w.unmount();
    }
  });

  it("a14.4 / a14.5 / parseGrow: serializes flex-grow without scientific notation, expands focused treemap rows via CSS, and keeps SVG badge font-size >= 11", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const css = readFileSync(resolve(process.cwd(), "src/styles/components/j3chart.css"), "utf8");

    // formatCssFlexGrow never produces scientific notation
    for (const sample of [1, 0.5, 1e-5, 1e-6, 1e-7, 5.56e-9, 1e-12]) {
      const formatted = formatCssFlexGrow(sample);
      expect(formatted).not.toMatch(/[eE]/);
      expect(Number(formatted)).toBeCloseTo(sample, 12);
    }
    expect(formatCssFlexGrow(0)).toBe("0");
    expect(formatCssFlexGrow(Number.NaN)).toBe("0");

    // Focused treemap row expands vertically while staying horizontally bounded (a14.4, a16.3)
    const focusWithinRule = css.match(/\.j3-treemap\s*>\s*\.j3-treemap-row:focus-within\s*\{[^}]*\}/)?.[0] ?? "";
    expect(focusWithinRule).toContain("min-height: min(2rem, 45%)");
    expect(focusWithinRule).toContain("overflow-x: hidden");
    expect(focusWithinRule).toContain("overflow-y: visible");
    const btnFocusRule = css.match(/\.j3-treemap\s+button:focus-visible\s*\{[^}]*\}/)?.[0] ?? "";
    expect(btnFocusRule).toContain("min-height: min(2rem, 100%)");
    expect(btnFocusRule).toContain("max-width: 100%");
    expect(btnFocusRule).not.toContain("min(6rem, 45%)");

    // Stacked, grouped, and multi-line badges all emit font-size="11" (never "9")
    const tenSeries = Array.from({ length: 10 }, (_, idx) => `S${idx + 1}`);
    const tenItems: J3ChartItem[] = [{ label: "Q1", bars: Array.from({ length: 10 }, () => 10) }];
    for (const type of ["stacked", "grouped", "multi-line"] as const) {
      const w = mount(J3Chart, {
        props: { items: tenItems, type, series: tenSeries, label: `Badge size ${type}` },
      });
      const badges = w.findAll("text.j3-plot-series-badge");
      expect(badges.length).toBeGreaterThan(0);
      for (const badge of badges) {
        expect(badge.attributes("font-size")).toBe("11");
      }
      w.unmount();
    }
  });

  it("a16.4: accounts for 200% root rem text scaling and stroke width when bounding multi-line SVG badges inside 120x44", async () => {
    const prevFontSize = document.documentElement.style.fontSize;
    document.documentElement.style.fontSize = "32px";
    try {
      const tenSeries = Array.from({ length: 10 }, (_, idx) => `S${idx + 1}`);
      const items: J3ChartItem[] = [
        { label: "P1", bars: [null, null, null, null, null, null, null, null, null, 20] },
        { label: "P2", bars: [null, null, null, null, null, null, null, null, null, 30] },
      ];
      const w = mount(J3Chart, {
        props: {
          items,
          type: "multi-line",
          series: tenSeries,
          compact: true,
          height: 44,
          label: "Scaled 200% 10-series badge",
        },
      });
      const host = w.find("figure.j3-chart").element;
      Object.defineProperty(host, "clientWidth", { value: 120, configurable: true });
      await w.vm.$nextTick();

      const svg = w.find("svg.j3-plot-svg");
      const badge10 = svg.find('text.j3-plot-series-badge[data-series="9"]');
      expect(badge10.exists()).toBe(true);
      expect(badge10.text()).toBe("10");

      const [, , svgW, svgH] = (svg.attributes("viewBox") ?? "").split(/\s+/).map(Number) as [number, number, number, number];
      const bx = Number(badge10.attributes("x"));
      const by = Number(badge10.attributes("y"));
      // At 200% root scale (22px badge font + 2.5px stroke), "10" needs >= 17.5 half-width and >= 17.5 half-height
      expect(bx).toBeGreaterThanOrEqual(17);
      expect(bx).toBeLessThanOrEqual(svgW - 17);
      expect(by).toBeGreaterThanOrEqual(17);
      expect(by).toBeLessThanOrEqual(svgH - 17);
      w.unmount();
    } finally {
      document.documentElement.style.fontSize = prevFontSize;
    }
  });

  // --- Red-first regression tests for review a18 (a18.1 – a18.4) ---

  it("a18.1: cancels active drag on transformed 480->600 (scaleX(0.8)) resize and on pre-release resize before ResizeObserver fires", async () => {
    const observers: Array<{ cb: ResizeObserverCallback; targets: Element[] }> = [];
    const origRO = globalThis.ResizeObserver;
    class DeferredRO {
      cb: ResizeObserverCallback;
      targets: Element[] = [];
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        observers.push(this);
      }
      observe(el: Element) {
        this.targets.push(el);
      }
      unobserve(el: Element) {
        this.targets = this.targets.filter((t) => t !== el);
      }
      disconnect() {
        this.targets = [];
      }
    }
    const triggerResize = (el: Element, width: number, height = 160) => {
      for (const obs of observers) {
        if (obs.targets.includes(el)) {
          obs.cb(
            [{ target: el, contentRect: { width, height } } as unknown as ResizeObserverEntry],
            obs as unknown as ResizeObserver,
          );
        }
      }
    };
    const mockBox = (el: HTMLElement, bcrW: number, bcrH: number, clientW = 0, clientH = 0) => {
      Object.defineProperty(el, "clientWidth", { value: clientW, configurable: true });
      Object.defineProperty(el, "clientHeight", { value: clientH, configurable: true });
      vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
        left: 0,
        top: 0,
        width: bcrW,
        height: bcrH,
        right: bcrW,
        bottom: bcrH,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });
    };

    const mountDragSubject = async (kind: "core" | "multi-line", title: string) => {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const wrapper =
        kind === "core"
          ? mount(J3Chart, {
              attachTo: host,
              props: { items: [14, 27], type: "bar", label: title },
            })
          : mount(J3Chart, {
              attachTo: host,
              props: {
                items: [
                  { label: "Jan", bars: [10, 14] },
                  { label: "Feb", bars: [16, 12] },
                ],
                type: "multi-line",
                series: ["Primary", "Baseline"],
                label: title,
              },
            });
      await wrapper.vm.$nextTick();
      const observedEl = (
        kind === "core"
          ? wrapper.find("figure.j3-chart").element
          : wrapper.find(".j3-plot").element
      ) as HTMLElement;
      const dragSurface = (
        kind === "core"
          ? wrapper.find("svg.j3-point").element
          : wrapper.find('.j3-plot-body[role="slider"]').element
      ) as HTMLElement;
      const cleanup = () => {
        wrapper.unmount();
        host.remove();
      };
      return { wrapper, host, observedEl, dragSurface, cleanup };
    };

    vi.stubGlobal("ResizeObserver", DeferredRO);
    try {
      let nextPointerId = 81;
      for (const kind of ["core", "multi-line"] as const) {
        // 1a. Layout resize 480 -> 600 with CSS transform: scaleX(0.8) keeps visual BCR at 480px; RO delivery during drag MUST cancel!
        for (const preObserved of [false, true]) {
          const { wrapper, host, observedEl, dragSurface, cleanup } = await mountDragSubject(
            kind,
            `${kind} 480->600 scaleX(0.8) preObserved=${preObserved}`,
          );
          try {
            mockBox(observedEl, 480, 160, 480, 160);
            vi.spyOn(dragSurface, "getBoundingClientRect").mockReturnValue({
              left: 0, top: 0, width: 480, height: 160, right: 480, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
            });
            if (preObserved) {
              triggerResize(observedEl, 480, 160);
              await wrapper.vm.$nextTick();
            }
            const pid = nextPointerId++;
            dragSurface.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));
            // Layout widens 480 -> 600 while ancestor scaleX(0.8) holds visual BCR width at 480px
            host.style.transform = "scaleX(0.8)";
            mockBox(observedEl, 480, 160, 600, 160);
            triggerResize(observedEl, 600, 160);
            await wrapper.vm.$nextTick();
            dragSurface.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));
            dragSurface.dispatchEvent(new MouseEvent("click", { clientX: 120, clientY: 80, bubbles: true }));
            expect(wrapper.emitted("select"), `${kind} 480->600 scaleX(0.8) preObserved=${preObserved}`).toBeUndefined();
          } finally {
            cleanup();
          }
        }

        // 2. Layout resize BEFORE pointerup with ResizeObserver firing AFTER release -> release-time check cancels drag, no select emitted!
        for (const withTransform of [false, true]) {
          const { wrapper, host, observedEl, dragSurface, cleanup } = await mountDragSubject(
            kind,
            `${kind} pre-release resize before RO transform=${withTransform}`,
          );
          try {
            mockBox(observedEl, 480, 160, 480, 160);
            vi.spyOn(dragSurface, "getBoundingClientRect").mockReturnValue({
              left: 0, top: 0, width: 480, height: 160, right: 480, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
            });
            triggerResize(observedEl, 480, 160);
            await wrapper.vm.$nextTick();

            const pid = nextPointerId++;
            dragSurface.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));

            // Resize happens BEFORE pointerup, but ResizeObserver callback has NOT arrived yet!
            if (withTransform) {
              host.style.transform = "scaleX(0.8)";
              mockBox(observedEl, 480, 160, 0, 0);
            } else {
              mockBox(observedEl, 520, 160, 520, 160);
            }

            dragSurface.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }));
            dragSurface.dispatchEvent(new MouseEvent("click", { clientX: 120, clientY: 80, bubbles: true }));
            // ResizeObserver callback arrives AFTER release
            triggerResize(observedEl, withTransform ? 600 : 520, 160);
            await wrapper.vm.$nextTick();

            expect(wrapper.emitted("select"), `${kind} pre-release resize before RO transform=${withTransform}`).toBeUndefined();
          } finally {
            cleanup();
          }
        }
      }
    } finally {
      vi.stubGlobal("ResizeObserver", origRO);
    }
  });

  it("a18.2 / a20.5: places non-overlapping in-bounds badges for all 10 identical-value series on compact 170x44 multi-line disjoint from every visible axis label", () => {
    const tenSeries = Array.from({ length: 10 }, (_, idx) => `Series ${idx + 1}`);
    const items: J3ChartItem[] = [{ label: "P1", bars: Array.from({ length: 10 }, () => 10) }];
    const w = mount(J3Chart, {
      props: {
        items,
        type: "multi-line",
        series: tenSeries,
        compact: true,
        height: 44,
        label: "10-series single-period compact multi-line",
      },
    });
    const svg = w.find("svg.j3-plot-svg");
    const [, , svgW, svgH] = (svg.attributes("viewBox") ?? "").split(/\s+/).map(Number) as [number, number, number, number];
    expect([svgW, svgH]).toEqual([170, 44]);

    const badges = svg.findAll("text.j3-plot-series-badge");
    expect(badges).toHaveLength(10);
    const labels = badges.map((el) => el.text()).sort((a, b) => Number(a) - Number(b));
    expect(labels).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);

    const bh = badgeBoxHeight(11);
    const badgeBoxes = badges.map((el) => {
      const label = el.text();
      const x = Number(el.attributes("x"));
      const y = Number(el.attributes("y"));
      const bw = badgeBoxWidth(label, 11);
      expect(x - bw / 2, `badge ${label} left in bounds`).toBeGreaterThanOrEqual(0);
      expect(x + bw / 2, `badge ${label} right in bounds`).toBeLessThanOrEqual(svgW);
      expect(y - bh / 2, `badge ${label} top in bounds`).toBeGreaterThanOrEqual(0);
      expect(y + bh / 2, `badge ${label} bottom in bounds`).toBeLessThanOrEqual(svgH);
      return { kind: "badge", label, x, y, w: bw, h: bh };
    });

    const axisEls = svg.findAll("text[data-axis]");
    expect(axisEls.length).toBeGreaterThanOrEqual(2);
    const axisBoxes = axisEls.map((el) => {
      const label = el.text();
      const x = Number(el.attributes("x"));
      const y = Number(el.attributes("y"));
      const anchor = (el.attributes("text-anchor") as "start" | "middle" | "end") || "middle";
      const box = axisLabelBox(x, y, label, anchor, 11);
      return { kind: `axis-${el.attributes("data-axis")}`, label, ...box };
    });

    const allBoxes = [...badgeBoxes, ...axisBoxes];
    for (let a = 0; a < allBoxes.length; a++) {
      for (let b = a + 1; b < allBoxes.length; b++) {
        const ba = allBoxes[a]!;
        const bb = allBoxes[b]!;
        const overlaps =
          Math.abs(ba.x - bb.x) < (ba.w + bb.w) / 2 &&
          Math.abs(ba.y - bb.y) < (ba.h + bb.h) / 2;
        expect(
          overlaps,
          `${ba.kind} '${ba.label}' (${ba.x},${ba.y}) and ${bb.kind} '${bb.label}' (${bb.x},${bb.y}) must not overlap`,
        ).toBe(false);
      }
    }
    w.unmount();
  });

  it("a18.3 / a20.3 / a20.4: bounds .j3-plot-svg with overflow:hidden, thins overlapping y-ticks, and compacts 1,000,000 cleanly left of histogram bar at 200% root text size", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const css = readFileSync(resolve(process.cwd(), "src/styles/components/j3chart.css"), "utf8");
    const plotSvgRule = css.match(/\.j3-plot-svg\s*\{[^}]*\}/)?.[0] ?? "";
    expect(plotSvgRule).toContain("overflow: hidden");
    expect(plotSvgRule).not.toContain("overflow: visible");

    const prevFontSize = document.documentElement.style.fontSize;
    document.documentElement.style.fontSize = "32px";
    try {
      const w = mount(J3Chart, {
        props: {
          items: [{ label: "P1", value: 1_000_000 }],
          type: "histogram",
          compact: true,
          height: 44,
          label: "Compact 1M histogram at 200%",
        },
      });
      await w.vm.$nextTick();

      const svg = w.find("svg.j3-plot-svg");
      expect(svg.attributes("viewBox")).toBe("0 0 170 44");
      const fontPx = 32 * 0.687500125;
      const yTicks = svg.findAll('text[data-axis="y"]');
      expect(yTicks).toHaveLength(1);
      const topTick = yTicks[0]!;
      expect(topTick.text()).toBe("1M");
      expect(topTick.attributes("text-anchor")).toBe("end");

      const tickBox = axisLabelBox(
        Number(topTick.attributes("x")),
        Number(topTick.attributes("y")),
        topTick.text(),
        "end",
        fontPx,
      );
      expect(tickBox.x - tickBox.w / 2).toBeGreaterThanOrEqual(0);
      expect(tickBox.x + tickBox.w / 2).toBeLessThanOrEqual(170);

      const bar = svg.find("rect.j3-plot-bar");
      expect(bar.exists()).toBe(true);
      const barLeft = Number(bar.attributes("x"));
      expect(tickBox.x + tickBox.w / 2).toBeLessThan(barLeft);

      // Full exact value stays intact in inspection readout
      const slider = w.find('.j3-plot-body[role="slider"]');
      expect(slider.attributes("aria-valuetext")).toContain("1,000,000");
      w.unmount();
    } finally {
      document.documentElement.style.fontSize = prevFontSize;
    }
  });

  // --- Red-first regression tests for review a20 (a20.1 – a20.5) ---

  it("a20.1: cancels active drag on rotate(45deg) fractional 480x160 -> 480.25x159.75 resize before ResizeObserver fires on both core and special surfaces", async () => {
    const observers: Array<{ cb: ResizeObserverCallback; targets: Element[] }> = [];
    const origRO = globalThis.ResizeObserver;
    class DeferredRO {
      cb: ResizeObserverCallback;
      targets: Element[] = [];
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        observers.push(this);
      }
      observe(el: Element) {
        this.targets.push(el);
      }
      unobserve(el: Element) {
        this.targets = this.targets.filter((t) => t !== el);
      }
      disconnect() {
        this.targets = [];
      }
    }

    const mountRotatedSubject = async (kind: "core" | "multi-line", title: string) => {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const wrapper =
        kind === "core"
          ? mount(J3Chart, {
              attachTo: host,
              props: { items: [14, 27], type: "bar", label: title },
            })
          : mount(J3Chart, {
              attachTo: host,
              props: {
                items: [
                  { label: "Jan", bars: [10, 14] },
                  { label: "Feb", bars: [16, 12] },
                ],
                type: "multi-line",
                series: ["Primary", "Baseline"],
                label: title,
              },
            });
      await wrapper.vm.$nextTick();
      const observedEl = (
        kind === "core"
          ? wrapper.find("figure.j3-chart").element
          : wrapper.find(".j3-plot").element
      ) as HTMLElement;
      const dragSurface = (
        kind === "core"
          ? wrapper.find("svg.j3-point").element
          : wrapper.find('.j3-plot-body[role="slider"]').element
      ) as HTMLElement;
      const cleanup = () => {
        wrapper.unmount();
        host.remove();
      };
      return { wrapper, host, observedEl, dragSurface, cleanup };
    };

    vi.stubGlobal("ResizeObserver", DeferredRO);
    try {
      let nextPointerId = 121;
      // For rotate(45deg), axis-aligned BCR is (w + h) * SQRT1_2 on both axes; 480+160 === 480.25+159.75 === 640.
      const rotatedBcr = 640 * Math.SQRT1_2;
      for (const kind of ["core", "multi-line"] as const) {
        // 1. Fractional 480x160 -> 480.25x159.75 resize under rotate(45deg) before RO fires cancels drag and emits no select.
        {
          const { wrapper, observedEl, dragSurface, cleanup } = await mountRotatedSubject(
            kind,
            `${kind} rotate(45deg) fractional resize`,
          );
          try {
            observedEl.style.transform = "rotate(45deg)";
            observedEl.style.width = "480px";
            observedEl.style.height = "160px";
            Object.defineProperty(observedEl, "clientWidth", { value: 480, configurable: true });
            Object.defineProperty(observedEl, "clientHeight", { value: 160, configurable: true });
            vi.spyOn(observedEl, "getBoundingClientRect").mockReturnValue({
              left: 0,
              top: 0,
              width: rotatedBcr,
              height: rotatedBcr,
              right: rotatedBcr,
              bottom: rotatedBcr,
              x: 0,
              y: 0,
              toJSON: () => ({}),
            });
            vi.spyOn(dragSurface, "getBoundingClientRect").mockReturnValue({
              left: 0,
              top: 0,
              width: rotatedBcr,
              height: rotatedBcr,
              right: rotatedBcr,
              bottom: rotatedBcr,
              x: 0,
              y: 0,
              toJSON: () => ({}),
            });

            const pid = nextPointerId++;
            dragSurface.dispatchEvent(
              new PointerEvent("pointerdown", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }),
            );

            // Resize from 480x160 to 480.25x159.75: BCR stays identical (640*SQRT1_2) and rounded clientWidth/Height stay 480/160.
            observedEl.style.width = "480.25px";
            observedEl.style.height = "159.75px";

            dragSurface.dispatchEvent(
              new PointerEvent("pointerup", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }),
            );
            dragSurface.dispatchEvent(new MouseEvent("click", { clientX: 120, clientY: 80, bubbles: true }));
            expect(wrapper.emitted("select"), `${kind} rotate(45deg) 480x160->480.25x159.75 cancels`).toBeUndefined();
          } finally {
            cleanup();
          }
        }

        // 2. Unresized rotate(45deg) drag still commits cleanly and emits select.
        {
          const { wrapper, observedEl, dragSurface, cleanup } = await mountRotatedSubject(
            kind,
            `${kind} rotate(45deg) unchanged`,
          );
          try {
            observedEl.style.transform = "rotate(45deg)";
            observedEl.style.width = "480px";
            observedEl.style.height = "160px";
            Object.defineProperty(observedEl, "clientWidth", { value: 480, configurable: true });
            Object.defineProperty(observedEl, "clientHeight", { value: 160, configurable: true });
            vi.spyOn(observedEl, "getBoundingClientRect").mockReturnValue({
              left: 0,
              top: 0,
              width: rotatedBcr,
              height: rotatedBcr,
              right: rotatedBcr,
              bottom: rotatedBcr,
              x: 0,
              y: 0,
              toJSON: () => ({}),
            });
            vi.spyOn(dragSurface, "getBoundingClientRect").mockReturnValue({
              left: 0,
              top: 0,
              width: rotatedBcr,
              height: rotatedBcr,
              right: rotatedBcr,
              bottom: rotatedBcr,
              x: 0,
              y: 0,
              toJSON: () => ({}),
            });

            const pid = nextPointerId++;
            dragSurface.dispatchEvent(
              new PointerEvent("pointerdown", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }),
            );
            dragSurface.dispatchEvent(
              new PointerEvent("pointerup", { button: 0, pointerId: pid, clientX: 120, clientY: 80, bubbles: true }),
            );
            expect(wrapper.emitted("select"), `${kind} rotate(45deg) unchanged commits`).toHaveLength(1);
          } finally {
            cleanup();
          }
        }
      }
    } finally {
      vi.stubGlobal("ResizeObserver", origRO);
    }
  });

  it("a20.2 / a22.1: isolates per-pointer click suppression (including rejected presses) so pointer 1's click + resize never lets pointer 2 emit select on core or special surfaces", async () => {
    const origRO = globalThis.ResizeObserver;
    class DeferredRO {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    const mockBox = (el: HTMLElement, w: number, h: number) => {
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      Object.defineProperty(el, "clientWidth", { value: Math.round(w), configurable: true });
      Object.defineProperty(el, "clientHeight", { value: Math.round(h), configurable: true });
      vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
        left: 0,
        top: 0,
        width: w,
        height: h,
        right: w,
        bottom: h,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });
    };

    vi.stubGlobal("ResizeObserver", DeferredRO);
    try {
      for (const kind of ["core", "multi-line"] as const) {
        for (const releaseFirst of ["pointercancel", "pointerup"] as const) {
          for (const clickMode of ["pointer", "mouse"] as const) {
            const host = document.createElement("div");
            document.body.appendChild(host);
            const wrapper =
              kind === "core"
                ? mount(J3Chart, {
                    attachTo: host,
                    props: { items: [14, 27], type: "bar", label: `${kind} two-pointer ${releaseFirst} ${clickMode}` },
                  })
                : mount(J3Chart, {
                    attachTo: host,
                    props: {
                      items: [
                        { label: "Jan", bars: [10, 14] },
                        { label: "Feb", bars: [16, 12] },
                      ],
                      type: "multi-line",
                      series: ["Primary", "Baseline"],
                      label: `${kind} two-pointer ${releaseFirst} ${clickMode}`,
                    },
                  });
            try {
              await wrapper.vm.$nextTick();
              const observedEl = (
                kind === "core"
                  ? wrapper.find("figure.j3-chart").element
                  : wrapper.find(".j3-plot").element
              ) as HTMLElement;
              const dragSurface = (
                kind === "core"
                  ? wrapper.find("svg.j3-point").element
                  : wrapper.find('.j3-plot-body[role="slider"]').element
              ) as HTMLElement;
              mockBox(observedEl, 480, 160);
              vi.spyOn(dragSurface, "getBoundingClientRect").mockReturnValue({
                left: 0,
                top: 0,
                width: 480,
                height: 160,
                right: 480,
                bottom: 160,
                x: 0,
                y: 0,
                toJSON: () => ({}),
              });

              const makeClick = (pointerId: number, clientX: number) =>
                clickMode === "pointer"
                  ? new PointerEvent("click", { pointerId, clientX, clientY: 80, bubbles: true })
                  : new MouseEvent("click", { clientX, clientY: 80, bubbles: true });

              // 1. Press pointer 1 (mouse), then a second primary pointer (touch, rejected by single-pointer gate).
              dragSurface.dispatchEvent(
                new PointerEvent("pointerdown", {
                  button: 0,
                  pointerId: 1,
                  pointerType: "mouse",
                  clientX: 100,
                  clientY: 80,
                  bubbles: true,
                }),
              );
              dragSurface.dispatchEvent(
                new PointerEvent("pointerdown", {
                  button: 0,
                  pointerId: 2,
                  pointerType: "touch",
                  clientX: 300,
                  clientY: 80,
                  bubbles: true,
                }),
              );

              // 2. Release pointer 1 AND fire pointer 1's click before resize (must consume ONLY pointer 1's suppression).
              dragSurface.dispatchEvent(
                new PointerEvent(releaseFirst, {
                  button: 0,
                  pointerId: 1,
                  pointerType: "mouse",
                  clientX: 100,
                  clientY: 80,
                  bubbles: true,
                }),
              );
              if (releaseFirst === "pointerup") {
                dragSurface.dispatchEvent(makeClick(1, 100));
              }
              const countAfterFirst = wrapper.emitted("select")?.length ?? 0;
              expect(countAfterFirst, `${kind} (${releaseFirst}, ${clickMode}) after pointer 1`).toBe(
                releaseFirst === "pointerup" ? 1 : 0,
              );

              // 3. Resize before ResizeObserver delivers and before pointer 2 releases.
              mockBox(observedEl, 540, 160);

              // 4. Release pointer 2 AND fire pointer 2's click: MUST NOT emit select.
              dragSurface.dispatchEvent(
                new PointerEvent("pointerup", {
                  button: 0,
                  pointerId: 2,
                  pointerType: "touch",
                  clientX: 300,
                  clientY: 80,
                  bubbles: true,
                }),
              );
              dragSurface.dispatchEvent(makeClick(2, 300));

              const countAfterSecond = wrapper.emitted("select")?.length ?? 0;
              expect(
                countAfterSecond,
                `${kind} (${releaseFirst}, ${clickMode}) pointer 2 click must stay suppressed after pointer 1 click + resize`,
              ).toBe(countAfterFirst);

              // 5. Subsequent normal single-pointer click and non-pointer activation (pointerId: -1) still emit select cleanly.
              dragSurface.dispatchEvent(
                new PointerEvent("pointerdown", {
                  button: 0,
                  pointerId: 3,
                  pointerType: "mouse",
                  clientX: 100,
                  clientY: 80,
                  bubbles: true,
                }),
              );
              dragSurface.dispatchEvent(
                new PointerEvent("pointerup", {
                  button: 0,
                  pointerId: 3,
                  pointerType: "mouse",
                  clientX: 100,
                  clientY: 80,
                  bubbles: true,
                }),
              );
              dragSurface.dispatchEvent(makeClick(3, 100));
              expect(wrapper.emitted("select")?.length ?? 0, `${kind} (${releaseFirst}, ${clickMode}) normal single click`).toBe(
                countAfterFirst + 1,
              );

              dragSurface.dispatchEvent(
                new PointerEvent("click", { pointerId: -1, detail: 0, clientX: 100, clientY: 80, bubbles: true }),
              );
              expect(
                wrapper.emitted("select")?.length ?? 0,
                `${kind} (${releaseFirst}, ${clickMode}) non-pointer click (pointerId -1) still activates`,
              ).toBe(countAfterFirst + 2);
            } finally {
              wrapper.unmount();
              host.remove();
            }
          }
        }
      }
    } finally {
      vi.stubGlobal("ResizeObserver", origRO);
    }
  });

  describe.each(["core bar", "core donut", "plot"] as const)("#478 ID-less click attribution on %s", (kind) => {
    const POINT = { clientX: kind === "core donut" ? 80 : 100, clientY: kind === "core donut" ? 20 : 80 };

    async function mountSurface() {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const wrapper = mount(J3Chart, {
        attachTo: host,
        props:
          kind === "plot"
            ? { items: [{ label: "A", value: 14 }, { label: "B", value: 27 }], type: "waterfall", label: "Legacy clicks" }
            : { items: [14, 27], type: kind === "core bar" ? "bar" : "donut", label: "Legacy clicks" },
      });
      await wrapper.vm.$nextTick();
      const surface = wrapper.find(kind === "plot" ? '.j3-plot-body[role="slider"]' : "svg.j3-point").element as HTMLElement;
      const size = kind === "core donut" ? 160 : 480;
      vi.spyOn(surface, "getBoundingClientRect").mockReturnValue({
        left: 0, top: 0, width: size, height: 160, right: size, bottom: 160, x: 0, y: 0, toJSON: () => ({}),
      });
      const pointer = (type: string, pointerId: number) =>
        surface.dispatchEvent(new PointerEvent(type, { button: 0, pointerId, ...POINT, bubbles: true }));
      return {
        surface,
        pointer,
        legacyClick: () => surface.dispatchEvent(new MouseEvent("click", { ...POINT, bubbles: true })),
        escape: () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })),
        selects: () => wrapper.emitted("select")?.length ?? 0,
        cleanup: () => {
          wrapper.unmount();
          host.remove();
        },
      };
    }

    it.each(["rejected", "cancelled"] as const)("a24.1: two press/release/click cycles of pointer 1 never spend the suppression of a %s pointer 2 that stays held", async (fate) => {
      const t = await mountSurface();
      try {
        if (fate === "cancelled") {
          t.pointer("pointerdown", 2);
          t.escape();
        }
        for (const cycle of [1, 2]) {
          t.pointer("pointerdown", 1);
          // The single-pointer gate refuses a second pointer while pointer 1 is down.
          if (fate === "rejected" && cycle === 1) t.pointer("pointerdown", 2);
          t.pointer("pointerup", 1);
          expect(t.selects(), `pointer 1 release ${cycle}`).toBe(cycle);
          t.legacyClick();
          expect(t.selects(), `pointer 1 click ${cycle}`).toBe(cycle);
        }
        t.pointer("pointerup", 2);
        t.legacyClick();
        expect(t.selects(), `${fate} pointer 2 click`).toBe(2);

        // Nothing is left over: a plain ID-less click with no pointer behind it activates.
        t.legacyClick();
        expect(t.selects(), "click with no pointer behind it").toBe(3);
      } finally {
        t.cleanup();
      }
    });

    it.each(["committed", "cancelled"] as const)("a24.1: a stray release of another pointer never lets the late click of a %s pointer select", async (fate) => {
      const t = await mountSurface();
      try {
        t.pointer("pointerdown", 5);
        if (fate === "cancelled") t.escape();
        t.pointer("pointerup", 5);
        const selected = fate === "committed" ? 1 : 0;
        expect(t.selects(), "pointer 5 release").toBe(selected);
        // Pointer 9 was pressed outside the chart, so the chart never tracked it.
        t.pointer("pointerup", 9);
        t.legacyClick();
        expect(t.selects(), "pointer 5 late click").toBe(selected);
        t.legacyClick();
        expect(t.selects(), "click with no pointer behind it").toBe(selected + 1);
      } finally {
        t.cleanup();
      }
    });

    it("a24.1: a click that no release explains cannot spend the suppression of a cancelled pointer that stays held", async () => {
      const t = await mountSurface();
      try {
        t.pointer("pointerdown", 2);
        t.escape();
        t.legacyClick();
        expect(t.selects(), "click right after the cancel").toBe(0);
        t.legacyClick();
        expect(t.selects(), "one cancel swallows one such click at most").toBe(1);
        t.pointer("pointerup", 2);
        t.legacyClick();
        expect(t.selects(), "cancelled pointer 2 click").toBe(1);
      } finally {
        t.cleanup();
      }
    });

    it("a24.1: clicks of two pointers released before either click stay suppressed", async () => {
      const t = await mountSurface();
      try {
        t.pointer("pointerdown", 1);
        t.pointer("pointerdown", 2);
        t.pointer("pointerup", 1);
        t.pointer("pointerup", 2);
        expect(t.selects()).toBe(1);
        t.legacyClick();
        t.legacyClick();
        expect(t.selects()).toBe(1);
      } finally {
        t.cleanup();
      }
    });

    it("a24.5: cancelled pointers that never click leave a bounded number of suppressed ids", async () => {
      const t = await mountSurface();
      try {
        for (let pid = 100; pid < 300; pid++) {
          t.pointer("pointerdown", pid);
          t.pointer("pointercancel", pid);
        }
        // The most recent cancelled pointer is still suppressed by id.
        t.surface.dispatchEvent(new PointerEvent("click", { pointerId: 299, ...POINT, bubbles: true }));
        expect(t.selects()).toBe(0);
        let swallowed = 0;
        while (t.selects() === 0 && swallowed < 300) {
          t.legacyClick();
          swallowed += 1;
        }
        expect(swallowed).toBeLessThanOrEqual(32);
      } finally {
        t.cleanup();
      }
    });
  });

  it("a20.4: bounds 80-character category labels and finite Number.MAX_VALUE readings inside SVG while preserving full text in readouts and table (SSR + DOM)", async () => {
    const longCat = "Quarterly regional fulfillment throughput summary for warehouse cluster north-east";
    expect(longCat.length).toBeGreaterThanOrEqual(80);
    expect(truncateTextToEmWidth(longCat, 12)).toMatch(/…$/);
    expect(estimateTextEmWidth(truncateTextToEmWidth(longCat, 12))).toBeLessThanOrEqual(12);
    expect(formatScaledTick(Number.MAX_VALUE, 1, undefined, 10)).toBe("1.8e+308");

    // 1. SSR markup for compact histogram with 80-char category and Number.MAX_VALUE emits bounded SVG text only
    const ssrHtml = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3Chart, {
            items: [{ label: longCat, value: Number.MAX_VALUE }],
            type: "histogram",
            compact: true,
            height: 44,
            label: "SSR extreme compact histogram",
          }),
        ),
      ),
    );
    expect(ssrHtml).not.toMatch(/NaN|Infinity/);
    const svgMatch = ssrHtml.match(/<svg[^>]*class="j3-plot-svg"[^>]*>[\s\S]*?<\/svg>/);
    expect(svgMatch).toBeTruthy();
    expect(svgMatch![0]).not.toContain(longCat);
    expect(svgMatch![0]).toContain("…");
    expect(svgMatch![0]).toContain("1.8e+308");
    // Inspection aria-valuetext preserves full category and exact finite Number.MAX_VALUE
    expect(ssrHtml).toContain(longCat);

    // 2. Mounted compact histogram with 80-char category stays strictly inside [0, 170] x [0, 44]
    const compactHist = mount(J3Chart, {
      props: {
        items: [{ label: longCat, value: 420 }],
        type: "histogram",
        compact: true,
        height: 44,
        label: "Compact long category histogram",
      },
    });
    const compactSvg = compactHist.find("svg.j3-plot-svg");
    for (const textEl of compactSvg.findAll("text")) {
      const txt = textEl.text();
      expect(txt.length).toBeLessThan(30);
      const anchor = (textEl.attributes("text-anchor") as "start" | "middle" | "end") || "middle";
      const box = axisLabelBox(Number(textEl.attributes("x")), Number(textEl.attributes("y")), txt, anchor, 11);
      expect(box.x - box.w / 2, `compact text '${txt}' left >= 0`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w / 2, `compact text '${txt}' right <= 170`).toBeLessThanOrEqual(170);
    }
    expect(compactHist.find('.j3-plot-body[role="slider"]').attributes("aria-valuetext")).toContain(longCat);
    compactHist.unmount();

    // 3. Non-compact histogram with 80-char category and Number.MAX_VALUE preserves full unclipped text in readout + accessible table
    const fullHist = mount(J3Chart, {
      props: {
        items: [{ label: longCat, value: Number.MAX_VALUE }],
        type: "histogram",
        label: "Extreme full histogram",
      },
    });
    const fullSvg = fullHist.find("svg.j3-plot-svg");
    for (const textEl of fullSvg.findAll("text")) {
      const txt = textEl.text();
      expect(txt.length, `full SVG text '${txt}' stays bounded`).toBeLessThan(80);
      const anchor = (textEl.attributes("text-anchor") as "start" | "middle" | "end") || "middle";
      const box = axisLabelBox(Number(textEl.attributes("x")), Number(textEl.attributes("y")), txt, anchor, 11);
      // A tick beside the axis has 7 px for each character (A477); the shared estimate is 7.26 px.
      const start = textEl.attributes("data-axis") === "y" ? Number(textEl.attributes("x")) - 7 * txt.length : box.x - box.w / 2;
      expect(start, `full text '${txt}' left >= 0`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w / 2, `full text '${txt}' right <= 480`).toBeLessThanOrEqual(480);
    }
    const readout = fullHist.find('.j3-plot-body[role="slider"]').attributes("aria-valuetext") ?? "";
    expect(readout).toContain(longCat);
    expect(readout).toContain("179,769,313,486,231,570");

    await fullHist.find("button.j3-plot-toggle").trigger("click");
    const cells = fullHist.findAll("table.j3-plot-table tbody tr td").map((td) => td.text());
    expect(cells[0]).toBe(longCat);
    expect(cells[1]).toContain("179,769,313,486,231,570");
    fullHist.unmount();

    // 4. CoreChart bar with axis: true + 80-char category + Number.MAX_VALUE also keeps all SVG text bounded
    const coreExtreme = mount(J3Chart, {
      props: {
        items: [{ label: longCat, value: Number.MAX_VALUE }],
        type: "bar",
        axis: true,
        label: "Core extreme bar",
      },
    });
    for (const textEl of coreExtreme.findAll("svg.j3-point text")) {
      expect(textEl.text().length).toBeLessThan(80);
    }
    await coreExtreme.find("button.j3-plot-toggle").trigger("click");
    const coreCells = coreExtreme.findAll("table.j3-plot-table tbody tr td").map((td) => td.text());
    expect(coreCells[0]).toBe(longCat);
    expect(coreCells[1]).toContain("179,769,313,486,231,570");
    coreExtreme.unmount();
  });

  it("a18.4: routes stacked-bar badges through collision-free in-bounds placement at 22px text size instead of piling onto identical coordinates", async () => {
    const prevFontSize = document.documentElement.style.fontSize;
    document.documentElement.style.fontSize = "32px";
    try {
      const tenSeries = Array.from({ length: 10 }, (_, idx) => `Bucket ${idx + 1}`);
      const items: J3ChartItem[] = [{ label: "Q1", bars: Array.from({ length: 10 }, () => 10) }];
      const w = mount(J3Chart, {
        props: {
          items,
          type: "stacked",
          series: tenSeries,
          compact: true,
          height: 44,
          label: "Compact 10-series stacked at 200%",
        },
      });
      await w.vm.$nextTick();

      const svg = w.find("svg.j3-plot-svg");
      const [, , svgW, svgH] = (svg.attributes("viewBox") ?? "").split(/\s+/).map(Number) as [number, number, number, number];
      expect([svgW, svgH]).toEqual([170, 44]);

      const badges = svg.findAll("text.j3-plot-series-badge");
      expect(badges.length).toBeGreaterThan(1);
      const fontPx = 32 * 0.687500125;
      const bh = badgeBoxHeight(fontPx);
      const boxes = badges.map((el) => {
        const label = el.text();
        const x = Number(el.attributes("x"));
        const y = Number(el.attributes("y"));
        const bw = badgeBoxWidth(label, fontPx);
        expect(x - bw / 2, `stacked badge ${label} left in bounds`).toBeGreaterThanOrEqual(0);
        expect(x + bw / 2, `stacked badge ${label} right in bounds`).toBeLessThanOrEqual(svgW);
        expect(y - bh / 2, `stacked badge ${label} top in bounds`).toBeGreaterThanOrEqual(0);
        expect(y + bh / 2, `stacked badge ${label} bottom in bounds`).toBeLessThanOrEqual(svgH);
        return { label, x, y, w: bw, h: bh };
      });

      for (let a = 0; a < boxes.length; a++) {
        for (let b = a + 1; b < boxes.length; b++) {
          const ba = boxes[a]!;
          const bb = boxes[b]!;
          const overlaps =
            Math.abs(ba.x - bb.x) < (ba.w + bb.w) / 2 &&
            Math.abs(ba.y - bb.y) < (ba.h + bb.h) / 2;
          expect(overlaps, `stacked badges ${ba.label} (${ba.x},${ba.y}) and ${bb.label} (${bb.x},${bb.y}) overlap`).toBe(false);
        }
      }
      w.unmount();
    } finally {
      document.documentElement.style.fontSize = prevFontSize;
    }
  });

  it("a22.2: locks SVG coordinate and axis text direction to ltr so RTL containers never flip text-anchor geometry", () => {
    const special = mount(J3Chart, {
      props: {
        items: [{ label: "P1", value: 1_000_000 }],
        type: "histogram",
        compact: true,
        height: 44,
        label: "RTL special histogram",
      },
    });
    const plotSvg = special.find("svg.j3-plot-svg");
    expect(plotSvg.attributes("direction")).toBe("ltr");
    const plotAxisTexts = plotSvg.findAll("text[data-axis]");
    expect(plotAxisTexts.length).toBeGreaterThanOrEqual(2);
    for (const el of plotAxisTexts) {
      expect(el.attributes("direction")).toBe("ltr");
    }
    special.unmount();

    const core = mount(J3Chart, {
      props: {
        items: [
          { label: "Jan", value: 12 },
          { label: "Feb", value: 24 },
        ],
        type: "bar",
        axis: true,
        label: "RTL core bar",
      },
    });
    const coreSvg = core.find("svg.j3-point");
    expect(coreSvg.attributes("direction")).toBe("ltr");
    const coreAxisTexts = coreSvg.findAll("text").filter((el) => !el.classes("j3-chart-value"));
    expect(coreAxisTexts.length).toBeGreaterThanOrEqual(3);
    for (const el of coreAxisTexts) {
      expect(el.attributes("direction")).toBe("ltr");
    }
    core.unmount();
  });

  it("a22.3: budgets wide CJK/Hangul/full-width glyphs at 1.12em and emoji at 1.38em for truncation and bounds while keeping ASCII parity and full table/readout text", async () => {
    // Pure helper checks: ASCII at 0.66em, ellipsis at 1.0em, CJK/Hangul/full-width at 1.12em, emoji at 1.38em
    expect(estimateTextEmWidth("Mon")).toBeCloseTo(3 * 0.66, 6);
    expect(estimateTextEmWidth("…")).toBeCloseTo(1.0, 6);
    expect(estimateTextEmWidth("华东仓")).toBeCloseTo(3 * 1.12, 6);
    expect(estimateTextEmWidth("가나다")).toBeCloseTo(3 * 1.12, 6);
    expect(estimateTextEmWidth("ＡＢ")).toBeCloseTo(2 * 1.12, 6);
    expect(estimateTextEmWidth("🚀📊")).toBeCloseTo(2 * 1.38, 6);

    // #478 a24.2: BMP emoji-presentation symbols and East Asian Wide ranges below U+1F000
    for (const wide of ["\u{1B000}", "\u2329", "\u2630", "\u{20000}", "\uA960", "\u{17000}", "\u{18B00}", "\u{1AFF0}", "\u{1B2FB}"]) {
      expect(estimateTextEmWidth(wide), `U+${wide.codePointAt(0)!.toString(16)}`).toBeCloseTo(1.12, 6);
    }
    for (const emoji of ["\u26BD", "\u231A", "\u2B50", "\u2B55", "\u2705", "\u{1F004}"]) {
      expect(estimateTextEmWidth(emoji), `U+${emoji.codePointAt(0)!.toString(16)}`).toBeCloseTo(1.38, 6);
    }
    // Text-presentation symbols and supplementary scripts that are not East Asian Wide stay narrow
    for (const narrow of ["\u2713", "\u2605", "\u2192", "\u20AC", "\u2600", "\u00A9", "\u2328", "\u25B2", "\u{10000}", "\u{1D400}"]) {
      expect(estimateTextEmWidth(narrow), `U+${narrow.codePointAt(0)!.toString(16)}`).toBeCloseTo(0.66, 6);
    }
    expect(estimateTextEmWidth(truncateTextToEmWidth("\u26BD".repeat(30), 15))).toBeLessThanOrEqual(15 + 1e-9);
    expect(Array.from(truncateTextToEmWidth("\u26BD".repeat(30), 15))).toHaveLength(11);

    const longCjk = "华东区域季度仓储履约吞吐量汇总分析指标明细报表记录数据统计结果";
    expect(Array.from(longCjk).length).toBeGreaterThanOrEqual(30);

    // Truncated CJK label fits within em budget (170px compact slot ~15em -> <= 13 CJK glyphs + ellipsis, never 21+)
    const truncCjk = truncateTextToEmWidth(longCjk, 15);
    expect(truncCjk).toMatch(/…$/);
    expect(estimateTextEmWidth(truncCjk)).toBeLessThanOrEqual(15 + 1e-9);
    expect(Array.from(truncCjk).length).toBeLessThanOrEqual(14);
    expect(truncateTextToEmWidth("Mon", 5)).toBe("Mon");
    expect(truncateTextToEmWidth(longCjk, 0.5)).toBe("");

    // Compact 170x44 histogram with 31-char CJK category keeps all SVG text strictly inside [0, 170]
    const compactCjk = mount(J3Chart, {
      props: {
        items: [{ label: longCjk, value: 420 }],
        type: "histogram",
        compact: true,
        height: 44,
        label: "Compact CJK histogram",
      },
    });
    const compactSvg = compactCjk.find("svg.j3-plot-svg");
    const xLabel = compactSvg.find('text[data-axis="x"]');
    expect(xLabel.exists()).toBe(true);
    expect(xLabel.text()).toMatch(/…$/);
    expect(Array.from(xLabel.text()).length).toBeLessThanOrEqual(14);
    for (const textEl of compactSvg.findAll("text")) {
      const txt = textEl.text();
      const anchor = (textEl.attributes("text-anchor") as "start" | "middle" | "end") || "middle";
      const box = axisLabelBox(Number(textEl.attributes("x")), Number(textEl.attributes("y")), txt, anchor, 11);
      expect(box.x - box.w / 2, `compact CJK text '${txt}' left >= 0`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w / 2, `compact CJK text '${txt}' right <= 170`).toBeLessThanOrEqual(170);
    }
    expect(compactCjk.find('.j3-plot-body[role="slider"]').attributes("aria-valuetext")).toContain(longCjk);
    compactCjk.unmount();

    // Full histogram with long CJK category preserves full untruncated CJK text in readout and accessible table
    const fullCjk = mount(J3Chart, {
      props: {
        items: [{ label: longCjk, value: 420 }],
        type: "histogram",
        label: "Full CJK histogram",
      },
    });
    expect(fullCjk.find('.j3-plot-body[role="slider"]').attributes("aria-valuetext")).toContain(longCjk);
    await fullCjk.find("button.j3-plot-toggle").trigger("click");
    const tableCells = fullCjk.findAll("table.j3-plot-table tbody tr td").map((td) => td.text());
    expect(tableCells[0]).toBe(longCjk);
    expect(tableCells[1]).toBe("420");
    fullCjk.unmount();

    // CoreChart bar with axis: true also bounds long CJK category labels inside SVG while keeping table intact
    const coreCjk = mount(J3Chart, {
      props: {
        items: [{ label: longCjk, value: 420 }],
        type: "bar",
        axis: true,
        label: "Core CJK bar",
      },
    });
    for (const textEl of coreCjk.findAll("svg.j3-point text")) {
      const txt = textEl.text();
      if (textEl.classes("j3-chart-value")) continue;
      expect(estimateTextEmWidth(txt) * 11).toBeLessThanOrEqual(560);
    }
    await coreCjk.find("button.j3-plot-toggle").trigger("click");
    expect(coreCjk.findAll("table.j3-plot-table tbody tr td")[0]!.text()).toBe(longCjk);
    coreCjk.unmount();
  });

  it("keeps plain J3Chart bar series palette fills and line marker fill unchanged when series[0].color is set (a2.1)", async () => {
    const items: J3ChartItem[] = [
      { label: "Mon", value: 12, series: 0 },
      { label: "Tue", value: 18, series: 1 },
    ];
    const bar = mount(J3Chart, {
      props: {
        items,
        type: "bar",
        label: "Plain bar with series[0].color",
        series: [{ color: "green" }],
      },
    });
    const rects = bar.findAll("svg.j3-point rect[data-bar]");
    expect(rects).toHaveLength(2);
    expect(rects[0]!.attributes("fill")).toBe("var(--color-v5-accent)");
    expect(rects[1]!.attributes("fill")).toBe("var(--color-v5-gold)");
    expect(rects[0]!.attributes("fill")).not.toBe(rects[1]!.attributes("fill"));
    bar.unmount();

    const ssrHtml = await renderToString(
      createSSRApp(() =>
        h(J3Chart, {
          items,
          type: "bar",
          label: "Plain bar SSR",
          series: [{ color: "green" }],
        }),
      ),
    );
    expect(ssrHtml).toContain('data-bar="0-0"');
    expect(ssrHtml).toContain('data-bar="1-0"');
    expect(ssrHtml).toContain('fill="var(--color-v5-accent)"');
    expect(ssrHtml).toContain('fill="var(--color-v5-gold)"');
    expect(ssrHtml).not.toContain('fill="var(--color-v5-green)"');

    // Ordinary non-sparkline J3Chart line resting circle markers stay var(--color-v5-bright)
    const line = mount(J3Chart, {
      props: {
        items: [
          { label: "A", value: 10, color: "gold" },
          { label: "B", value: 20 },
        ],
        type: "line",
        label: "Plain line",
        series: [{ color: "green" }],
      },
    });
    const circles = line.findAll("svg.j3-point circle");
    expect(circles).toHaveLength(2);
    expect(circles[0]!.attributes("fill")).toBe("var(--color-v5-bright)");
    expect(circles[1]!.attributes("fill")).toBe("var(--color-v5-bright)");
    line.unmount();
  });

  it("A410: ends the last axis label of a line chart under its last point", () => {
    // A last name longer than about 46 characters is left out here (the labels thin out), so 40 is a long one that is drawn.
    for (const last of ["Sun", "Warehouse cluster north-east, late shift"]) {
      const chart = mount(J3Chart, {
        props: {
          items: [{ label: "Fri", value: 8 }, { label: "Sat", value: 13 }, { label: last, value: 12 }],
          type: "line",
          axis: true,
          label: "Weekly orders",
        },
      });
      const svg = chart.find("svg.j3-point");
      const width = Number(svg.attributes("viewBox")!.split(/\s+/)[2]);
      const points = svg.findAll("circle").map((el) => Number(el.attributes("cx")));
      // The labels under the axis; the ticks beside it end left of the first point.
      const end = svg.findAll('text[text-anchor="end"]').filter((el) => Number(el.attributes("x")) > points[0]!);
      expect(points).toHaveLength(3);
      expect(end.map((el) => el.text())).toEqual([last]);
      expect(Number(end[0]!.attributes("x"))).toBeCloseTo(width, 6);
      expect(Number(end[0]!.attributes("x"))).toBeCloseTo(points.at(-1)!, 6);
      expect(width - estimateTextEmWidth(last) * 11).toBeGreaterThanOrEqual(points[0]!);
      chart.unmount();
    }
  });

  it("#1166 / D-104: every chart type defaults to series-1 red (--color-v5-accent), never rose alone", () => {
    const red = "var(--color-v5-accent)";
    const singleItems: J3ChartItem[] = [
      { label: "A", value: 12 },
      { label: "B", value: 24 },
      { label: "C", value: 18 },
    ];
    const multiItems: J3ChartItem[] = [
      { label: "Jan", bars: [20, 14, 10] },
      { label: "Feb", bars: [26, 18, 12] },
    ];

    // Line, area, forecast, and sparkline default to series-1 red
    for (const type of ["line", "area", "forecast", "sparkline"] as const) {
      const w = mount(J3Chart, { props: { items: singleItems, type, label: `Default ${type}` } });
      const lines = w.findAll("svg.j3-point line");
      expect(lines.length, type).toBeGreaterThan(0);
      for (const l of lines) expect(l.attributes("stroke"), type).toBe(red);
      w.unmount();
    }

    // Isolated 1-point line, area, forecast, and sparkline charts (no line segments) default to series-1 red, never rose alone
    for (const type of ["line", "area", "forecast", "sparkline"] as const) {
      const solo = mount(J3Chart, { props: { items: [{ label: "Only", value: 14 }], type, label: `Solo ${type}` } });
      expect(solo.find("svg.j3-point circle").attributes("fill"), `solo ${type}`).toBe(red);
      solo.unmount();
    }
    const soloSpark = mount(J3Sparkline, { props: { items: [14], label: "Solo sparkline" } });
    expect(soloSpark.find("svg.j3-point circle").attributes("fill")).toBe(red);
    soloSpark.unmount();

    // Bar sparkline defaults to series-1 red
    const barSpark = mount(J3Sparkline, { props: { items: [4, 8, 6], type: "bar", label: "Bar sparkline" } });
    for (const rect of barSpark.findAll("svg.j3-point rect[data-bar]")) {
      expect(rect.attributes("fill")).toBe(red);
    }
    barSpark.unmount();

    // Scatter defaults to series-1 red circles, never rose alone
    const scatter = mount(J3Chart, { props: { items: singleItems, type: "scatter", label: "Default scatter" } });
    const scatterCircles = scatter.findAll("svg.j3-point circle");
    expect(scatterCircles).toHaveLength(3);
    for (const c of scatterCircles) expect(c.attributes("fill")).toBe(red);
    scatter.unmount();

    // Bar and histogram default to series-1 red bars
    const bar = mount(J3Chart, { props: { items: singleItems, type: "bar", label: "Default bar" } });
    for (const rect of bar.findAll("svg.j3-point rect[data-bar]")) {
      expect(rect.attributes("fill")).toBe(red);
    }
    bar.unmount();

    const hist = mount(J3Chart, { props: { items: singleItems, type: "histogram", label: "Default histogram" } });
    const histBars = hist.findAll("svg.j3-plot-svg rect.j3-plot-bar");
    expect(histBars).toHaveLength(3);
    for (const rect of histBars) expect(rect.attributes("fill")).toBe(red);
    hist.unmount();

    // Horizontal bar stylesheet defaults to series-1 red, never rose
    const chartCss = readFileSync(path.resolve(__dirname, "../src/styles/components/j3chart.css"), "utf8");
    const hbarFillRule = chartCss.match(/\.j3-hbar-track\s*>\s*i\s*\{[^}]*\}/)?.[0] ?? "";
    expect(hbarFillRule).toContain(`background-color: ${red}`);
    expect(hbarFillRule).not.toContain("var(--color-v5-rose)");

    // Gauge arc defaults to series-1 red
    const gauge = mount(J3Chart, { props: { items: [{ value: 41.2 }], max: 60, type: "gauge", label: "Default gauge" } });
    const paths = gauge.findAll("svg path");
    expect(paths).toHaveLength(2);
    expect(paths[1]!.attributes("stroke")).toBe(red);
    gauge.unmount();

    // Donut and treemap start with series-1 red, followed by distinct series colours
    const donut = mount(J3Chart, { props: { items: singleItems, type: "donut", label: "Default donut" } });
    const slices = donut.findAll("svg.j3-point circle");
    expect(slices[0]!.attributes("stroke")).toBe(red);
    expect(new Set(slices.map((s) => s.attributes("stroke"))).size).toBe(3);
    donut.unmount();

    const treemap = mount(J3Chart, { props: { items: singleItems, type: "treemap", label: "Default treemap" } });
    const tiles = treemap.findAll(".j3-treemap button");
    expect(tiles[0]!.attributes("style")).toContain(`--_j3-series: ${red}`);
    expect(tiles[1]!.attributes("style")).not.toContain(`--_j3-series: ${red}`);
    treemap.unmount();

    // Multi-series types (grouped, grouped-bar, stacked, multi-line, combo) put series-1 red first with distinct series colours
    for (const type of ["grouped", "grouped-bar", "stacked", "multi-line", "combo"] as const) {
      const w = mount(J3Chart, {
        props: { items: multiItems, type, series: ["First", "Second", "Third"], label: `Default ${type}` },
      });
      const dots = w.findAll(".j3-plot-key .j3-plot-key-dot");
      expect(dots.length, type).toBeGreaterThanOrEqual(2);
      expect(dots[0]!.attributes("style"), type).toContain(red);
      expect(dots[1]!.attributes("style"), type).not.toContain(red);
      if (type === "multi-line") {
        expect(w.find('svg.j3-plot-svg polyline[data-series="0"]').attributes("stroke")).toBe(red);
      } else if (type === "stacked" || type === "combo") {
        expect(w.find('svg.j3-plot-svg rect.j3-plot-bar[data-series="0"]').attributes("fill")).toBe(red);
      } else {
        expect(w.find('svg.j3-point rect.j3-chart-bar[data-series="0"]').attributes("fill")).toBe(red);
      }
      w.unmount();
    }

    // Explicit rose remains available as a secondary comparison series beside red
    const comparison = mount(J3Chart, {
      props: {
        items: [{ label: "Jan", bars: [20, 18] }, { label: "Feb", bars: [24, 21] }],
        type: "multi-line",
        series: [{ label: "Current" }, { label: "Prior", color: "rose" }],
        label: "Red with rose comparison",
      },
    });
    expect(comparison.find('svg.j3-plot-svg polyline[data-series="0"]').attributes("stroke")).toBe(red);
    expect(comparison.find('svg.j3-plot-svg polyline[data-series="1"]').attributes("stroke")).toBe("var(--color-v5-rose)");
    comparison.unmount();

    // Named-meaning financial charts (waterfall, candlestick) keep semantic money-in / money-out colours
    const wf = mount(J3Chart, {
      props: {
        items: [{ label: "In", value: 20 }, { label: "Out", value: -8 }, { label: "Net", value: 12, total: true }],
        type: "waterfall",
        label: "Semantic waterfall",
      },
    });
    const wfBars = wf.findAll("svg.j3-plot-svg rect.j3-plot-bar");
    expect(wfBars[0]!.attributes("fill")).toBe("var(--color-v5-money-in)");
    expect(wfBars[1]!.attributes("fill")).toBe("var(--color-v5-money-out)");
    wf.unmount();

    const candle = mount(J3Chart, {
      props: {
        items: [
          { label: "D1", open: 10, high: 15, low: 9, close: 14 },
          { label: "D2", open: 14, high: 16, low: 11, close: 12 },
        ],
        type: "candlestick",
        label: "Semantic candlestick",
      },
    });
    const candleBars = candle.findAll("svg.j3-plot-svg rect.j3-plot-bar");
    expect(candleBars[0]!.attributes("fill")).toBe("var(--color-v5-money-in)");
    expect(candleBars[1]!.attributes("fill")).toBe("var(--color-v5-money-out)");
    candle.unmount();
  });
});
