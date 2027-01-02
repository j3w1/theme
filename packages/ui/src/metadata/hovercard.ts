import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3HoverCard: a token, component or icon detail card anchored to its trigger on desktop
// and presented as a persistent bottom sheet on coarse pointers (v1.38 hovercard.js, D-054, D-055).

export interface J3HoverCardProps {
  /** Accessible name for the dialog and optional heading in the phone sheet. Defaults to "Details" in aria-label. */
  label?: string;
  /** Milliseconds to wait on pointer hover before opening. */
  delay?: number;
  /** Width limit in pixels before the desktop card is placed. Once placed, maxWidth alone limits it, as in v1.38. */
  width?: number;
  /** Maximum width of the desktop card in pixels. The card is as wide as its content up to this. */
  maxWidth?: number;
  /** Prevents opening and closes an open card. */
  disabled?: boolean;
  /** Controlled open state for v-model:open. Left unset, the card manages its own state. */
  open?: boolean;
  selectable?: J3Selectable;
}

export interface J3HoverCardSlots {
  default?(): unknown;
  card?(scope: { close: () => void }): unknown;
}

export interface J3HoverCardEvents {
  "update:open": [open: boolean];
}

export interface J3HoverCardMethods {
  show(): void;
  hide(): void;
}

export const hoverCardDefaults = {
  label: undefined,
  delay: 300,
  width: 300,
  maxWidth: 420,
  disabled: false,
  open: undefined,
  selectable: undefined,
} as const satisfies Partial<J3HoverCardProps>;

export const hoverCardMetadata = {
  props: {
    label: { required: false, type: "string" },
    delay: { required: false, type: "number", default: hoverCardDefaults.delay },
    width: { required: false, type: "number", default: hoverCardDefaults.width },
    maxWidth: { required: false, type: "number", default: hoverCardDefaults.maxWidth },
    disabled: { required: false, type: "boolean", default: hoverCardDefaults.disabled },
    open: { required: false, type: "boolean" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    card: { props: ["scope: { close: () => void }"] },
  },
  events: {
    "update:open": { payload: ["open: boolean"] },
  },
  methods: {
    show: { parameters: [], returns: "void" },
    hide: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3HoverCardProps, J3HoverCardSlots, J3HoverCardEvents, J3HoverCardMethods>;

/** Default hover delay in ms before opening on fine pointers. */
export const HOVERCARD_DELAY = 300;
/** Grace period in ms after leaving trigger and card before closing an unpinned card. */
export const HOVERCARD_GRACE = 150;
/** Sibling glide window in ms: hovering another card while one is open or just closed opens immediately without re-waiting 300 ms. */
export const HOVERCARD_GLIDE = 300;
/** Viewport margin in px on desktop. */
export const HOVERCARD_MARGIN = 8;
/** Vertical gap in px between the trigger and the anchored desktop card. */
export const HOVERCARD_GAP = 6;
/** Minimum width in px for the desktop card (clamped to viewport minus margins). */
export const HOVERCARD_MIN_WIDTH = 200;

export interface HoverCardRect { top: number; bottom: number; left: number; right: number; width: number; height: number }
export interface HoverCardView { x: number; y: number; width: number; height: number }
export type HoverCardSide = "below" | "above";
export interface HoverCardPlacement { side: HoverCardSide; left: number; top: number; maxHeight: number }

/**
 * Anchors the desktop card 6 px below its trigger when it fits, else 6 px above when above fits (or has more room),
 * clamped 8 px inside the visible viewport. Returns null when the trigger is off screen or has no box.
 */
export function hoverCardPlace(
  anchor: HoverCardRect,
  size: { width: number; height: number },
  view: HoverCardView,
): HoverCardPlacement | null {
  if (
    !anchor.width || !anchor.height
    || anchor.bottom <= view.y || anchor.top >= view.y + view.height
    || anchor.right <= view.x || anchor.left >= view.x + view.width
  ) {
    return null;
  }
  const margin = HOVERCARD_MARGIN;
  const gap = HOVERCARD_GAP;
  const belowTop = anchor.bottom + gap;
  const belowRoom = Math.max(0, view.y + view.height - margin - belowTop);
  const aboveRoom = Math.max(0, anchor.top - gap - (view.y + margin));
  const fitsBelow = size.height <= belowRoom;
  const fitsAbove = size.height <= aboveRoom;
  const useAbove = !fitsBelow && (fitsAbove || aboveRoom > belowRoom);
  const side: HoverCardSide = useAbove ? "above" : "below";
  const maxHeight = useAbove ? aboveRoom : belowRoom;
  const height = Math.min(size.height, maxHeight);
  const rawTop = useAbove ? anchor.top - gap - height : belowTop;
  const top = Math.round(Math.max(view.y + margin, rawTop));
  const left = Math.round(Math.max(view.x + margin, Math.min(view.x + view.width - margin - size.width, anchor.left)));
  return { side, left, top, maxHeight };
}
