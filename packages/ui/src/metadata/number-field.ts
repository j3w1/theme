import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3NumberField: the whole-number stepper from the frozen v1.38 kit (NumberField.vue). Inside a J3Field it takes its id,
// describing line, invalid, required and disabled state from the field (useField) and drops its own visible label; used
// alone it needs a label, or an aria-label or aria-labelledby attribute.

export interface J3NumberFieldProps {
  /** The value, for v-model. Unset reads as min. Only a valid whole number in range on a step is ever emitted. */
  modelValue?: number;
  /** The visible label above the field; it also names the − and + buttons. Inside a J3Field the field's label does. */
  label?: string;
  /** The smallest allowed value, inclusive. */
  min: number;
  /** The largest allowed value, inclusive; the last reachable step can fall below it. */
  max: number;
  /** A positive whole number; each valid step starts from min. */
  step?: number;
  /** Focusable and copyable; edits and both buttons are blocked. */
  readonly?: boolean;
  /** Skipped by Tab and faded to 38 %. An enclosing J3Field or J3Fieldset can disable it too. */
  disabled?: boolean;
  /** Sets required on the input. An enclosing required J3Field does the same. */
  required?: boolean;
  /** An error under the field; marks it invalid. The field's own range message takes its place while shown. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3NumberFieldSlots {
  /** A unit before the − button, outside the numeric value. */
  prefix?(): unknown;
  /** A unit after the + button, outside the numeric value. */
  suffix?(): unknown;
}

export interface J3NumberFieldEvents {
  "update:modelValue": [value: number];
  /** Whether the typed text is a valid value; emitted when that changes. */
  validity: [valid: boolean];
}

export interface J3NumberFieldMethods {
  focus(): void;
  /** One step up, within the bounds. */
  increment(): void;
  /** One step down, within the bounds. */
  decrement(): void;
}

export const numberFieldDefaults = {
  modelValue: undefined,
  label: undefined,
  step: 1,
  readonly: false,
  disabled: false,
  required: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3NumberFieldProps>;

export const numberFieldMetadata = {
  props: {
    modelValue: { required: false, type: "number" },
    label: { required: false, type: "string" },
    min: { required: true, type: "number" },
    max: { required: true, type: "number" },
    step: { required: false, type: "number", default: numberFieldDefaults.step },
    readonly: { required: false, type: "boolean", default: numberFieldDefaults.readonly },
    disabled: { required: false, type: "boolean", default: numberFieldDefaults.disabled },
    required: { required: false, type: "boolean", default: numberFieldDefaults.required },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { prefix: { props: [] }, suffix: { props: [] } },
  events: { "update:modelValue": { payload: ["value: number"] }, validity: { payload: ["valid: boolean"] } },
  methods: {
    focus: { parameters: [], returns: "void" },
    increment: { parameters: [], returns: "void" },
    decrement: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3NumberFieldProps, J3NumberFieldSlots, J3NumberFieldEvents, J3NumberFieldMethods>;

// v1.38's display of a number (numbers.js numberText): en-US grouping, a true minus sign, never "−0". Input
// validation stays machine-readable: the typed text is read back with the commas removed and − as -.
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 15 });
export function numberText(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  return grouped.format(value || 0).replace(/^-(?=0(?:\.0+)?$)/, "").replace(/^-/, "−");
}

/** The highest value a step from min reaches within max (v1.38's hi). */
export function highestStep(min: number, max: number, step: number): number {
  return max - ((max - min) % step);
}

/** Whether a typed draft is a whole number in [min, max] on a step from min (v1.38's valid). */
export function readDraft(draft: string, min: number, max: number, step: number): { valid: boolean; value: number } {
  const clean = draft.replaceAll(",", "").replace("−", "-");
  const value = Number(clean);
  return { valid: /^-?\d+$/.test(clean) && value >= min && value <= max && (value - min) % step === 0, value };
}

/**
 * Regroups a draft of digits as it is typed and keeps the caret next to the same digit (v1.38 numbers.js groupDraft):
 * a backspace just after a comma removes the digit before it. Text that is not a signed run of digits is left alone.
 */
export function groupDraft(input: HTMLInputElement, before: string | undefined, eraseBack: boolean): string {
  const old = input.value;
  let pos = input.selectionStart ?? old.length;
  if (eraseBack && old[pos - 1] && before?.[pos] === ",") {
    input.value = old.slice(0, pos - 1) + old.slice(pos);
    pos--;
  }
  const raw = input.value.replaceAll(",", "").replace(/^-/, "−");
  if (!/^−?\d*$/.test(raw)) return input.value;
  const offset = input.value.slice(0, pos).replaceAll(",", "").length;
  const text = raw.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  input.value = text;
  let i = 0;
  let n = 0;
  while (i < text.length && n < offset) if (text[i++] !== ",") n++;
  input.setSelectionRange(i, i);
  return text;
}
