import type { J3Selectable } from "../config";
import type { J3ButtonVariant } from "./button";
import type { ComponentMetadata } from "./component";

// J3Menu: a command menu opened from a trigger through J3Popover (desktop anchor, phone bottom sheet),
// from the frozen v1.38 kit (navigation.js chooser('menu')).

export interface J3MenuItem {
  /** Visible command label. */
  label: string;
  /** Value identifying the command; defaults to label when omitted. */
  value?: string | number;
  /** Disables the item (skipped by keyboard, aria-disabled, 38 % opacity, no hover lift). */
  disabled?: boolean;
  /** Optional J3Icon name drawn at 14 px in the 16 px leading slot. */
  icon?: string;
  /** Optional safe destination URL; unsafe schemes are refused and rendered as a button. */
  href?: string;
  /** Marks a destructive command in v5 danger colour. */
  danger?: boolean;
  /** Optional keyboard shortcut key names rendered as J3Kbd caps. */
  keys?: readonly string[];
  /** Marks the current or checked command with a check glyph and bold heading ink. */
  checked?: boolean;
  /** Shows the trailing submenu chevron and sets aria-haspopup="menu". */
  submenu?: boolean;
  /** Optional trailing count, written as 1,200 in every locale. */
  count?: number;
}

export interface J3MenuDivider {
  divider: true;
}

export type J3MenuEntry = string | J3MenuItem | J3MenuDivider;

export interface J3MenuProps {
  /** Commands and dividers ("-" or { divider: true }) listed in the menu. */
  items: readonly J3MenuEntry[];
  /** Names the default trigger button and the menu landmark. */
  label?: string;
  /** Open state for v-model:open. Left unset, the menu keeps its own state. */
  open?: boolean;
  /** Disables the default trigger and keeps the menu closed. */
  disabled?: boolean;
  /** Visual level of the default J3Button trigger. */
  variant?: J3ButtonVariant;
  /** Optional J3Icon name on the default J3Button trigger. */
  icon?: string;
  /** Shows the filter field above the list; coarse-pointer sheets also show it automatically when items.length >= 5. */
  searchable?: boolean;
  selectable?: J3Selectable;
}

export interface J3MenuSlots {
  /** Custom trigger control replacing the default J3Button. */
  default?(scope: { toggle: () => void; open: boolean; controls: string | undefined }): unknown;
  /** Custom label content for each menu item. */
  item?(scope: { item: J3MenuItem; disabled: boolean }): unknown;
}

export interface J3MenuEvents {
  select: [item: J3MenuItem];
  "update:open": [open: boolean];
}

export function isMenuDivider(entry: J3MenuEntry): entry is "-" | J3MenuDivider {
  return entry === "-" || (typeof entry === "object" && entry !== null && "divider" in entry && entry.divider === true);
}

export function normalizeMenuItem(entry: string | J3MenuItem): J3MenuItem {
  if (typeof entry === "string") return { label: entry, value: entry };
  return { ...entry, value: entry.value ?? entry.label };
}

export const menuDefaults = {
  label: undefined,
  open: undefined,
  disabled: false,
  variant: "secondary" as J3ButtonVariant,
  icon: undefined,
  searchable: false,
  selectable: undefined,
} as const satisfies Partial<J3MenuProps>;

export const menuMetadata = {
  props: {
    items: { required: true, type: "readonly (string | J3MenuItem | J3MenuDivider)[]" },
    label: { required: false, type: "string" },
    open: { required: false, type: "boolean" },
    disabled: { required: false, type: "boolean", default: menuDefaults.disabled },
    variant: { required: false, type: '"primary" | "secondary" | "tertiary" | "danger"', default: menuDefaults.variant },
    icon: { required: false, type: "string" },
    searchable: { required: false, type: "boolean", default: menuDefaults.searchable },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: ["scope: { toggle: () => void; open: boolean; controls: string | undefined }"] },
    item: { props: ["scope: { item: J3MenuItem; disabled: boolean }"] },
  },
  events: {
    select: { payload: ["item: J3MenuItem"] },
    "update:open": { payload: ["open: boolean"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3MenuProps, J3MenuSlots, J3MenuEvents>;
