import type { J3Selectable } from "../config";
import type { J3RouteLocation } from "../primitives/route-link";
import type { J3StorageInput, J3StorageLike } from "../primitives/storage";
import type { ComponentMetadata } from "./component";

export type { J3RouteLocation, J3StorageInput, J3StorageLike };

/** An item's value: what v-model holds for the active destination. */
export type J3NavRailValue = string | number;

/** Layout mode for J3NavRail: auto tracks the viewport width, or force a specific breakpoint mode. */
export type J3NavRailMode = "auto" | "wide" | "tablet" | "fold" | "bottom";

/** Resolved layout mode after evaluating viewport width. */
export type J3NavRailResolvedMode = Exclude<J3NavRailMode, "auto">;

/** Live mark kind resolved by urgency: failed > needs-you > working. */
export type J3NavRailMarkKind = "failed" | "needs-you" | "working";

/** Storage scope for per-device button order: vertical rail vs closed-phone bottom bar. */
export type J3NavRailOrderScope = "rail" | "bottom";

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
  /** Optional positive count of failed items (highest live-mark priority, danger red). */
  failed?: number;
  /** Optional positive count of items waiting for the user (orange attention mark, beats working). */
  needsYou?: number;
  /** Optional positive count shown as a corner attention badge (same tier as needsYou). */
  badge?: number;
  /** Optional running indicator (lowest live-mark priority, 2x4 moving yellow dots). */
  working?: number | boolean;
  /** Optional accessible tooltip describing the active live mark. */
  markTooltip?: string;
  /** Optional accessible tooltip describing the badge count (defaults to "<badge> waiting"). */
  badgeTooltip?: string;
  /** Locks the item in its default slot when reorderable is enabled. */
  locked?: boolean;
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
  /** Optional shortcut label (e.g. "Ctrl+K") that enables the top Search button in vertical rail modes. */
  searchShortcut?: string;
  /** Label shown on the top Search button in vertical rail modes. */
  searchLabel?: string;
  /** Enables button reordering (Button order sheet/dialog, vertical rail direct drag, right-click menu, and Alt+Arrow keys). */
  reorderable?: boolean;
  /** Controlled order of primary item ids for the vertical rail (v-model:order). */
  order?: readonly J3NavRailValue[];
  /** Controlled order of primary item ids for the closed-phone bottom bar (v-model:bottomOrder). */
  bottomOrder?: readonly J3NavRailValue[];
  /** Controls the built-in Button order sheet/dialog (v-model:reorderOpen). */
  reorderOpen?: boolean;
  /** Heading shown in the Button order sheet/dialog. */
  reorderLabel?: string;
  /** Optional app-supplied storage (or lazy getter) to remember item order per device (rail and bottom stored separately). */
  storage?: J3StorageInput;
  /** Key prefix used when saving item order to app-supplied storage. */
  storageKey?: string;
  selectable?: J3Selectable;
}

export interface J3NavRailSlots {
  item?(scope: { item: J3NavRailItem; active: boolean; mode: J3NavRailResolvedMode }): unknown;
}

export interface J3NavRailEvents {
  "update:modelValue": [value: J3NavRailValue];
  select: [item: J3NavRailItem];
  search: [];
  "update:order": [order: J3NavRailValue[]];
  "update:bottomOrder": [order: J3NavRailValue[]];
  "update:reorderOpen": [open: boolean];
  reorder: [order: J3NavRailValue[], scope: J3NavRailOrderScope];
  "reorder-error": [error: unknown, scope: J3NavRailOrderScope];
}

export interface J3NavRailMethods {
  openReorder(): void;
  closeReorder(): void;
  resetOrder(scope?: J3NavRailOrderScope): void;
}

export const navRailDefaults = {
  items: undefined,
  utilityItems: undefined,
  modelValue: undefined,
  label: "Workspace navigation",
  mode: "auto" as J3NavRailMode,
  searchShortcut: undefined,
  searchLabel: "Search",
  reorderable: false,
  order: undefined,
  bottomOrder: undefined,
  reorderOpen: false,
  reorderLabel: "Button order",
  storage: undefined,
  storageKey: "j3-nav-rail-order",
  selectable: undefined,
} as const;

export const navRailMetadata = {
  props: {
    items: { required: false, type: "J3NavRailItem[]" },
    utilityItems: { required: false, type: "J3NavRailItem[]" },
    modelValue: { required: false, type: "string | number" },
    label: { required: false, type: "string", default: navRailDefaults.label },
    mode: { required: false, type: '"auto" | "wide" | "tablet" | "fold" | "bottom"', default: navRailDefaults.mode },
    searchShortcut: { required: false, type: "string" },
    searchLabel: { required: false, type: "string", default: navRailDefaults.searchLabel },
    reorderable: { required: false, type: "boolean", default: navRailDefaults.reorderable },
    order: { required: false, type: "(string | number)[]" },
    bottomOrder: { required: false, type: "(string | number)[]" },
    reorderOpen: { required: false, type: "boolean", default: navRailDefaults.reorderOpen },
    reorderLabel: { required: false, type: "string", default: navRailDefaults.reorderLabel },
    storage: { required: false, type: "J3StorageInput" },
    storageKey: { required: false, type: "string", default: navRailDefaults.storageKey },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    item: { props: ['scope: { item: J3NavRailItem; active: boolean; mode: "wide" | "tablet" | "fold" | "bottom" }'] },
  },
  events: {
    "update:modelValue": { payload: ["value: string | number"] },
    select: { payload: ["item: J3NavRailItem"] },
    search: { payload: [] },
    "update:order": { payload: ["order: (string | number)[]"] },
    "update:bottomOrder": { payload: ["order: (string | number)[]"] },
    "update:reorderOpen": { payload: ["open: boolean"] },
    reorder: { payload: ["order: (string | number)[]", 'scope: "rail" | "bottom"'] },
    "reorder-error": { payload: ["error: unknown", 'scope: "rail" | "bottom"'] },
  },
  methods: {
    openReorder: { parameters: [], returns: "void" },
    closeReorder: { parameters: [], returns: "void" },
    resetOrder: { parameters: ['scope?: "rail" | "bottom"'], returns: "void" },
  },
} satisfies ComponentMetadata<J3NavRailProps, J3NavRailSlots, J3NavRailEvents, J3NavRailMethods>;
