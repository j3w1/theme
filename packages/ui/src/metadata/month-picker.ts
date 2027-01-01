import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3MonthSpan { start: string; end: string }
export type J3MonthPickerValue = string | readonly string[] | J3MonthSpan;
export interface J3MonthPreset {
  label: string;
  value: J3MonthPickerValue | ((currentMonth: string) => J3MonthPickerValue);
}

export interface J3MonthPickerProps {
  modelValue?: J3MonthPickerValue;
  mode?: "multiple" | "single" | "span";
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

export interface J3MonthPickerEvents {
  "update:modelValue": [value: J3MonthPickerValue];
  validity: [valid: boolean];
}

export interface J3MonthPickerMethods { focus(): void }

export const monthPickerMetadata = {
  props: {
    modelValue: { required: false, type: "J3MonthPickerValue" },
    mode: { required: false, type: '"multiple" | "single" | "span"', default: "multiple" },
    label: { required: false, type: "string" },
    placeholder: { required: false, type: "string" },
    min: { required: false, type: "string" },
    max: { required: false, type: "string" },
    disabledMonths: { required: false, type: "readonly string[] | ((month: string) => boolean)" },
    presets: { required: false, type: "readonly J3MonthPreset[] | false" },
    startName: { required: false, type: "string" },
    endName: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: false },
    required: { required: false, type: "boolean", default: false },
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
} satisfies ComponentMetadata<J3MonthPickerProps, Record<never, never>, J3MonthPickerEvents, J3MonthPickerMethods>;
