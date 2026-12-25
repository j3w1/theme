import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3TagInput (C1 row 12): removable tags typed into one field with optional filtered suggestions (v1.38 fields.js).
// Inside a J3Field it takes the field's id, describing line, invalid, required and disabled state (field-control.ts)
// and drops its own visible label; alone it keeps its own label and error line.

export interface J3TagInputProps {
  /** The current list of unique tags, for v-model. Unset reads as empty. */
  modelValue?: readonly string[];
  /** The visible label above the field. Inside a J3Field the field's label names it instead. */
  label?: string;
  /** A hint shown inside the text input while the draft is empty. */
  placeholder?: string;
  /** Suggested labels offered as you type; tags already added are excluded. */
  suggestions?: readonly string[];
  /** Skipped by Tab and faded to 38 % with no remove buttons. An enclosing J3Field or J3Fieldset can disable it too. */
  disabled?: boolean;
  /** Focusable and copyable, with no edits and no remove buttons. */
  readonly?: boolean;
  /** Requires at least one committed tag for native form validation. An enclosing required J3Field does the same. */
  required?: boolean;
  /** The error under the field; marks it invalid and describes the input. */
  error?: string;
  /** The form field name submitted for each committed tag. */
  name?: string;
  /** The browser's autofill hint for the draft input. */
  autocomplete?: string;
  selectable?: J3Selectable;
}

export interface J3TagInputEvents {
  "update:modelValue": [tags: string[]];
}

export interface J3TagInputMethods {
  focus(): void;
}

export const tagInputDefaults = {
  modelValue: undefined,
  label: undefined,
  placeholder: undefined,
  suggestions: undefined,
  disabled: false,
  readonly: false,
  required: false,
  error: undefined,
  name: undefined,
  autocomplete: undefined,
  selectable: undefined,
} as const satisfies Partial<J3TagInputProps>;

export const tagInputMetadata = {
  props: {
    modelValue: { required: false, type: "readonly string[]" },
    label: { required: false, type: "string" },
    placeholder: { required: false, type: "string" },
    suggestions: { required: false, type: "readonly string[]" },
    disabled: { required: false, type: "boolean", default: tagInputDefaults.disabled },
    readonly: { required: false, type: "boolean", default: tagInputDefaults.readonly },
    required: { required: false, type: "boolean", default: tagInputDefaults.required },
    error: { required: false, type: "string" },
    name: { required: false, type: "string" },
    autocomplete: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["tags: string[]"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3TagInputProps, Record<never, never>, J3TagInputEvents, J3TagInputMethods>;
