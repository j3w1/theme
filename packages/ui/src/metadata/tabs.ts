import type { J3Selectable } from "../config";
import type { J3ChoiceItem, J3ChoiceOption, J3ChoiceValue } from "../primitives/options";
import type { ComponentMetadata } from "./component";

// J3Tabs: switch between sibling views and keep live counts visible, from the frozen v1.38 kit (navigation.js J3Tabs).

/** A tab as an object: a choice with optional icon, platform mark and live count. */
export interface J3TabsOption extends J3ChoiceOption {
  /** Optional 14 px J3Icon name shown before the label. */
  icon?: string;
  /** Optional platform mark key shown before the label when J3PlatformMark or brand artwork is registered. */
  platform?: string;
  /** Optional live count shown after the label, formatted in the provider locale. */
  count?: number;
}

export type J3TabsItem = J3ChoiceItem<J3TabsOption>;

export interface J3TabsProps {
  /** The accessible name of the tablist and its horizontal scroll region. */
  label?: string;
  /** The tabs in display order: strings, numbers or { label, value, disabled, icon, platform, count } objects. */
  items?: readonly J3TabsItem[];
  /** The active tab value (v-model). */
  modelValue?: J3ChoiceValue;
  /** Disables every tab: drawn at 38 % with a 1 px disabled border, not-allowed cursor and no tab stop. */
  disabled?: boolean;
  selectable?: J3Selectable;
}

export interface J3TabsEvents {
  "update:modelValue": [value: J3ChoiceValue];
  select: [item: J3TabsItem];
}

export interface J3TabsSlots {
  item?: (props: { item: J3TabsItem; active: boolean }) => unknown;
}

export const tabsDefaults = {
  label: undefined,
  items: undefined,
  modelValue: undefined,
  disabled: false,
  selectable: undefined,
} as const satisfies Partial<J3TabsProps>;

export const tabsMetadata = {
  props: {
    label: { required: false, type: "string" },
    items: { required: false, type: "readonly J3TabsItem[]" },
    modelValue: { required: false, type: "string | number" },
    disabled: { required: false, type: "boolean", default: tabsDefaults.disabled },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    item: { props: ["scope: { item: J3TabsItem; active: boolean }"] },
  },
  events: {
    "update:modelValue": { payload: ["value: string | number"] },
    select: { payload: ["item: J3TabsItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3TabsProps, J3TabsSlots, J3TabsEvents>;
