import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Panel and J3Card: the framed sections from the frozen v1.38 kit (layout.js panel()). Both are a grid of their
// header, content and footer with the v5 gap, framed by a 1 px border with v5 panel padding (v5 gap when compact).
// The title, description and actions props of v1.38 come with J3PageHeader; the count waits for J3Badge.

export interface J3PanelProps {
  /** Drops the padding to the v5 gap (8 px) instead of the v5 panel padding (12 px). */
  compact?: boolean;
  /** Fixes the content's height (a number in pixels or a CSS length); taller content then scrolls with the j3w1 bar. */
  height?: number | string;
  /** Names the scrolling content as a region; only used with height. */
  label?: string;
  /** Remembers the content's scroll position under exactly this key; only used with height. */
  scrollKey?: string;
  selectable?: J3Selectable;
}

export interface J3CardProps {
  /** Drops the padding to the v5 gap (8 px) instead of the v5 panel padding (12 px). */
  compact?: boolean;
  /** Makes the whole card one link to this address: it lifts on hover and takes the keyboard focus ring. */
  href?: string;
  /** Marks the card busy (aria-busy) while its content loads. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export interface J3SurfaceSlots {
  header?(): unknown;
  default?(): unknown;
  footer?(): unknown;
}

export const panelDefaults = {
  compact: false,
  height: undefined,
  label: undefined,
  scrollKey: undefined,
  selectable: undefined,
} as const satisfies Partial<J3PanelProps>;

export const cardDefaults = {
  compact: false,
  href: undefined,
  loading: false,
  selectable: undefined,
} as const satisfies Partial<J3CardProps>;

const surfaceSlots = { header: { props: [] }, default: { props: [] }, footer: { props: [] } } as const;

export const panelMetadata = {
  props: {
    compact: { required: false, type: "boolean", default: panelDefaults.compact },
    height: { required: false, type: "number | string" },
    label: { required: false, type: "string" },
    scrollKey: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: surfaceSlots,
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3PanelProps, J3SurfaceSlots, Record<never, never>>;

export const cardMetadata = {
  props: {
    compact: { required: false, type: "boolean", default: cardDefaults.compact },
    href: { required: false, type: "string" },
    loading: { required: false, type: "boolean", default: cardDefaults.loading },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: surfaceSlots,
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3CardProps, J3SurfaceSlots, Record<never, never>>;

/** A height in pixels for a finite, non-negative number, a CSS length as given, else none (v1.38 unit()). */
export function panelHeight(value: number | string | undefined): string | undefined {
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? value + "px" : undefined;
  return value?.trim() ? value : undefined;
}
