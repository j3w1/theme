import type { VNodeChild } from "vue";
import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3ChoiceOption } from "../primitives/options";

export type J3SelectValue = string | number | object;
interface SelectFields<T> extends Omit<J3ChoiceOption, "value" | "id" | "key"> {
  value?: T;
  id?: T;
  key?: T;
  icon?: string;
  count?: number;
  checked?: boolean;
  divider?: boolean;
  keys?: readonly string[];
  keycap?: string;
}

// Without an explicit key the first of label, title and name becomes the model value.
// Dividers and permanently disabled entries cannot emit. A string model also accepts the String(item) fallback.
type SelectKey<T> = string extends T ? unknown :
  | { value: T } | { id: T } | { key: T }
  | { divider: true } | { disabled: true }
  | { label: T & string }
  | { label?: undefined; title: T & string }
  | { label?: undefined; title?: undefined; name: T & string };

// Infer the model from keys and v-model before checking the label fallback.
export type J3SelectOption<T extends J3SelectValue = J3SelectValue> = SelectFields<T> & NoInfer<SelectKey<T>>;

export type J3SelectItem<T extends J3SelectValue = J3SelectValue> = Extract<T, string | number> | J3SelectOption<T>;

export interface J3SelectProps<T extends J3SelectValue = J3SelectValue> {
  label?: string;
  options?: readonly J3SelectItem<T>[];
  modelValue?: T;
  disabled?: boolean;
  placeholder?: string;
  error?: string;
  searchable?: boolean;
  icon?: string;
  variant?: string;
  open?: boolean;
  selectable?: J3Selectable;
}

export interface J3SelectSlots {
  trigger?(scope: { open: boolean; toggle: () => void }): unknown;
  option?(scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string | number) => VNodeChild }): unknown;
}

export interface J3SelectEvents<T extends J3SelectValue = J3SelectValue> {
  "update:modelValue": [value: T];
  select: [option: J3SelectItem];
  "update:open": [open: boolean];
}

export const selectDefaults = {
  label: undefined, options: undefined, modelValue: undefined, disabled: false, placeholder: undefined,
  error: undefined, searchable: false, icon: undefined, variant: undefined, open: undefined, selectable: undefined,
} as const;

export const selectMetadata = {
  props: {
    label: { required: false, type: "string" },
    options: { required: false, type: "readonly J3SelectItem[]" },
    modelValue: { required: false, type: "string | number | object" },
    disabled: { required: false, type: "boolean", default: selectDefaults.disabled },
    placeholder: { required: false, type: "string" },
    error: { required: false, type: "string" },
    searchable: { required: false, type: "boolean", default: selectDefaults.searchable },
    icon: { required: false, type: "string" },
    variant: { required: false, type: "string" },
    open: { required: false, type: "boolean" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    trigger: { props: ["scope: { open: boolean; toggle: () => void }"] },
    option: { props: ["scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string | number) => VNodeChild }"] },
  },
  events: {
    "update:modelValue": { payload: ["value: string | number | object"] },
    select: { payload: ["option: J3SelectItem"] },
    "update:open": { payload: ["open: boolean"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3SelectProps, J3SelectSlots, J3SelectEvents>;
