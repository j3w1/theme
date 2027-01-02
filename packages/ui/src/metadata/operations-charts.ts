import type { J3Selectable } from "../config";
import type { J3StatusState } from "./display";
import type { ComponentMetadata } from "./component";

// C3-11 operations charts metadata (v1.38 operations.js, plot.js, docs-site-v1.38.html final cascade A15).
// Literal values only: zero module-scope side-effecting allocations or Defaults property reads.

/** Direct runtime v5 token dependencies referenced in inline styles (consumed by machine-export generation). */
export const FUNNEL_RUNTIME_TOKENS = [
  "--color-v5-money-in",
  "--color-v5-accent",
] as const;

export const UPTIME_BAR_RUNTIME_TOKENS = [
  "--color-v5-money-in",
  "--color-v5-money-out",
  "--color-v5-violet",
  "--color-v5-line",
] as const;

export const GANTT_RUNTIME_TOKENS = [
  "--color-v5-money-in",
  "--color-v5-accent",
] as const;

export const HEATMAP_RUNTIME_TOKENS = [
  "--color-v5-money-in",
  "--color-v5-money-out",
  "--color-v5-accent",
  "--color-v5-canvas",
  "--color-v5-track",
] as const;

export interface J3FunnelItem {
  /** Stage name shown beside the bar and in the accessible table. */
  readonly label?: string;
  /** Cohort count at this stage. */
  readonly value?: number | null;
}

export interface J3FunnelProps {
  /** Chart title and accessible slider name (fallback "Order pipeline"). */
  label?: string;
  /** Stages in process order, each with a label and a count. Empty arrays render J3EmptyState. */
  items?: readonly J3FunnelItem[];
  /** Renders a 4-line J3Skeleton while data is loading. */
  loading?: boolean;
  /** Error message; renders J3ErrorState with a Retry action that emits retry. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3FunnelEvents {
  select: [item: J3FunnelItem, index: number];
  retry: [];
}

export type J3FunnelSlots = Record<never, never>;

export type J3UptimeBarState = "up" | "degraded" | "down" | "unknown";

export interface J3UptimeBarItem {
  /** Check label shown in tooltips, axis ends, and the accessible table. */
  readonly label?: string;
  /** Service state for this check ("up", "degraded", "down", or "unknown"). */
  readonly state?: J3UptimeBarState | (string & {});
  /** Optional response time (ms) or reading shown in the tooltip and table. */
  readonly value?: number | string | null;
}

export interface J3UptimeBarProps {
  /** Chart title and accessible slider name (fallback "Service history"). */
  label?: string;
  /** Checks in chronological order with state, response time and label. Empty arrays render J3EmptyState. */
  items?: readonly J3UptimeBarItem[];
  /** Renders a 4-line J3Skeleton while data is loading. */
  loading?: boolean;
  /** Error message; renders J3ErrorState with a Retry action that emits retry. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3UptimeBarEvents {
  select: [item: J3UptimeBarItem, index: number];
  retry: [];
}

export type J3UptimeBarSlots = Record<never, never>;

export interface J3GanttItem {
  /** Task label shown beside the timeline bar. */
  readonly label?: string;
  /** Start position on the shared schedule scale. */
  readonly start?: number;
  /** End position on the shared schedule scale. */
  readonly end?: number;
  /** Optional formatted date or window string shown on the trailing column (defaults to start–end). */
  readonly range?: string;
  /** Optional completion ratio from 0 to 1. */
  readonly progress?: number | null;
}

export interface J3GanttProps {
  /** Chart title and accessible slider name (fallback "Schedule"). */
  label?: string;
  /** Tasks with a label, start, end and optional progress from zero to one. Empty arrays render J3EmptyState. */
  items?: readonly J3GanttItem[];
  /** End of the shared time scale; defaults to the highest finite task end (minimum 1). */
  max?: number;
  /** Position of the current day on the task scale. */
  today?: number;
  /** Renders a 4-line J3Skeleton while data is loading. */
  loading?: boolean;
  /** Error message; renders J3ErrorState with a Retry action that emits retry. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3GanttEvents {
  select: [item: J3GanttItem, index: number];
  retry: [];
}

export type J3GanttSlots = Record<never, never>;

export interface J3MilestoneTrackItem {
  /** Stop name shown beside its status glyph. */
  readonly label?: string;
  /** Original planned date. */
  readonly planned?: string;
  /** Confirmed arrival date; when set, status reads "Arrived". */
  readonly actual?: string;
  /** Latest estimated date when arrival is not yet confirmed; status reads "ETA". */
  readonly eta?: string;
  /** Delay in days; non-zero values display beside the actual/ETA date. */
  readonly delay?: number;
  /** Status state passed to J3Status (e.g. "ok", "warning", "idle"). */
  readonly state?: J3StatusState;
}

export interface J3MilestoneTrackProps {
  /** Chart title and accessible slider name (fallback "Shipment milestones"). */
  label?: string;
  /** Stops with a planned date, an actual date or estimate, and a delay in days. Empty arrays render J3EmptyState. */
  items?: readonly J3MilestoneTrackItem[];
  /** Renders a 4-line J3Skeleton while data is loading. */
  loading?: boolean;
  /** Error message; renders J3ErrorState with a Retry action that emits retry. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3MilestoneTrackEvents {
  select: [item: J3MilestoneTrackItem, index: number];
  retry: [];
}

export type J3MilestoneTrackSlots = Record<never, never>;

export interface J3HeatmapItemObject {
  /** Interval or date label shown in tooltips and the accessible table. */
  readonly label?: string;
  /** Numeric intensity or signed daily figure. */
  readonly value?: number | null;
  /** Day number or short date label shown inside cells when calendar is true. */
  readonly day?: string | number;
}

export type J3HeatmapItem = number | null | J3HeatmapItemObject;

export interface J3HeatmapProps {
  /** Chart title and accessible slider name (fallback "Activity"). */
  label?: string;
  /** Labelled measurements in column order (or dated entries when calendar is true). Empty arrays render J3EmptyState. */
  items?: readonly J3HeatmapItem[];
  /** Number of intervals across the activity grid (default 24). */
  columns?: number;
  /** Labels for successive rows in activity grid mode (defaults to Mon–Sun). */
  rowNames?: readonly string[];
  /** Blank weekday cells before the first day in calendar mode. */
  offset?: number;
  /** Lay out dated results by weekday (Sun–Sat) instead of an hour-by-weekday activity grid. */
  calendar?: boolean;
  /** Hide cell and table values behind masking bullets (••••). */
  masked?: boolean;
  /** Renders a 4-line J3Skeleton while data is loading. */
  loading?: boolean;
  /** Error message; renders J3ErrorState with a Retry action that emits retry. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3HeatmapEvents {
  select: [item: J3HeatmapItem, index: number];
  retry: [];
}

export type J3HeatmapSlots = Record<never, never>;

export const funnelMetadata = {
  props: {
    label: { required: false, type: "string" },
    items: { required: false, type: "readonly J3FunnelItem[]" },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["item: J3FunnelItem", "index: number"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3FunnelProps, J3FunnelSlots, J3FunnelEvents>;

export const uptimeBarMetadata = {
  props: {
    label: { required: false, type: "string" },
    items: { required: false, type: "readonly J3UptimeBarItem[]" },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["item: J3UptimeBarItem", "index: number"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3UptimeBarProps, J3UptimeBarSlots, J3UptimeBarEvents>;

export const ganttMetadata = {
  props: {
    label: { required: false, type: "string" },
    items: { required: false, type: "readonly J3GanttItem[]" },
    max: { required: false, type: "number" },
    today: { required: false, type: "number" },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["item: J3GanttItem", "index: number"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3GanttProps, J3GanttSlots, J3GanttEvents>;

export const milestoneTrackMetadata = {
  props: {
    label: { required: false, type: "string" },
    items: { required: false, type: "readonly J3MilestoneTrackItem[]" },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["item: J3MilestoneTrackItem", "index: number"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3MilestoneTrackProps, J3MilestoneTrackSlots, J3MilestoneTrackEvents>;

export const heatmapMetadata = {
  props: {
    label: { required: false, type: "string" },
    items: { required: false, type: "readonly J3HeatmapItem[]" },
    columns: { required: false, type: "number", default: 24 },
    rowNames: { required: false, type: "readonly string[]" },
    offset: { required: false, type: "number" },
    calendar: { required: false, type: "boolean", default: false },
    masked: { required: false, type: "boolean", default: false },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["item: J3HeatmapItem", "index: number"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3HeatmapProps, J3HeatmapSlots, J3HeatmapEvents>;

export type J3FlameGraphUnit = "ms" | "s";

export interface J3FlameGraphItem {
  /** Stable identifier used to link child spans via parentId (defaults to span index). */
  readonly id?: string;
  /** Optional parent span identifier for hierarchy depth calculation. */
  readonly parentId?: string | null;
  /** Explicit stack depth (0 = root); used when parentId does not resolve to a parent. */
  readonly depth?: number;
  /** Step, worker, or tool-call name shown on the bar, readout, and accessible table. */
  readonly label?: string;
  /** Optional worker, agent, or role name shown beside the step and in the table. */
  readonly worker?: string;
  /** Start time from run origin in unit; null or undefined means start is not recorded. */
  readonly start?: number | null;
  /** End time from run origin in unit; null or undefined means end is not recorded. */
  readonly end?: number | null;
  /** Explicit duration in unit when end is omitted; never invented when both end and duration are missing. */
  readonly duration?: number | null;
  /** Optional Orca-aligned status state (e.g. "ok", "working", "needs-you", "waiting", "review", "merged", "queued", "failed"). */
  readonly state?: J3StatusState;
  /** Optional short note (e.g. tool call or route) shown in the readout and accessible table. */
  readonly detail?: string;
}

export interface J3FlameGraphProps {
  /** Chart title and accessible flame-graph name (fallback "Run time"). */
  label?: string;
  /** Run steps with optional hierarchy, timing, worker, and status. Empty arrays render J3EmptyState. */
  items?: readonly J3FlameGraphItem[];
  /** Time unit for start, end, and duration values ("ms" or "s", default "ms"). */
  unit?: J3FlameGraphUnit;
  /** Renders a 4-line J3Skeleton while data is loading. */
  loading?: boolean;
  /** Error message; renders J3ErrorState with a Retry action that emits retry. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3FlameGraphEvents {
  select: [item: J3FlameGraphItem, index: number];
  zoom: [item: J3FlameGraphItem | null, index: number | null];
  retry: [];
}

export type J3FlameGraphSlots = Record<never, never>;

export const flameGraphMetadata = {
  props: {
    label: { required: false, type: "string" },
    items: { required: false, type: "readonly J3FlameGraphItem[]" },
    unit: { required: false, type: '"ms" | "s"', default: "ms" },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["item: J3FlameGraphItem", "index: number"] },
    zoom: { payload: ["item: J3FlameGraphItem | null", "index: number | null"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3FlameGraphProps, J3FlameGraphSlots, J3FlameGraphEvents>;
