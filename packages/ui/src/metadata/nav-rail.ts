import type { J3Selectable } from "../config";
import type { J3RouteLocation } from "../primitives/route-link";
import type { ComponentMetadata } from "./component";

export type { J3RouteLocation };

/** An item's value: what v-model holds for the active destination. */
export type J3NavRailValue = string | number;

/** Layout mode for J3NavRail: auto tracks the viewport width, or force a specific breakpoint mode. */
export type J3NavRailMode = "auto" | "wide" | "tablet" | "fold" | "bottom";

/** Resolved layout mode after evaluating viewport width. */
export type J3NavRailResolvedMode = Exclude<J3NavRailMode, "auto">;

/** One destination in the navigation rail or bottom bar. */
export interface J3NavRailItem {
  /** Stable identifier emitted via update:modelValue. */
  id: J3NavRailValue;
  /** Short visible word drawn below the icon inside the button. */
  label: string;
  /** J3Icon glyph name drawn above the label. */
  icon: string;
  /** Optional link URL. Wins over to when both are given. */
  href?: string;
  /** Optional vue-router location. */
  to?: J3RouteLocation;
  /** Optional positive count shown as a corner attention badge. */
  badge?: number;
  /** Optional accessible tooltip describing the badge count (defaults to "<badge> waiting"). */
  badgeTooltip?: string;
  /** Disables the item and dims it to 38 %. */
  disabled?: boolean;
}

export interface J3NavRailProps {
  /** Primary destinations shown in the rail (or first in the bottom strip). */
  items?: readonly J3NavRailItem[];
  /** Secondary utility destinations pinned at the bottom of the rail (or trailing in the bottom strip). */
  utilityItems?: readonly J3NavRailItem[];
  /** Current active destination id (v-model). */
  modelValue?: J3NavRailValue;
  /** Accessible name for the navigation landmark. */
  label?: string;
  /** Layout mode: "auto" switches wide (>= 1280), tablet (>= 900), fold (>= 600), and bottom (< 600). */
  mode?: J3NavRailMode;
  /** Freezes button order while scrolling the bottom strip or pressing a destination, updating badges in place until idle (`shell.order-hold`, default true). */
  holdOrder?: boolean;
  selectable?: J3Selectable;
}

export interface J3NavRailSlots {
  item?(scope: { item: J3NavRailItem; active: boolean; mode: J3NavRailResolvedMode }): unknown;
}

export interface J3NavRailEvents {
  "update:modelValue": [value: J3NavRailValue];
  select: [item: J3NavRailItem];
}

export const navRailDefaults = {
  items: undefined,
  utilityItems: undefined,
  modelValue: undefined,
  label: "Workspace navigation",
  mode: "auto" as J3NavRailMode,
  holdOrder: true,
  selectable: undefined,
} as const;

export const navRailMetadata = {
  props: {
    items: { required: false, type: "J3NavRailItem[]" },
    utilityItems: { required: false, type: "J3NavRailItem[]" },
    modelValue: { required: false, type: "string | number" },
    label: { required: false, type: "string", default: navRailDefaults.label },
    mode: { required: false, type: '"auto" | "wide" | "tablet" | "fold" | "bottom"', default: navRailDefaults.mode },
    holdOrder: { required: false, type: "boolean", default: navRailDefaults.holdOrder },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    item: { props: ['scope: { item: J3NavRailItem; active: boolean; mode: "wide" | "tablet" | "fold" | "bottom" }'] },
  },
  events: {
    "update:modelValue": { payload: ["value: string | number"] },
    select: { payload: ["item: J3NavRailItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3NavRailProps, J3NavRailSlots, J3NavRailEvents>;
