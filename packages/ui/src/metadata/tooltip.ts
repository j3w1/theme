import type { InjectionKey } from "vue";
import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Tooltip: the hint for a control, from the frozen v1.38 kit (navigation.js J3Tooltip).

export interface J3TooltipProps {
  /** The hint. Unset or empty shows nothing. */
  text?: string;
  /** A key that triggers the control, shown after the text as a key cap. */
  shortcut?: string;
  /** Holds the tooltip shown, so a control can change its one hint in place (for example "Copied"). */
  open?: boolean;
  selectable?: J3Selectable;
}

export interface J3TooltipSlots {
  default?(): unknown;
}

export const tooltipDefaults = { text: undefined, shortcut: undefined, open: false, selectable: undefined } as const satisfies Partial<J3TooltipProps>;

export const tooltipMetadata = {
  props: {
    text: { required: false, type: "string" },
    shortcut: { required: false, type: "string" },
    open: { required: false, type: "boolean", default: tooltipDefaults.open },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3TooltipProps, J3TooltipSlots, Record<never, never>>;

/**
 * Internal: the element v-j3-tooltip is on, whose hint J3Tooltip then shows instead of wrapping a trigger. The id comes
 * with it, because useId starts again in a tree drawn outside the app's own.
 */
export const TOOLTIP_TARGET: InjectionKey<{ el: HTMLElement; id: string }> = Symbol("j3-tooltip-target");

/** Hover waits this long before showing; focus and tap show at once. */
export const TOOLTIP_DELAY = 500;
/** The tooltip keeps this far from the trigger and from the edges of the visible viewport. */
export const TOOLTIP_GAP = 8;
export const TOOLTIP_MAX_WIDTH = 320;
/** A touch target is at least this tall; a smaller trigger leaves the rest of it as extra gap. */
const TOUCH_TARGET = 44;

export interface TooltipRect { top: number; bottom: number; left: number; right: number; height: number }
export interface TooltipView { x: number; y: number; width: number; height: number }

/** The widest the tooltip may be in this view. */
export function tooltipMaxWidth(view: TooltipView): number {
  return Math.min(TOOLTIP_MAX_WIDTH, view.width - 2 * TOOLTIP_GAP);
}

/**
 * Where the tooltip goes (v1.38 J3Tooltip position): above the trigger when it fits, else below, centred on the
 * trigger and kept 8 px inside the visible viewport. Null when the trigger is off screen or neither side fits,
 * so the tooltip hides rather than cover the trigger.
 */
export function tooltipPlace(anchor: TooltipRect, box: { width: number; height: number }, view: TooltipView, coarse = false): { left: number; top: number } | null {
  const margin = TOOLTIP_GAP;
  const gap = TOOLTIP_GAP + (coarse ? Math.max(0, (TOUCH_TARGET - anchor.height) / 2) : 0);
  if (!anchor.height || anchor.bottom <= view.y || anchor.top >= view.y + view.height || anchor.right <= view.x || anchor.left >= view.x + view.width) return null;
  const above = Math.floor(anchor.top - gap - box.height);
  const below = Math.ceil(anchor.bottom + gap);
  const top = above >= view.y + margin ? above : below;
  if (top + box.height > view.y + view.height - margin) return null;
  const centred = Math.round((anchor.left + anchor.right - box.width) / 2);
  const left = Math.max(Math.ceil(view.x + margin), Math.min(Math.floor(view.x + view.width - margin - box.width), centred));
  return { left, top };
}
