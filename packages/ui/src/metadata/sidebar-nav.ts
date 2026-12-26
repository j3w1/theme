import type { J3Selectable } from "../config";
import type { J3RouteLocation } from "../primitives/route-link";
import type { ComponentMetadata } from "./component";

export type { J3RouteLocation };

// J3SidebarNav: the public sidebar from the frozen v1.38 kit (sidebar.js J3SidebarNav). A flat list (items) draws
// v1.38's framed list of rows; groups draw v1.38's sectioned sidebar with disclosure titles, captions and nested groups.

/** An item's value: what v-model holds for the current item. */
export type J3SidebarNavValue = string | number;

/** One destination. A plain string is an item whose label and value are that string. */
export interface J3SidebarNavLink {
  label: string;
  /** What v-model holds when this item is current; defaults to id, then label. */
  value?: J3SidebarNavValue;
  id?: string;
  /** A link destination: the item is a link. Without one, or with a refused URL, it is a button. Wins over to when both are given. */
  href?: string;
  /** A vue-router location: with $router on the app the item is a link whose plain left clicks call router.push(to); without a router, a safe string renders a native anchor. */
  to?: J3RouteLocation;
  /** A J3Icon name drawn before the label. */
  icon?: string;
  /** A count at the end of the row: a small pill in a flat list, quiet text in a group. */
  count?: number;
  /** The item cannot be chosen and draws at 38 %. */
  disabled?: boolean;
}

export type J3SidebarNavItem = string | J3SidebarNavLink;

/** A caption row between the items of a group. */
export interface J3SidebarNavCaption {
  caption: string;
  /** Draws a line above the caption, for a new part of a long group. */
  divider?: boolean;
}

/** A section with a disclosure title; groups nest. */
export interface J3SidebarNavGroup {
  /** Stable among its siblings: open state is kept by the path of ids while the nav is mounted. */
  id: string;
  label: string;
  /** A J3Icon name drawn before the title. */
  icon?: string;
  /** A count after the title. */
  count?: number;
  /** Open at first: top-level groups default to open, nested groups to closed. */
  open?: boolean;
  /** The title cannot be toggled and draws at 38 %. */
  disabled?: boolean;
  items: readonly J3SidebarNavEntry[];
}

export type J3SidebarNavEntry = J3SidebarNavItem | J3SidebarNavGroup | J3SidebarNavCaption;

export interface J3SidebarNavProps {
  /** A flat list of destinations. Ignored when groups is set. */
  items?: readonly J3SidebarNavItem[];
  /** Sections with titles, captions and nested groups. */
  groups?: readonly J3SidebarNavGroup[];
  /** The navigation landmark's accessible name. */
  label?: string;
  /** The current item's value (v-model). Left unset, the nav keeps its own current item. */
  modelValue?: J3SidebarNavValue;
  /** Remembers the scroll position and the open groups per history entry under this key; without one nothing is kept. */
  scrollKey?: string;
  /** Set while replacing items or groups in place to keep the scroll position; only used with scrollKey. */
  refreshing?: boolean;
  selectable?: J3Selectable;
}

export interface J3SidebarNavSlots {
  item?(scope: { item: J3SidebarNavItem }): unknown;
}

export interface J3SidebarNavEvents {
  "update:modelValue": [value: J3SidebarNavValue];
  select: [item: J3SidebarNavItem];
}

export const sidebarNavDefaults = {
  items: undefined,
  groups: undefined,
  label: "Pages",
  modelValue: undefined,
  scrollKey: undefined,
  refreshing: false,
  selectable: undefined,
} as const;

/** v1.38's key(): the value, else the id, else the label; a string item is its own value. */
export const itemValue = (item: J3SidebarNavItem): J3SidebarNavValue =>
  typeof item === "string" ? item : item.value ?? item.id ?? item.label;
export const itemLabel = (item: J3SidebarNavItem) => (typeof item === "string" ? item : item.label);
export const isGroup = (entry: J3SidebarNavEntry): entry is J3SidebarNavGroup =>
  typeof entry === "object" && Array.isArray((entry as J3SidebarNavGroup).items);
export const isCaption = (entry: J3SidebarNavEntry): entry is J3SidebarNavCaption =>
  typeof entry === "object" && typeof (entry as J3SidebarNavCaption).caption === "string" && !isGroup(entry);

export const sidebarNavMetadata = {
  props: {
    items: { required: false, type: "J3SidebarNavItem[]" },
    groups: { required: false, type: "J3SidebarNavGroup[]" },
    label: { required: false, type: "string", default: sidebarNavDefaults.label },
    modelValue: { required: false, type: "string | number" },
    scrollKey: { required: false, type: "string" },
    refreshing: { required: false, type: "boolean", default: sidebarNavDefaults.refreshing },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { item: { props: ["scope: { item: J3SidebarNavItem }"] } },
  events: {
    "update:modelValue": { payload: ["value: string | number"] },
    select: { payload: ["item: J3SidebarNavItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3SidebarNavProps, J3SidebarNavSlots, J3SidebarNavEvents>;
