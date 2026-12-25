import { createApp, h, ref } from "vue";
import UI, { J3Chart, J3Cluster, J3Provider, type J3ChartItem } from "../../src/index";

const selected = ref<Array<{ source: string; index: number; seriesIndex: number; label: string }>>([]);
const retries = ref<string[]>([]);
const state = window as unknown as {
  chartEvents: { selected: typeof selected.value; retries: string[] };
};
state.chartEvents = { selected: selected.value, retries: retries.value };

const DAILY_ORDERS: J3ChartItem[] = [14, 27, null, 33, 22, 36, 40].map((value, i) => ({
  value,
  label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i],
  series: i === 6 ? 1 : 0,
}));

const WEEKLY_GROUPED: J3ChartItem[] = [
  { label: "Mon", track: 72, bars: [{ value: 11, forecast: 16 }, { value: 8 }] },
  { label: "Tue", track: 81, bars: [{ value: 14, forecast: 19 }, { value: 11 }] },
  { label: "Wed", track: 62, bars: [{ value: 17, forecast: 22 }, { value: 13 }] },
  { label: "Thu", track: 56, bars: [{ value: 12, forecast: 17 }, { value: 9 }] },
  { label: "Fri", track: 92, bars: [{ value: 21, forecast: 25 }, { value: 17 }] },
];

const CAPACITY: J3ChartItem[] = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];

const BRIDGE: J3ChartItem[] = [
  { label: "Opening", value: 42000 },
  { label: "Receipts", value: 18400 },
  { label: "Freight", value: -7100 },
  { label: "Fees", value: -1250 },
  { label: "Closing", value: 52050, total: true },
];

const record = (source: string) => (item: J3ChartItem, index: number, seriesIndex: number) => {
  const label = typeof item === "object" && item !== null && !Array.isArray(item) && "label" in item && item.label
    ? item.label
    : String(index + 1);
  selected.value.push({ source, index, seriesIndex, label });
};

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "charts";
createApp(() =>
  h(J3Provider, null, () =>
    h("div", { id: "charts-canvas", style: "padding: 24px; display: grid; gap: 16px; max-width: 760px" }, [
      h(J3Chart, {
        id: "chart-populated",
        label: "Daily orders",
        type: "bar",
        height: 130,
        items: DAILY_ORDERS,
        onSelect: record("populated"),
      }),
      h(J3Chart, {
        id: "chart-loading",
        label: "Daily orders",
        loading: true,
      }),
      h(J3Chart, {
        id: "chart-empty",
        label: "Daily orders",
        type: "bar",
        items: [],
      }),
      h(J3Chart, {
        id: "chart-error",
        label: "Daily orders",
        error: "Metrics feed unavailable.",
        onRetry: () => retries.value.push("chart-error"),
      }),
      h(J3Chart, {
        id: "chart-grouped",
        label: "Daily throughput",
        type: "grouped",
        series: ["Built", "Reviewed"],
        items: WEEKLY_GROUPED,
        showValues: true,
        track: true,
        axis: true,
        height: 180,
        onSelect: record("grouped"),
      }),
      h(J3Chart, {
        id: "chart-line",
        label: "Weekly orders",
        type: "line",
        items: [8, 13, 12, 24, 15, 17, 22],
        axis: true,
        onSelect: record("line"),
      }),
      h(J3Chart, {
        id: "chart-donut",
        label: "Storage split",
        type: "donut",
        items: CAPACITY,
        unit: "%",
        onSelect: record("donut"),
      }),
      h(J3Chart, {
        id: "chart-treemap",
        label: "Storage",
        type: "treemap",
        items: CAPACITY,
        onSelect: record("treemap"),
      }),
      h(J3Chart, {
        id: "tm-zero-row",
        label: "Zero row treemap",
        type: "treemap",
        height: 160,
        items: [0, 0, 20, 10],
      }),
      h(J3Chart, {
        id: "tm-pos-row",
        label: "Positive proportional treemap",
        type: "treemap",
        height: 160,
        items: [1, 0, 20, 10],
      }),
      h(J3Chart, {
        id: "tm-pos-second-row",
        label: "Positive second row treemap",
        type: "treemap",
        height: 160,
        items: [20, 10, 1, 0],
      }),
      h(J3Chart, {
        id: "tm-ultra-skewed",
        label: "Ultra-skewed treemap",
        type: "treemap",
        height: 160,
        items: [1_000_000, 1_000_000, 1, 0],
      }),
      h(J3Chart, {
        id: "tm-compact-16",
        label: "Compact 16-tile treemap",
        type: "treemap",
        compact: true,
        height: 160,
        items: Array.from({ length: 16 }, (_, idx) => ({
          label: `T${idx + 1}`,
          value: idx === 7 || idx === 15 ? 1 : (idx % 4) + 5,
        })),
      }),
      h("div", { id: "chart-multiline-compact-120-wrap", style: "width: 120px" }, [
        h(J3Chart, {
          id: "chart-multiline-compact-120",
          label: "Compact 120px 10-series multi-line",
          type: "multi-line",
          compact: true,
          height: 44,
          series: Array.from({ length: 10 }, (_, idx) => `S${idx + 1}`),
          items: [
            { label: "P1", bars: [10, null, null, null, 18, null, null, null, null, 24] },
            { label: "P2", bars: [14, null, null, null, 22, null, null, null, null, 30] },
          ],
        }),
      ]),
      h(J3Chart, {
        id: "chart-histogram-compact-1m",
        label: "Compact 1M histogram",
        type: "histogram",
        compact: true,
        height: 44,
        items: [{ label: "P1", value: 1_000_000 }],
      }),
      h(J3Chart, {
        id: "chart-histogram-long-cat-compact",
        label: "Compact long category histogram",
        type: "histogram",
        compact: true,
        height: 44,
        items: [
          {
            label: "Quarterly regional fulfillment throughput summary for warehouse cluster north-east",
            value: 420,
          },
        ],
      }),
      h(J3Chart, {
        id: "chart-histogram-extreme",
        label: "Extreme finite histogram",
        type: "histogram",
        items: [
          {
            label: "Quarterly regional fulfillment throughput summary for warehouse cluster north-east",
            value: Number.MAX_VALUE,
          },
        ],
      }),
      h(J3Chart, {
        id: "chart-multiline-10-identical",
        label: "Compact 10 identical readings multi-line",
        type: "multi-line",
        compact: true,
        height: 44,
        series: Array.from({ length: 10 }, (_, idx) => `Series ${idx + 1}`),
        items: [{ label: "P1", bars: Array.from({ length: 10 }, () => 10) }],
      }),
      h("div", { id: "charts-rtl", dir: "rtl", style: "display: grid; gap: 16px;" }, [
        h(J3Chart, {
          id: "chart-rtl-histogram-compact-1m",
          label: "RTL compact 1M histogram",
          type: "histogram",
          compact: true,
          height: 44,
          items: [{ label: "P1", value: 1_000_000 }],
        }),
        h(J3Chart, {
          id: "chart-rtl-multiline-10-identical",
          label: "RTL compact 10 identical readings multi-line",
          type: "multi-line",
          compact: true,
          height: 44,
          series: Array.from({ length: 10 }, (_, idx) => `Series ${idx + 1}`),
          items: [{ label: "P1", bars: Array.from({ length: 10 }, () => 10) }],
        }),
      ]),
      h(J3Chart, {
        id: "chart-histogram-cjk-compact",
        label: "Compact CJK long category histogram",
        type: "histogram",
        compact: true,
        height: 44,
        items: [
          {
            label: "华东区域季度仓储履约吞吐量汇总分析指标明细报表记录数据统计结果",
            value: 420,
          },
        ],
      }),
      ...(
        [
          ["ball", "\u26BD"],
          ["watch", "\u231A"],
          ["rocket", "\u{1F680}"],
          ["kana", "\u{1B000}"],
        ] as const
      ).map(([name, symbol]) =>
        h("div", { style: { width: "170px" } }, [
          h(J3Chart, {
            id: `chart-histogram-wide-${name}`,
            label: `Compact wide ${name} category histogram`,
            type: "histogram",
            compact: true,
            height: 44,
            items: [{ label: symbol.repeat(31), value: 420 }],
          }),
        ]),
      ),
      h(J3Chart, {
        id: "chart-histogram-cjk-full",
        label: "Full CJK long category histogram",
        type: "histogram",
        items: [
          {
            label: "华东区域季度仓储履约吞吐量汇总分析指标明细报表记录数据统计结果",
            value: 420,
          },
        ],
      }),
      h(J3Chart, {
        id: "chart-hbar",
        label: "Aging",
        type: "hbar",
        items: [
          { label: "Current", value: 31480 },
          { label: "1-30 d", value: 15840 },
          { label: "31-60 d", value: 6270, color: "gold" },
          { label: "60+ d", value: 2410, money: "out" },
        ],
        onSelect: record("hbar"),
      }),
      h(J3Chart, {
        id: "chart-gauge",
        label: "Quota",
        type: "gauge",
        items: [{ value: 72, detail: "72 / 100" }],
        max: 100,
      }),
      h(J3Chart, {
        id: "chart-gauge-full",
        label: "Longest reading in the ring",
        type: "gauge",
        items: [{ value: 72, detail: "MMMMMMMMMMMMMMMMMMMM" }],
        max: 100,
      }),
      h(J3Chart, {
        id: "chart-gauge-zh",
        label: "Chinese reading",
        type: "gauge",
        items: [{ value: 72, detail: "已用四成一共六十千字" }],
        max: 100,
      }),
      h(J3Chart, {
        id: "chart-gauge-long",
        label: "Long reading",
        type: "gauge",
        items: [{ value: 72, detail: "Seventy-two of one hundred render minutes used this week" }],
        max: 100,
      }),
      h(J3Chart, {
        id: "chart-waterfall",
        label: "Cash bridge",
        type: "waterfall",
        items: BRIDGE,
        onSelect: record("waterfall"),
      }),
      h(J3Chart, {
        id: "chart-stacked",
        label: "Mixed stack",
        type: "stacked",
        series: ["Inflow", "Outflow"],
        items: [
          { label: "Q1", bars: [18, -6] },
          { label: "Q2", bars: [24, -10] },
          { label: "Q3", bars: [15, -4] },
        ],
        onSelect: record("stacked"),
      }),
      h(J3Chart, {
        id: "chart-multiline",
        label: "Multi-series trend",
        type: "multi-line",
        series: ["Primary", "Baseline", "Target"],
        items: [
          { label: "Jan", bars: [10, 14, 18] },
          { label: "Feb", bars: [16, 12, 20] },
          { label: "Mar", bars: [22, 15, 24] },
        ],
        onSelect: record("multiline"),
      }),
      h(J3Chart, {
        id: "chart-donut-compact",
        label: "Compact split",
        type: "donut",
        compact: true,
        items: CAPACITY.slice(0, 2),
        unit: "%",
        onSelect: record("donut-compact"),
      }),
      h(J3Chart, {
        id: "chart-donut-long",
        label: "Long legend",
        type: "donut",
        items: [
          { label: "Orders from returning customers in the northern region", value: 48 },
          { label: "New", value: 1234567 },
          { label: "None", value: 0 },
        ],
        unit: " orders",
      }),
      h(J3Provider, { motion: "reduce" }, () => [
        h(J3Chart, {
          id: "chart-reduced-motion",
          label: "Reduced motion",
          type: "bar",
          height: 100,
          items: [12, 18, 9, 24],
        }),
        h(J3Chart, {
          id: "chart-reduced-motion-loading",
          label: "Reduced motion loading",
          loading: true,
        }),
      ]),
      h(J3Cluster, { id: "sparklines" }, () => [
        h(J3Chart, {
          id: "spark-up",
          label: "Orders up",
          type: "sparkline",
          compact: true,
          items: [4, 7, 9, 12, 15],
          onSelect: record("spark-up"),
        }),
        h(J3Chart, {
          id: "spark-down",
          label: "Errors down",
          type: "sparkline",
          compact: true,
          items: [15, 12, 8, 5, 2],
          onSelect: record("spark-down"),
        }),
        h(J3Chart, {
          id: "spark-flat",
          label: "Steady",
          type: "sparkline",
          compact: true,
          items: [8, 8, 8, 8, 8],
          onSelect: record("spark-flat"),
        }),
        h(J3Chart, {
          id: "spark-bar",
          label: "Orders bar",
          type: "bar",
          compact: true,
          items: [4, 8, 6, 10, 13, 5, 7, 12, 8, 13, 9, 13, 14, 15],
          onSelect: record("spark-bar"),
        }),
        h(J3Chart, {
          id: "spark-empty",
          label: "Empty spark",
          type: "sparkline",
          compact: true,
          items: [],
        }),
      ]),
    ]),
  ),
).use(UI).mount(target);
