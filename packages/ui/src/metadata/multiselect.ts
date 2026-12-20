import type { ComponentMetadata } from "./component";
import { selectMetadata, type J3SelectEvents, type J3SelectProps, type J3SelectSlots, type J3SelectValue } from "./select.ts";

export interface J3MultiselectProps<T extends J3SelectValue = J3SelectValue> extends Omit<J3SelectProps<T>, "modelValue"> {
  modelValue?: readonly T[];
}

export type J3MultiselectSlots = J3SelectSlots;
export interface J3MultiselectEvents<T extends J3SelectValue = J3SelectValue> extends Omit<J3SelectEvents<T>, "update:modelValue"> {
  "update:modelValue": [value: T[]];
}

export const multiselectMetadata = {
  ...selectMetadata,
  props: {
    ...selectMetadata.props,
    modelValue: { required: false, type: "readonly J3SelectValue[]" },
  },
  events: {
    ...selectMetadata.events,
    "update:modelValue": { payload: ["value: J3SelectValue[]"] },
  },
} satisfies ComponentMetadata<J3MultiselectProps, J3MultiselectSlots, J3MultiselectEvents>;
