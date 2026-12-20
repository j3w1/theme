<script setup lang="ts">
import { cloneVNode, computed, getCurrentInstance, h, onUnmounted, ref, useAttrs, useId, useSlots, watch, type Component, type VNode } from "vue";
import { useSelectable } from "../config";
import J3Button from "./J3Button.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Skeleton from "./J3Skeleton.vue";
import { moneyFill, numberText } from "../primitives/money";
import {
  EXTRA_CHART_TYPES,
  bounded,
  drawSpecialSeries,
  isItemObject,
  isValueObject,
  itemLabel,
  itemMissing,
  itemNumber,
  navigation,
  numeric,
  paintSeries,
  plotName,
  press,
  renderExtraChart,
  seriesMoneyFill,
  seriesName,
  seriesValues,
  svgRect,
  svgText,
  useDrag,
  withUnit,
} from "../primitives/charts";
import {
  PLOT_SERIES_PALETTE,
  chartDefaults,
  type J3ChartEvents,
  type J3ChartItem,
  type J3ChartProps,
  type J3ChartSlots,
  type J3ChartType,
  type J3ChartValueEntry,
} from "../metadata/charts";

export type {
  J3ChartDetailSlotProps,
  J3ChartEvents,
  J3ChartItem,
  J3ChartItemObject,
  J3ChartProps,
  J3ChartSeries,
  J3ChartSlots,
  J3ChartType,
  J3ChartValueEntry,
  J3ChartValueObject,
  J3ChartValuesMode,
} from "../metadata/charts";

const SPECIAL_TYPES: readonly J3ChartType[] = ["multi-line", "combo", "waterfall", "stacked", "histogram", "candlestick"];
const LINE_TYPES: readonly J3ChartType[] = ["line", "area", "forecast", "sparkline", "scatter"];
const MULTI_TYPES: readonly J3ChartType[] = ["grouped", "grouped-bar", "stacked", "multi-line", "combo"];

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3ChartProps>(), chartDefaults);
const emit = defineEmits<J3ChartEvents>();
defineSlots<J3ChartSlots>();
const attrs = useAttrs();
const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);
const instance = getCurrentInstance();

// CoreChart state (v1.38 chart.js)
const coreDrag = useDrag();
const coreDragging = ref(false);
const coreInspecting = ref(false);
const cursor = ref(-1);
const patternId = useId();
const coreRoot = ref<HTMLElement | null>(null);
const coreWidth = ref(560);
let coreObserver: ResizeObserver | undefined;

watch(
  coreRoot,
  (el) => {
    coreObserver?.disconnect();
    coreObserver = undefined;
    if (!el || typeof ResizeObserver === "undefined") return;
    coreObserver = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width) coreWidth.value = Math.round(entry.contentRect.width);
    });
    coreObserver.observe(el);
  },
  { flush: "post" },
);

watch(
  () => props.items?.length ?? 0,
  () => {
    cursor.value = -1;
    plotActive.value = -1;
  },
);

// usePlot state (v1.38 plot.js)
const tableView = ref(false);
const plotActive = ref(-1);
const plotWidth = ref(480);
const plotHost = ref<HTMLElement | null>(null);
let plotObserver: ResizeObserver | undefined;
const plotDrag = useDrag();
let plotTracking = false;

watch(
  plotHost,
  (el) => {
    plotObserver?.disconnect();
    plotObserver = undefined;
    if (!el || typeof ResizeObserver === "undefined") return;
    plotObserver = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width) plotWidth.value = Math.max(160, Math.floor(entry.contentRect.width));
    });
    plotObserver.observe(el);
  },
  { flush: "post" },
);

onUnmounted(() => {
  coreObserver?.disconnect();
  plotObserver?.disconnect();
});

const selectableAttr = computed(() => String(selectable.value));

function pick(item: J3ChartItem, index: number, seriesIndex: number): void {
  emit("select", item, index, seriesIndex);
}

function renderCoreChart(): VNode {
  const data = props.items ?? [];
  const seriesList = props.series ?? [];
  const n = data.length;
  const unit = props.unit || "";
  if (!n) {
    return h(J3EmptyState, { title: "No chart data", selectable: selectable.value });
  }
  if (EXTRA_CHART_TYPES.includes(props.type)) {
    const extra = renderExtraChart(
      { items: data, type: props.type, label: props.label, max: props.max, unit },
      pick,
      selectableAttr.value,
    );
    if (extra) return extra;
  }

  const compact = props.compact || props.type === "sparkline";
  const donut = props.type === "donut";
  const line = LINE_TYPES.includes(props.type);
  const group = props.grouped || props.type === "grouped" || props.type === "grouped-bar";
  const bars: (readonly J3ChartValueEntry[])[] = group
    ? data.map((v) => {
        if (Array.isArray(v)) return v;
        if (isItemObject(v)) return v.bars ?? v.values ?? [v];
        return [v];
      })
    : data.map((v) => [v as J3ChartValueEntry]);
  const count = Math.max(1, ...bars.map((r) => r.length));
  const cells = bars.flatMap((row, i) => row.map((v, j) => ({ v, i, j })));
  if (!cells.length) {
    return h(J3EmptyState, { title: "No series values", selectable: selectable.value });
  }

  const maximum =
    props.max ||
    Math.max(
      1,
      ...cells.flatMap(({ v }) => [itemNumber(v), isValueObject(v) ? Number(v.forecast) || 0 : 0]),
    );
  const total = cells.reduce((a, b) => a + Math.max(0, itemNumber(b.v)), 0) || 1;
  const activeIndex = bounded(cursor.value, cells.length - 1, 0);
  const cell = cells[activeIndex]!;
  const selected = cursor.value >= 0;
  const name = (i: number): string => {
    const item = data[i];
    return (isItemObject(item) && item.label) ? item.label : String(i + 1);
  };
  const description = ({ i, j, v }: { i: number; j: number; v: J3ChartValueEntry }): string => {
    const vLabel = isValueObject(v) ? v.label : undefined;
    const sLabel = group ? vLabel || seriesName(seriesList[j], j) : null;
    return [name(i), sLabel, itemMissing(v) ? "No data" : withUnit(itemNumber(v), unit)]
      .filter(Boolean)
      .join(" · ");
  };
  const activate = (k: number) => {
    const chosen = cells[k];
    if (chosen) {
      cursor.value = k;
      pick(data[chosen.i]!, chosen.i, chosen.j);
    }
  };

  const detailContent = slots.detail?.({
    item: selected ? data[cell.i] : undefined,
    index: selected ? cell.i : -1,
    seriesIndex: cell.j,
  });
  const caption = h("figcaption", [
    h("output", { "aria-live": "polite", role: "tooltip" }, detailContent ?? (selected ? description(cell) : "")),
  ]);

  if (props.type === "treemap") {
    const mid = Math.ceil(n / 2);
    const rows = [data.slice(0, mid), data.slice(mid)].filter((r) => r.length);
    return h(
      "div",
      {
        class: "j3-treemap",
        "data-j3-selectable": selectableAttr.value,
        style: props.height ? { height: `${props.height}px` } : undefined,
      },
      rows.map((row) =>
        h(
          "div",
          { style: { flexGrow: row.reduce<number>((acc, v) => acc + itemNumber(v), 0) } },
          row.map((v) => {
            const idx = data.indexOf(v);
            return h(
              "button",
              {
                type: "button",
                style: { flexGrow: itemNumber(v), "--_j3-series": paintSeries(v, idx) },
                onClick: () => pick(v, idx, 0),
              },
              description({ i: idx, v: v as J3ChartValueEntry, j: 0 }),
            );
          }),
        ),
      ),
    );
  }

  const w = donut ? 160 : Math.max(44, coreWidth.value);
  const ht = donut ? 160 : Math.max(44, props.height || (compact ? 44 : 160));
  const axis = props.axis && !compact && !donut;
  const all = props.values === "all" || (props.values == null && cells.length <= 24 && props.showValues !== false);
  const labels = !line && !donut && props.values !== "none" && (props.values === "all" || (!compact && (props.showValues || all)));
  const x0 = axis
    ? Math.min(100, 12 + Math.max(numberText(maximum).length, numberText(Math.round(maximum * 5) / 10).length) * 7)
    : 0;
  const pitch = ((w - x0) * 0.84) / (n * count);
  const digits = Math.max(...cells.map(({ v }) => numberText(itemNumber(v)).length));
  const size = pitch < digits * 6.65 + 2 ? 10 : 11;
  const lanes = Math.min(5, Math.max(1, Math.ceil((digits * size * 0.61 + 1) / Math.max(1, pitch))));
  const top = labels ? Math.min(ht * 0.6, 18 + (lanes - 1) * 16) : axis ? 18 : 6;
  const printed: { x: number; y: number; half: number; value: string; index: number }[] = [];
  const bottom = ht - (axis ? 20 : 4) - (props.track ? 8 : 0);
  const step = (w - x0) / n;
  const stride = axis
    ? Math.max(1, Math.ceil((Math.max(...data.map((_, i) => String(name(i)).length)) * 7 + 12) / Math.max(1, step)))
    : 1;
  const y = (v: unknown) => bottom - (bottom - top) * bounded(itemNumber(v) / maximum, 1, 0);
  const x = (i: number) => (line && n > 1 ? x0 + ((w - x0) * i) / (n - 1) : x0 + step * (i + 0.5));
  const tracks = Array.from({ length: n }, (_, i) => `${x(i)},${y(data[i])}`);

  function hit(e: MouseEvent | PointerEvent): number {
    const r = (e.currentTarget as Element).getBoundingClientRect();
    const px = ((e.clientX - r.left) * w) / (r.width || 1);
    const py = ((e.clientY - r.top) * ht) / (r.height || 1);
    if (donut) {
      let theta = ((((Math.atan2(py - 80, px - 80) + Math.PI * 2.5) % (2 * Math.PI)) / (2 * Math.PI)) * total);
      return Math.max(0, data.findIndex((v) => (theta -= itemNumber(v)) <= 0));
    }
    if (line) {
      let min = Infinity;
      let nearest = 0;
      cells.forEach(({ i, v }, k) => {
        const distance = (x(i) - px) ** 2 + (y(v) - py) ** 2;
        if (distance < min) {
          min = distance;
          nearest = k;
        }
      });
      return nearest;
    }
    const col = bounded(Math.floor((px - x0) / step), n - 1, 0);
    const xWithin = (px - x0 - col * step) / step;
    const j = bounded(Math.floor(((xWithin - 0.08) / 0.84) * bars[col]!.length), bars[col]!.length - 1, 0);
    return Math.max(0, cells.findIndex((c) => c.i === col && c.j === j));
  }

  const chart: (VNode | null)[] = [];
  chart.push(
    h(
      "defs",
      h(
        "pattern",
        { id: patternId, width: 6, height: 6, patternUnits: "userSpaceOnUse" },
        h("path", { d: "M0 6 6 0", stroke: "var(--color-v5-edge)" }),
      ),
    ),
  );
  if (!compact && !donut) {
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      const yy = y(maximum * f);
      chart.push(h("path", { d: `M${x0} ${yy}H${w}`, stroke: "var(--color-v5-line)" }));
      if (axis && f % 0.5 === 0) {
        chart.push(svgText(x0 - 6, yy + 4, numberText(Math.round(maximum * f * 10) / 10), "end"));
      }
    }
  }
  if (props.type === "area") {
    chart.push(
      h(
        "defs",
        h("linearGradient", { id: `${patternId}-fade`, x1: 0, y1: 0, x2: 0, y2: 1 }, [
          h("stop", { offset: "0", "stop-color": "var(--color-v5-accent)", "stop-opacity": 0.42 }),
          h("stop", { offset: "1", "stop-color": "var(--color-v5-accent)", "stop-opacity": 0 }),
        ]),
      ),
    );
    chart.push(
      h("polygon", {
        points: `${x(0)},${bottom} ${tracks.join(" ")} ${x(n - 1)},${bottom}`,
        fill: `url(#${patternId}-fade)`,
      }),
    );
  }
  if (line && props.type !== "scatter") {
    const forecastThreshold = props.forecastFrom ?? (props.type === "forecast" ? Math.ceil(n * 0.7) : n);
    for (let i = 1; i < n; i++) {
      if (itemMissing(data[i - 1]) || itemMissing(data[i])) continue;
      const rawItem = data[i];
      const itemObj = isItemObject(rawItem) ? rawItem : null;
      chart.push(
        h("line", {
          x1: x(i - 1),
          x2: x(i),
          y1: y(data[i - 1]),
          y2: y(data[i]),
          stroke: moneyFill(itemObj) || seriesMoneyFill(seriesList[0]) || "var(--color-v5-accent)",
          "stroke-width": 2,
          "stroke-dasharray": i >= forecastThreshold ? "6 4" : undefined,
        }),
      );
    }
  }

  let acc = 0;
  cells.forEach(({ v, i, j }, k) => {
    const hot = selected && activeIndex === k;
    const vObj = isValueObject(v) ? v : null;
    const dObj = isItemObject(data[i]) ? data[i] : null;
    const flow = moneyFill(vObj) || seriesMoneyFill(seriesList[j]) || moneyFill(dObj);
    const ink = flow || paintSeries(v, group ? j : donut ? i : vObj?.series || 0);
    if (donut) {
      const len = (100 * itemNumber(v)) / total;
      chart.push(
        h("circle", {
          cx: 80,
          cy: 80,
          r: 60,
          pathLength: 100,
          stroke: ink,
          opacity: selected && !hot ? 0.55 : 1,
          fill: "none",
          "stroke-width": 32,
          "stroke-dasharray": `${len} ${100 - len}`,
          "stroke-dashoffset": -acc,
          transform: "rotate(-90 80 80)",
        }),
      );
      acc += len;
      return;
    }

    const barWidth = (step * 0.84) / bars[i]!.length;
    const start = x0 + step * (i + 0.08) + barWidth * j;
    const ww = Math.max(0.7, barWidth - Math.min(2, barWidth * 0.1));
    if (hot && !line && !compact) {
      chart.push(h("line", { x1: x(i), x2: x(i), y1: top, y2: bottom, stroke: "var(--color-v5-subtle)" }));
    }
    if (line) {
      if (hot) {
        chart.push(
          h("path", {
            d: `M${x(i)} ${top}V${bottom}`,
            stroke: "var(--color-v5-edge)",
            "stroke-dasharray": "3 3",
          }),
        );
      }
      if (itemMissing(v)) {
        chart.push(svgText(x(i), bottom - 4, "—", "middle", "var(--color-v5-muted)"));
      } else if (!compact || hot) {
        chart.push(
          h("circle", {
            cx: x(i),
            cy: y(v),
            r: 3,
            fill: flow || (hot ? "var(--color-v5-heading)" : "var(--color-v5-bright)"),
          }),
        );
      }
    } else {
      const high = itemMissing(v) ? top : y(v);
      if (itemMissing(v)) {
        chart.push(svgText(start + ww / 2, bottom - 4, "—", "middle", "var(--color-v5-muted)"));
      } else {
        chart.push(
          svgRect(start, high, ww, Math.max(1, bottom - high), hot && !flow ? "var(--color-v5-bright)" : ink, {
            rx: Math.min(3, ww / 4),
            "data-bar": `${i}-${j}`,
          }),
        );
      }
      if (vObj?.forecast != null && vObj.forecast > itemNumber(v)) {
        const cap = y(vObj.forecast);
        chart.push(
          svgRect(start, cap, ww, high - cap, ink, {
            class: "j3-forecast-cap",
            "fill-opacity": 0.32,
            rx: Math.min(3, ww / 4),
          }),
        );
      }
      if (labels && !itemMissing(v) && (all || ww >= 7 * numberText(itemNumber(v)).length || hot)) {
        const value = numberText(itemNumber(v));
        const half = value.length * size * 0.31;
        const cx = bounded(start + ww / 2, w - half - 1, half + 1);
        let cy = Math.max(size + 1, y(vObj?.forecast ?? v) - 5);
        for (let lane = 0; lane < cells.length; lane++) {
          const overlap = printed.find((t) => Math.abs(t.x - cx) < t.half + half + 1 && Math.abs(t.y - cy) < size + 5);
          if (!overlap) break;
          cy = overlap.y - size - 5;
        }
        if (cy < size) cy = size + 1 + (k % lanes) * (size + 5);
        printed.push({ x: cx, y: cy, half, value, index: k });
      }
    }
    if (props.track && j === 0) {
      const trackPct = bounded(dObj?.track, 100, 0);
      chart.push(svgRect(x0 + i * step + 1, bottom + 4, step - 2, 3, "var(--color-v5-track)", { rx: 1.5 }));
      chart.push(
        svgRect(x0 + i * step + 1, bottom + 4, ((step - 2) * trackPct) / 100, 3, "var(--color-v5-bright)", {
          rx: 1.5,
          class: "j3-chart-track",
        }),
      );
    }
    if (axis && j === 0 && i % stride === 0) {
      const anchor = line && n > 1 && i === 0 ? "start" : line && n > 1 && i === n - 1 ? "end" : "middle";
      chart.push(svgText(x(i), ht - 3, name(i), anchor));
    }
  });

  for (const t of printed) {
    chart.push(
      h(
        "text",
        {
          x: t.x,
          y: t.y,
          "text-anchor": "middle",
          class: "j3-chart-value",
          "data-value-index": t.index,
          "font-size": size,
          fill: "var(--color-v5-heading)",
          stroke: "var(--color-v5-canvas)",
          "stroke-width": 2,
          "paint-order": "stroke",
        },
        t.value,
      ),
    );
  }

  const surface = h(
    "svg",
    {
      class: "j3-point",
      "data-columns": n,
      "data-marks": cells.length,
      role: "slider",
      tabindex: 0,
      "aria-label": props.label || "Chart",
      "aria-valuemin": 1,
      "aria-valuemax": cells.length,
      "aria-valuenow": activeIndex + 1,
      "aria-valuetext": description(cell),
      viewBox: `0 0 ${w} ${ht}`,
      style: { height: `${ht}px` },
      onPointerdown: (e: PointerEvent) => {
        e.preventDefault();
        const before = cursor.value;
        if (
          !coreDrag(e, {
            move: (ev) => {
              cursor.value = hit(ev);
            },
            restore: () => {
              cursor.value = before;
            },
            finish: () => {
              coreDragging.value = false;
              coreInspecting.value = true;
            },
          })
        ) {
          return;
        }
        coreDragging.value = true;
        cursor.value = hit(e);
      },
      onPointermove: (e: PointerEvent) => {
        if (!coreDragging.value && !e.buttons) cursor.value = hit(e);
      },
      onPointerenter: () => {
        coreInspecting.value = false;
      },
      onPointerleave: () => {
        if (!coreDragging.value && !coreInspecting.value) cursor.value = -1;
      },
      onClick: (e: MouseEvent) => activate(hit(e)),
      onKeydown: (e: KeyboardEvent) => {
        press(e, () => activate(activeIndex));
        navigation(e, activeIndex, cells.length, (k) => {
          cursor.value = k;
        });
      },
      onFocus: () => {
        if (cursor.value < 0) cursor.value = 0;
      },
      onBlur: () => {
        cursor.value = -1;
      },
    },
    chart,
  );

  return h(
    "figure",
    {
      class: ["j3-chart", { "j3-chart--compact": compact, "j3-chart--donut": donut }],
      ref: coreRoot,
      "data-j3-cmp": "J3Chart",
      "data-j3-selectable": selectableAttr.value,
    },
    [
      caption,
      surface,
      donut
        ? h(
            "div",
            { class: "j3-donut-key" },
            data.map((v, i) =>
              h(
                J3Button,
                {
                  variant: "tertiary",
                  selectable: false,
                  onClick: () => activate(i),
                  onPointerenter: () => {
                    cursor.value = i;
                  },
                  onPointerleave: () => {
                    cursor.value = -1;
                  },
                  onFocus: () => {
                    cursor.value = i;
                  },
                  onBlur: () => {
                    cursor.value = -1;
                  },
                },
                () => [
                  h("i", { class: "j3-chart-dot", style: { background: paintSeries(v, i) }, "aria-hidden": "true" }),
                  itemLabel(v),
                  h("strong", withUnit(itemNumber(v), unit)),
                ],
              ),
            ),
          )
        : !axis && !compact
          ? h(
              "div",
              { class: "j3-axis" },
              data.map((_, i) => h("small", name(i))),
            )
          : null,
    ],
  );
}

function renderTableFallback(title: string, columns: readonly string[], rows: readonly (readonly unknown[])[]): VNode {
  const numericCols = columns.map((_, j) => rows.some((r) => typeof r[j] === "number"));
  // Private semantic table view matching v1.38 table.lines until J3Table lands in C3-10.
  return h("div", { class: "j3-plot-table-wrap", role: "region", "aria-label": title }, [
    h("table", { class: "j3-plot-table" }, [
      h("caption", { class: "j3-chart-sr" }, title),
      h(
        "thead",
        h(
          "tr",
          columns.map((col, j) =>
            h("th", { scope: "col", class: numericCols[j] ? "j3-plot-table-num" : undefined }, col),
          ),
        ),
      ),
      h(
        "tbody",
        rows.map((row) =>
          h(
            "tr",
            row.map((val, j) =>
              h("td", { class: numericCols[j] ? "j3-plot-table-num" : undefined }, numeric(val)),
            ),
          ),
        ),
      ),
    ]),
  ]);
}

function renderView(): VNode {
  if (props.loading) {
    return h(J3Skeleton, {
      lines: 4,
      label: `Loading ${props.label || "chart"}`,
      selectable: selectable.value,
    });
  }
  if (props.error) {
    return h(J3ErrorState, {
      title: "Data unavailable",
      message: props.error,
      retry: true,
      selectable: selectable.value,
      onRetry: () => emit("retry"),
    });
  }
  const items = props.items ?? [];
  const seriesList = props.series ?? [];
  if (!items.length) {
    return h(J3EmptyState, {
      title: "No observations",
      message: "Choose another period.",
      selectable: selectable.value,
    });
  }

  // Delegate heatmap/gantt when C3-11 registers J3Heatmap/J3Gantt globally.
  if (props.type === "heatmap") {
    const Heatmap = instance?.appContext.components?.J3Heatmap as Component | undefined;
    if (Heatmap) {
      return h(Heatmap, {
        items,
        label: props.label,
        columns: Math.ceil(items.length / 7),
        onSelect: pick,
      });
    }
  }
  if (props.type === "gantt") {
    const Gantt = instance?.appContext.components?.J3Gantt as Component | undefined;
    if (Gantt) {
      return h(Gantt, {
        items,
        label: props.label,
        max: 100,
        today: props.max,
        onSelect: pick,
      });
    }
  }

  if (props.compact || props.type === "sparkline") {
    return renderCoreChart();
  }

  const special = SPECIAL_TYPES.includes(props.type);
  const multi = MULTI_TYPES.includes(props.type) || props.grouped;
  const seriesCount = Math.max(1, ...items.map((x) => seriesValues(x).length));
  const legend: { label: string; color?: string }[] = multi
    ? Array.from({ length: seriesCount }, (_, j) => ({
        label: seriesName(seriesList[j], j),
        color: special ? undefined : seriesMoneyFill(seriesList[j]) || paintSeries({}, j),
      }))
    : [];
  if (props.type === "waterfall") {
    legend.push({ label: "Increase" }, { label: "Decrease" }, { label: "Total", color: "var(--color-v5-rose)" });
  }
  const rows = items.map((it, i) => [
    plotName(it, i),
    ...seriesValues(it).map((v) => (isValueObject(v) ? v.value : v)),
  ]);
  const columns = [
    "Period",
    ...(legend.length ? legend.map((l) => l.label) : [`Value${props.unit ? ` (${props.unit.trim()})` : ""}`]),
  ];
  const title = props.label || "Chart";
  const count = rows.length;
  const activeIdx = bounded(plotActive.value, count - 1, 0);
  const describe = (k: number) =>
    rows[k]?.map((v, j) => `${j ? `${columns[j]} ` : ""}${numeric(v)}`).join(" · ") ?? "";
  const updateActive = (k: number) => {
    plotActive.value = bounded(k, count - 1, 0);
  };
  const hitPlot = (e: PointerEvent) => {
    const target = e.currentTarget as Element;
    if (typeof document !== "undefined" && typeof document.elementFromPoint === "function") {
      const node = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-plot-index]") as HTMLElement | null;
      if (node && target.contains(node)) {
        updateActive(Number(node.dataset.plotIndex));
        return;
      }
    }
    const box = target.getBoundingClientRect();
    updateActive(Math.floor(((e.clientX - box.left) / (box.width || 1)) * count));
  };

  const bodyAttrs: Record<string, unknown> = special
    ? {
        role: "slider",
        tabindex: 0,
        "aria-label": title,
        "aria-valuemin": 1,
        "aria-valuemax": count,
        "aria-valuenow": activeIdx + 1,
        "aria-valuetext": describe(activeIdx),
        onFocus: () => updateActive(activeIdx),
        onBlur: () => {
          plotActive.value = -1;
        },
        onKeydown: (e: KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            pick(items[activeIdx]!, activeIdx, 0);
          } else {
            navigation(e, activeIdx, count, updateActive);
          }
        },
        onPointerdown: (e: PointerEvent) => {
          const before = plotActive.value;
          if (
            plotDrag(e, {
              move: hitPlot,
              commit: () => {
                if (plotActive.value >= 0) pick(items[plotActive.value]!, plotActive.value, 0);
              },
              restore: () => {
                plotActive.value = before;
              },
              finish: () => {
                plotTracking = false;
              },
            })
          ) {
            plotTracking = true;
            hitPlot(e);
          }
        },
        onPointermove: (e: PointerEvent) => {
          if (!plotTracking && !e.buttons) hitPlot(e);
        },
        onPointerleave: () => {
          if (!plotTracking) plotActive.value = -1;
        },
      }
    : {};

  return h(
    "div",
    {
      class: "j3-plot",
      ref: plotHost,
      "data-j3-cmp": "J3Chart",
      "data-j3-selectable": selectableAttr.value,
    },
    [
      h("div", { class: "j3-plot-top" }, [
        h("strong", { class: "j3-plot-title" }, title),
        h(
          J3Button,
          {
            variant: "tertiary",
            class: "j3-plot-toggle",
            selectable: false,
            "aria-pressed": tableView.value,
            onClick: () => {
              tableView.value = !tableView.value;
            },
          },
          () => (tableView.value ? "View as chart" : "View as table"),
        ),
      ]),
      tableView.value
        ? renderTableFallback(title, columns, rows)
        : [
            legend.length
              ? h(
                  "div",
                  { class: "j3-plot-key" },
                  legend.map((v, j) =>
                    h("span", [
                      h("i", {
                        style: { background: v.color || PLOT_SERIES_PALETTE[j % PLOT_SERIES_PALETTE.length] },
                        "aria-hidden": "true",
                      }),
                      v.label,
                    ]),
                  ),
                )
              : null,
            h("div", { class: "j3-plot-body", ...bodyAttrs }, [
              special
                ? drawSpecialSeries(
                    { items, type: props.type, height: props.height, unit: props.unit, max: props.max },
                    plotWidth.value,
                    plotActive.value >= 0 ? activeIdx : -1,
                  )
                : renderCoreChart(),
              special && plotActive.value >= 0
                ? h("output", { class: "j3-plot-tip", "aria-live": "polite", role: "tooltip" }, describe(activeIdx))
                : null,
            ]),
          ],
    ],
  );
}
function renderRoot(): VNode {
  return cloneVNode(renderView(), attrs);
}
</script>

<template>
  <component :is="renderRoot" />
</template>
