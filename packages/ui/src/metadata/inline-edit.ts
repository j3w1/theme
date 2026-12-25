import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3InlineEdit (C1 row 13): click-to-edit text with optional origin chip, Enter to save, Escape to cancel (v1.38 fields.js).
// Inside a J3Field it takes the field's id, describing line, invalid, required and disabled state (field-control.ts)
// and drops its own visible label in edit mode.

export interface J3InlineEditProps {
  /** The committed text value, for v-model. Unset reads as empty. */
  modelValue?: string;
  /** The visible label shown in edit mode. Inside a J3Field the field's label names it instead. */
  label?: string;
  /** Placeholder shown in read mode when the value is empty, and in the edit input. */
  placeholder?: string;
  /** Optional origin chip shown beside the value (with a tooltip of the full origin text). */
  origin?: string;
  /** Disables entering edit mode and fades to 38 %. An enclosing J3Field or J3Fieldset can disable it too. */
  disabled?: boolean;
  /** Prevents entering edit mode while keeping the read-only value visible. */
  readonly?: boolean;
  /** Refuses saving an empty or whitespace-only draft. An enclosing required J3Field does the same. */
  required?: boolean;
  /** Maximum draft length allowed when saving; longer drafts stay in edit mode with an error. */
  maxLength?: number;
  /** Language tag applied to the value in read and edit modes. */
  lang?: string;
  /** External error shown below the field; marks it invalid and describes the control. */
  error?: string;
  /** Optional controlled editing state (v-model:editing). Unset leaves edit mode managed internally. */
  editing?: boolean;
  /** Form field name passed to the edit input. */
  name?: string;
  /** Browser autofill hint passed to the edit input. */
  autocomplete?: string;
  selectable?: J3Selectable;
}

export interface J3InlineEditEvents {
  "update:modelValue": [value: string];
  "update:editing": [editing: boolean];
  save: [value: string];
  cancel: [];
}

export interface J3InlineEditMethods {
  focus(): void;
}

export const inlineEditDefaults = {
  modelValue: undefined,
  label: undefined,
  placeholder: undefined,
  origin: undefined,
  disabled: false,
  readonly: false,
  required: false,
  maxLength: undefined,
  lang: undefined,
  error: undefined,
  editing: undefined,
  name: undefined,
  autocomplete: undefined,
  selectable: undefined,
} as const satisfies Partial<J3InlineEditProps>;

export const inlineEditMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    label: { required: false, type: "string" },
    placeholder: { required: false, type: "string" },
    origin: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: inlineEditDefaults.disabled },
    readonly: { required: false, type: "boolean", default: inlineEditDefaults.readonly },
    required: { required: false, type: "boolean", default: inlineEditDefaults.required },
    maxLength: { required: false, type: "number" },
    lang: { required: false, type: "string" },
    error: { required: false, type: "string" },
    editing: { required: false, type: "boolean" },
    name: { required: false, type: "string" },
    autocomplete: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: string"] },
    "update:editing": { payload: ["editing: boolean"] },
    save: { payload: ["value: string"] },
    cancel: { payload: [] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3InlineEditProps, Record<never, never>, J3InlineEditEvents, J3InlineEditMethods>;
