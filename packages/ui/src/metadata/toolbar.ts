import type { J3Selectable } from "../config";
import type { J3ChoiceItem, J3ChoiceOption, J3ChoiceValue } from "../primitives/options";
import type { ComponentMetadata } from "./component";

// J3Toolbar: collect related tools in one keyboard group, from the frozen v1.38 kit (navigation.js J3Toolbar).

/** A toolbar item as an object: a choice with optional loading state, icon, platform mark, count and accessible label. */
export interface J3ToolbarOption extends J3ChoiceOption {
  /** Shows J3Button's 12 px busy arc at the same label width (0 px shift) and blocks activation while busy. */
  loading?: boolean;
  /** Optional 14 px J3Icon name shown before the label. */
  icon?: string;
  /** Optional platform mark key shown before the label when J3PlatformMark or brand artwork is registered. */
  platform?: string;
  /** Optional count shown after the label, formatted in the provider locale. */
  count?: number;
  /** Optional accessible name override (useful when an item uses custom slot content or icon-only presentation). */
  ariaLabel?: string;
}

export type J3ToolbarItem = J3ChoiceItem<J3ToolbarOption>;

export interface J3ToolbarProps {
  /** Accessible name of the toolbar (role="toolbar"). */
  label?: string;
  /** Tools in display order: strings, numbers or { label, value, disabled, loading, icon, platform, count, ariaLabel } objects. */
  items?: readonly J3ToolbarItem[];
  /** Currently active/pressed tool value (v-model). */
  modelValue?: J3ChoiceValue;
  /** Disables every tool in the toolbar: drawn at 38 % with not-allowed cursor and no tab stop. */
  disabled?: boolean;
  selectable?: J3Selectable;
}

export interface J3ToolbarEvents {
  "update:modelValue": [value: J3ChoiceValue];
  select: [item: J3ToolbarItem];
}

export interface J3ToolbarSlots {
  item?: (props: { item: J3ToolbarItem; active: boolean }) => unknown;
}

export const toolbarDefaults = {
  label: undefined,
  items: undefined,
  modelValue: undefined,
  disabled: false,
  selectable: undefined,
} as const satisfies Partial<J3ToolbarProps>;

export const toolbarMetadata = {
  props: {
    label: { required: false, type: "string" },
    items: { required: false, type: "readonly J3ToolbarItem[]" },
    modelValue: { required: false, type: "string | number" },
    disabled: { required: false, type: "boolean", default: toolbarDefaults.disabled },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    item: { props: ["scope: { item: J3ToolbarItem; active: boolean }"] },
  },
  events: {
    "update:modelValue": { payload: ["value: string | number"] },
    select: { payload: ["item: J3ToolbarItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3ToolbarProps, J3ToolbarSlots, J3ToolbarEvents>;
