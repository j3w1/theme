import type { J3Selectable } from "../config";
import type {
  J3DateRangeDisabledDates,
  J3DateRangePreset,
  J3DateRangeValue,
} from "../primitives/date-calendar";
import type { ComponentMetadata } from "./component";

export type {
  J3DateRangeDisabledDates,
  J3DateRangePreset,
  J3DateRangeValue,
} from "../primitives/date-calendar";

export interface J3DateRangePickerProps {
  /** Selected date range { start, end } in ISO YYYY-MM-DD format (v-model). Empty strings represent no range. */
  modelValue?: J3DateRangeValue;
  /** Visible label above the date range field (suppressed inside a J3Field, which draws its own label). */
  label?: string;
  /** Placeholder shown when start is empty; defaults to "Start date". */
  startPlaceholder?: string;
  /** Placeholder shown when end is empty; defaults to "End date". */
  endPlaceholder?: string;
  /** Inclusive earliest selectable date in ISO YYYY-MM-DD format. */
  min?: string;
  /** Inclusive latest selectable date in ISO YYYY-MM-DD format. */
  max?: string;
  /** Optional disabled dates list (ISO strings) or predicate returning true for unavailable days. */
  disabledDates?: J3DateRangeDisabledDates;
  /** Optional maximum inclusive span length in days (e.g. 7 allows a 7-day range). */
  maxSpan?: number;
  /** Quick picks shown beside the calendar. Defaults to Today, Last 7 days, Last 30 days, This month, Last month. Pass false or [] to hide. */
  presets?: readonly J3DateRangePreset[] | false;
  /** Form field name for the submitted ISO start date (falls back to `${name}-start` when a `name` attribute is given). */
  startName?: string;
  /** Form field name for the submitted ISO end date (falls back to `${name}-end` when a `name` attribute is given). */
  endName?: string;
  /** Disables both inputs, clear button, and calendar trigger at 38 % opacity. */
  disabled?: boolean;
  /** Keeps both inputs focusable and copyable while blocking edits and disabling the calendar trigger. */
  readonly?: boolean;
  /** Marks both date inputs required; an enclosing J3Field's required does the same. */
  required?: boolean;
  /** External error message shown under the field; takes precedence over built-in validation errors. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3DateRangePickerEvents {
  "update:modelValue": [value: J3DateRangeValue];
  validity: [valid: boolean];
}

export interface J3DateRangePickerMethods {
  focus(): void;
}

export const dateRangePickerDefaults = {
  modelValue: undefined,
  label: undefined,
  startPlaceholder: undefined,
  endPlaceholder: undefined,
  min: undefined,
  max: undefined,
  disabledDates: undefined,
  maxSpan: undefined,
  presets: undefined,
  startName: undefined,
  endName: undefined,
  disabled: false,
  readonly: false,
  required: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3DateRangePickerProps>;

export const dateRangePickerMetadata = {
  props: {
    modelValue: { required: false, type: "J3DateRangeValue" },
    label: { required: false, type: "string" },
    startPlaceholder: { required: false, type: "string" },
    endPlaceholder: { required: false, type: "string" },
    min: { required: false, type: "string" },
    max: { required: false, type: "string" },
    disabledDates: { required: false, type: "readonly string[] | ((iso: string) => boolean)" },
    maxSpan: { required: false, type: "number" },
    presets: { required: false, type: "readonly J3DateRangePreset[] | false" },
    startName: { required: false, type: "string" },
    endName: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: dateRangePickerDefaults.disabled },
    readonly: { required: false, type: "boolean", default: dateRangePickerDefaults.readonly },
    required: { required: false, type: "boolean", default: dateRangePickerDefaults.required },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: J3DateRangeValue"] },
    validity: { payload: ["valid: boolean"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<
  J3DateRangePickerProps,
  Record<never, never>,
  J3DateRangePickerEvents,
  J3DateRangePickerMethods
>;
