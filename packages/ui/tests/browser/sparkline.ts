import { createApp, h, ref } from "vue";
import UI, { J3Cluster, J3Provider, J3Sparkline, type J3ChartItem } from "../../src/index";

const selected = ref<Array<{ source: string; index: number; seriesIndex: number; label: string }>>([]);
const retries = ref<string[]>([]);
const state = window as unknown as {
  sparklineEvents: { selected: typeof selected.value; retries: string[] };
};
state.sparklineEvents = { selected: selected.value, retries: retries.value };

const record = (source: string) => (item: J3ChartItem, index: number, seriesIndex: number) => {
  const label =
    typeof item === "object" && item !== null && !Array.isArray(item) && "label" in item && item.label
      ? item.label
      : String(index + 1);
  selected.value.push({ source, index, seriesIndex, label });
};

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "sparklines-fixture";

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { id: "sparklines-canvas", style: "padding: 24px; display: grid; gap: 16px; max-width: 760px" }, [
      h(J3Cluster, { id: "sparkline-variants" }, () => [
        h(J3Sparkline, {
          id: "spark-bar",
          label: "Orders",
          type: "bar",
          items: [4, 8, 6, 10, 13, 5, 7, 12, 8, 13, 9, 13, 14, 15],
          onSelect: record("bar"),
        }),
        h(J3Sparkline, {
          id: "spark-line",
          label: "Latency",
          items: [7, 11, 10, 6, 9, 8, 10, 9, 8, 9, 7, 3, 6, 9],
          onSelect: record("line"),
        }),
        h(J3Sparkline, {
          id: "spark-down",
          label: "Errors",
          items: [15, 12, 8, 5, 2],
          onSelect: record("down"),
        }),
        h(J3Sparkline, {
          id: "spark-flat",
          label: "Steady",
          items: [8, 8, 8, 8, 8],
          onSelect: record("flat"),
        }),
        h(J3Sparkline, {
          id: "spark-single",
          label: "Single point",
          items: [42],
          onSelect: record("single"),
        }),
        h(J3Sparkline, {
          id: "spark-negative",
          label: "Drawdown",
          items: [-1, -9, -3, -6, -2],
          color: "gold",
          onSelect: record("negative"),
        }),
      ]),
      h(J3Sparkline, {
        id: "spark-loading",
        label: "Loading metric",
        loading: true,
      }),
      h(J3Sparkline, {
        id: "spark-empty",
        label: "Empty metric",
        items: [],
      }),
      h(J3Sparkline, {
        id: "spark-error",
        label: "Error metric",
        error: "Trend service offline.",
        onRetry: () => retries.value.push("spark-error"),
      }),
      h(J3Provider, { motion: "reduce" }, () => [
        h(J3Sparkline, {
          id: "spark-reduced-motion",
          label: "Reduced motion trend",
          items: [4, 9, 6, 12],
        }),
        h(J3Sparkline, {
          id: "spark-reduced-motion-loading",
          label: "Reduced motion loading",
          loading: true,
        }),
      ]),
      h("div", { id: "spark-narrow-host", style: "width: 120px" }, [
        h(J3Sparkline, {
          id: "spark-narrow",
          label: "Narrow trend",
          items: [3, 6, 5, 9, 7],
        }),
      ]),
      h(J3Sparkline, {
        id: "spark-long-label",
        label: "Long readout",
        items: [
          { label: "SuperLongUnbrokenMetricIdentifierNameThatExceedsTheSparklineFigureWidth", value: 42 },
          { label: "Short", value: 18 },
        ],
        onSelect: record("long"),
      }),
    ]),
  ),
).use(UI).mount(target);
