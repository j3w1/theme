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
});
