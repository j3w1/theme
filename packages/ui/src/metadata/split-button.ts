import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export type J3SplitButtonVariant = "primary" | "outline" | "danger";

export interface J3SplitButtonOptionObject {
  label?: string;
  title?: string;
  name?: string;
  value?: string | number;
  id?: string | number;
  key?: string | number;
  icon?: string;
  keys?: readonly string[];
  keycap?: string;
  danger?: boolean;
  disabled?: boolean;
  divider?: boolean;
}

export type J3SplitButtonOption = string | J3SplitButtonOptionObject;

export interface J3SplitButtonProps {
  /** Primary action label; also names the main button when iconOnly is set. */
  label?: string;
  /** Alternative actions opened in a J3Menu command menu (and bottom sheet on phones). */
  options?: readonly J3SplitButtonOption[];
  /** Busy state on the main action; disables the menu trigger while loading. */
  loading?: boolean;
  /** Disables both halves and closes the menu state. */
  disabled?: boolean;
  /** J3Icon name for the main action. Defaults to "play" when iconOnly is set with no icon or slot. */
  icon?: string;
  /** Render only the icon in the main half while keeping label as its accessible name. */
  iconOnly?: boolean;
  /** Visual variant: primary (default), outline, or danger. */
  variant?: J3SplitButtonVariant;
  /** Controlled open state for v-model:open. Unset lets the trigger manage its own state. */
  open?: boolean;
  selectable?: J3Selectable;
}

export interface J3SplitButtonSlots {
  icon?(): unknown;
}

export interface J3SplitButtonEvents {
  click: [event: MouseEvent];
  select: [option: J3SplitButtonOption];
  "update:open": [open: boolean];
}

export const splitButtonDefaults = {
  label: undefined,
  options: undefined,
  loading: false,
  disabled: false,
  icon: undefined,
  iconOnly: false,
  variant: "primary",
  open: undefined,
  selectable: undefined,
} as const satisfies Partial<J3SplitButtonProps>;

export const splitButtonMetadata = {
  props: {
    label: { required: false, type: "string" },
    options: { required: false, type: "readonly J3SplitButtonOption[]" },
    loading: { required: false, type: "boolean", default: splitButtonDefaults.loading },
    disabled: { required: false, type: "boolean", default: splitButtonDefaults.disabled },
    icon: { required: false, type: "string" },
    iconOnly: { required: false, type: "boolean", default: splitButtonDefaults.iconOnly },
    variant: { required: false, type: '"primary" | "outline" | "danger"', default: splitButtonDefaults.variant },
    open: { required: false, type: "boolean" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    icon: { props: [] },
  },
  events: {
    click: { payload: ["event: MouseEvent"] },
    select: { payload: ["option: J3SplitButtonOption"] },
    "update:open": { payload: ["open: boolean"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3SplitButtonProps, J3SplitButtonSlots, J3SplitButtonEvents>;
