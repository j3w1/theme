import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Checkbox and J3Switch: the two-state choices from the frozen v1.38 kit (fields.js J3Checkbox, ui.js J3Switch).
// Inside a J3Field each takes the field's control wiring (primitives/field.ts useField).

export interface J3CheckboxProps {
  /** Checked (v-model). Bound, the parent's value decides; unbound, the box keeps its own state. */
  modelValue?: boolean;
  /** Draws the partial mark and announces mixed, whatever modelValue is; a press still emits !modelValue. */
  indeterminate?: boolean;
  /** The text beside the box; the default slot replaces it. */
  label?: string;
  /** Keeps the box visible, out of the tab order and unchangeable, faded to 38 %. */
  disabled?: boolean;
  /** Keeps the box focusable and readable but unchangeable, at full strength. */
  readonly?: boolean;
  /** Marks the box required for assistive technology. An enclosing J3Field's required does the same. */
  required?: boolean;
  /** The error under the row; it marks the box invalid, which pulses its halo once. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3CheckboxSlots {
  default?(): unknown;
}

export interface J3CheckboxEvents {
  "update:modelValue": [value: boolean];
}

export const checkboxDefaults = {
  modelValue: false,
  indeterminate: false,
  label: undefined,
  disabled: false,
  readonly: false,
  required: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3CheckboxProps>;

export const checkboxMetadata = {
  props: {
    modelValue: { required: false, type: "boolean", default: checkboxDefaults.modelValue },
    indeterminate: { required: false, type: "boolean", default: checkboxDefaults.indeterminate },
    label: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: checkboxDefaults.disabled },
    readonly: { required: false, type: "boolean", default: checkboxDefaults.readonly },
    required: { required: false, type: "boolean", default: checkboxDefaults.required },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: { "update:modelValue": { payload: ["value: boolean"] } },
  methods: {},
} satisfies ComponentMetadata<J3CheckboxProps, J3CheckboxSlots, J3CheckboxEvents>;

export interface J3SwitchProps {
  /** On (v-model). Bound, the parent's value decides; unbound, the switch keeps its own state. */
  modelValue?: boolean;
  /** The text beside the switch; the switch alone shows its state, with no On or Off word. */
  label?: string;
  /** Keeps the switch visible, out of the tab order and unchangeable, faded to 38 %. */
  disabled?: boolean;
  /** Turns the thumb into a turning ring and ignores presses until the change is saved; sets aria-busy and announces a polite status named Saving. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export interface J3SwitchEvents {
  "update:modelValue": [value: boolean];
}

export const switchDefaults = {
  modelValue: false,
  label: undefined,
  disabled: false,
  loading: false,
  selectable: undefined,
} as const satisfies Partial<J3SwitchProps>;

export const switchMetadata = {
  props: {
    modelValue: { required: false, type: "boolean", default: switchDefaults.modelValue },
    label: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: switchDefaults.disabled },
    loading: { required: false, type: "boolean", default: switchDefaults.loading },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: { "update:modelValue": { payload: ["value: boolean"] } },
  methods: {},
} satisfies ComponentMetadata<J3SwitchProps, Record<never, never>, J3SwitchEvents>;
