import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Field and J3Fieldset: the form structure from the frozen v1.38 kit (fields.js J3Field, J3Fieldset).

/** What J3Field hands its control, through the default slot and to a field component nested inside it. */
export interface J3FieldControl {
  /** The control's id; the label's for names it. Stable between server and client renders. */
  id: string;
  /** The label's id, for a control named with aria-labelledby (a listbox, a group). */
  labelId: string;
  /** The id of the help or error line under the control, else undefined: put it in aria-describedby. */
  describedBy: string | undefined;
  /** True while the field shows an error: set aria-invalid. */
  invalid: boolean;
  /** True when the field is required: set required (or aria-required). */
  required: boolean;
  /** True when the field or an enclosing J3Fieldset is disabled: set disabled. */
  disabled: boolean;
}

export interface J3FieldProps {
  /** The visible label above the control. */
  label: string;
  /** One line of help under the control; an error replaces it. */
  hint?: string;
  /** The error under the control; it replaces the help and marks the control invalid. */
  error?: string;
  /** Marks the label with a red * and tells the control it is required. */
  required?: boolean;
  /** Tells the control it is disabled. An enclosing disabled J3Fieldset does the same. */
  disabled?: boolean;
  /** The current length, shown as count / max at the right of the label row when max is set. */
  count?: number;
  /** The most the control takes; shows the counter, which turns danger red above it. */
  max?: number;
  selectable?: J3Selectable;
}

export interface J3FieldSlots {
  default?(props: J3FieldControl): unknown;
}

export const fieldDefaults = {
  hint: undefined,
  error: undefined,
  required: false,
  disabled: false,
  count: undefined,
  max: undefined,
  selectable: undefined,
} as const satisfies Partial<J3FieldProps>;

/** The ids J3Field derives from its control's id. */
export const fieldIds = (id: string) => ({ label: `${id}-label`, message: `${id}-message` });

export const fieldMetadata = {
  props: {
    label: { required: true, type: "string" },
    hint: { required: false, type: "string" },
    error: { required: false, type: "string" },
    required: { required: false, type: "boolean", default: fieldDefaults.required },
    disabled: { required: false, type: "boolean", default: fieldDefaults.disabled },
    count: { required: false, type: "number" },
    max: { required: false, type: "number" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: ["scope: { id: string; labelId: string; describedBy: string | undefined; invalid: boolean; required: boolean; disabled: boolean }"] },
  },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3FieldProps, J3FieldSlots, Record<never, never>>;

export interface J3FieldsetProps {
  /** Names the group; it sits in the top border. */
  legend: string;
  /** Disables every control inside natively, fades the legend and tells each J3Field inside. */
  disabled?: boolean;
  selectable?: J3Selectable;
}

interface J3FieldsetSlots {
  default?(): unknown;
}

export const fieldsetDefaults = {
  disabled: false,
  selectable: undefined,
} as const satisfies Partial<J3FieldsetProps>;

export const fieldsetMetadata = {
  props: {
    legend: { required: true, type: "string" },
    disabled: { required: false, type: "boolean", default: fieldsetDefaults.disabled },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3FieldsetProps, J3FieldsetSlots, Record<never, never>>;
