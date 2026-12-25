import { h, onBeforeUnmount, type InjectionKey, type VNode } from "vue";
import { moneyFill, numberText } from "./money";
import {
  CHART_COLOR_ROLES,
  CHART_SERIES_PALETTE,
  PLOT_SERIES_PALETTE,
  type J3ChartColorRole,
  type J3ChartItem,
  type J3ChartItemObject,
  type J3ChartSeries,
  type J3ChartType,
  type J3ChartValueEntry,
  type J3ChartValueObject,
} from "../metadata/charts";

/** Internal opt-in signal provided solely by J3Sparkline so plain J3Chart paint stays unchanged. */
export const SPARKLINE_HOST_KEY: InjectionKey<boolean> = Symbol("j3-sparkline-host");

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

/** Only bar, grouped, and grouped-bar render grouped bar clusters in CoreChart. */
export function isGroupedBarChart(type: J3ChartType, grouped?: boolean): boolean {
  return type === "grouped" || type === "grouped-bar" || (Boolean(grouped) && type === "bar");
}

/** True only for chart types whose geometry renders multiple series. */
export function isMultiSeriesChart(type: J3ChartType, grouped?: boolean): boolean {
  return MULTI_CHART_TYPES.includes(type) || isGroupedBarChart(type, grouped);
}

export const BAR_PATTERN_COUNT = 8;

export const SERIES_DASH_PATTERNS = [
  undefined,
  "6 3",
  "2 3",
  "8 3 2 3",
  "10 3 2 3 2 3",
  "4 2 1 2",
  "12 4",
] as const;

export const SERIES_MARKER_SHAPES = [
  "circle",
  "square",
  "diamond",
  "triangle",
  "triangle-down",
  "cross",
] as const;
export type SeriesMarkerShape = (typeof SERIES_MARKER_SHAPES)[number];

export function seriesDashPattern(seriesIndex: number): string | undefined {
  return SERIES_DASH_PATTERNS[seriesIndex % SERIES_DASH_PATTERNS.length];
}

export function seriesMarkerShape(seriesIndex: number): SeriesMarkerShape {
  return SERIES_MARKER_SHAPES[seriesIndex % SERIES_MARKER_SHAPES.length]!;
}

/** Colour roles that look like another role, mapped to that role. The chart test compares this list with the tokens. */
const SAME_CHART_COLOR: Readonly<Record<string, string>> = {
  "var(--color-v5-money-in)": "var(--color-v5-green)",
  "var(--color-v5-rose)": "var(--color-v5-text)",
  "var(--color-v5-money-label)": "var(--color-v5-muted)",
  // Nearly equal, not the same: two reds that readers cannot tell apart (A370). The only such pair.
  "var(--color-v5-money-out-fill)": "var(--color-v5-accent)",
};

/** True when two of the colours look the same, so the series that have them need numbers (A309, D-092). */
export function colorsRepeat(colors: readonly string[]): boolean {
  return new Set(colors.map((color) => SAME_CHART_COLOR[color] ?? color)).size < colors.length;
}

export const MIN_POSITIVE_WEIGHT = 1e-5;
export const ZERO_FALLBACK_WEIGHT = 1e-6;
export const MAX_SVG_DIMENSION = 16384;

/** Formats a non-negative finite number as a plain non-scientific decimal string for CSS flex-grow (safe in jsdom/cssstyle). */
export function formatCssFlexGrow(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  const str = String(n);
  if (!/[eE]/.test(str)) return str;
  if (n < 1) {
    const match = str.match(/^(\d+(?:\.\d+)?)[eE]-(\d+)$/);
    if (match) {
      const exp = Number(match[2]);
      const raw = match[1]!;
      const dotIdx = raw.indexOf(".");
      const digits = dotIdx === -1 ? raw : raw.replace(".", "");
      const intLen = dotIdx === -1 ? raw.length : dotIdx;
      const zeros = exp - intLen;
      if (zeros >= 0) {
        return `0.${"0".repeat(zeros)}${digits}`.replace(/\.?0+$/, "") || "0";
      }
    }
    const decimals = Math.min(20, Math.max(6, Math.ceil(-Math.log10(n)) + 4));
    return n.toFixed(decimals).replace(/\.?0+$/, "") || "0";
  }
  return String(Math.min(n, 1e15));
}

/** Validates and clamps an SVG pixel dimension to [min, MAX_SVG_DIMENSION], falling back when non-finite or <= 0. */
export function sanitizeSvgDimension(raw: unknown, fallback: number, min: number): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  const valid = Number.isFinite(n) && n > 0 ? n : fallback;
  return Math.min(MAX_SVG_DIMENSION, Math.max(min, valid));
}

/** Normalizes non-negative sibling weights monotonically across the full positive IEEE-754 range so positive entries stay >= MIN_POSITIVE_WEIGHT (strictly above ZERO_FALLBACK_WEIGHT), ratios above the floor stay exact, sum >= 1, and outputs stay finite. */
export function normalizeFlexWeights(rawWeights: readonly number[]): number[] {
  let maxPos = 0;
  for (let i = 0; i < rawWeights.length; i++) {
    const w = rawWeights[i]!;
    if (Number.isFinite(w) && w > maxPos) maxPos = w;
  }
  if (maxPos <= 0) return rawWeights.map(() => 1);
  return rawWeights.map((w) => {
    if (!Number.isFinite(w) || w <= 0) return ZERO_FALLBACK_WEIGHT;
    return Math.max(w / maxPos, MIN_POSITIVE_WEIGHT);
  });
}

export interface ResolvedStackBarEntry<T> {
  readonly item: T;
  readonly index: number;
  readonly numeric: number;
  readonly positive: number;
}

export interface ResolvedStackBarScale<T> {
  readonly entries: ResolvedStackBarEntry<T>[];
  readonly validMax: number | null;
  readonly maxPositive: number;
  readonly hasPositive: boolean;
  readonly scale: number;
  readonly scaledDenom: number;
}

/** Overflow-safe O(n) iterative scaling for J3StackBar across arbitrary finite numbers and huge arrays (never spreads onto the call stack). */
export function resolveStackBarScale<T>(items: readonly T[] | undefined, max?: number): ResolvedStackBarScale<T> {
  const list = Array.isArray(items) ? items : [];
  const rawMax = finiteNumber(max);
  const validMax = rawMax !== null && rawMax > 0 ? rawMax : null;
  let maxPositive = validMax ?? 0;
  let hasPositive = false;
  const entries: ResolvedStackBarEntry<T>[] = [];

  for (let i = 0; i < list.length; i++) {
    if (!(i in list) || list[i] == null) continue;
    const item = list[i]!;
    const v = finiteValue(item);
    const numeric = v ?? 0;
    const positive = v !== null && v > 0 ? v : 0;
    entries.push({ item, index: i, numeric, positive });
    if (positive > 0) {
      hasPositive = true;
      if (positive > maxPositive) maxPositive = positive;
    }
  }

  const scale = maxPositive > 0 ? maxPositive : 1;
  let scaledSum = 0;
  for (let i = 0; i < entries.length; i++) {
    scaledSum += entries[i]!.positive / scale;
  }
  const scaledMax = validMax !== null ? validMax / scale : 0;
  const scaledDenom = Math.max(scaledSum, scaledMax) || 1;
  return { entries, validMax, maxPositive, hasPositive, scale, scaledDenom };
}

export function finiteNumber(raw: unknown): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function finiteValue(x: unknown): number | null {
  return finiteNumber(isValueObject(x) ? x.value : x);
}

/** Overflow-safe normalized ratio (value - low) / (high - low) for any finite range including ±Number.MAX_VALUE. */
export function domainRatio(value: number, low: number, high: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(low) || !Number.isFinite(high)) return 0;
  const rawSpan = high - low;
  if (Number.isFinite(rawSpan)) {
    if (rawSpan === 0) return 0;
    const diff = value - low;
    if (Number.isFinite(diff)) {
      const ratio = diff / rawSpan;
      if (Number.isFinite(ratio)) return ratio;
    }
  }
  const halfSpan = high / 2 - low / 2;
  if (!Number.isFinite(halfSpan) || halfSpan === 0) return 0;
  const r = (value / 2 - low / 2) / halfSpan;
  return Number.isFinite(r) ? r : 0;
}

const COMPACT_UNITS: readonly [number, string][] = [
  [1e12, "T"],
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "K"],
];

function formatSciTick(v: number, scale: number, maxChars: number): string {
  if (!Number.isFinite(v) || !Number.isFinite(scale) || scale <= 0) return "—";
  if (v === 0) return "0";
  const sign = v < 0 ? "−" : "";
  const log10Val = Math.log10(Math.abs(v)) + Math.log10(scale);
  if (!Number.isFinite(log10Val)) return "—";
  for (const [dec, plusSign] of [
    [2, true],
    [1, true],
    [0, true],
    [1, false],
    [0, false],
  ] as const) {
    let exp = Math.floor(log10Val);
    let rounded = Number(Math.pow(10, log10Val - exp).toFixed(dec));
    if (rounded >= 10) {
      rounded /= 10;
      exp += 1;
    }
    const mantissa = dec > 0 ? rounded.toFixed(dec).replace(/\.?0+$/, "") : String(Math.round(rounded));
    const expStr = exp >= 0 ? (plusSign ? `+${exp}` : `${exp}`) : String(exp);
    const out = `${sign}${mantissa}e${expStr}`;
    if (out.length <= maxChars || (dec === 0 && !plusSign)) return out;
  }
  return "—";
}

/** Formats a tick in original source units, compacting huge/tiny or overly wide values to fit maxChars. */
export function formatScaledTick(v: number, scale = 1, digits?: number, maxChars = Infinity): string {
  if (!Number.isFinite(v) || !Number.isFinite(scale) || scale <= 0) return "—";
  if (v === 0) return "0";
  const limit = Number.isFinite(maxChars) ? Math.max(1, Math.floor(maxChars)) : Infinity;
  if (scale !== 1) return formatSciTick(v, scale, limit);
  const abs = Math.abs(v);
  if (abs >= 1e15 || abs < 1e-6) {
    return formatSciTick(v, 1, limit);
  }
  const full = numberText(v, digits);
  if (full.length <= limit) return full;
  const sign = v < 0 ? "−" : "";
  if (abs >= 1e3) {
    for (let i = 0; i < COMPACT_UNITS.length; i++) {
      const [div, suffix] = COMPACT_UNITS[i]!;
      if (abs >= div) {
        const scaled = abs / div;
        for (const dec of [1, 0] as const) {
          const r = Number(scaled.toFixed(dec));
          if (r >= 1000 && i > 0) {
            const [nextDiv, nextSuffix] = COMPACT_UNITS[i - 1]!;
            const nextBody =
              dec > 0
                ? Number((abs / nextDiv).toFixed(dec))
                    .toFixed(dec)
                    .replace(/\.?0+$/, "")
                : String(Math.round(abs / nextDiv));
            const nextCand = `${sign}${nextBody}${nextSuffix}`;
            if (nextCand.length <= limit) return nextCand;
          }
          const body = dec > 0 ? r.toFixed(dec).replace(/\.?0+$/, "") : String(Math.round(r));
          const cand = `${sign}${body}${suffix}`;
          if (cand.length <= limit) return cand;
        }
        break;
      }
    }
  }
  if (abs >= 1) {
    if (digits !== undefined && digits > 0) {
      for (let d = digits - 1; d >= 0; d--) {
        const cand = numberText(v, d);
        if (cand.length <= limit) return cand;
      }
    } else if (!Number.isInteger(v)) {
      for (const d of [2, 1, 0] as const) {
        const cand = numberText(v, d);
        if (cand.length <= limit) return cand;
      }
    }
  }
  return formatSciTick(v, 1, limit);
}

export const AXIS_CHAR_WIDTH_RATIO = 0.66;
export const WIDE_CHAR_EM_WIDTH = 1.12;
/** Colour emoji fonts advance further than CJK fonts: Noto Color Emoji 1.27em at 11 px, Segoe UI Emoji about 1.37em. */
export const EMOJI_EM_WIDTH = 1.38;
export const ELLIPSIS_EM_WIDTH = 1.0;

/** Default-emoji symbols only: text-presentation symbols such as U+2713 are not matched. */
const EMOJI_PRESENTATION = /\p{Emoji_Presentation}/u;

/**
 * Emoji are the U+1F000 to U+1FFFF blocks and BMP symbols with default emoji presentation. Wide is the rest of
 * East Asian Width W and F (Unicode 16), taken by block so unassigned gaps count as wide. Everything
 * else, including ambiguous-width and text-presentation symbols, is narrow.
 */
function codePointEmWidth(cp: number): number {
  if (cp === 0x2026) return ELLIPSIS_EM_WIDTH;
  if (cp < 0x1100) return AXIS_CHAR_WIDTH_RATIO;
  if (
    (cp >= 0x1f000 && cp <= 0x1ffff) ||
    (cp >= 0x231a && cp <= 0x2b55 && EMOJI_PRESENTATION.test(String.fromCodePoint(cp)))
  ) {
    return EMOJI_EM_WIDTH;
  }
  if (
    cp <= 0x115f ||
    cp === 0x2329 ||
    cp === 0x232a ||
    (cp >= 0x2630 && cp <= 0x2637) ||
    (cp >= 0x268a && cp <= 0x268f) ||
    (cp >= 0x2e80 && cp <= 0xa4cf) ||
    (cp >= 0xa960 && cp <= 0xa97c) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe10 && cp <= 0xfe6f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x16fe0 && cp <= 0x18dff) ||
    (cp >= 0x1aff0 && cp <= 0x1b2ff) ||
    (cp >= 0x1d300 && cp <= 0x1d376) ||
    cp >= 0x20000
  ) {
    return WIDE_CHAR_EM_WIDTH;
  }
  return AXIS_CHAR_WIDTH_RATIO;
}

/** Estimates rendered SVG text width in em units, reserving conservative width for CJK/Hangul/full-width/emoji glyphs. */
export function estimateTextEmWidth(text: string): number {
  let narrow = 0;
  let wide = 0;
  let emoji = 0;
  let ellipsis = 0;
  for (const ch of String(text ?? "")) {
    const w = codePointEmWidth(ch.codePointAt(0)!);
    if (w === ELLIPSIS_EM_WIDTH) ellipsis += 1;
    else if (w === WIDE_CHAR_EM_WIDTH) wide += 1;
    else if (w === EMOJI_EM_WIDTH) emoji += 1;
    else narrow += 1;
  }
  return (
    narrow * AXIS_CHAR_WIDTH_RATIO +
    wide * WIDE_CHAR_EM_WIDTH +
    emoji * EMOJI_EM_WIDTH +
    ellipsis * ELLIPSIS_EM_WIDTH
  );
}

/** The room inside a gauge's ring: 151 units at the reading's line, 7.2 per character at 12 px. Wide characters and emoji count two. */
const GAUGE_RING_CHARS = 20;

function fitsGaugeRing(text: string): boolean {
  let used = 0;
  for (const ch of text) used += ch !== "…" && codePointEmWidth(ch.codePointAt(0)!) > AXIS_CHAR_WIDTH_RATIO ? 2 : 1;
  return used <= GAUGE_RING_CHARS;
}

/** Truncates visible SVG text with an ellipsis so its estimated em width never exceeds maxEm. */
export function truncateTextToEmWidth(raw: string, maxEm: number): string {
  const str = String(raw ?? "");
  if (Number.isNaN(maxEm) || maxEm <= 0) return "";
  if (!Number.isFinite(maxEm)) return str;
  if (estimateTextEmWidth(str) <= maxEm + 1e-9) return str;
  if (maxEm + 1e-9 < ELLIPSIS_EM_WIDTH) return "";
  const budget = maxEm - ELLIPSIS_EM_WIDTH + 1e-9;
  let used = 0;
  let out = "";
  for (const ch of str) {
    const w = codePointEmWidth(ch.codePointAt(0)!);
    if (used + w > budget) break;
    out += ch;
    used += w;
  }
  return `${out.trimEnd()}…`;
}

/** Overflow-safe linear interpolation between finite low and high for t in [0, 1]. */
export function domainLerp(low: number, high: number, t: number): number {
  if (t <= 0) return low;
  if (t >= 1) return high;
  const rawSpan = high - low;
  if (Number.isFinite(rawSpan)) {
    const v = low + rawSpan * t;
    if (Number.isFinite(v)) return v;
  }
  const v = low * (1 - t) + high * t;
  return Number.isFinite(v) ? v : 0;
}

export function roundTick(v: number): number {
  const scaled = v * 10;
  return Number.isFinite(scaled) ? Math.round(scaled) / 10 : v;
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
    return [x];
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

/** True when two bars of one group are painted alike, also by the money or colour of an item or a single value. */
export function groupedBarColorsRepeat(items: readonly J3ChartItem[], series: readonly J3ChartSeries[]): boolean {
  return items.some((item) => {
    const itemFill = isItemObject(item) ? moneyFill(item) : null;
    const colors: string[] = [];
    seriesValues(item).forEach((v, j) => {
      if (finiteValue(v) === null) return;
      colors.push(
        moneyFill(isValueObject(v) ? v : null) || seriesMoneyFill(series[j]) || itemFill || paintSeries(v, j, series[j]),
      );
    });
    return colorsRepeat(colors);
  });
}

/** SVG hatch/crosshatch patterns for multi-series bars (seriesIndex >= 1), shown in forced colours only: elsewhere a hatch means forecast (A309). */
export function seriesPatternVariant(seriesIndex: number): number {
  if (seriesIndex < 1) return 0;
  return ((seriesIndex - 1) % BAR_PATTERN_COUNT) + 1;
}

export function seriesPatternId(prefix: string, seriesIndex: number): string | null {
  const variant = seriesPatternVariant(seriesIndex);
  return variant > 0 ? `${prefix}-s${variant}` : null;
}

export function seriesPatternNode(id: string, seriesIndex: number): VNode | null {
  const variant = seriesPatternVariant(seriesIndex);
  if (variant < 1) return null;
  const strokeProps = {
    class: "j3-chart-pattern-line",
    stroke: "var(--color-v5-canvas)",
    "stroke-width": 1.25,
    "stroke-opacity": 0.65,
  };
  if (variant === 1) {
    return h("pattern", { id, width: 6, height: 6, patternUnits: "userSpaceOnUse" }, h("path", { d: "M0 6 6 0", ...strokeProps }));
  }
  if (variant === 2) {
    return h("pattern", { id, width: 6, height: 6, patternUnits: "userSpaceOnUse" }, h("path", { d: "M0 0 6 6", ...strokeProps }));
  }
  if (variant === 3) {
    return h("pattern", { id, width: 6, height: 6, patternUnits: "userSpaceOnUse" }, [
      h("path", { d: "M0 6 6 0", ...strokeProps }),
      h("path", { d: "M0 0 6 6", ...strokeProps }),
    ]);
  }
  if (variant === 4) {
    return h("pattern", { id, width: 6, height: 6, patternUnits: "userSpaceOnUse" }, h("path", { d: "M0 3 H6", ...strokeProps }));
  }
  if (variant === 5) {
    return h("pattern", { id, width: 6, height: 6, patternUnits: "userSpaceOnUse" }, h("path", { d: "M3 0 V6", ...strokeProps }));
  }
  if (variant === 6) {
    return h("pattern", { id, width: 6, height: 6, patternUnits: "userSpaceOnUse" }, [
      h("path", { d: "M0 3 H6", ...strokeProps }),
      h("path", { d: "M3 0 V6", ...strokeProps }),
    ]);
  }
  if (variant === 7) {
    return h("pattern", { id, width: 8, height: 6, patternUnits: "userSpaceOnUse" }, h("path", { d: "M0 4.5 L4 1.5 L8 4.5", fill: "none", ...strokeProps }));
  }
  return h("pattern", { id, width: 8, height: 8, patternUnits: "userSpaceOnUse" }, [
    h("path", { d: "M1 2 H4", ...strokeProps }),
    h("path", { d: "M5 6 H8", ...strokeProps }),
  ]);
}

export function seriesPatternNodes(prefix: string): VNode[] {
  return Array.from({ length: BAR_PATTERN_COUNT }, (_, idx) => {
    const variant = idx + 1;
    return seriesPatternNode(`${prefix}-s${variant}`, variant)!;
  });
}

/** Distinct marker geometry per series (circle, square, diamond, triangle, triangle-down, cross) so isolated points stay distinguishable in forced colors. */
export function seriesMarkerNode(
  seriesIndex: number,
  cx: number,
  cy: number,
  r: number,
  color: string,
  extraProps: Record<string, unknown> = {},
): VNode {
  const shape = seriesMarkerShape(seriesIndex);
  const common = {
    class: "j3-plot-mark",
    fill: seriesIndex === 0 ? color : "var(--color-v5-canvas)",
    stroke: seriesIndex === 0 ? undefined : color,
    "stroke-width": seriesIndex === 0 ? undefined : 1.75,
    "data-series": seriesIndex,
    "data-marker": shape,
    ...extraProps,
  };
  if (shape === "circle") {
    return h("circle", { cx, cy, r, ...common });
  }
  if (shape === "square") {
    const s = r * 0.85;
    return h("rect", { x: cx - s, y: cy - s, width: s * 2, height: s * 2, ...common });
  }
  if (shape === "diamond") {
    const d = r * 1.15;
    return h("polygon", {
      points: `${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}`,
      ...common,
    });
  }
  if (shape === "triangle") {
    const d = r * 1.15;
    return h("polygon", {
      points: `${cx},${cy - d} ${cx + d},${cy + d * 0.85} ${cx - d},${cy + d * 0.85}`,
      ...common,
    });
  }
  if (shape === "triangle-down") {
    const d = r * 1.15;
    return h("polygon", {
      points: `${cx},${cy + d} ${cx + d},${cy - d * 0.85} ${cx - d},${cy - d * 0.85}`,
      ...common,
    });
  }
  const s = r * 0.95;
  return h("path", {
    d: `M${cx - s} ${cy - s} L${cx + s} ${cy + s} M${cx + s} ${cy - s} L${cx - s} ${cy + s}`,
    ...common,
    fill: "none",
    stroke: color,
    "stroke-width": 1.75,
    "stroke-linecap": "round",
  });
}

/** Inline mini SVG legend swatch with the bar pattern or line dash + marker, shown in forced colours only. */
export function renderLegendSwatch(entry: PlotLegendEntry, patternPrefix: string): VNode {
  if (entry.kind === "line") {
    const dash = seriesDashPattern(entry.seriesIndex);
    const shape = seriesMarkerShape(entry.seriesIndex);
    return h(
      "svg",
      {
        class: ["j3-plot-swatch", "j3-plot-swatch--line"],
        viewBox: "0 0 24 12",
        width: 24,
        height: 12,
        "data-series": entry.seriesIndex,
        "data-swatch": "line",
        "data-marker": shape,
        "data-dash": dash ?? "solid",
        "aria-hidden": "true",
      },
      [
        h("line", {
          class: "j3-plot-line",
          x1: 1,
          y1: 6,
          x2: 23,
          y2: 6,
          stroke: entry.color,
          "stroke-width": 2,
          "stroke-dasharray": dash,
          "data-series": entry.seriesIndex,
        }),
        seriesMarkerNode(entry.seriesIndex, 12, 6, 3, entry.color),
      ],
    );
  }
  const variant = seriesPatternVariant(entry.seriesIndex);
  const patId = variant > 0 ? `${patternPrefix}-key-s${entry.seriesIndex}` : null;
  const patNode = patId ? seriesPatternNode(patId, entry.seriesIndex) : null;
  return h(
    "svg",
    {
      class: ["j3-plot-swatch", "j3-plot-swatch--bar"],
      viewBox: "0 0 18 12",
      width: 18,
      height: 12,
      "data-series": entry.seriesIndex,
      "data-swatch": "bar",
      "data-pattern": variant > 0 ? `s${variant}` : "solid",
      "aria-hidden": "true",
    },
    [
      patNode ? h("defs", [patNode]) : null,
      h("rect", {
        class: "j3-chart-bar",
        x: 1,
        y: 1,
        width: 16,
        height: 10,
        rx: 1.5,
        fill: entry.color,
        "data-series": entry.seriesIndex,
      }),
      patId
        ? h("rect", {
            class: "j3-chart-pattern",
            x: 1,
            y: 1,
            width: 16,
            height: 10,
            rx: 1.5,
            fill: `url(#${patId})`,
            "data-series": entry.seriesIndex,
          })
        : null,
    ],
  );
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
    if (e.button !== 0 || active.size > 0) return false;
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
  return h("text", { x, y, "text-anchor": anchor, direction: "ltr", fill: ink, "font-size": size }, String(s));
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
    values?: readonly (number | null)[];
  },
  onSelect: (item: J3ChartItem, index: number, seriesIndex: number) => void,
  selectableAttr: string,
  options?: {
    caption?: VNode | null;
    onActive?: (index: number) => void;
  },
): VNode | null {
  const data = p.items || [];
  const unit = p.unit || "";
  const resolvedValue = (i: number): number | null =>
    p.values ? (p.values[i] ?? null) : finiteValue(data[i]);

  if (p.type === "hbar") {
    let minVal = Infinity;
    let maxVal = -Infinity;
    for (let i = 0; i < data.length; i++) {
      const fv = resolvedValue(i);
      if (fv !== null) {
        if (fv < minVal) minVal = fv;
        if (fv > maxVal) maxVal = fv;
      }
    }
    const validMax = finiteNumber(p.max);
    const hasFinite = Number.isFinite(minVal) && Number.isFinite(maxVal);
    const hasNegative = hasFinite && minVal < 0;
    const positiveMax = validMax !== null && validMax > 0 ? validMax : Math.max(1, hasFinite ? maxVal : 1);
    const signedMin = hasNegative ? Math.min(0, minVal) : 0;
    const signedMax = hasNegative ? (validMax !== null ? Math.max(0, validMax) : Math.max(0, maxVal)) : positiveMax;
    const zeroPct = hasNegative ? bounded(domainRatio(0, signedMin, signedMax) * 100, 100, 0) : 0;

    return h(
      "figure",
      {
        class: ["j3-chart", "j3-chart-hbar", { "j3-chart--compact": Boolean(p.compact) }],
        "data-j3-cmp": "J3Chart",
        "data-j3-selectable": selectableAttr,
      },
      [
        options?.caption ?? null,
        h(
          "div",
          { class: "j3-hbars", role: "group", "aria-label": p.label || "Horizontal bar chart" },
          data.map((x, i) => {
            const obj = isItemObject(x) ? x : null;
            const name = obj?.label ?? String(i + 1);
            const fv = resolvedValue(i);
            const fill = moneyFill(obj) || resolveChartColor(obj?.color);
            // A bar without its own colour gets rose from the stylesheet, so the hover rule still reaches it.
            const own: Record<string, string> = fill ? { background: fill } : {};
            let barStyle: Record<string, string>;
            let isNeg = false;
            if (hasNegative) {
              if (fv === null) {
                barStyle = { width: "0%", marginInlineStart: `${zeroPct}%`, ...own };
              } else {
                const clamped = bounded(fv, signedMax, signedMin);
                const valPct = bounded(domainRatio(clamped, signedMin, signedMax) * 100, 100, 0);
                const leftPct = Math.min(zeroPct, valPct);
                const widthPct = Math.abs(valPct - zeroPct);
                isNeg = fv < 0;
                barStyle = { width: `${widthPct}%`, marginInlineStart: `${leftPct}%`, ...own };
              }
            } else {
              const clamped = fv !== null ? bounded(fv, positiveMax, 0) : 0;
              const pct = fv !== null ? bounded(domainRatio(clamped, 0, positiveMax) * 100, 100, 0) : 0;
              barStyle = { width: `${pct}%`, ...own };
            }
            return h(
              "button",
              {
                type: "button",
                class: "j3-hbar",
                onFocus: () => options?.onActive?.(i),
                onBlur: () => options?.onActive?.(-1),
                onPointerenter: () => options?.onActive?.(i),
                onPointerleave: () => options?.onActive?.(-1),
                onKeydown: (e: KeyboardEvent) => {
                  if (e.key === "Escape") {
                    options?.onActive?.(-1);
                    return;
                  }
                  const target = e.currentTarget as HTMLElement | null;
                  const parent = target?.parentElement;
                  navigation(e, i, data.length, (k) => {
                    (parent?.children[k] as HTMLElement | undefined)?.focus();
                  });
                },
                onClick: () => {
                  options?.onActive?.(i);
                  onSelect(x, i, 0);
                },
              },
              [
                h("span", { class: "j3-hbar-name" }, name),
                h(
                  "span",
                  { class: ["j3-hbar-track", { "j3-hbar-track--signed": hasNegative }], "aria-hidden": "true" },
                  [
                    hasNegative
                      ? h("span", { class: "j3-hbar-zero", style: { insetInlineStart: `${zeroPct}%` } })
                      : null,
                    h("i", {
                      "data-negative": isNeg ? "true" : undefined,
                      style: barStyle,
                    }),
                  ],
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
    const fv = resolvedValue(0);
    const hasValue = fv !== null;
    const validMax = finiteNumber(p.max);
    const maximum = validMax !== null && validMax > 0 ? validMax : 100;
    const min = 0;
    const clampedValue = hasValue ? bounded(fv, maximum, min) : null;
    const frac = hasValue ? bounded(domainRatio(clampedValue!, min, maximum), 1, 0) : 0;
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
    const rawPct = hasValue ? (fv / maximum) * 100 : null;
    const pctText = !hasValue
      ? "—"
      : rawPct !== null && Number.isFinite(rawPct) && Math.abs(rawPct) <= 9999
        ? `${numberText(Math.floor(rawPct))}%`
        : `${Math.floor(frac * 100)}%`;
    const customDetail = isItemObject(first) && first.detail ? String(first.detail) : null;
    const readingText = customDetail ?? (hasValue ? `${numberText(fv)} / ${withUnit(maximum, unit)}` : null);
    const readingInside = readingText !== null && fitsGaugeRing(readingText);
    const valueText = !hasValue
      ? undefined
      : customDetail
        ? `${withUnit(fv, unit)} · ${customDetail}`
        : `${numberText(fv)} / ${withUnit(maximum, unit)}`;
    const baseLabel = p.label || "Gauge";
    const svgAttrs = hasValue
      ? {
          viewBox: "0 0 220 160",
          role: "meter",
          "aria-label": baseLabel,
          "aria-valuenow": clampedValue,
          "aria-valuemin": min,
          "aria-valuemax": maximum,
          "aria-valuetext": valueText,
        }
      : {
          viewBox: "0 0 220 160",
          role: "img",
          // An image hides the text inside it, so its name carries that detail.
          "aria-label": [baseLabel, "No data", readingInside ? readingText : null].filter(Boolean).join(" · "),
          "data-gauge-state": "missing",
        };
    return h(
      "figure",
      {
        class: ["j3-chart", "j3-chart-gauge", { "j3-chart--compact": Boolean(p.compact) }],
        "data-j3-cmp": "J3Chart",
        "data-j3-selectable": selectableAttr,
      },
      [
        h("svg", svgAttrs, [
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
          svgText(cx, cy + 4, pctText, "middle", "var(--color-v5-heading)", 24),
          readingInside ? svgText(cx, cy + 26, readingText, "middle", "var(--color-v5-text)", 12) : null,
        ]),
        readingText !== null && !readingInside ? h("figcaption", { class: "j3-chart-gauge-meta" }, readingText) : null,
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
  readonly kind: "bar" | "line";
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
  readonly waterfallScale: number;
  readonly describe: (index: number) => string;
}

export interface CoreExtents {
  readonly minVal: number;
  readonly maxVal: number;
  readonly donutScale: number;
  readonly donutScaledTotal: number;
  readonly maxDigits: number;
}

/** Iterative, overflow-safe domain and donut-share scan (never uses argument spreads). */
export function computeCoreExtents(
  cells: readonly { v: J3ChartValueEntry; num: number | null }[],
): CoreExtents {
  let minVal = Infinity;
  let maxVal = -Infinity;
  let maxPos = 0;
  let maxDigits = 1;
  for (let k = 0; k < cells.length; k++) {
    const entry = cells[k]!;
    const fv = entry.num;
    if (fv !== null) {
      if (fv < minVal) minVal = fv;
      if (fv > maxVal) maxVal = fv;
      if (fv > maxPos) maxPos = fv;
      const dLen =
        Math.abs(fv) >= 1e15 || (fv !== 0 && Math.abs(fv) < 1e-6)
          ? formatScaledTick(fv).length
          : numberText(fv).length;
      if (dLen > maxDigits) maxDigits = dLen;
    }
    if (isValueObject(entry.v)) {
      const fc = finiteNumber(entry.v.forecast);
      if (fc !== null) {
        if (fc < minVal) minVal = fc;
        if (fc > maxVal) maxVal = fc;
      }
    }
  }
  const donutScale = maxPos > 0 ? maxPos : 1;
  let donutScaledTotal = 0;
  if (maxPos > 0) {
    for (let k = 0; k < cells.length; k++) {
      const fv = cells[k]!.num;
      if (fv !== null && fv > 0) donutScaledTotal += fv / donutScale;
    }
  }
  return { minVal, maxVal, donutScale, donutScaledTotal, maxDigits };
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
  const unitSuffix = unit?.trim() || "";
  const fmtVal = (v: number | null): string => (v === null ? "—" : unitSuffix ? withUnit(v, unitSuffix) : numeric(v));
  const colWithUnit = (name: string): string => (unitSuffix ? `${name} (${unitSuffix})` : name);
  const special = SPECIAL_CHART_TYPES.includes(type);
  const multi = isMultiSeriesChart(type, grouped);

  if (type === "gauge") {
    const hasFirst = items.length > 0;
    const first = hasFirst ? items[0]! : undefined;
    const label = hasFirst ? plotName(first!, 0) : "";
    const fv = hasFirst ? finiteValue(first) : null;
    const labels = hasFirst ? [label] : [];
    const columns = ["Period", colWithUnit("Value")];
    const rows: (string | number | null)[][] = hasFirst ? [[label, fv]] : [];
    const describe = (k: number): string => {
      if (k !== 0 || !hasFirst) return "";
      return `${label} · ${fv === null ? "No data" : fmtVal(fv)}`;
    };
    return {
      labels,
      columns,
      rows,
      legend: [],
      seriesCount: 1,
      bars: hasFirst ? [[fv]] : [],
      candles: [],
      waterfallSteps: [],
      waterfallScale: 1,
      describe,
    };
  }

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
    const columns = ["Period", colWithUnit("Open"), colWithUnit("High"), colWithUnit("Low"), colWithUnit("Close")];
    const describe = (k: number): string => {
      const c = candles[k];
      if (!c) return "";
      return `${c.label} · Open ${fmtVal(c.open)} · High ${fmtVal(c.high)} · Low ${fmtVal(c.low)} · Close ${fmtVal(c.close)}`;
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
      waterfallScale: 1,
      describe,
    };
  }

  if (type === "waterfall") {
    const rawValues: (number | null)[] = new Array(items.length);
    const isTotals: boolean[] = new Array(items.length);
    const rows: (string | number | null)[][] = new Array(items.length);
    let probe = 0;
    let overflowed = false;
    let maxAbs = 0;

    for (let i = 0; i < items.length; i++) {
      const it = items[i]!;
      const label = plotName(it, i);
      labels[i] = label;
      const value = finiteValue(it);
      const isTotal = isItemObject(it) && Boolean(it.total);
      rawValues[i] = value;
      isTotals[i] = isTotal;
      if (value !== null) {
        const abs = Math.abs(value);
        if (abs > maxAbs) maxAbs = abs;
        const next = (isTotal ? 0 : probe) + value;
        if (!Number.isFinite(next)) overflowed = true;
        else probe = next;
      }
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

    const waterfallScale = overflowed && maxAbs > 0 ? maxAbs : 1;
    const waterfallSteps: NormalizedWaterfallStep[] = new Array(items.length);
    let running = 0;
    for (let i = 0; i < items.length; i++) {
      const value = rawValues[i]!;
      const isTotal = isTotals[i]!;
      const scaled = value === null ? null : value / waterfallScale;
      const from = isTotal ? 0 : running;
      const to = scaled === null ? running : from + scaled;
      running = to;
      waterfallSteps[i] = { label: labels[i]!, value, isTotal, from, to };
    }

    const legend: PlotLegendEntry[] = [
      { label: "Increase", color: PLOT_SERIES_PALETTE[0]!, seriesIndex: 0, kind: "bar" },
      { label: "Decrease", color: PLOT_SERIES_PALETTE[1]!, seriesIndex: 1, kind: "bar" },
      { label: "Total", color: PLOT_SERIES_PALETTE[3]!, seriesIndex: 2, kind: "bar" },
    ];
    const columns = ["Period", colWithUnit("Increase"), colWithUnit("Decrease"), colWithUnit("Total")];
    const describe = (k: number): string => {
      const step = waterfallSteps[k];
      if (!step) return "";
      if (step.value === null) return `${step.label} · No data`;
      if (step.isTotal) return `${step.label} · Total ${fmtVal(step.value)}`;
      if (step.value < 0) return `${step.label} · Decrease ${fmtVal(step.value)}`;
      return `${step.label} · Increase ${fmtVal(step.value)}`;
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
      waterfallScale,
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
    if (type === "combo" && seriesCount > 2) {
      seriesCount = 2;
    }
  }

  const bars: (number | null)[][] = new Array(items.length);
  const rows: (string | number | null)[][] = new Array(items.length);
  for (let i = 0; i < items.length; i++) {
    const it = items[i]!;
    const label = plotName(it, i);
    labels[i] = label;
    const normalizedRow: (number | null)[] = new Array(seriesCount);
    if (multi) {
      const rawVals = seriesValues(it);
      for (let j = 0; j < seriesCount; j++) {
        normalizedRow[j] = j < rawVals.length ? finiteValue(rawVals[j]) : null;
      }
    } else if (type === "histogram") {
      normalizedRow[0] =
        isItemObject(it) && it.value !== undefined
          ? finiteNumber(it.value)
          : isItemObject(it) && it.bars
            ? finiteValue(it.bars[0])
            : isItemObject(it) && it.values
              ? finiteValue(it.values[0])
              : finiteValue(it);
    } else {
      normalizedRow[0] = finiteValue(it);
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
        kind: type === "multi-line" || (type === "combo" && j === 1) ? ("line" as const) : ("bar" as const),
      }))
    : [];

  const columns = [
    "Period",
    ...(legend.length ? legend.map((l) => colWithUnit(l.label)) : [colWithUnit("Value")]),
  ];

  const describe = (k: number): string => {
    const row = rows[k];
    if (!row) return "";
    const parts: string[] = [String(row[0] ?? "")];
    if (legend.length) {
      for (let j = 0; j < legend.length; j++) {
        const val = row[j + 1];
        parts.push(`${legend[j]!.label} ${typeof val === "number" ? fmtVal(val) : numeric(val)}`);
      }
    } else {
      const val = row[1];
      parts.push(`${unitSuffix ? "Value" : columns[1]} ${typeof val === "number" ? fmtVal(val) : numeric(val)}`);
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
    waterfallScale: 1,
    describe,
  };
}

export interface PlotTextBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

const AXIS_ASCENT_RATIO = 1.2;
const AXIS_DESCENT_RATIO = 0.34;

/** Estimates the center-based bounding box of a rendered monospace SVG axis label. */
export function axisLabelBox(
  x: number,
  y: number,
  text: string,
  anchor: "start" | "middle" | "end" = "middle",
  fontPx = 11,
): PlotTextBox {
  const safeFont = Number.isFinite(fontPx) && fontPx > 0 ? Math.max(11, fontPx) : 11;
  const ascent = Math.ceil(safeFont * AXIS_ASCENT_RATIO);
  const descent = Math.ceil(safeFont * AXIS_DESCENT_RATIO);
  const w = Math.ceil(estimateTextEmWidth(text) * safeFont) + 2;
  const h = ascent + descent + 2;
  const cy = y - (ascent - descent) / 2;
  const cx = anchor === "end" ? x - w / 2 + 1 : anchor === "start" ? x + w / 2 - 1 : x;
  return { x: cx, y: cy, w, h };
}

export function plotAxes(
  width: number,
  height: number,
  low: number,
  high: number,
  labels: readonly string[],
  digits?: number,
  scale = 1,
  fontPx = 11,
) {
  const safeWidth = sanitizeSvgDimension(width, 480, 44);
  const safeHeight = sanitizeSvgDimension(height, 184, 44);
  const safeFont = Number.isFinite(fontPx) && fontPx > 0 ? Math.max(11, fontPx) : 11;
  const charW = safeFont * AXIS_CHAR_WIDTH_RATIO;
  // At 11 px a tick's normal character takes 7 px, as in v1.38, so the plot starts at 10 + 7 per character.
  const tickCharEm = safeFont < 11.01 ? 7 / safeFont : AXIS_CHAR_WIDTH_RATIO;
  const tickWidth = (text: string): number => {
    let em = 0;
    for (const ch of text) {
      const w = codePointEmWidth(ch.codePointAt(0)!);
      em += w === AXIS_CHAR_WIDTH_RATIO ? tickCharEm : w;
    }
    // A rounding error such as 14.000001 must not take another pixel.
    return Math.ceil(em * safeFont - 0.001);
  };
  const ascent = Math.ceil(safeFont * AXIS_ASCENT_RATIO);
  const descent = Math.ceil(safeFont * AXIS_DESCENT_RATIO);
  const tickLineH = ascent + descent + 2;
  const tickGap = 8;
  const right = safeWidth - 8;
  const minPlotW = Math.min(56, Math.floor(safeWidth * 0.45));
  const maxLeft = Math.max(tickGap, right - minPlotW);
  const maxTickChars = Math.max(1, Math.floor((maxLeft - tickGap - 2) / charW));
  const top = 12;
  const bottom = safeHeight - 28;
  const y = (v: number) => bottom - domainRatio(v, low, high) * (bottom - top);

  const tickBaseline = (t: number): number => {
    const yy = y(domainLerp(low, high, t));
    return bounded(yy + 4, safeHeight - descent, ascent);
  };

  // Thin y-axis ticks when plot height is too short to stack labels without vertical glyph overlap.
  const topBy = tickBaseline(1);
  const botBy = tickBaseline(0);
  const midBy = tickBaseline(0.5);
  const includeBot = Math.abs(botBy - topBy) >= tickLineH;
  const includeMid =
    includeBot && Math.abs(midBy - topBy) >= tickLineH && Math.abs(botBy - midBy) >= tickLineH;
  const visibleTs: number[] = [];
  if (includeBot) visibleTs.push(0);
  if (includeMid) visibleTs.push(0.5);
  visibleTs.push(1);

  const tickLabels = new Map<number, string>();
  let maxTickWidth = 0;
  for (let i = 0; i < visibleTs.length; i++) {
    const t = visibleTs[i]!;
    const txt = formatScaledTick(domainLerp(low, high, t), scale, digits, maxTickChars);
    tickLabels.set(t, txt);
    maxTickWidth = Math.max(maxTickWidth, tickWidth(txt));
  }

  const rawLeft = tickGap + maxTickWidth + 2;
  const left = Math.min(maxLeft, rawLeft);
  const step = (right - left) / Math.max(1, labels.length);
  const x = (i: number) => left + step * (i + 0.5);

  const labelBoxes: PlotTextBox[] = [];
  let lowestYTickBottom = -Infinity;
  const grid: VNode[] = [0, 0.5, 1].map((t) => {
    const value = domainLerp(low, high, t);
    const yy = y(value);
    const label = tickLabels.get(t);
    const tickFits = label !== undefined && tickWidth(label) + 1 <= left - tickGap;
    if (tickFits) {
      const tx = left - tickGap;
      const ty = tickBaseline(t);
      const box = axisLabelBox(tx, ty, label, "end", safeFont);
      labelBoxes.push(box);
      const boxBottom = box.y + box.h / 2;
      if (boxBottom > lowestYTickBottom) lowestYTickBottom = boxBottom;
      return h("g", [
        h("line", { x1: left, x2: right, y1: yy, y2: yy, stroke: "var(--color-v5-track)" }),
        h(
          "text",
          {
            x: tx,
            y: ty,
            "text-anchor": "end",
            direction: "ltr",
            "data-axis": "y",
          },
          label,
        ),
      ]);
    }
    return h("g", [
      h("line", { x1: left, x2: right, y1: yy, y2: yy, stroke: "var(--color-v5-track)" }),
    ]);
  });

  const xAxisBaseline = safeHeight - Math.max(6, descent);
  const xAxisTop = xAxisBaseline - ascent;
  // Keep x-axis labels clear of the y-axis tick gutter when short plots bring them onto the same vertical band.
  const xLabelMin = xAxisTop < lowestYTickBottom + 2 ? left : 2;
  const xLabelMax = safeWidth - 2;
  const availXSpan = Math.max(0, xLabelMax - xLabelMin);
  if (availXSpan >= charW) {
    let maxLabelEm = AXIS_CHAR_WIDTH_RATIO;
    for (let i = 0; i < labels.length; i++) {
      const em = estimateTextEmWidth(String(labels[i] ?? ""));
      if (em > maxLabelEm) maxLabelEm = em;
    }
    const maxAvailEm = Math.max(AXIS_CHAR_WIDTH_RATIO, availXSpan / safeFont);
    const cappedEm = Math.min(maxLabelEm, maxAvailEm);
    const maxLabel = cappedEm * safeFont + 12;
    const skip = Math.max(1, Math.ceil(maxLabel / Math.max(1, step)));
    const slotPx =
      skip >= labels.length ? availXSpan : Math.min(availXSpan, Math.max(charW, skip * step - 8));
    const slotMaxEm = slotPx / safeFont;
    const midX = (xLabelMin + xLabelMax) / 2;
    for (let i = 0; i < labels.length; i++) {
      if (i % skip === 0) {
        const displayTxt = truncateTextToEmWidth(labels[i]!, slotMaxEm);
        if (!displayTxt) continue;
        const halfLbl = (estimateTextEmWidth(displayTxt) * safeFont) / 2;
        const lx = bounded(x(i), Math.max(midX, xLabelMax - halfLbl), Math.min(midX, xLabelMin + halfLbl));
        labelBoxes.push(axisLabelBox(lx, xAxisBaseline, displayTxt, "middle", safeFont));
        grid.push(
          h(
            "text",
            {
              x: lx,
              y: xAxisBaseline,
              "text-anchor": "middle",
              direction: "ltr",
              "data-axis": "x",
            },
            displayTxt,
          ),
        );
      }
    }
  }
  const cross = (i: number) =>
    i < 0 ? null : h("line", { x1: x(i), x2: x(i), y1: top, y2: bottom, stroke: "var(--color-v5-subtle)", "stroke-width": 1 });
  return { grid, x, y, step, left, right, bottom, top, cross, labelBoxes };
}

export const BADGE_STROKE_WIDTH = 2.5;

export function badgeBoxWidth(label: string, fontPx = 11): number {
  const safeFont = Number.isFinite(fontPx) && fontPx > 0 ? Math.max(11, fontPx) : 11;
  const emW = estimateTextEmWidth(label);
  const charUnits = Math.max(label.length, Math.ceil(emW / AXIS_CHAR_WIDTH_RATIO));
  const scaledHalfW = (Math.max(emW, label.length * 0.68) * safeFont) / 2 + BADGE_STROKE_WIDTH;
  return Math.max(18, charUnits * 8 + 8, Math.ceil(scaledHalfW * 2));
}

export function badgeBoxHeight(fontPx = 11): number {
  const safeFont = Number.isFinite(fontPx) && fontPx > 0 ? Math.max(11, fontPx) : 11;
  const scaledHalfH = safeFont * 0.72 + BADGE_STROKE_WIDTH / 2;
  return Math.max(16, Math.ceil(scaledHalfH * 2));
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
    badgeFontPx?: number;
  },
  width: number,
  hot: number,
): VNode {
  const { items, type, height, compact, series = [], patternId = "j3-plot-pat" } = p;
  const effectiveBadgeFontPx =
    p.badgeFontPx !== undefined && Number.isFinite(p.badgeFontPx) && p.badgeFontPx > 0
      ? Math.max(11, p.badgeFontPx)
      : 11;
  const badgeH = badgeBoxHeight(effectiveBadgeFontPx);
  const normalized = p.normalized ?? normalizePlotData({ items, type, series, unit: p.unit });
  const candle = type === "candlestick";
  const water = type === "waterfall";
  const stack = type === "stacked";
  const hist = type === "histogram";
  const combo = type === "combo";
  const safeWidth = sanitizeSvgDimension(width, compact ? 170 : 480, 44);
  const hgt = sanitizeSvgDimension(height, compact ? 80 : 184, compact ? 44 : 144);
  const { bars, candles, waterfallSteps, waterfallScale, labels, seriesCount } = normalized;

  let minVal = Infinity;
  let maxVal = -Infinity;
  const include = (v: number | null) => {
    if (v === null || !Number.isFinite(v)) return;
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  };

  let stackScale = 1;
  let stackedSegments: { from: number; to: number; j: number }[][] = [];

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
    let overflowed = false;
    let maxAbs = 0;
    for (let i = 0; i < bars.length; i++) {
      let posAcc = 0;
      let negAcc = 0;
      const row = bars[i]!;
      for (let j = 0; j < row.length; j++) {
        const val = row[j];
        if (val === null || val === undefined) continue;
        const abs = Math.abs(val);
        if (abs > maxAbs) maxAbs = abs;
        if (val >= 0) {
          posAcc += val;
          if (!Number.isFinite(posAcc)) overflowed = true;
        } else {
          negAcc += val;
          if (!Number.isFinite(negAcc)) overflowed = true;
        }
      }
    }
    stackScale = overflowed && maxAbs > 0 ? maxAbs : 1;
    stackedSegments = new Array(bars.length);
    include(0);
    for (let i = 0; i < bars.length; i++) {
      let posAcc = 0;
      let negAcc = 0;
      const row = bars[i]!;
      const segs: { from: number; to: number; j: number }[] = [];
      for (let j = 0; j < row.length; j++) {
        const val = row[j];
        if (val === null || val === undefined) continue;
        const scaled = val / stackScale;
        if (scaled >= 0) {
          const next = posAcc + scaled;
          segs.push({ from: posAcc, to: next, j });
          posAcc = next;
        } else {
          const next = negAcc + scaled;
          segs.push({ from: negAcc, to: next, j });
          negAcc = next;
        }
      }
      stackedSegments[i] = segs;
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
  if (validMax !== null) {
    const activeScale = stack ? stackScale : water ? waterfallScale : 1;
    include(validMax / activeScale);
  }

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

  const axisScale = stack ? stackScale : water ? waterfallScale : 1;
  const { grid, x, y, step, left, right, cross, labelBoxes } = plotAxes(
    safeWidth,
    hgt,
    low,
    high,
    labels,
    candle ? 4 : undefined,
    axisScale,
    effectiveBadgeFontPx,
  );
  const defs = stack || water ? h("defs", seriesPatternNodes(patternId)) : null;
  const marks: VNode[] = [];

  const seriesColor = (j: number): string =>
    seriesMoneyFill(series[j]) ||
    resolveSeriesColor(series[j]) ||
    PLOT_SERIES_PALETTE[j % PLOT_SERIES_PALETTE.length]!;

  const seriesColors = Array.from({ length: seriesCount }, (_, j) => seriesColor(j));
  const showSeriesBadges = (stack || combo || type === "multi-line") && colorsRepeat(seriesColors);
  const pendingPlotBadges: { i: number; j: number; cx: number; cy: number }[] = [];

  const placePlotBadges = (
    pending: readonly { i: number; j: number; cx: number; cy: number }[],
    preferCenter: boolean,
  ): void => {
    if (!pending.length) return;
    const stepY = badgeH;
    const maxRings = 4;
    const minY = badgeH / 2;
    const maxY = hgt - badgeH / 2;
    const offsetY = Math.max(12, Math.ceil(badgeH * 0.65));
    // Pre-populate with every visible y-axis tick and x-axis category label box so badges never overlap axis text.
    const placed: { x: number; y: number; w: number; h: number }[] = labelBoxes.map((box) => ({ ...box }));
    const collides = (bx: number, by: number, bw: number, bh: number): boolean => {
      for (let p = 0; p < placed.length; p++) {
        const box = placed[p]!;
        if (Math.abs(bx - box.x) < (bw + box.w) / 2 && Math.abs(by - box.y) < (bh + box.h) / 2) {
          return true;
        }
      }
      return false;
    };
    const findSlot = (cx: number, cy: number, bw: number): [number, number] | null => {
      const halfW = bw / 2;
      const minX = halfW;
      const maxX = safeWidth - halfW;
      if (minX > maxX || minY > maxY) return null;
      const stepX = Math.ceil(bw);
      const baseX = bounded(cx, maxX, minX);
      const preferDown = cy - offsetY < minY;
      const primaryY = preferDown ? cy + offsetY : cy - offsetY;
      const secondaryY = preferDown ? cy - offsetY : cy + offsetY;
      const centerY = bounded(cy, maxY, minY);
      const clampedBaseY = preferCenter ? centerY : bounded(primaryY, maxY, minY);
      const dirY = preferDown ? 1 : -1;
      const canPlace = (tx: number, ty: number): boolean =>
        Number.isFinite(tx) &&
        Number.isFinite(ty) &&
        tx >= minX &&
        tx <= maxX &&
        ty >= minY &&
        ty <= maxY &&
        !collides(tx, ty, bw, badgeH);

      const direct: readonly [number, number][] = preferCenter
        ? [
            [baseX, centerY],
            [baseX + stepX, centerY],
            [baseX - stepX, centerY],
            [baseX, primaryY],
            [baseX, secondaryY],
            [baseX, minY],
            [baseX, maxY],
          ]
        : [
            [baseX, primaryY],
            [baseX, secondaryY],
            [baseX + stepX, centerY],
            [baseX - stepX, centerY],
            [baseX, clampedBaseY],
            [baseX, minY],
            [baseX, maxY],
          ];
      for (let c = 0; c < direct.length; c++) {
        const [tx, ty] = direct[c]!;
        if (canPlace(tx, ty)) return [tx, ty];
      }

      for (let r = 1; r <= maxRings; r++) {
        const dyMain = r * stepY * dirY;
        const dyAlt = -dyMain;
        const dxPos = r * stepX;
        const dxNeg = -dxPos;
        const ringPts: [number, number][] = [
          [baseX, clampedBaseY + dyMain],
          [baseX, clampedBaseY + dyAlt],
          [baseX + dxPos, clampedBaseY],
          [baseX + dxNeg, clampedBaseY],
          [baseX + dxPos, minY],
          [baseX - dxPos, minY],
          [baseX + dxPos, maxY],
          [baseX - dxPos, maxY],
        ];
        for (let s = 1; s <= r; s++) {
          ringPts.push(
            [baseX + s * stepX, clampedBaseY + dyMain],
            [baseX - s * stepX, clampedBaseY + dyMain],
            [baseX + s * stepX, clampedBaseY + dyAlt],
            [baseX - s * stepX, clampedBaseY + dyAlt],
          );
          if (s < r) {
            ringPts.push(
              [baseX + dxPos, clampedBaseY + s * stepY * dirY],
              [baseX + dxNeg, clampedBaseY + s * stepY * dirY],
              [baseX + dxPos, clampedBaseY - s * stepY * dirY],
              [baseX + dxNeg, clampedBaseY - s * stepY * dirY],
            );
          }
        }
        for (let c = 0; c < ringPts.length; c++) {
          const [tx, ty] = ringPts[c]!;
          if (canPlace(tx, ty)) return [tx, ty];
        }
      }

      return null;
    };

    // Fixed bounded fallback probe grid: at most 4 rows x 19 columns (76 candidate probes)
    // checked against already-placed badges and reserved axis label boxes.
    const findFallbackSlot = (bw: number): [number, number] | null => {
      const halfW = bw / 2;
      const minX = halfW;
      const maxX = safeWidth - halfW;
      if (minX > maxX || minY > maxY) return null;
      const rows: number[] = [minY];
      const spanY = maxY - minY;
      if (spanY > 0.5) rows.push(maxY);
      if (spanY >= badgeH * 1.5) {
        const midRows = Math.min(2, Math.floor(spanY / badgeH) - 1);
        for (let r = 1; r <= midRows; r++) {
          rows.push(minY + (spanY * r) / (midRows + 1));
        }
      }
      const spanX = maxX - minX;
      const xs: number[] = [minX];
      if (spanX > 0.5) xs.push(maxX);
      const minStepX = Math.max(bw * 0.5, 8);
      const cols = Math.min(18, Math.max(1, Math.ceil(spanX / minStepX)));
      if (cols > 1 && spanX > 0.5) {
        const step = spanX / cols;
        for (let c = 1; c < cols; c++) {
          xs.push(minX + step * c);
        }
      }
      for (let r = 0; r < rows.length; r++) {
        const ty = rows[r]!;
        for (let c = 0; c < xs.length; c++) {
          const tx = xs[c]!;
          if (tx >= minX && tx <= maxX && ty >= minY && ty <= maxY && !collides(tx, ty, bw, badgeH)) {
            return [tx, ty];
          }
        }
      }
      return null;
    };

    const emitBadge = (entry: { i: number; j: number }, bx: number, by: number, bw: number, label: string): void => {
      placed.push({ x: bx, y: by, w: bw, h: badgeH });
      marks.push(
        h(
          "text",
          {
            class: "j3-plot-series-badge",
            x: bx,
            y: by,
            "text-anchor": "middle",
            "dominant-baseline": "central",
            "font-size": 11,
            fill: "var(--color-v5-heading)",
            stroke: "var(--color-v5-canvas)",
            "stroke-width": BADGE_STROKE_WIDTH,
            "paint-order": "stroke",
            "aria-hidden": "true",
            "data-plot-index": entry.i,
            "data-series": entry.j,
            "data-series-badge": label,
          },
          label,
        ),
      );
    };

    const placeBadge = (entry: { i: number; j: number; cx: number; cy: number }, useFallback = false): boolean => {
      const label = String(entry.j + 1);
      const bw = badgeBoxWidth(label, effectiveBadgeFontPx);
      const slot = useFallback ? findFallbackSlot(bw) : findSlot(entry.cx, entry.cy, bw);
      if (!slot) return false;
      emitBadge(entry, slot[0], slot[1], bw, label);
      return true;
    };

    const bySeries: { i: number; j: number; cx: number; cy: number }[][] = Array.from(
      { length: seriesCount },
      () => [],
    );
    for (let k = 0; k < pending.length; k++) {
      const entry = pending[k]!;
      bySeries[entry.j]?.push(entry);
    }

    // Pass 1: give every populated series one in-bounds collision-free badge first,
    // prioritizing series that repeat a palette colour before those that use it first,
    // preferring the rightmost finite point with bounded fallback probes before omission.
    const repeats = (j: number): boolean => seriesColors.slice(0, j).some((color) => colorsRepeat([color, seriesColors[j]!]));
    const firstUses: number[] = [];
    const pass1Order: number[] = [];
    for (let j = 0; j < bySeries.length; j++) (repeats(j) ? pass1Order : firstUses).push(j);
    pass1Order.push(...firstUses);

    const remainingBySeries: { i: number; j: number; cx: number; cy: number }[][] = Array.from(
      { length: seriesCount },
      () => [],
    );
    for (let o = 0; o < pass1Order.length; o++) {
      const j = pass1Order[o]!;
      const list = bySeries[j]!;
      let placedIdx = -1;
      for (let idx = list.length - 1; idx >= 0; idx--) {
        if (placeBadge(list[idx]!)) {
          placedIdx = idx;
          break;
        }
      }
      if (placedIdx === -1 && list.length > 0 && placeBadge(list[list.length - 1]!, true)) {
        placedIdx = list.length - 1;
      }
      for (let idx = 0; idx < list.length; idx++) {
        if (idx !== placedIdx) remainingBySeries[j]!.push(list[idx]!);
      }
    }

    // Pass 2: fill remaining collision-free in-bounds slots round-robin across series.
    let maxRemaining = 0;
    for (let j = 0; j < remainingBySeries.length; j++) {
      if (remainingBySeries[j]!.length > maxRemaining) maxRemaining = remainingBySeries[j]!.length;
    }
    for (let round = 0; round < maxRemaining; round++) {
      for (let j = 0; j < remainingBySeries.length; j++) {
        const entry = remainingBySeries[j]![round];
        if (entry) placeBadge(entry);
      }
    }
  };

  const bar = (
    i: number,
    from: number,
    to: number,
    color: string,
    w = step * 0.58,
    xx = x(i),
    seriesIndex = 0,
    withPattern = false,
    withBadge = false,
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
    if (withBadge) {
      pendingPlotBadges.push({ i, j: seriesIndex, cx: bx + bw / 2, cy: by + bh / 2 });
    }
    return nodes;
  };

  const drawLine = (j: number, color: string, withBadge = false) => {
    const dash = seriesDashPattern(j);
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
      const r = i === hot ? 4 : 2.5;
      // Every series has a round dot; the shapes of the later series replace it in forced colours.
      if (j > 0) marks.push(h("circle", { class: "j3-plot-dot", cx, cy, r, fill: color, "data-plot-index": i }));
      marks.push(seriesMarkerNode(j, cx, cy, r, color, { "data-plot-index": i }));
      if (withBadge) {
        pendingPlotBadges.push({ i, j, cx, cy });
      }
    }
    flush();
  };

  if (type === "multi-line") {
    for (let j = 0; j < seriesCount; j++) {
      drawLine(j, seriesColor(j), showSeriesBadges);
    }
    placePlotBadges(pendingPlotBadges, false);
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
        const wfSeries = wf.isTotal ? 2 : wf.to >= wf.from ? 0 : 1;
        marks.push(...bar(i, wf.from, wf.to, wfColor, step * 0.58, x(i), wfSeries, wfSeries >= 1));
      } else if (stack) {
        const segs = stackedSegments[i]!;
        for (let k = 0; k < segs.length; k++) {
          const seg = segs[k]!;
          marks.push(...bar(i, seg.from, seg.to, seriesColor(seg.j), step * 0.58, x(i), seg.j, seg.j >= 1, showSeriesBadges));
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
              false,
              combo && showSeriesBadges,
            ),
          );
        }
      }
    }
    if (combo && seriesCount >= 2) drawLine(1, seriesColor(1), showSeriesBadges);
    if (pendingPlotBadges.length) {
      placePlotBadges(pendingPlotBadges, true);
    }
  }

  const children: (VNode | null)[] = [];
  if (defs) children.push(defs);
  for (let i = 0; i < grid.length; i++) children.push(grid[i]!);
  for (let i = 0; i < marks.length; i++) children.push(marks[i]!);
  children.push(cross(hot));

  return h(
    "svg",
    {
      class: "j3-plot-svg",
      direction: "ltr",
      viewBox: `0 0 ${safeWidth} ${hgt}`,
      "data-plot-left": String(left),
      "data-plot-right": String(right),
      "data-plot-width": String(safeWidth),
      "data-plot-count": String(items.length),
      "aria-hidden": "true",
    },
    children,
  );
}
