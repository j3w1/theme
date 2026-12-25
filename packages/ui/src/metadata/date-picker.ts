import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3DatePicker (C1 row 20): ISO date text entry with short-date display, Monday-first calendar popover,
// min/max range validation, clear × action, and optional integrated J3TimePicker (fields.js J3DatePicker,
// SPEC field.look / field.time-date). Inside a J3Field, the date input inherits field wiring naturally
// while any child J3TimePicker is isolated from the outer J3Field so ids and labels never duplicate.

export interface J3DatePickerProps {
  /** Selected date in ISO YYYY-MM-DD format (v-model). Empty string represents no date ("All"). */
  modelValue?: string;
  /** Visible label above the date field (suppressed inside a J3Field, which draws its own label). */
  label?: string;
  /** Placeholder shown when the date is empty; defaults to "All" when omitted or empty. */
  placeholder?: string;
  /** Inclusive earliest selectable date in ISO YYYY-MM-DD format. */
  min?: string;
  /** Inclusive latest selectable date in ISO YYYY-MM-DD format. */
  max?: string;
  /** Optional 24-hour time ("HH:MM") rendered as a companion J3TimePicker beside the date field (v-model:time). */
  time?: string;
  /** Disables the input, calendar trigger and optional time picker at 38 % opacity. */
  disabled?: boolean;
  /** Keeps the date input focusable and copyable while blocking edits and disabling the calendar trigger. */
  readonly?: boolean;
  /** Marks the date input (and companion time picker) required; an enclosing J3Field's required does the same. */
  required?: boolean;
  /** External error message shown under the field; takes precedence over the built-in range/format error. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3DatePickerEvents {
  "update:modelValue": [value: string];
  "update:time": [value: string];
  validity: [valid: boolean];
}

export interface J3DatePickerMethods {
  focus(): void;
}

export const datePickerDefaults = {
  modelValue: undefined,
  label: undefined,
  placeholder: undefined,
  min: undefined,
  max: undefined,
  time: undefined,
  disabled: false,
  readonly: false,
  required: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3DatePickerProps>;

export const datePickerMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    label: { required: false, type: "string" },
    placeholder: { required: false, type: "string" },
    min: { required: false, type: "string" },
    max: { required: false, type: "string" },
    time: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: datePickerDefaults.disabled },
    readonly: { required: false, type: "boolean", default: datePickerDefaults.readonly },
    required: { required: false, type: "boolean", default: datePickerDefaults.required },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: string"] },
    "update:time": { payload: ["value: string"] },
    validity: { payload: ["valid: boolean"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3DatePickerProps, Record<never, never>, J3DatePickerEvents, J3DatePickerMethods>;
