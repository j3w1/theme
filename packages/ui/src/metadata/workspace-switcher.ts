import type { VNodeChild } from "vue";
import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3SelectItem } from "./select";

// J3WorkspaceSwitcher: change the active workspace (inventory C2 row 10, v1.38 navigation source). v1.38 builds it on
// its select field, so an item is a J3Select option whose key is a string or a number.

export type J3WorkspaceSwitcherValue = string | number;

export type J3WorkspaceSwitcherItem<T extends J3WorkspaceSwitcherValue = J3WorkspaceSwitcherValue> = J3SelectItem<T>;

export interface J3WorkspaceSwitcherProps<T extends J3WorkspaceSwitcherValue = J3WorkspaceSwitcherValue> {
  /** The workspaces: strings, numbers, or objects with a unique value, id or key and a label, title or name. */
  items?: readonly J3WorkspaceSwitcherItem<T>[];
  /** The current workspace's key. It belongs to the parent. */
  modelValue?: T;
  /** Names the trigger and the list; "Workspace" when unset or empty. */
  label?: string;
  disabled?: boolean;
  selectable?: J3Selectable;
}

export interface J3WorkspaceSwitcherSlots {
  option?(scope: {
    option: J3SelectItem;
    selected: boolean;
    query: string;
    highlight: (value: string | number) => VNodeChild;
  }): unknown;
}

export interface J3WorkspaceSwitcherEvents<T extends J3WorkspaceSwitcherValue = J3WorkspaceSwitcherValue> {
  "update:modelValue": [value: T];
  select: [item: J3SelectItem];
}

export const workspaceSwitcherDefaults = {
  items: undefined, modelValue: undefined, label: undefined, disabled: false, selectable: undefined,
} as const;

export const workspaceSwitcherMetadata = {
  props: {
    items: { required: false, type: "readonly J3WorkspaceSwitcherItem[]" },
    modelValue: { required: false, type: "string | number" },
    label: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: workspaceSwitcherDefaults.disabled },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    option: { props: ["scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string | number) => VNodeChild }"] },
  },
  events: {
    "update:modelValue": { payload: ["value: string | number"] },
    select: { payload: ["item: J3SelectItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3WorkspaceSwitcherProps, J3WorkspaceSwitcherSlots, J3WorkspaceSwitcherEvents>;
