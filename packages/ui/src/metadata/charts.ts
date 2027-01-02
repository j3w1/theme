import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Chart and J3Sparkline metadata (C3 rows 15-16, v1.38 chart.js, chart-i4.js, plot.js, visuals.js).
// Warm-only series palette (colour.charts-no-blue, chart.style, star 314): no blue in charts.
export const CHART_SERIES_PALETTE = [
  "var(--color-v5-accent)",
  "var(--color-v5-gold)",
  "var(--color-v5-green)",
  "var(--color-v5-violet)",
  "var(--color-v5-bright)",
  "var(--color-v5-text)",
] as const;

export const PLOT_SERIES_PALETTE = [
  "var(--color-v5-money-in)",
  "var(--color-v5-money-out)",
  "var(--color-v5-violet)",
  "var(--color-v5-rose)",
  "var(--color-v5-heading)",
] as const;

/** Approved v5 series colour roles (warm/neutral only; raw CSS colour literals are ignored). */
export const CHART_COLOR_ROLES = {
  accent: "var(--color-v5-accent)",
  gold: "var(--color-v5-gold)",
  green: "var(--color-v5-green)",
  violet: "var(--color-v5-violet)",
  bright: "var(--color-v5-bright)",
  text: "var(--color-v5-text)",
  muted: "var(--color-v5-muted)",
  rose: "var(--color-v5-rose)",
  heading: "var(--color-v5-heading)",
  "money-in": "var(--color-v5-money-in)",
  "money-out": "var(--color-v5-money-out)",
} as const;

export type J3ChartColorRole = keyof typeof CHART_COLOR_ROLES;

/** Direct runtime v5 token dependencies referenced in SVG/inline styles (consumed by machine-export generation). */
export const CHART_RUNTIME_TOKENS = [
  "--color-v5-accent",
  "--color-v5-gold",
  "--color-v5-green",
  "--color-v5-violet",
  "--color-v5-bright",
  "--color-v5-text",
  "--color-v5-muted",
  "--color-v5-subtle",
  "--color-v5-rose",
  "--color-v5-heading",
  "--color-v5-edge",
  "--color-v5-line",
  "--color-v5-track",
  "--color-v5-canvas",
  "--color-v5-money-in",
  "--color-v5-money-out",
  "--color-v5-money-out-fill",
  "--color-v5-money-label",
] as const;

export const SPARKLINE_RUNTIME_TOKENS = [
  "--color-v5-accent",
  "--color-v5-gold",
  "--color-v5-green",
  "--color-v5-violet",
  "--color-v5-bright",
  "--color-v5-heading",
  "--color-v5-muted",
  "--color-v5-rose",
  "--color-v5-edge",
  "--color-v5-canvas",
  "--color-v5-money-in",
  "--color-v5-money-out",
  "--color-v5-money-out-fill",
  "--color-v5-money-label",
] as const;

export type J3ChartType =
  | "line"
  | "bar"
  | "area"
  | "forecast"
  | "sparkline"
  | "scatter"
  | "grouped"
  | "grouped-bar"
  | "donut"
  | "treemap"
  | "hbar"
  | "gauge"
  | "multi-line"
  | "combo"
  | "waterfall"
  | "stacked"
  | "histogram"
  | "candlestick";

export type J3ChartValuesMode = "all" | "none";

export interface J3ChartValueObject {
  readonly value?: number | null;
  readonly label?: string;
  readonly title?: string;
  readonly name?: string;
  readonly forecast?: number;
  readonly color?: J3ChartColorRole;
  readonly series?: number;
  readonly money?: string;
  readonly direction?: string;
  readonly detail?: string;
}

export type J3ChartValueEntry = number | null | J3ChartValueObject;

export interface J3ChartItemObject extends J3ChartValueObject {
  readonly track?: number;
  readonly bars?: readonly J3ChartValueEntry[];
  readonly values?: readonly J3ChartValueEntry[];
  readonly total?: boolean;
  readonly open?: number;
  readonly high?: number;
  readonly low?: number;
  readonly close?: number;
}

export type J3ChartItem = number | null | J3ChartItemObject | readonly J3ChartValueEntry[];

export type J3ChartSeries =
  | string
  | {
      readonly label?: string;
      readonly color?: J3ChartColorRole;
      readonly money?: string;
      readonly direction?: string;
    };

export interface J3ChartDetailSlotProps {
  readonly item: J3ChartItem | undefined;
  readonly index: number;
  readonly seriesIndex: number;
}

export interface J3ChartProps {
  /** Data points or grouped bar rows to plot. Empty arrays render J3EmptyState. */
  items?: readonly J3ChartItem[];
  /** Chart title and accessible slider/meter name. */
  label?: string;
  /** Chart structure: line, bar, area, forecast, sparkline, scatter, grouped, grouped-bar, donut, treemap, hbar, gauge, multi-line, combo, waterfall, stacked, histogram, or candlestick. */
  type?: J3ChartType;
  /** Explicit upper axis bound; defaults to the highest plotted value. */
  max?: number;
  /** Index from which line segments render as dashed forecast segments. */
  forecastFrom?: number;
  /** Unit suffix appended to spoken and tooltip readouts (e.g. "%" or "ms"). */
  unit?: string;
  /** Plot SVG height in pixels (minimum 44; defaults to 160, or 44 when compact). */
  height?: number;
  /** Compact inline mode without the plot header, table toggle, frame or axis row. */
  compact?: boolean;
  /** Treats each item as a grouped bar cluster. */
  grouped?: boolean;
  /** Series labels or descriptors for grouped and multi-series legends. */
  series?: readonly J3ChartSeries[];
  /** Value label visibility override on bar charts ("all" or "none"). */
  values?: J3ChartValuesMode;
  /** Explicitly show or hide value labels above bars (defaults to auto for <= 24 marks). */
  showValues?: boolean;
  /** Previous-period comparison series drawn as a thin dashed reference line on line/area charts. */
  comparison?: readonly J3ChartItem[];
  /** Draws Y-axis grid ticks and X-axis tick labels inside the SVG. */
  axis?: boolean;
  /** Draws a 3 px utilization track bar under each column when items carry track percentages. */
  track?: boolean;
  /** Renders J3Skeleton in place of the chart while data is loading. */
  loading?: boolean;
  /** Error message; renders J3ErrorState with a Retry action that emits retry. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3ChartEvents {
  select: [item: J3ChartItem, index: number, seriesIndex: number];
  retry: [];
}

export interface J3ChartSlots {
  detail?(props: J3ChartDetailSlotProps): unknown;
}

export type J3SparklineType = "line" | "bar" | "area";

export interface J3SparklineProps {
  /** Compact series values to render as an inline line, area or bar sparkline. */
  items?: readonly J3ChartItem[];
  /** Accessible name for the sparkline slider surface. */
  label?: string;
  /** Sparkline mark kind: "line" (default), "area" or "bar". */
  type?: J3SparklineType;
  /** Stretch the sparkline across the full width of its container instead of capping at 170 px. */
  full?: boolean;
  /** Approved v5 colour role for the sparkline series (arbitrary CSS colours are ignored). */
  color?: J3ChartColorRole;
  /** Renders J3Skeleton in place of the sparkline while data is loading. */
  loading?: boolean;
  /** Error message; renders J3ErrorState with a Retry action that emits retry. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3SparklineEvents {
  select: [item: J3ChartItem, index: number, seriesIndex: number];
  retry: [];
}

export type J3SparklineSlots = Record<never, never>;

const CHART_TYPE_UNION =
  '"line" | "bar" | "area" | "forecast" | "sparkline" | "scatter" | "grouped" | "grouped-bar" | "donut" | "treemap" | "hbar" | "gauge" | "multi-line" | "combo" | "waterfall" | "stacked" | "histogram" | "candlestick"';

export const chartMetadata = {
  props: {
    items: { required: false, type: "readonly J3ChartItem[]" },
    label: { required: false, type: "string" },
    type: { required: false, type: CHART_TYPE_UNION, default: "line" },
    max: { required: false, type: "number" },
    forecastFrom: { required: false, type: "number" },
    unit: { required: false, type: "string" },
    height: { required: false, type: "number" },
    compact: { required: false, type: "boolean", default: false },
    grouped: { required: false, type: "boolean", default: false },
    series: { required: false, type: "readonly J3ChartSeries[]" },
    values: { required: false, type: '"all" | "none"' },
    showValues: { required: false, type: "boolean" },
    comparison: { required: false, type: "readonly J3ChartItem[]" },
    axis: { required: false, type: "boolean", default: false },
    track: { required: false, type: "boolean", default: false },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    detail: { props: ["props: J3ChartDetailSlotProps"] },
  },
  events: {
    select: { payload: ["item: J3ChartItem", "index: number", "seriesIndex: number"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3ChartProps, J3ChartSlots, J3ChartEvents>;

export const sparklineMetadata = {
  props: {
    items: { required: false, type: "readonly J3ChartItem[]" },
    label: { required: false, type: "string" },
    type: { required: false, type: '"line" | "bar" | "area"', default: "line" },
    full: { required: false, type: "boolean", default: false },
    color: { required: false, type: "J3ChartColorRole" },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["item: J3ChartItem", "index: number", "seriesIndex: number"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3SparklineProps, J3SparklineSlots, J3SparklineEvents>;
