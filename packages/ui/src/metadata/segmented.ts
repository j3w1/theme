import type { J3Selectable } from "../config";
import type { J3ChoiceItem, J3ChoiceOption, J3ChoiceValue } from "../primitives/options";
import type { ComponentMetadata } from "./component";

// J3Segmented: one of 2 to 5 short, switch-like choices in a joined group, from the frozen v1.38 kit (ui.js J3Segmented).
// Inside a J3Field it takes the field's control wiring (primitives/field-control.ts useFieldControl).

/** A segment as an object: a choice with an optional count after its text. */
export interface J3SegmentedOption extends J3ChoiceOption {
  /** A number shown after the text, written as 1,200 in every locale. */
  count?: number;
}

export type J3SegmentedItem = J3ChoiceItem<J3SegmentedOption>;

export interface J3SegmentedProps {
  /** The chosen value (v-model). */
  modelValue?: J3ChoiceValue;
  /** The accessible name of the group. Inside a J3Field the field's label names it. */
  label?: string;
  /** The segments in display order: strings, numbers or { label, value, disabled, count } objects. */
  items?: readonly J3SegmentedItem[];
  /** Disables every segment: drawn at 38 %, no tab stop. An enclosing J3Field or disabled J3Fieldset does the same. */
  disabled?: boolean;
  selectable?: J3Selectable;
}

export interface J3SegmentedEvents {
  "update:modelValue": [value: J3ChoiceValue];
}

export const segmentedDefaults = {
  modelValue: undefined,
  label: undefined,
  items: undefined,
  disabled: false,
  selectable: undefined,
} as const satisfies Partial<J3SegmentedProps>;

export const segmentedMetadata = {
  props: {
    modelValue: { required: false, type: "string | number" },
    label: { required: false, type: "string" },
    items: { required: false, type: "readonly J3SegmentedItem[]" },
    disabled: { required: false, type: "boolean", default: segmentedDefaults.disabled },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: { "update:modelValue": { payload: ["value: string | number"] } },
  methods: {},
} satisfies ComponentMetadata<J3SegmentedProps, Record<never, never>, J3SegmentedEvents>;
