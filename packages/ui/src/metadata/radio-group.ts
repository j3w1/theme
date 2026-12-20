import type { J3Selectable } from "../config";
import type { J3ChoiceItem, J3ChoiceValue } from "../primitives/options";
import type { ComponentMetadata } from "./component";

// J3RadioGroup: one choice from a short list, from the frozen v1.38 kit (navigation.js J3RadioGroup). Inside a J3Field it
// takes the field's control wiring (primitives/field-control.ts useFieldControl) and drops its own legend.

export type J3RadioGroupOrientation = "vertical" | "horizontal";

export interface J3RadioGroupProps {
  /** The chosen value (v-model). */
  modelValue?: J3ChoiceValue;
  /** The choices in display order: strings, numbers or { label, value, disabled } objects. */
  items?: readonly J3ChoiceItem[];
  /** The same as items; when set it is used instead of items. */
  options?: readonly J3ChoiceItem[];
  /** The visible legend that names the group; legend takes precedence. Inside a J3Field the field's label names it. */
  label?: string;
  /** The visible legend that names the group. */
  legend?: string;
  /** One line of help under the options; an error replaces it. */
  hint?: string;
  /** The error under the options; it replaces the help and marks the group invalid. */
  error?: string;
  /** vertical (default) stacks the rows; horizontal puts a few short options on one row, 16 px apart, wrapping. */
  orientation?: J3RadioGroupOrientation;
  /** Disables every option: drawn at 38 %, no tab stop. An enclosing J3Field or disabled J3Fieldset does the same. */
  disabled?: boolean;
  /** Marks the group required for assistive technology. An enclosing J3Field's required does the same. */
  required?: boolean;
  selectable?: J3Selectable;
}

export interface J3RadioGroupSlots {
  item?(props: { item: J3ChoiceItem; active: boolean }): unknown;
}

export interface J3RadioGroupEvents {
  "update:modelValue": [value: J3ChoiceValue];
  select: [item: J3ChoiceItem];
}

export const radioGroupDefaults = {
  modelValue: undefined,
  items: undefined,
  options: undefined,
  label: undefined,
  legend: undefined,
  hint: undefined,
  error: undefined,
  orientation: "vertical",
  disabled: false,
  required: false,
  selectable: undefined,
} as const satisfies Partial<J3RadioGroupProps>;

export const radioGroupMetadata = {
  props: {
    modelValue: { required: false, type: "string | number" },
    items: { required: false, type: "readonly J3ChoiceItem[]" },
    options: { required: false, type: "readonly J3ChoiceItem[]" },
    label: { required: false, type: "string" },
    legend: { required: false, type: "string" },
    hint: { required: false, type: "string" },
    error: { required: false, type: "string" },
    orientation: { required: false, type: '"vertical" | "horizontal"', default: radioGroupDefaults.orientation },
    disabled: { required: false, type: "boolean", default: radioGroupDefaults.disabled },
    required: { required: false, type: "boolean", default: radioGroupDefaults.required },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { item: { props: ["scope: { item: J3ChoiceItem; active: boolean }"] } },
  events: {
    "update:modelValue": { payload: ["value: string | number"] },
    select: { payload: ["item: J3ChoiceItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3RadioGroupProps, J3RadioGroupSlots, J3RadioGroupEvents>;
