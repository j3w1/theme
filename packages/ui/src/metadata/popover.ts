import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Popover: a panel of content anchored to its trigger, from the frozen v1.38 kit (navigation.js J3Popover).
// The placement lives in primitives/popup.ts, shared with the later pickers and J3HoverCard.

export interface J3PopoverProps {
  /** Names the default trigger and the panel. */
  label?: string;
  /** Open state for v-model:open. Left unset, the popover keeps its own state. */
  open?: boolean;
  /** Disables the default trigger and keeps the popover closed. */
  disabled?: boolean;
  /** A J3Icon name drawn before the label in the default trigger, in place of the chevron (v1.38). */
  icon?: string;
  /** Optional count rendered as a J3Badge inside the default trigger. */
  count?: string | number;
  selectable?: J3Selectable;
}

export interface J3PopoverSlots {
  trigger?(scope: { toggle: () => void; open: boolean }): unknown;
  default?(scope: { close: () => void }): unknown;
}

export interface J3PopoverEvents {
  "update:open": [open: boolean];
}

export const popoverDefaults = { label: undefined, open: undefined, disabled: false, icon: undefined, count: undefined, selectable: undefined } as const satisfies Partial<J3PopoverProps>;

export const popoverMetadata = {
  props: {
    label: { required: false, type: "string" },
    open: { required: false, type: "boolean" },
    disabled: { required: false, type: "boolean", default: popoverDefaults.disabled },
    icon: { required: false, type: "string" },
    count: { required: false, type: "string | number" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    trigger: { props: ["scope: { toggle: () => void; open: boolean }"] },
    default: { props: ["scope: { close: () => void }"] },
  },
  events: { "update:open": { payload: ["open: boolean"] } },
  methods: {},
} satisfies ComponentMetadata<J3PopoverProps, J3PopoverSlots, J3PopoverEvents>;
