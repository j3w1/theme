import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3StatusState } from "./display";

// J3Timeline (C3 row 10, Data display > Lists): ordered vertical milestones,
// progress nodes, compact horizontal stepper and 24-hour day lanes from v1.38 (data.js:468-471).

export type J3TimelineNodeState = "done" | "current" | "pending";

export interface J3TimelineItemObject {
  /** Primary key checked first when matching `current`. */
  value?: string | number;
  /** Stable identifier checked when `value` is omitted. */
  id?: string | number;
  /** Fallback key checked when `value` and `id` are omitted. */
  key?: string | number;
  /** Primary milestone text. */
  label?: string;
  /** Fallback milestone text when `label` is omitted. */
  title?: string;
  /** Fallback milestone text when `label` and `title` are omitted. */
  name?: string;
  /** Optional leading time label rendered with tabular figures. */
  time?: string;
  /** Optional J3Status state displayed beside the label. */
  state?: J3StatusState;
  /** Optional J3Status label overriding the default state word. */
  stateLabel?: string;
  /** Optional muted secondary line rendered under the row (`who · when`). */
  meta?: string;
  /** Explicit progress-node state overriding index comparison against `current`; in `progress` and `stepper` modes the first explicit `"current"` takes precedence for the single active step, and `"done"` or `"pending"` excludes that item from `current`-key selection. */
  node?: J3TimelineNodeState;
  /** Local start hour (0–24) for day-lane bars. */
  start?: number;
  /** Local end hour (0–24) for day-lane bars. */
  end?: number;
}

export type J3TimelineItem = string | number | J3TimelineItemObject;

export interface J3TimelineProps {
  /** Ordered milestones or scheduled day entries (defaults to []). */
  items?: readonly J3TimelineItem[];
  /** Key of the active step (`aria-current="step"`); in `progress` and `stepper` modes the first explicit `node: "current"` takes precedence, and items with `node: "done"` or `node: "pending"` are excluded from `current`-key selection. */
  current?: string | number;
  /** Render a 24-hour horizontal day lane for each item's `start` and `end` hours. */
  day?: boolean;
  /** Render done (✓), current (accent dot) and pending (hollow) progress nodes. */
  progress?: boolean;
  /** Render the compact horizontal stepper layout with connector lines. */
  stepper?: boolean;
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3TimelineSlots {
  item?(scope: { item: J3TimelineItem }): unknown;
}

export const timelineDefaults = {
  items: undefined,
  current: undefined,
  day: false,
  progress: false,
  stepper: false,
  selectable: undefined,
} as const satisfies Partial<J3TimelineProps>;

export const timelineMetadata = {
  props: {
    items: { required: false, type: "readonly J3TimelineItem[]" },
    current: { required: false, type: "string | number" },
    day: { required: false, type: "boolean", default: timelineDefaults.day },
    progress: { required: false, type: "boolean", default: timelineDefaults.progress },
    stepper: { required: false, type: "boolean", default: timelineDefaults.stepper },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    item: { props: ["scope: { item: J3TimelineItem }"] },
  },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3TimelineProps, J3TimelineSlots, Record<string, never>>;

/** Returns the object view of a timeline entry, or null for primitive entries. */
export function timelineItemObject(item: J3TimelineItem): J3TimelineItemObject | null {
  return item !== null && typeof item === "object" ? item : null;
}

/** Extracts display text for a timeline entry matching v1.38 parts.js `label()`. */
export function timelineItemLabel(item: J3TimelineItem): string {
  const obj = timelineItemObject(item);
  if (obj) return obj.label ?? obj.title ?? obj.name ?? "";
  return String(item ?? "");
}

/** Extracts the comparison key matching v1.38 parts.js `key()`. */
export function timelineItemKey(item: J3TimelineItem): string | number {
  if (typeof item === "number") return item;
  const obj = timelineItemObject(item);
  if (obj) return obj.value ?? obj.id ?? obj.key ?? timelineItemLabel(item);
  return String(item ?? "");
}

/** Resolves the progress-node state for an item at `index` given the resolved `activeIndex`. */
export function timelineNodeState(
  item: J3TimelineItem,
  index: number,
  activeIndex: number,
): J3TimelineNodeState {
  const obj = timelineItemObject(item);
  if (obj?.node === "done" || obj?.node === "pending") {
    return obj.node;
  }
  if (index < activeIndex) return "done";
  if (index === activeIndex) return "current";
  return "pending";
}

function clamp(value: number, min: number, max: number): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return min;
  return Math.min(max, Math.max(min, numeric));
}

/** Computes bounded 0–24h percentage geometry for a day-lane bar. */
export function timelineDayRange(
  start: number | undefined,
  end: number | undefined,
): { left: string; width: string } {
  const clampedStart = clamp(start ?? 0, 0, 24);
  const clampedEnd = clamp(end ?? clampedStart, clampedStart, 24);
  const left = clamp((clampedStart / 24) * 100, 0, 100);
  const width = clamp(((clampedEnd - clampedStart) / 24) * 100, 0, 100 - left);
  return { left: `${left}%`, width: `${width}%` };
}
