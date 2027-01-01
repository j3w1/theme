import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export type J3MonthPickerMode = "multiple" | "single" | "span";
export interface J3MonthSpan { start: string; end: string }
export type J3MonthPickerValue = string | readonly string[] | J3MonthSpan;
export type J3MonthPickerModelValue<Mode extends J3MonthPickerMode = "multiple"> =
  J3MonthPickerMode extends Mode ? J3MonthPickerValue :
  Mode extends "single" ? string :
  Mode extends "span" ? J3MonthSpan :
  string[];
export type J3MonthPickerInputValue<Mode extends J3MonthPickerMode = "multiple"> =
  J3MonthPickerMode extends Mode ? J3MonthPickerValue :
  Mode extends "single" ? string :
  Mode extends "span" ? J3MonthSpan :
  readonly string[];
export interface J3MonthPreset {
  label: string;
  value: J3MonthPickerValue | ((currentMonth: string) => J3MonthPickerValue);
}

/** Runtime prop shape for J3MonthPicker.vue. */
export interface J3MonthPickerRuntimeProps {
  modelValue?: J3MonthPickerValue;
  mode?: J3MonthPickerMode;
  label?: string;
  placeholder?: string;
  min?: string;
  max?: string;
  disabledMonths?: readonly string[] | ((month: string) => boolean);
  presets?: readonly J3MonthPreset[] | false;
  startName?: string;
  endName?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  selectable?: J3Selectable;
}

export interface J3MonthPickerProps<Mode extends J3MonthPickerMode = "multiple"> {
  /** Selected months: sorted YYYY-MM array in multiple mode, YYYY-MM string in single mode, or { start, end } in span mode. */
  modelValue?: J3MonthPickerInputValue<Mode>;
  /** Selection mode: "multiple" (default), "single", or "span". */
  mode?: Mode;
  /** Visible label above the field (suppressed inside a J3Field, which draws its own label). */
  label?: string;
  /** Placeholder shown when no month is chosen. */
  placeholder?: string;
  /** Inclusive earliest selectable month in YYYY-MM format. */
  min?: string;
  /** Inclusive latest selectable month in YYYY-MM format. */
  max?: string;
  /** Optional disabled months list (YYYY-MM strings) or predicate returning true for unavailable months. */
  disabledMonths?: readonly string[] | ((month: string) => boolean);
  /** Quick picks inside the popover. Defaults to This month, Last 3 months, This quarter and This year (or This month in single mode); pass false or [] to hide. */
  presets?: readonly J3MonthPreset[] | false;
  /** Form field name for the submitted start month in span mode (defaults to `${name}-start` when a `name` attribute is given). */
  startName?: string;
  /** Form field name for the submitted end month in span mode (defaults to `${name}-end` when a `name` attribute is given). */
  endName?: string;
  /** Disables the field trigger, clear button and popover at 38 % opacity. */
  disabled?: boolean;
  /** Marks the field required for form submission; an enclosing J3Field's required does the same. */
  required?: boolean;
  /** External error message shown under the field; takes precedence over built-in validation errors. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3MonthPickerEvents<Mode extends J3MonthPickerMode = "multiple"> {
  "update:modelValue": [value: J3MonthPickerModelValue<Mode>];
  validity: [valid: boolean];
}

export interface J3MonthPickerMethods { focus(): void }

export const monthPickerDefaults = {
  modelValue: undefined,
  mode: "multiple",
  label: undefined,
  placeholder: undefined,
  min: undefined,
  max: undefined,
  disabledMonths: undefined,
  presets: undefined,
  startName: undefined,
  endName: undefined,
  disabled: false,
  required: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3MonthPickerRuntimeProps>;

export const monthPickerMetadata = {
  props: {
    modelValue: { required: false, type: "J3MonthPickerValue" },
    mode: { required: false, type: '"multiple" | "single" | "span"', default: monthPickerDefaults.mode },
    label: { required: false, type: "string" },
    placeholder: { required: false, type: "string" },
    min: { required: false, type: "string" },
    max: { required: false, type: "string" },
    disabledMonths: { required: false, type: "readonly string[] | ((month: string) => boolean)" },
    presets: { required: false, type: "readonly J3MonthPreset[] | false" },
    startName: { required: false, type: "string" },
    endName: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: monthPickerDefaults.disabled },
    required: { required: false, type: "boolean", default: monthPickerDefaults.required },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: J3MonthPickerValue"] },
    validity: { payload: ["valid: boolean"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<
  J3MonthPickerProps<J3MonthPickerMode>,
  Record<never, never>,
  J3MonthPickerEvents<J3MonthPickerMode>,
  J3MonthPickerMethods
>;
