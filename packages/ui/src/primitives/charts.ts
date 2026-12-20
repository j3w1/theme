import { h, onBeforeUnmount, type VNode } from "vue";
import { moneyFill, numberText } from "./money";
import {
  CHART_COLOR_ROLES,
  CHART_SERIES_PALETTE,
  HBAR_SERIES_PALETTE,
  PLOT_SERIES_PALETTE,
  type J3ChartColorRole,
  type J3ChartItem,
  type J3ChartItemObject,
  type J3ChartSeries,
  type J3ChartType,
  type J3ChartValueEntry,
  type J3ChartValueObject,
} from "../metadata/charts";

// Shared chart primitives ported from frozen v1.38 parts.js, drag.js, numbers.js, plot.js and chart-i4.js.
// Every colour reference uses approved v5 tokens; zero blue tokens in chart series (star 314).

export const SPECIAL_CHART_TYPES: readonly J3ChartType[] = [
  "multi-line",
  "combo",
  "waterfall",
  "stacked",
  "histogram",
  "candlestick",
];

export const MULTI_CHART_TYPES: readonly J3ChartType[] = [
  "grouped",
  "grouped-bar",
  "stacked",
  "multi-line",
  "combo",
];

export const SERIES_DASH_PATTERNS = [undefined, "6 3", "2 3", "8 3 2 3"] as const;

export function finiteNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "" || typeof raw === "boolean") return null;
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function finiteValue(x: unknown): number | null {
  return finiteNumber(isValueObject(x) ? x.value : x);
}

export function bounded(n: unknown, max = 100, min = 0): number {
  const num = typeof n === "number" ? n : Number(n);
  const safe = Number.isFinite(num) ? num : min;
  return Math.min(max, Math.max(min, safe));
}

export function withUnit(value: number, unit = "", digits?: number): string {
  const suffix = unit.trim();
  return numberText(value, digits) + (suffix && suffix !== "%" ? " " : "") + suffix;
}

export function numeric(v: unknown): string {
  if (typeof v === "number") return Number.isFinite(v) ? numberText(v) : "—";
  return v == null ? "—" : String(v);
}

export function isItemObject(x: unknown): x is J3ChartItemObject {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

export function isValueObject(x: unknown): x is J3ChartValueObject {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

export function itemNumber(x: unknown): number {
  return finiteValue(x) ?? 0;
}

export function itemMissing(v: unknown): boolean {
  return finiteValue(v) === null;
}

export function itemLabel(x: unknown): string {
  if (isValueObject(x)) return x.label ?? x.title ?? x.name ?? String(x ?? "");
  return String(x ?? "");
}

export function plotName(x: J3ChartItem, i: number): string {
  if (isItemObject(x) && x.label) return x.label;
  return String(i + 1);
}

export function seriesName(x: J3ChartSeries | undefined, i: number): string {
  if (typeof x === "string" && x) return x;
  if (typeof x === "object" && x?.label) return x.label;
  return `Series ${i + 1}`;
}

export function seriesValues(x: J3ChartItem): readonly J3ChartValueEntry[] {
  if (Array.isArray(x)) return x as readonly J3ChartValueEntry[];
  if (isItemObject(x)) {
    if (x.bars) return x.bars;
    if (x.values) return x.values;
    return [x.value !== undefined ? x.value : x];
  }
  return [x as J3ChartValueEntry];
}

/** Resolves only approved v5 colour role keys; ignores arbitrary CSS colour strings. */
export function resolveChartColor(role: unknown): string | null {
  if (typeof role !== "string" || !role) return null;
  if (Object.hasOwn(CHART_COLOR_ROLES, role)) {
    return CHART_COLOR_ROLES[role as J3ChartColorRole];
  }
  return null;
}

export function resolveSeriesColor(x: J3ChartSeries | undefined): string | null {
  return typeof x === "object" && x ? resolveChartColor(x.color) : null;
}

export function seriesMoneyFill(x: J3ChartSeries | undefined): string | null {
  return typeof x === "object" && x ? moneyFill(x) : null;
}

export function paintSeries(x: unknown, i: number, series?: J3ChartSeries): string {
  const obj = isValueObject(x) ? x : null;
  return (
    moneyFill(obj) ||
    resolveChartColor(obj?.color) ||
    seriesMoneyFill(series) ||
    resolveSeriesColor(series) ||
    CHART_SERIES_PALETTE[i % CHART_SERIES_PALETTE.length]!
  );
}

/** Non-colour SVG hatch/crosshatch patterns for multi-series bars (seriesIndex >= 1), surviving forced-colors. */
export function seriesPatternId(prefix: string, seriesIndex: number): string | null {
  if (seriesIndex < 1) return null;
  return `${prefix}-s${((seriesIndex - 1) % 4) + 1}`;
}

export function seriesPatternNodes(prefix: string): VNode[] {
  const strokeProps = {
    class: "j3-chart-pattern-line",
    stroke: "var(--color-v5-canvas)",
    "stroke-width": 1.25,
    "stroke-opacity": 0.65,
  };
  return [
    h(
      "pattern",
      { id: `${prefix}-s1`, width: 6, height: 6, patternUnits: "userSpaceOnUse" },
      h("path", { d: "M0 6 6 0", ...strokeProps }),
    ),
    h(
      "pattern",
      { id: `${prefix}-s2`, width: 6, height: 6, patternUnits: "userSpaceOnUse" },
      h("path", { d: "M0 0 6 6", ...strokeProps }),
    ),
    h(
      "pattern",
      { id: `${prefix}-s3`, width: 6, height: 6, patternUnits: "userSpaceOnUse" },
      [
        h("path", { d: "M0 6 6 0", ...strokeProps }),
        h("path", { d: "M0 0 6 6", ...strokeProps }),
      ],
    ),
    h(
      "pattern",
      { id: `${prefix}-s4`, width: 6, height: 6, patternUnits: "userSpaceOnUse" },
      h("path", { d: "M0 3 H6", ...strokeProps }),
    ),
  ];
}

export function navigation(
  e: KeyboardEvent,
  index: number,
  count: number,
  choose: (next: number) => void,
): void {
  const action: Record<string, number> = {
    ArrowDown: index + 1,
    ArrowUp: index - 1,
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    Home: 0,
    End: count - 1,
  };
  if (!count || !Object.hasOwn(action, e.key)) return;
  e.preventDefault();
  e.stopPropagation();
  choose((action[e.key]! + count) % count);
}

export function press(e: KeyboardEvent, fn: () => void): void {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fn();
  }
}

export interface DragCallbacks {
  move?: (ev: PointerEvent) => void;
  commit?: (ev?: PointerEvent | null) => void;
  restore?: () => void;
  finish?: (result: "commit" | "cancel" | "lost") => void;
}

export interface DragController {
  start: (e: PointerEvent, callbacks: DragCallbacks) => boolean;
  cancel: () => boolean;
  isActive: () => boolean;
}

/** One pointer transaction per capture; Escape or external cancel aborts cleanly, SSR-safe. */
export function useDrag(): DragController {
  const active = new Map<number, (ev: PointerEvent | null, reason?: "commit" | "cancel" | "lost") => void>();

  function cancel(): boolean {
    if (!active.size) return false;
    for (const end of [...active.values()]) end(null, "cancel");
    return true;
  }

  onBeforeUnmount(() => {
    for (const end of [...active.values()]) end(null, "lost");
  });

  function escape(e: KeyboardEvent): void {
    if (e.key !== "Escape" || !active.size) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    cancel();
  }

  function start(e: PointerEvent, { move, commit, restore, finish }: DragCallbacks): boolean {
    if (e.button !== 0 || active.has(e.pointerId)) return false;
    const node = e.currentTarget as Element | null;
    if (!node) return false;
    const id = e.pointerId;
    if (typeof node.setPointerCapture === "function") {
      try {
        node.setPointerCapture(id);
      } catch {
        // Synthetic pointer events in unit tests may not have an active pointer id.
      }
    }
    const track = (ev: Event) => {
      const pe = ev as PointerEvent;
      if (pe.pointerId === id) move?.(pe);
    };
    const end = (ev: Event | null, reason?: "commit" | "cancel" | "lost") => {
      const pe = ev as PointerEvent | null;
      if (!active.has(id) || (pe && pe.pointerId !== id)) return;
      active.delete(id);
      node.removeEventListener("pointermove", track);
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
        node.removeEventListener(type, end);
      }
      if (!active.size && typeof window !== "undefined") {
        window.removeEventListener("keydown", escape, true);
      }
      if (typeof node.hasPointerCapture === "function" && node.hasPointerCapture(id)) {
        node.releasePointerCapture(id);
      }
      const result: "commit" | "cancel" | "lost" =
        reason || (pe?.type === "pointerup" ? "commit" : pe?.type === "pointercancel" ? "cancel" : "lost");
      if (result === "commit") commit?.(pe);
      if (result === "cancel") restore?.();
      finish?.(result);
    };
    active.set(id, end);
    node.addEventListener("pointermove", track);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      node.addEventListener(type, end);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("keydown", escape, true);
    }
    return true;
  }

  return {
    start,
    cancel,
    isActive: () => active.size > 0,
  };
}

export function svgText(
  x: number,
  y: number,
  s: string | number,
  anchor: "start" | "middle" | "end" = "middle",
  ink = "var(--color-v5-muted)",
  size = 11,
): VNode {
  return h("text", { x, y, "text-anchor": anchor, fill: ink, "font-size": size }, String(s));
}

export function svgRect(
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  props: Record<string, unknown> = {},
): VNode {
  return h("rect", { x, y, width: Math.max(0, width), height: Math.max(0, height), fill, ...props });
}

export const EXTRA_CHART_TYPES: readonly J3ChartType[] = ["hbar", "gauge"];

export function renderExtraChart(
  p: {
    items: readonly J3ChartItem[];
    type: J3ChartType;
    label?: string;
    max?: number;
    unit?: string;
    compact?: boolean;
  },
  onSelect: (item: J3ChartItem, index: number, seriesIndex: number) => void,
  selectableAttr: string,
): VNode | null {
  const data = p.items || [];
  const unit = p.unit || "";

  if (p.type === "hbar") {
    let maxVal = 1;
    for (let i = 0; i < data.length; i++) {
      const fv = finiteValue(data[i]);
      if (fv !== null && fv > maxVal) maxVal = fv;
    }
    const validMax = finiteNumber(p.max);
    const maximum = validMax !== null && validMax > 0 ? validMax : maxVal;
    return h(
      "figure",
      {
        class: ["j3-chart", "j3-chart-hbar", { "j3-chart--compact": Boolean(p.compact) }],
        "data-j3-cmp": "J3Chart",
        "data-j3-selectable": selectableAttr,
      },
      [
        h(
          "div",
          { class: "j3-hbars", role: "group", "aria-label": p.label || "Horizontal bar chart" },
          data.map((x, i) => {
            const obj = isItemObject(x) ? x : null;
            const name = obj?.label ?? String(i + 1);
            const fv = finiteValue(x);
            const pct = fv !== null ? bounded((fv / maximum) * 100, 100, 0) : 0;
            const fill = moneyFill(obj) || resolveChartColor(obj?.color) || HBAR_SERIES_PALETTE[Math.min(i, 2)];
            return h(
              "button",
              {
                type: "button",
                class: "j3-hbar",
                onKeydown: (e: KeyboardEvent) => {
                  const target = e.currentTarget as HTMLElement | null;
                  const parent = target?.parentElement;
                  navigation(e, i, data.length, (k) => {
                    (parent?.children[k] as HTMLElement | undefined)?.focus();
                  });
                },
                onClick: () => onSelect(x, i, 0),
              },
              [
                h("span", { class: "j3-hbar-name" }, name),
                h(
                  "span",
                  { class: "j3-hbar-track", "aria-hidden": "true" },
                  h("i", {
                    style: {
                      width: `${pct}%`,
                      background: fill,
                    },
                  }),
                ),
                h("span", { class: "j3-hbar-value" }, fv === null ? "—" : withUnit(fv, unit)),
              ],
            );
          }),
        ),
      ],
    );
  }

  if (p.type === "gauge") {
    const first = data[0];
    const fv = finiteValue(first);
    const v = fv ?? 0;
    const validMax = finiteNumber(p.max);
    const maximum = validMax !== null && validMax > 0 ? validMax : 100;
    const frac = fv === null ? 0 : Math.max(0, Math.min(1, v / maximum));
    const r = 86;
    const cx = 110;
    const cy = 104;
    const start = (Math.PI * 7) / 6;
    const sweep = (Math.PI * 4) / 3;
    const pt = (a: number): [number, number] => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
    const arc = (a0: number, a1: number) => {
      const [x0, y0] = pt(a0);
      const [x1, y1] = pt(a1);
      return `M${x0} ${y0}A${r} ${r} 0 ${a0 - a1 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`;
    };
    const detail =
      (isItemObject(first) && first.detail) ||
      (fv === null ? "—" : `${numberText(v)} / ${withUnit(maximum, unit)}`);
    return h(
      "figure",
      {
        class: ["j3-chart", "j3-chart-gauge", { "j3-chart--compact": Boolean(p.compact) }],
        "data-j3-cmp": "J3Chart",
        "data-j3-selectable": selectableAttr,
      },
      [
        h(
          "svg",
          {
            viewBox: "0 0 220 160",
            role: "meter",
            "aria-label": p.label || "Gauge",
            "aria-valuenow": v,
            "aria-valuemin": 0,
            "aria-valuemax": maximum,
          },
          [
            h("path", {
              d: arc(start, start - sweep),
              stroke: "var(--color-v5-track)",
              "stroke-width": 12,
              fill: "none",
              "stroke-linecap": "round",
            }),
            frac
              ? h("path", {
                  d: arc(start, start - sweep * frac),
                  stroke: "var(--color-v5-accent)",
                  "stroke-width": 12,
                  fill: "none",
                  "stroke-linecap": "round",
                })
              : null,
            svgText(cx, cy + 4, fv === null ? "—" : `${Math.floor(frac * 100)}%`, "middle", "var(--color-v5-heading)", 24),
            svgText(cx, cy + 26, detail, "middle", "var(--color-v5-text)", 12),
          ],
        ),
      ],
    );
  }

  return null;
}

export interface NormalizedCandle {
  readonly label: string;
  readonly open: number | null;
  readonly high: number | null;
  readonly low: number | null;
  readonly close: number | null;
}

export interface NormalizedWaterfallStep {
  readonly label: string;
  readonly value: number | null;
  readonly isTotal: boolean;
  readonly from: number;
  readonly to: number;
}

export interface PlotLegendEntry {
  readonly label: string;
  readonly color: string;
  readonly seriesIndex: number;
}

export interface NormalizedPlotData {
  readonly labels: readonly string[];
  readonly columns: readonly string[];
  readonly rows: readonly (readonly (string | number | null)[])[];
  readonly legend: readonly PlotLegendEntry[];
  readonly seriesCount: number;
  readonly bars: readonly (readonly (number | null)[])[];
  readonly candles: readonly NormalizedCandle[];
  readonly waterfallSteps: readonly NormalizedWaterfallStep[];
  readonly describe: (index: number) => string;
}

/** Single shared normalization for plot geometry, accessible table, legend, and slider readings. */
export function normalizePlotData(p: {
  items: readonly J3ChartItem[];
  type: J3ChartType;
  grouped?: boolean;
  series?: readonly J3ChartSeries[];
  unit?: string;
}): NormalizedPlotData {
  const { items, type, grouped, series = [], unit } = p;
  const special = SPECIAL_CHART_TYPES.includes(type);
  const multi = MULTI_CHART_TYPES.includes(type) || Boolean(grouped);
  const labels: string[] = new Array(items.length);

  if (type === "candlestick") {
    const candles: NormalizedCandle[] = new Array(items.length);
    const rows: (string | number | null)[][] = new Array(items.length);
    for (let i = 0; i < items.length; i++) {
      const it = items[i]!;
      const label = plotName(it, i);
      labels[i] = label;
      const obj = isItemObject(it) ? it : null;
      const open = obj ? finiteNumber(obj.open) : null;
      const high = obj ? finiteNumber(obj.high) : null;
      const low = obj ? finiteNumber(obj.low) : null;
      const close = obj ? finiteNumber(obj.close) : null;
      candles[i] = { label, open, high, low, close };
      rows[i] = [label, open, high, low, close];
    }
    const columns = ["Period", "Open", "High", "Low", "Close"];
    const describe = (k: number): string => {
      const c = candles[k];
      if (!c) return "";
      return `${c.label} · Open ${numeric(c.open)} · High ${numeric(c.high)} · Low ${numeric(c.low)} · Close ${numeric(c.close)}`;
    };
    return {
      labels,
      columns,
      rows,
      legend: [],
      seriesCount: 4,
      bars: [],
      candles,
      waterfallSteps: [],
      describe,
    };
  }

  if (type === "waterfall") {
    const waterfallSteps: NormalizedWaterfallStep[] = new Array(items.length);
    const rows: (string | number | null)[][] = new Array(items.length);
    let running = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i]!;
      const label = plotName(it, i);
      labels[i] = label;
      const rawVals = seriesValues(it);
      const value = finiteValue(rawVals[0]);
      const isTotal = isItemObject(it) && Boolean(it.total);
      const from = isTotal ? 0 : running;
      const to = value === null ? running : from + value;
      running = to;
      waterfallSteps[i] = { label, value, isTotal, from, to };
      if (isTotal) {
        rows[i] = [label, null, null, value];
      } else if (value !== null && value < 0) {
        rows[i] = [label, null, value, null];
      } else if (value !== null) {
        rows[i] = [label, value, null, null];
      } else {
        rows[i] = [label, null, null, null];
      }
    }
    const legend: PlotLegendEntry[] = [
      { label: "Increase", color: PLOT_SERIES_PALETTE[0]!, seriesIndex: 0 },
      { label: "Decrease", color: PLOT_SERIES_PALETTE[1]!, seriesIndex: 1 },
      { label: "Total", color: PLOT_SERIES_PALETTE[3]!, seriesIndex: 2 },
    ];
    const columns = ["Period", "Increase", "Decrease", "Total"];
    const describe = (k: number): string => {
      const step = waterfallSteps[k];
      if (!step) return "";
      if (step.value === null) return `${step.label} · No data`;
      if (step.isTotal) return `${step.label} · Total ${numeric(step.value)}`;
      if (step.value < 0) return `${step.label} · Decrease ${numeric(step.value)}`;
      return `${step.label} · Increase ${numeric(step.value)}`;
    };
    return {
      labels,
      columns,
      rows,
      legend,
      seriesCount: 3,
      bars: waterfallSteps.map((s) => [s.value]),
      candles: [],
      waterfallSteps,
      describe,
    };
  }

  let seriesCount = 1;
  if (multi) {
    if (series.length > seriesCount) seriesCount = series.length;
    for (let i = 0; i < items.length; i++) {
      const len = seriesValues(items[i]!).length;
      if (len > seriesCount) seriesCount = len;
    }
  }

  const bars: (number | null)[][] = new Array(items.length);
  const rows: (string | number | null)[][] = new Array(items.length);
  for (let i = 0; i < items.length; i++) {
    const it = items[i]!;
    const label = plotName(it, i);
    labels[i] = label;
    const rawVals = seriesValues(it);
    const normalizedRow: (number | null)[] = new Array(seriesCount);
    for (let j = 0; j < seriesCount; j++) {
      normalizedRow[j] = j < rawVals.length ? finiteValue(rawVals[j]) : null;
    }
    bars[i] = normalizedRow;
    rows[i] = [label, ...normalizedRow];
  }

  const legend: PlotLegendEntry[] = multi
    ? Array.from({ length: seriesCount }, (_, j) => ({
        label: seriesName(series[j], j),
        color:
          seriesMoneyFill(series[j]) ||
          resolveSeriesColor(series[j]) ||
          (special
            ? PLOT_SERIES_PALETTE[j % PLOT_SERIES_PALETTE.length]!
            : CHART_SERIES_PALETTE[j % CHART_SERIES_PALETTE.length]!),
        seriesIndex: j,
      }))
    : [];

  const columns = [
    "Period",
    ...(legend.length ? legend.map((l) => l.label) : [`Value${unit ? ` (${unit.trim()})` : ""}`]),
  ];

  const describe = (k: number): string => {
    const row = rows[k];
    if (!row) return "";
    const parts: string[] = [String(row[0] ?? "")];
    for (let j = 1; j < columns.length; j++) {
      parts.push(`${columns[j]} ${numeric(row[j])}`);
    }
    return parts.join(" · ");
  };

  return {
    labels,
    columns,
    rows,
    legend,
    seriesCount,
    bars,
    candles: [],
    waterfallSteps: [],
    describe,
  };
}

export function plotAxes(
  width: number,
  height: number,
  low: number,
  high: number,
  labels: readonly string[],
  digits?: number,
) {
  const fmt = (v: number) => numberText(v, digits);
  const left = 10 + Math.max(fmt(low).length, fmt(high).length) * 7;
  const right = width - 8;
  const top = 12;
  const bottom = height - 28;
  const step = (right - left) / Math.max(1, labels.length);
  const x = (i: number) => left + step * (i + 0.5);
  const span = high - low;
  const y = (v: number) => bottom - ((v - low) / (span || 1)) * (bottom - top);
  const grid: VNode[] = [0, 0.5, 1].map((t) => {
    const value = low + (high - low) * t;
    const yy = y(value);
    return h("g", [
      h("line", { x1: left, x2: right, y1: yy, y2: yy, stroke: "var(--color-v5-track)" }),
      h("text", { x: left - 8, y: yy + 4, "text-anchor": "end" }, fmt(value)),
    ]);
  });
  let maxLabelLen = 1;
  for (let i = 0; i < labels.length; i++) {
    const len = String(labels[i]).length;
    if (len > maxLabelLen) maxLabelLen = len;
  }
  const maxLabel = maxLabelLen * 7 + 12;
  const skip = Math.max(1, Math.ceil(maxLabel / Math.max(1, step)));
  for (let i = 0; i < labels.length; i++) {
    if (i % skip === 0) {
      const txt = labels[i]!;
      grid.push(
        h(
          "text",
          {
            x: bounded(x(i), width - 4 - String(txt).length * 3.5, String(txt).length * 3.5 + 4),
            y: height - 6,
            "text-anchor": "middle",
          },
          txt,
        ),
      );
    }
  }
  const cross = (i: number) =>
    i < 0 ? null : h("line", { x1: x(i), x2: x(i), y1: top, y2: bottom, stroke: "var(--color-v5-subtle)", "stroke-width": 1 });
  return { grid, x, y, step, left, right, bottom, top, cross };
}

export function drawSpecialSeries(
  p: {
    items: readonly J3ChartItem[];
    type: J3ChartType;
    height?: number;
    unit?: string;
    max?: number;
    compact?: boolean;
    series?: readonly J3ChartSeries[];
    patternId?: string;
    normalized?: NormalizedPlotData;
  },
  width: number,
  hot: number,
): VNode {
  const { items, type, height, compact, series = [], patternId = "j3-plot-pat" } = p;
  const normalized = p.normalized ?? normalizePlotData({ items, type, series, unit: p.unit });
  const candle = type === "candlestick";
  const water = type === "waterfall";
  const stack = type === "stacked";
  const hist = type === "histogram";
  const combo = type === "combo";
  const hgt = compact ? Math.max(44, height || 80) : Math.max(144, height || 184);
  const { bars, candles, waterfallSteps, labels, seriesCount } = normalized;

  let minVal = Infinity;
  let maxVal = -Infinity;
  const include = (v: number | null) => {
    if (v === null || !Number.isFinite(v)) return;
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  };

  if (candle) {
    for (let i = 0; i < candles.length; i++) {
      const c = candles[i]!;
      include(c.low);
      include(c.high);
      include(c.open);
      include(c.close);
    }
  } else if (water) {
    include(0);
    for (let i = 0; i < waterfallSteps.length; i++) {
      const step = waterfallSteps[i]!;
      if (step.value !== null) {
        include(step.from);
        include(step.to);
      }
    }
  } else if (stack) {
    include(0);
    for (let i = 0; i < bars.length; i++) {
      let posAcc = 0;
      let negAcc = 0;
      const row = bars[i]!;
      for (let j = 0; j < row.length; j++) {
        const val = row[j];
        if (val === null || val === undefined) continue;
        if (val >= 0) posAcc += val;
        else negAcc += val;
      }
      include(posAcc);
      include(negAcc);
    }
  } else {
    include(0);
    for (let i = 0; i < bars.length; i++) {
      const row = bars[i]!;
      for (let j = 0; j < row.length; j++) {
        include(row[j] ?? null);
      }
    }
  }

  const validMax = finiteNumber(p.max);
  if (validMax !== null) include(validMax);

  let low: number;
  let high: number;
  if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
    low = 0;
    high = 1;
  } else {
    low = candle ? minVal : Math.min(0, minVal);
    high = candle ? maxVal : Math.max(0, maxVal);
    if (high <= low) high = low + 0.0001;
  }

  const { grid, x, y, step, left, right, cross } = plotAxes(width, hgt, low, high, labels, candle ? 4 : undefined);
  const defs = stack ? h("defs", seriesPatternNodes(patternId)) : null;
  const marks: VNode[] = [];

  const seriesColor = (j: number): string =>
    seriesMoneyFill(series[j]) ||
    resolveSeriesColor(series[j]) ||
    PLOT_SERIES_PALETTE[j % PLOT_SERIES_PALETTE.length]!;

  const bar = (
    i: number,
    from: number,
    to: number,
    color: string,
    w = step * 0.58,
    xx = x(i),
    seriesIndex = 0,
    withPattern = false,
  ) => {
    const rx = hist ? 0 : Math.min(3, w / 3);
    const bx = xx - w / 2;
    const by = Math.min(y(from), y(to));
    const bw = Math.max(0.5, w);
    const bh = Math.max(1, Math.abs(y(to) - y(from)));
    const nodes: VNode[] = [
      h("rect", {
        class: "j3-plot-bar",
        x: bx,
        y: by,
        width: bw,
        height: bh,
        rx,
        fill: color,
        "data-plot-index": i,
        "data-series": seriesIndex,
      }),
    ];
    const pat = withPattern ? seriesPatternId(patternId, seriesIndex) : null;
    if (pat) {
      nodes.push(
        h("rect", {
          class: "j3-chart-pattern",
          x: bx,
          y: by,
          width: bw,
          height: bh,
          rx,
          fill: `url(#${pat})`,
          "data-plot-index": i,
          "data-series": seriesIndex,
        }),
      );
    }
    return nodes;
  };

  const drawLine = (j: number, color: string) => {
    const dash = SERIES_DASH_PATTERNS[j % SERIES_DASH_PATTERNS.length];
    let segment: string[] = [];
    const flush = () => {
      if (segment.length >= 2) {
        marks.push(
          h("polyline", {
            class: "j3-plot-line",
            points: segment.join(" "),
            stroke: color,
            "stroke-width": 2,
            "stroke-dasharray": dash,
            fill: "none",
            "stroke-linejoin": "round",
            "data-series": j,
          }),
        );
      }
      segment = [];
    };
    for (let i = 0; i < bars.length; i++) {
      const val = bars[i]?.[j] ?? null;
      if (val === null) {
        flush();
        continue;
      }
      const cx = x(i);
      const cy = y(val);
      segment.push(`${cx},${cy}`);
      marks.push(
        h("circle", {
          class: "j3-plot-mark",
          cx,
          cy,
          r: i === hot ? 4 : 2.5,
          fill: j === 0 ? color : "var(--color-v5-canvas)",
          stroke: j === 0 ? undefined : color,
          "stroke-width": j === 0 ? undefined : 1.75,
          "data-plot-index": i,
          "data-series": j,
        }),
      );
    }
    flush();
  };

  if (type === "multi-line") {
    for (let j = 0; j < seriesCount; j++) {
      drawLine(j, seriesColor(j));
    }
  } else {
    for (let i = 0; i < items.length; i++) {
      if (candle) {
        const c = candles[i]!;
        const color =
          c.open !== null && c.close !== null && c.close < c.open
            ? PLOT_SERIES_PALETTE[1]!
            : PLOT_SERIES_PALETTE[0]!;
        if (c.low !== null && c.high !== null) {
          marks.push(
            h("line", {
              x1: x(i),
              x2: x(i),
              y1: y(c.high),
              y2: y(c.low),
              stroke: color,
              "stroke-width": 1.5,
              "data-plot-index": i,
            }),
          );
        }
        if (c.open !== null && c.close !== null) {
          marks.push(...bar(i, c.open, c.close, color, Math.min(26, step * 0.55), x(i), c.close >= c.open ? 0 : 1));
        }
      } else if (water) {
        const wf = waterfallSteps[i]!;
        if (wf.value === null) continue;
        if (i && !wf.isTotal) {
          marks.push(
            h("line", {
              x1: x(i - 1) + step * 0.29,
              x2: x(i) - step * 0.29,
              y1: y(wf.from),
              y2: y(wf.from),
              stroke: "var(--color-v5-muted)",
            }),
          );
        }
        const wfColor = wf.isTotal
          ? PLOT_SERIES_PALETTE[3]!
          : wf.to >= wf.from
            ? PLOT_SERIES_PALETTE[0]!
            : PLOT_SERIES_PALETTE[1]!;
        marks.push(...bar(i, wf.from, wf.to, wfColor, step * 0.58, x(i), wf.isTotal ? 2 : wf.to >= wf.from ? 0 : 1));
      } else if (stack) {
        let posAcc = 0;
        let negAcc = 0;
        const row = bars[i]!;
        for (let j = 0; j < row.length; j++) {
          const val = row[j];
          if (val === null || val === undefined) continue;
          if (val >= 0) {
            marks.push(...bar(i, posAcc, posAcc + val, seriesColor(j), step * 0.58, x(i), j, j >= 1));
            posAcc += val;
          } else {
            marks.push(...bar(i, negAcc, negAcc + val, seriesColor(j), step * 0.58, x(i), j, j >= 1));
            negAcc += val;
          }
        }
      } else {
        const val = bars[i]?.[0] ?? null;
        if (val !== null) {
          marks.push(
            ...bar(
              i,
              0,
              val,
              hist ? (hot === i ? PLOT_SERIES_PALETTE[0]! : PLOT_SERIES_PALETTE[3]!) : seriesColor(0),
              hist ? step - 1 : step * 0.62,
              x(i),
              0,
            ),
          );
        }
      }
    }
  }
  if (combo) drawLine(1, seriesColor(1));

  const children: (VNode | null)[] = [];
  if (defs) children.push(defs);
  for (let i = 0; i < grid.length; i++) children.push(grid[i]!);
  for (let i = 0; i < marks.length; i++) children.push(marks[i]!);
  children.push(cross(hot));

  return h(
    "svg",
    {
      class: "j3-plot-svg",
      viewBox: `0 0 ${width} ${hgt}`,
      "data-plot-left": String(left),
      "data-plot-right": String(right),
      "data-plot-width": String(width),
      "data-plot-count": String(items.length),
      "aria-hidden": "true",
    },
    children,
  );
}
