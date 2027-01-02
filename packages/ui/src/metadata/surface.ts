import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Panel and J3Card: the framed sections from the frozen v1.38 kit (layout.js panel()). Both are a grid of their
// header, content and footer with the v5 gap, framed by a 1 px border with v5 panel padding (v5 gap when compact).
// As in v1.38, a title or an actions slot draws the header as J3PageHeader at level 2 (with its title line and any
// count through J3Badge), and the header slot replaces it.
// Fixed height is intentionally on J3Panel only (with v-j3-scroll and scrollKey), not J3Card: cards stay lightweight
// short summaries (and may be href links where a nested scroll region is invalid); use J3Panel or J3ScrollArea (#1149).

export interface J3PanelProps {
  /** The header's level 2 title, drawn by J3PageHeader; it also names the scrolling content when label is unset. */
  title?: string;
  /** A short line under the title. */
  description?: string;
  /** Optional count badge drawn beside the title through J3PageHeader (J3Badge). */
  count?: string | number;
  /** Drops the padding to the v5 gap (8 px) instead of the v5 panel padding (12 px). */
  compact?: boolean;
  /** Fixes the content's height (a positive number of pixels or a CSS length); taller content then scrolls with the j3w1 bar. */
  height?: number | string;
  /** Names the scrolling content as a region (default: the title); only used with height. */
  label?: string;
  /** Remembers the content's scroll position under exactly this key; only used with height. */
  scrollKey?: string;
  /** Set while replacing content in place to keep the scroll position; only used with height and scrollKey. */
  refreshing?: boolean;
  selectable?: J3Selectable;
}

export interface J3CardProps {
  /** The header's level 2 title, drawn by J3PageHeader. */
  title?: string;
  /** A short line under the title. */
  description?: string;
  /** Optional count badge drawn beside the title through J3PageHeader (J3Badge). */
  count?: string | number;
  /** Drops the padding to the v5 gap (8 px) instead of the v5 panel padding (12 px). */
  compact?: boolean;
  /**
   * Makes the whole card one link to this address: it lifts on hover and takes the keyboard focus ring. An address the
   * kit's link rule refuses, such as javascript:, leaves a plain card without a link.
   */
  href?: string;
  /** Marks the card busy (aria-busy) and draws J3Skeleton (three lines, role status named Loading) in place of the content while it loads. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export interface J3SurfaceSlots {
  header?(): unknown;
  actions?(): unknown;
  default?(): unknown;
  footer?(): unknown;
}

export const panelDefaults = {
  title: undefined,
  description: undefined,
  count: undefined,
  compact: false,
  height: undefined,
  label: undefined,
  scrollKey: undefined,
  refreshing: false,
  selectable: undefined,
} as const satisfies Partial<J3PanelProps>;

export const cardDefaults = {
  title: undefined,
  description: undefined,
  count: undefined,
  compact: false,
  href: undefined,
  loading: false,
  selectable: undefined,
} as const satisfies Partial<J3CardProps>;

const surfaceSlots = { header: { props: [] }, actions: { props: [] }, default: { props: [] }, footer: { props: [] } } as const;

export const panelMetadata = {
  props: {
    title: { required: false, type: "string" },
    description: { required: false, type: "string" },
    count: { required: false, type: "string | number" },
    compact: { required: false, type: "boolean", default: panelDefaults.compact },
    height: { required: false, type: "number | string" },
    label: { required: false, type: "string" },
    scrollKey: { required: false, type: "string" },
    refreshing: { required: false, type: "boolean", default: panelDefaults.refreshing },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: surfaceSlots,
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3PanelProps, J3SurfaceSlots, Record<never, never>>;

export const cardMetadata = {
  props: {
    title: { required: false, type: "string" },
    description: { required: false, type: "string" },
    count: { required: false, type: "string | number" },
    compact: { required: false, type: "boolean", default: cardDefaults.compact },
    href: { required: false, type: "string" },
    loading: { required: false, type: "boolean", default: cardDefaults.loading },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: surfaceSlots,
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3CardProps, J3SurfaceSlots, Record<never, never>>;

/**
 * v1.38's height (p.height ? area : content): a finite, positive number is pixels and a non-empty string a CSS length
 * as given; unset, 0 and an empty string draw no scroll area.
 */
export function panelHeight(value: number | string | undefined): string | undefined {
  if (typeof value === "number") return Number.isFinite(value) && value > 0 ? value + "px" : undefined;
  return value?.trim() ? value : undefined;
}
