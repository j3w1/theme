import type { J3Selectable } from "../config";
import type {
  J3DateRangeDisabledDates,
  J3DateRangePreset,
  J3DateRangeValue,
} from "../primitives/date-calendar";
import type { ComponentMetadata } from "./component";

// J3DatePicker (C1 row 20): ISO date text entry with short-date display, Monday-first calendar popover,
// min/max range validation, clear × action, optional integrated J3TimePicker (fields.js J3DatePicker,
// SPEC field.look / field.time-date), and optional range mode backed by J3DateRangePicker. Inside a J3Field,
// the date input inherits field wiring naturally while any child J3TimePicker is isolated from the outer
// J3Field so ids and labels never duplicate.

export type J3DatePickerModelValue<Range extends boolean = false> =
  boolean extends Range ? string :
  Range extends true ? J3DateRangeValue :
  string;

/** Runtime prop shape for J3DatePicker.vue so Vue compiles `range` with Boolean runtime coercion. */
export interface J3DatePickerRuntimeProps {
  modelValue?: string | J3DateRangeValue;
  range?: boolean;
  label?: string;
  placeholder?: string;
  startPlaceholder?: string;
  endPlaceholder?: string;
  min?: string;
  max?: string;
  disabledDates?: J3DateRangeDisabledDates;
  maxSpan?: number;
  presets?: readonly J3DateRangePreset[] | false;
  startName?: string;
  endName?: string;
  time?: string;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  error?: string;
  selectable?: J3Selectable;
}

export interface J3DatePickerProps<Range extends boolean = false> {
  /** Selected date in ISO YYYY-MM-DD format, or { start, end } when range is true (v-model). */
  modelValue?: J3DatePickerModelValue<Range>;
  /** Enables range selection using the shared J3DateRangePicker implementation. */
  range?: Range;
  /** Visible label above the date field (suppressed inside a J3Field, which draws its own label). */
  label?: string;
  /** Placeholder shown when the date is empty; defaults to "All" when omitted or empty (single mode). */
  placeholder?: string;
  /** Placeholder for the start date input when range is true. */
  startPlaceholder?: string;
  /** Placeholder for the end date input when range is true. */
  endPlaceholder?: string;
  /** Inclusive earliest selectable date in ISO YYYY-MM-DD format. */
  min?: string;
  /** Inclusive latest selectable date in ISO YYYY-MM-DD format. */
  max?: string;
  /** Optional disabled dates list (ISO strings) or predicate when range is true. */
  disabledDates?: J3DateRangeDisabledDates;
  /** Optional maximum inclusive span length in days when range is true. */
  maxSpan?: number;
  /** Quick picks beside the calendar when range is true. Pass false or [] to hide. */
  presets?: readonly J3DateRangePreset[] | false;
  /** Form field name for the submitted ISO start date when range is true. */
  startName?: string;
  /** Form field name for the submitted ISO end date when range is true. */
  endName?: string;
  /** Optional 24-hour time ("HH:MM") rendered as a companion J3TimePicker beside the date field (v-model:time, single mode). */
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

export interface J3DatePickerEvents<Range extends boolean = false> {
  "update:modelValue": [value: J3DatePickerModelValue<Range>];
  "update:time": [value: string];
  validity: [valid: boolean];
}

export interface J3DatePickerMethods {
  focus(): void;
}

export const datePickerDefaults = {
  modelValue: undefined,
  range: false,
  label: undefined,
  placeholder: undefined,
  startPlaceholder: undefined,
  endPlaceholder: undefined,
  min: undefined,
  max: undefined,
  disabledDates: undefined,
  maxSpan: undefined,
  presets: undefined,
  startName: undefined,
  endName: undefined,
  time: undefined,
  disabled: false,
  readonly: false,
  required: false,
  error: undefined,
  selectable: undefined,
} as const;

export const datePickerMetadata = {
  props: {
    modelValue: { required: false, type: "string | J3DateRangeValue" },
    range: { required: false, type: "boolean", default: datePickerDefaults.range },
    label: { required: false, type: "string" },
    placeholder: { required: false, type: "string" },
    startPlaceholder: { required: false, type: "string" },
    endPlaceholder: { required: false, type: "string" },
    min: { required: false, type: "string" },
    max: { required: false, type: "string" },
    disabledDates: { required: false, type: "readonly string[] | ((iso: string) => boolean)" },
    maxSpan: { required: false, type: "number" },
    presets: { required: false, type: "readonly J3DateRangePreset[] | false" },
    startName: { required: false, type: "string" },
    endName: { required: false, type: "string" },
    time: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: datePickerDefaults.disabled },
    readonly: { required: false, type: "boolean", default: datePickerDefaults.readonly },
    required: { required: false, type: "boolean", default: datePickerDefaults.required },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: string | J3DateRangeValue"] },
    "update:time": { payload: ["value: string"] },
    validity: { payload: ["valid: boolean"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<
  J3DatePickerProps<boolean>,
  Record<never, never>,
  J3DatePickerEvents<boolean>,
  J3DatePickerMethods
>;
