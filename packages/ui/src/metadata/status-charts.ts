import type { J3Selectable } from "../config";
import type { J3ChartColorRole, J3ChartItem } from "./charts";
import type { ComponentMetadata } from "./component";

// C3-12 status & comparison charts metadata (v1.38 visuals.js, docs-site-v1.38.html final cascade A15).
// Literal values only: zero module-scope side-effecting allocations or Defaults property reads.

/** Runtime v5 token dependencies referenced in J3StackBar segment and legend dot inline styles. */
export const STACK_BAR_RUNTIME_TOKENS = [
  "--color-v5-accent",
  "--color-v5-gold",
  "--color-v5-green",
  "--color-v5-violet",
  "--color-v5-bright",
  "--color-v5-text",
  "--color-v5-muted",
  "--color-v5-rose",
  "--color-v5-heading",
  "--color-v5-money-in",
  "--color-v5-money-out",
  "--color-v5-money-out-fill",
] as const;

export interface J3StackBarItemObject {
  readonly value?: number | null;
  readonly label?: string;
  readonly title?: string;
  readonly name?: string;
  readonly color?: J3ChartColorRole;
  readonly money?: string;
  readonly direction?: string;
}

export type J3StackBarItem = number | J3StackBarItemObject;

export interface J3StackBarLegendSlotProps {
  readonly item: J3StackBarItem;
  readonly index: number;
}

export interface J3StackBarProps {
  /** Ordered segments to compare against one total; empty or zero-sum arrays render the hairline empty state. */
  items?: readonly J3StackBarItem[];
  /** Visible heading above the bar and accessible name prefix. */
  label?: string;
  /** Optional explicit total denominator; defaults to the sum of positive segment values. */
  max?: number;
  /** Caption shown under the 1 px empty hairline track when total is zero (fallback "No allocation yet"). */
  empty?: string;
  /** Renders a one-line J3Skeleton while allocation data is loading. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export interface J3StackBarEvents {
  select: [item: J3StackBarItem];
}

export interface J3StackBarSlots {
  legend?(props: J3StackBarLegendSlotProps): unknown;
}

export type J3GaugeTone = "ok" | "warn" | "danger";
export type J3GaugeMode = "used" | "remaining";
export type J3GaugeTime = string | number | Date;

export interface J3GaugeItem {
  /** Current numeric reading; omit or pass null for "No data" / unavailable. */
  readonly value?: number | null;
  /** Upper limit of the meter (default 100). */
  readonly max?: number;
  /** Meter label shown in the left column and exposed as aria-label (fallback "Usage"). */
  readonly label?: string;
  /** Supporting caption below the label, such as a reset schedule. */
  readonly caption?: string;
  /** Optional real reset timestamp rendered as a relative countdown (e.g. "Resets in 2h 14m"). */
  readonly resetAt?: J3GaugeTime | null;
  /** Explicit unavailable copy shown instead of "No data" when `value` is omitted or null (never fakes 0%). */
  readonly unavailable?: string;
  /** Unit suffix appended to readings (default "%"). */
  readonly unit?: string;
  /** Explicit formatted reading shown in the right column instead of automatic value + unit. */
  readonly valueText?: string;
  /** Explicit aria-valuetext override for assistive technology. */
  readonly ariaValuetext?: string;
  /** Alias for marker: expected pace or limit position on the same scale as value. */
  readonly forecast?: number;
  /** Position of the 2 px near-white black-edged limit or pace marker on the same scale as value. */
  readonly marker?: number;
  /** Short caption placed below the limit marker. */
  readonly markerLabel?: string;
  /** Warning line shown above the meter with a gold ⚠ glyph when ahead of pace. */
  readonly paceWarning?: string;
  /** Optional status tone ("ok", "warn" or "danger") styling the fill and reading with a matching glyph and spoken state. */
  readonly tone?: J3GaugeTone;
}

export interface J3GaugeProps {
  /** Current numeric reading; omit or pass null for "No data" / unavailable. */
  value?: number | null;
  /** Upper limit of the meter (default 100). */
  max?: number;
  /** Meter label shown in the left column and exposed as aria-label (fallback "Usage"). */
  label?: string;
  /** Supporting caption below the label, such as a reset schedule. */
  caption?: string;
  /** Optional real reset timestamp rendered as a relative countdown (e.g. "Resets in 2h 14m"). */
  resetAt?: J3GaugeTime | null;
  /** Optional last-updated timestamp rendered as a freshness stamp (e.g. "Updated 2m ago"). */
  updatedAt?: J3GaugeTime | null;
  /** Optional fixed clock instant for deterministic countdown and freshness rendering. */
  now?: J3GaugeTime;
  /** Explicit unavailable copy shown instead of "No data" when `value` is omitted or null (never fakes 0%). */
  unavailable?: string;
  /** Display scale: "used" (default) or "remaining" (inverts bar and reading). Controlled via `v-model:mode`. */
  mode?: J3GaugeMode;
  /** Show a compact Used / Remaining segmented toggle in the meter header (default false). */
  modeToggle?: boolean;
  /** Show a manual refresh icon button in the meter header (default false). */
  refreshable?: boolean;
  /** Marks the manual refresh button busy while a refresh is in flight (default false). */
  refreshing?: boolean;
  /** Unit suffix appended to readings (default "%"). */
  unit?: string;
  /** Explicit formatted reading shown in the right column instead of automatic value + unit. */
  valueText?: string;
  /** Alias for marker: expected pace or limit position on the same scale as value. */
  forecast?: number;
  /** Position of the 2 px near-white black-edged limit or pace marker on the same scale as value. */
  marker?: number;
  /** Short caption placed below the limit marker. */
  markerLabel?: string;
  /** Warning line shown above the meter with a gold ⚠ glyph when ahead of pace. */
  paceWarning?: string;
  /** Optional status tone ("ok", "warn" or "danger") styling the fill and reading with a matching glyph and spoken state. */
  tone?: J3GaugeTone;
  /** Optional stacked list of meter rows sharing aligned label, bar and value columns. */
  items?: readonly J3GaugeItem[];
  selectable?: J3Selectable;
}

export interface J3GaugeEvents {
  "update:mode": [mode: J3GaugeMode];
  refresh: [];
}

export function parseGaugeTime(value: J3GaugeTime | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string" && value.trim()) {
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

export function formatGaugeCountdown(resetAt: J3GaugeTime | null | undefined, nowMs: number | null): string | null {
  const target = parseGaugeTime(resetAt);
  if (target === null || nowMs === null || !Number.isFinite(nowMs)) return null;
  const diffMs = target - nowMs;
  if (diffMs <= 0) return "Reset due";
  const totalMin = Math.floor(diffMs / 60_000);
  if (totalMin < 1) return "Resets in <1m";
  const days = Math.floor(totalMin / 1440);
  const hours = Math.floor((totalMin % 1440) / 60);
  const mins = totalMin % 60;
  if (days > 0) return hours > 0 ? `Resets in ${days}d ${hours}h` : `Resets in ${days}d`;
  if (hours > 0) return mins > 0 ? `Resets in ${hours}h ${mins}m` : `Resets in ${hours}h`;
  return `Resets in ${mins}m`;
}

export function formatGaugeFreshness(updatedAt: J3GaugeTime | null | undefined, nowMs: number | null): string | null {
  const target = parseGaugeTime(updatedAt);
  if (target === null || nowMs === null || !Number.isFinite(nowMs)) return null;
  const diffMs = Math.max(0, nowMs - target);
  const totalMin = Math.floor(diffMs / 60_000);
  if (totalMin < 1) return "Updated just now";
  if (totalMin < 60) return `Updated ${totalMin}m ago`;
  const hours = Math.floor(totalMin / 60);
  if (hours < 24) return `Updated ${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `Updated ${days}d ago`;
}

export interface J3LatencyProps {
  /** Current response time in milliseconds. */
  value?: number | null;
  /** Endpoint or connection name (fallback "Latency"). */
  label?: string;
  /** Upper millisecond scale for the gauge bar (default 500). */
  max?: number;
  /** Recent response-time samples rendered in a compact sparkline beside or below the gauge. */
  items?: readonly J3ChartItem[];
  selectable?: J3Selectable;
}

export const stackBarMetadata = {
  props: {
    items: { required: false, type: "readonly J3StackBarItem[]" },
    label: { required: false, type: "string" },
    max: { required: false, type: "number" },
    empty: { required: false, type: "string" },
    loading: { required: false, type: "boolean", default: false },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    legend: { props: ["props: J3StackBarLegendSlotProps"] },
  },
  events: {
    select: { payload: ["item: J3StackBarItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3StackBarProps, J3StackBarSlots, J3StackBarEvents>;

export const gaugeMetadata = {
  props: {
    value: { required: false, type: "number | null" },
    max: { required: false, type: "number", default: 100 },
    label: { required: false, type: "string" },
    caption: { required: false, type: "string" },
    resetAt: { required: false, type: "string | number | Date | null" },
    updatedAt: { required: false, type: "string | number | Date | null" },
    now: { required: false, type: "string | number | Date" },
    unavailable: { required: false, type: "string" },
    mode: { required: false, type: '"used" | "remaining"', default: "used" },
    modeToggle: { required: false, type: "boolean", default: false },
    refreshable: { required: false, type: "boolean", default: false },
    refreshing: { required: false, type: "boolean", default: false },
    unit: { required: false, type: "string", default: "%" },
    valueText: { required: false, type: "string" },
    forecast: { required: false, type: "number" },
    marker: { required: false, type: "number" },
    markerLabel: { required: false, type: "string" },
    paceWarning: { required: false, type: "string" },
    tone: { required: false, type: '"ok" | "warn" | "danger"' },
    items: { required: false, type: "readonly J3GaugeItem[]" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:mode": { payload: ["mode: J3GaugeMode"] },
    refresh: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3GaugeProps, Record<string, never>, J3GaugeEvents>;

export const latencyMetadata = {
  props: {
    value: { required: false, type: "number | null" },
    label: { required: false, type: "string" },
    max: { required: false, type: "number", default: 500 },
    items: { required: false, type: "readonly J3ChartItem[]" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3LatencyProps, Record<string, never>, Record<string, never>>;
