import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3ScrollAreaProps {
  label?: string;
  horizontal?: boolean;
  both?: boolean;
  restore?: boolean;
  scrollKey?: string;
  /** Set while replacing content in place to keep the scroll position; only used with scrollKey and restore. */
  refreshing?: boolean;
  selectable?: J3Selectable;
}

interface J3ScrollAreaSlots {
  default?(): unknown;
}

export interface J3ScrollAreaMethods {
  measure(): void;
  toTop(behavior?: "instant" | "smooth"): void;
}

export const scrollAreaDefaults = {
  horizontal: false,
  both: false,
  restore: true,
  refreshing: false,
  selectable: undefined,
} as const satisfies Partial<J3ScrollAreaProps>;

export const scrollAreaMetadata = {
  props: {
    label: { required: false, type: "string" },
    horizontal: { required: false, type: "boolean", default: scrollAreaDefaults.horizontal },
    both: { required: false, type: "boolean", default: scrollAreaDefaults.both },
    restore: { required: false, type: "boolean", default: scrollAreaDefaults.restore },
    scrollKey: { required: false, type: "string" },
    refreshing: { required: false, type: "boolean", default: scrollAreaDefaults.refreshing },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: {},
  methods: {
    measure: { parameters: [], returns: "void" },
    toTop: { parameters: ['behavior?: "instant" | "smooth"'], returns: "void" },
  },
} satisfies ComponentMetadata<J3ScrollAreaProps, J3ScrollAreaSlots, Record<never, never>, J3ScrollAreaMethods>;

/** Geometry from scroll.bar (SPEC-5.0-final-v2) and the frozen v1.38 ScrollArea; none of these is a colour. */
export const SCROLL = /* @__PURE__ */ Object.freeze({
  /** Areas shorter than this along their axis drop the arrows and use the short inset. */
  small: 160,
  /** Thumb inset from each end of the gutter, in pixels. */
  inset: 16,
  shortInset: 4,
  /** Smallest thumb length, in pixels. */
  minThumb: 24,
  /** One arrow press scrolls this many pixels. */
  line: 26,
  /** A gutter press pages by this share of the visible size. */
  page: 0.9,
  /** The indicator fades after this much idle time, matching --v5-motion-rest-delay. */
  idle: 1000,
  /** Scroll ends this close to an edge settle on the edge. */
  edge: 1.5,
  /** On touch, vertical content keeps this much end padding for the overlaid indicator. */
  touchReserve: 12,
  /** A swipe hands on to the scrolling ancestor after this distance and this many moves with nothing moving. */
  handOn: 24,
  handOnMoves: 3,
  /** Release glide after a hand-on: speed in px/ms times this many ms, above a minimum speed. */
  glide: 325,
  glideSpeed: 0.2,
});

export interface ScrollMetrics { size: number; total: number; offset: number }

export interface ScrollTrack {
  across: boolean;
  short: boolean;
  key: "scrollTop" | "scrollLeft";
  max: number;
  travel: number;
  position: number;
  size: number;
  offset: number;
  length: number;
}

/** Thumb geometry for one axis, or null when the axis does not scroll. */
export function scrollTrack(m: ScrollMetrics, across: boolean): ScrollTrack | null {
  const max = m.total - m.size;
  if (!(max > 1) || !(m.size > 0)) return null;
  const short = m.size < SCROLL.small;
  const inset = short ? SCROLL.shortInset : SCROLL.inset;
  const run = Math.max(0, m.size - 2 * inset);
  const length = Math.min(run, Math.max(SCROLL.minThumb, run * m.size / m.total));
  const travel = run - length;
  const offset = Math.min(Math.max(m.offset, 0), max);
  return {
    across, short, key: across ? "scrollLeft" : "scrollTop", max, travel,
    position: inset + travel * offset / max, size: m.size, offset, length,
  };
}
