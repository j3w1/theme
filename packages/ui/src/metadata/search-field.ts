import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3SearchField: the query field from the frozen v1.38 kit (fields.js J3SearchField, drawn by ui.js J3TextField with
// search and count). It is a J3TextField with the lens inside its leading edge, a clear × whenever there is a query,
// an optional result count before the ×, and a label only screen readers read.

export interface J3SearchFieldProps {
  /** The query, for v-model. Unset reads as empty. */
  modelValue?: string;
  /** Names the field for screen readers only; the lens and the placeholder show its purpose. Inside a J3Field the field's label names it. */
  label?: string;
  /** A hint shown while the query is empty. */
  placeholder?: string;
  /** Focusable and copyable, with no edits and no clear ×. */
  readonly?: boolean;
  /** Skipped by Tab and faded to 38 %. An enclosing J3Field or J3Fieldset can disable it too. */
  disabled?: boolean;
  /** Sets required on the input. An enclosing required J3Field does the same. */
  required?: boolean;
  /** Shows the 12 px busy arc and sets aria-busy while results load. */
  loading?: boolean;
  /** The number of results, shown before the clear ×; pass it only when the result set is known. */
  count?: number;
  /** The error under the field; marks it invalid and describes the input. */
  error?: string;
  selectable?: J3Selectable;
}

interface J3SearchFieldSlots {}

export interface J3SearchFieldEvents {
  "update:modelValue": [value: string];
  /** Enter: the reader asks for the current query. */
  search: [value: string];
}

export interface J3SearchFieldMethods {
  focus(): void;
}

export const searchFieldDefaults = {
  modelValue: undefined,
  label: undefined,
  placeholder: undefined,
  readonly: false,
  disabled: false,
  required: false,
  loading: false,
  count: undefined,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3SearchFieldProps>;

export const searchFieldMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    label: { required: false, type: "string" },
    placeholder: { required: false, type: "string" },
    readonly: { required: false, type: "boolean", default: searchFieldDefaults.readonly },
    disabled: { required: false, type: "boolean", default: searchFieldDefaults.disabled },
    required: { required: false, type: "boolean", default: searchFieldDefaults.required },
    loading: { required: false, type: "boolean", default: searchFieldDefaults.loading },
    count: { required: false, type: "number" },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: { "update:modelValue": { payload: ["value: string"] }, search: { payload: ["value: string"] } },
  methods: { focus: { parameters: [], returns: "void" } },
} satisfies ComponentMetadata<J3SearchFieldProps, J3SearchFieldSlots, J3SearchFieldEvents, J3SearchFieldMethods>;
