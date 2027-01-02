import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3TextField and J3Textarea: the text entry fields from the frozen v1.38 kit (ui.js J3TextField, fields.js J3Textarea).
// Inside a J3Field each takes its id, describing line, invalid, required and disabled state from the field (useField)
// and drops its own visible label; used alone it needs a label, or an aria-label or aria-labelledby attribute.
// The mockup's search style and result count are intentionally not on J3TextField: use J3SearchField instead (#1149).

/** The input types a text field takes. Number, date, time and colour have their own fields. */
export type J3TextFieldType = "text" | "email" | "url" | "tel" | "password" | "search";
/** The v-model modifiers J3TextField and J3Textarea honour. */
export interface J3TextModelModifiers { trim?: boolean; lazy?: boolean }
export type J3TextInputMode = "none" | "text" | "decimal" | "numeric" | "tel" | "search" | "email" | "url";

export interface J3TextFieldProps {
  /** The value, for v-model. Unset reads as empty. */
  modelValue?: string;
  /** The visible label above the field. Inside a J3Field the field's label names it instead. */
  label?: string;
  /** The input type; the keyboard on phones follows it. */
  type?: J3TextFieldType;
  /** A hint shown while the value is empty. */
  placeholder?: string;
  /** Focusable and copyable, with no edits. */
  readonly?: boolean;
  /** Skipped by Tab and faded to 38 %. An enclosing J3Field or J3Fieldset can disable it too. */
  disabled?: boolean;
  /** Sets required on the input. An enclosing required J3Field does the same. */
  required?: boolean;
  /** Shows a clear × while there is a value that can change. */
  clearable?: boolean;
  /** Shows the 12 px busy arc and sets aria-busy while the value is checked. */
  loading?: boolean;
  /** The error under the field; marks it invalid and describes the input. */
  error?: string;
  /** v-model's modifiers, as Vue passes them: trim sends the value without surrounding spaces; lazy sends it on change
   * instead of on every keystroke. */
  modelModifiers?: J3TextModelModifiers;
  /** The browser's autofill hint, the autocomplete attribute ("username", "off" and the like). */
  autocomplete?: string;
  /** The name the value submits under in a form. */
  name?: string;
  /** The keyboard a phone shows when the type does not imply one, the inputmode attribute. */
  inputmode?: J3TextInputMode;
  selectable?: J3Selectable;
}

export interface J3TextFieldSlots {
  /** A unit or icon before the value, outside the editable text. */
  prefix?(): unknown;
  /** A unit or icon after the value, outside the editable text. */
  suffix?(): unknown;
}

export interface J3TextFieldEvents {
  "update:modelValue": [value: string];
}

export interface J3TextFieldMethods {
  focus(): void;
}

export const textFieldDefaults = {
  modelValue: undefined,
  label: undefined,
  type: "text",
  placeholder: undefined,
  readonly: false,
  disabled: false,
  required: false,
  clearable: false,
  loading: false,
  error: undefined,
  modelModifiers: undefined,
  autocomplete: undefined,
  name: undefined,
  inputmode: undefined,
  selectable: undefined,
} as const satisfies Partial<J3TextFieldProps>;

export const textFieldMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    label: { required: false, type: "string" },
    type: { required: false, type: '"text" | "email" | "url" | "tel" | "password" | "search"', default: textFieldDefaults.type },
    placeholder: { required: false, type: "string" },
    readonly: { required: false, type: "boolean", default: textFieldDefaults.readonly },
    disabled: { required: false, type: "boolean", default: textFieldDefaults.disabled },
    required: { required: false, type: "boolean", default: textFieldDefaults.required },
    clearable: { required: false, type: "boolean", default: textFieldDefaults.clearable },
    loading: { required: false, type: "boolean", default: textFieldDefaults.loading },
    error: { required: false, type: "string" },
    modelModifiers: { required: false, type: "{ trim?: boolean; lazy?: boolean }" },
    autocomplete: { required: false, type: "string" },
    name: { required: false, type: "string" },
    inputmode: { required: false, type: '"none" | "text" | "decimal" | "numeric" | "tel" | "search" | "email" | "url"' },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { prefix: { props: [] }, suffix: { props: [] } },
  events: { "update:modelValue": { payload: ["value: string"] } },
  methods: { focus: { parameters: [], returns: "void" } },
} satisfies ComponentMetadata<J3TextFieldProps, J3TextFieldSlots, J3TextFieldEvents, J3TextFieldMethods>;

export interface J3TextareaProps {
  /** The value, for v-model. Unset reads as empty. */
  modelValue?: string;
  /** The visible label above the textarea. Inside a J3Field the field's label names it instead. */
  label?: string;
  /** A hint shown while the value is empty. */
  placeholder?: string;
  /** Focusable and copyable, with no edits. */
  readonly?: boolean;
  /** Skipped by Tab and faded to 38 %. An enclosing J3Field or J3Fieldset can disable it too. */
  disabled?: boolean;
  /** Sets required on the textarea. An enclosing required J3Field does the same. */
  required?: boolean;
  /** The error under the textarea; marks it invalid and describes it. */
  error?: string;
  /** The lines shown; longer text scrolls inside. */
  rows?: number;
  /** The most characters it takes. */
  maxLength?: number;
  /** The language of the text, for spelling and screen readers. */
  lang?: string;
  /** v-model's modifiers, as Vue passes them: trim sends the value without surrounding spaces; lazy sends it on change
   * instead of on every keystroke. */
  modelModifiers?: J3TextModelModifiers;
  /** The browser's autofill hint, the autocomplete attribute ("username", "off" and the like). */
  autocomplete?: string;
  /** The name the value submits under in a form. */
  name?: string;
  /** The keyboard a phone shows when the type does not imply one, the inputmode attribute. */
  inputmode?: J3TextInputMode;
  selectable?: J3Selectable;
}

interface J3TextareaSlots {}

export interface J3TextareaEvents {
  "update:modelValue": [value: string];
  /** Control or Command plus Enter. */
  submit: [value: string];
}

export interface J3TextareaMethods {
  focus(): void;
}

export const textareaDefaults = {
  modelValue: undefined,
  label: undefined,
  placeholder: undefined,
  readonly: false,
  disabled: false,
  required: false,
  error: undefined,
  rows: 3,
  maxLength: undefined,
  lang: undefined,
  modelModifiers: undefined,
  autocomplete: undefined,
  name: undefined,
  inputmode: undefined,
  selectable: undefined,
} as const satisfies Partial<J3TextareaProps>;

export const textareaMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    label: { required: false, type: "string" },
    placeholder: { required: false, type: "string" },
    readonly: { required: false, type: "boolean", default: textareaDefaults.readonly },
    disabled: { required: false, type: "boolean", default: textareaDefaults.disabled },
    required: { required: false, type: "boolean", default: textareaDefaults.required },
    error: { required: false, type: "string" },
    rows: { required: false, type: "number", default: textareaDefaults.rows },
    maxLength: { required: false, type: "number" },
    lang: { required: false, type: "string" },
    modelModifiers: { required: false, type: "{ trim?: boolean; lazy?: boolean }" },
    autocomplete: { required: false, type: "string" },
    name: { required: false, type: "string" },
    inputmode: { required: false, type: '"none" | "text" | "decimal" | "numeric" | "tel" | "search" | "email" | "url"' },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: { "update:modelValue": { payload: ["value: string"] }, submit: { payload: ["value: string"] } },
  methods: { focus: { parameters: [], returns: "void" } },
} satisfies ComponentMetadata<J3TextareaProps, J3TextareaSlots, J3TextareaEvents, J3TextareaMethods>;

/** One line of text height plus the 4 px top and bottom padding: rows lines show exactly (v1.38 rows × 18 + 8). */
export const textareaHeight = (rows: number) => Math.max(1, Math.floor(rows) || 1) * 18 + 8;
