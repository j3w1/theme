import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3StatusState } from "./display.ts";
import { textOf } from "./text.ts";

// J3Skeleton, J3LoadingIndicator, J3Progress and J3RouteProgress: progress and loading components from the frozen
// v1.38 kit (layout.js lines 250-338, actions.js lines 46-62, numbers.js withUnit, foundations.css / docs-site-v1.38.html).

/** v1.38 skeleton line widths (% of the lines column), repeated every four lines. */
export const SKELETON_LINE_WIDTHS = [86, 100, 67, 73] as const;

export interface J3SkeletonProps {
  /** Number of placeholder lines (default 3). */
  lines?: number;
  /** Draws a 28 px circular avatar placeholder beside the lines. */
  avatar?: boolean;
  /** Accessible name for the loading region (default "Loading"). */
  label?: string;
  /** Optional controlled loading state; when omitted, the skeleton always renders. */
  loading?: boolean;
  /** Latches after the first load completes so background refreshes render the default slot instead of flashing skeletons (`feedback.loading-latch`). */
  latch?: boolean;
  selectable?: J3Selectable;
}

export interface J3SkeletonSlots {
  /** Content shown once loaded (and kept visible during background refreshes when `latch` is true). */
  default?(scope: { refreshing: boolean }): unknown;
}

export const skeletonDefaults = {
  lines: 3,
  avatar: false,
  label: "Loading",
  loading: undefined,
  latch: false,
  selectable: undefined,
} as const satisfies Partial<J3SkeletonProps>;

export const skeletonMetadata = {
  props: {
    lines: { required: false, type: "number", default: skeletonDefaults.lines },
    avatar: { required: false, type: "boolean", default: skeletonDefaults.avatar },
    label: { required: false, type: "string", default: skeletonDefaults.label },
    loading: { required: false, type: "boolean" },
    latch: { required: false, type: "boolean", default: skeletonDefaults.latch },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: ["scope: { refreshing: boolean }"] },
  },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3SkeletonProps, J3SkeletonSlots, Record<never, never>>;

/** Clamps skeleton line count to a non-negative integer. */
export function skeletonLineCount(lines: number | undefined): number {
  if (lines === undefined || !Number.isFinite(lines)) return skeletonDefaults.lines;
  return Math.max(0, Math.floor(lines));
}

export type J3LoadingIndicatorSize = "sm" | "md" | "lg";

export interface J3LoadingIndicatorProps {
  /** Visible status label (default "Loading"; pass "" for icon-only use inside toasts or buttons). */
  label?: string;
  /** Ring size: "sm" (12 px inline), "md" (16 px default), or "lg" (24 px block). */
  size?: J3LoadingIndicatorSize;
  selectable?: J3Selectable;
}

export const loadingIndicatorDefaults = {
  label: "Loading",
  size: "md",
  selectable: undefined,
} as const satisfies Partial<J3LoadingIndicatorProps>;

export const loadingIndicatorMetadata = {
  props: {
    label: { required: false, type: "string", default: loadingIndicatorDefaults.label },
    size: { required: false, type: '"sm" | "md" | "lg"', default: loadingIndicatorDefaults.size },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3LoadingIndicatorProps, Record<never, never>, Record<never, never>>;

export interface J3ProgressItem {
  id?: string | number;
  key?: string | number;
  label: string;
  state: string;
}

export interface J3ProgressProps {
  /** Accessible name for the progressbar (or unit word after done/total when items are passed). */
  label?: string;
  /** Determinate value; omit for an indeterminate sliding bar. */
  value?: number;
  /** Upper bound for determinate progress (default 100). */
  max?: number;
  /** Unit appended to determinate readout (default "%"). */
  unit?: string;
  /** Optional breakdown items; completed items drive the bar and failed items show a Retry button. */
  items?: readonly J3ProgressItem[];
  /** Caption shown above the track with the readout at the right, hugging 416 px. */
  caption?: string;
  /** Readout and accessible value text for indeterminate progress (default "Loading"). */
  loadingText?: string;
  selectable?: J3Selectable;
}

export interface J3ProgressSlots {
  item?(scope: { item: J3ProgressItem; index: number }): unknown;
}

export interface J3ProgressEvents {
  retry: [item: J3ProgressItem];
}

export const progressDefaults = {
  label: undefined,
  value: undefined,
  max: 100,
  unit: "%",
  items: undefined,
  caption: undefined,
  loadingText: "Loading",
  selectable: undefined,
} as const satisfies Partial<J3ProgressProps>;

export const progressMetadata = {
  props: {
    label: { required: false, type: "string" },
    value: { required: false, type: "number" },
    max: { required: false, type: "number", default: progressDefaults.max },
    unit: { required: false, type: "string", default: progressDefaults.unit },
    items: { required: false, type: "readonly J3ProgressItem[]" },
    caption: { required: false, type: "string" },
    loadingText: { required: false, type: "string", default: progressDefaults.loadingText },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    item: { props: ["scope: { item: J3ProgressItem; index: number }"] },
  },
  events: {
    retry: { payload: ["item: J3ProgressItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3ProgressProps, J3ProgressSlots, J3ProgressEvents>;

const DONE_STATES: ReadonlySet<string> = new Set(["sent", "marked", "ok", "success"]);
const ITEM_STATE_MAP: Readonly<Record<string, J3StatusState>> = {
  sent: "ok",
  marked: "ok",
  unclear: "unknown",
  stopped: "warning",
  sending: "working",
};

/** Maps a J3Progress item's state to a J3Status state (v1.38 actions.js:60). */
export function progressItemState(state: string): J3StatusState {
  return (ITEM_STATE_MAP[state] ?? state) as J3StatusState;
}

/** Counts completed items (v1.38 actions.js:49). */
export function progressDoneCount(items: readonly J3ProgressItem[]): number {
  let count = 0;
  for (const item of items) if (DONE_STATES.has(item.state)) count += 1;
  return count;
}

/** Formats a determinate readout with unit (v1.38 numbers.js withUnit). */
export function progressWithUnit(value: number, unit: string): string {
  const suffix = unit.trim();
  return textOf(value) + (suffix && suffix !== "%" ? " " : "") + suffix;
}

/** Clamps a number to [min, max] (v1.38 parts.js bounded). */
export function clampProgress(value: number | undefined, max = 100, min = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

export type J3RouteProgressState = "idle" | "loading" | "finish" | "error";

export interface J3RouteProgressProps {
  /** Active loading state; turning false after true finishes to 100% and fades in place. */
  loading?: boolean;
  /** Explicit lifecycle state ("idle" | "loading" | "finish" | "error"). */
  state?: J3RouteProgressState;
  /** Accessible name for the progressbar (default "Page loading"). */
  label?: string;
  /** Places the 2 px line at the bottom of a positioned host instead of fixed under the app bar. */
  inline?: boolean;
  /** Explicit progress value in 0..100, disabling trickle. */
  progress?: number;
  selectable?: J3Selectable;
}

export const routeProgressDefaults = {
  loading: false,
  state: undefined,
  label: "Page loading",
  inline: false,
  progress: undefined,
  selectable: undefined,
} as const satisfies Partial<J3RouteProgressProps>;

export const routeProgressMetadata = {
  props: {
    loading: { required: false, type: "boolean", default: routeProgressDefaults.loading },
    state: { required: false, type: '"idle" | "loading" | "finish" | "error"' },
    label: { required: false, type: "string", default: routeProgressDefaults.label },
    inline: { required: false, type: "boolean", default: routeProgressDefaults.inline },
    progress: { required: false, type: "number" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3RouteProgressProps, Record<never, never>, Record<never, never>>;
