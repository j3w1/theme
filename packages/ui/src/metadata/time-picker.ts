import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3TimePicker: scrollable filterable time picker, duration select and midnight-aware range with 32 px circular day
// chips from the frozen v1.38 kit (fields.js J3TimePicker, SPEC field.time-date).
// Inside a J3Field it takes the field's control wiring (primitives/field.ts useField).

export type J3TimePickerMode = "time" | "duration" | "range";

export interface J3TimePickerOptionObject {
  value?: string;
  label?: string;
}

export type J3TimePickerOption = string | J3TimePickerOptionObject;

export interface J3TimePickerProps {
  /** Selected time ("HH:MM") in time mode, or duration value in duration mode (v-model). */
  modelValue?: string;
  /** Picker mode: single time ("time"), duration list ("duration"), or day-chip + start/end range ("range"). */
  mode?: J3TimePickerMode;
  /** Format times in 24-hour clock (default) or 12-hour AM/PM clock. */
  use24h?: boolean;
  /** Interval in minutes between generated time options (1 to 60; default 30; non-finite or < 1 values fall back to 30). */
  minuteStep?: number;
  /** Custom options for duration mode (strings or { value, label } objects). */
  options?: readonly J3TimePickerOption[];
  /** Range start time ("HH:MM") in range mode (v-model:start). */
  start?: string;
  /** Range end time ("HH:MM") in range mode (v-model:end). */
  end?: string;
  /** Active weekday indices (0 = Sunday .. 6 = Saturday) in range mode (v-model:days). */
  days?: readonly number[];
  /** Show the seven circular day chips above the range row in range mode. */
  showDays?: boolean;
  /** Visible label above the picker (suppressed inside a J3Field, which draws its own label). */
  label?: string;
  /** Disables the picker at 38 % opacity with not-allowed cursor and no hover lift. */
  disabled?: boolean;
  /** Keeps the trigger and chips focusable at full strength while preventing edits. */
  readonly?: boolean;
  /** Marks the control required for assistive technology; an enclosing J3Field's required does the same. */
  required?: boolean;
  /** Error message shown under the picker with an active-red border and role alert. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3TimePickerEvents {
  "update:modelValue": [value: string];
  "update:start": [value: string];
  "update:end": [value: string];
  "update:days": [value: number[]];
}

export const timePickerDefaults = {
  modelValue: undefined,
  mode: "time" as J3TimePickerMode,
  use24h: true,
  minuteStep: 30,
  options: undefined,
  start: "22:00",
  end: "07:00",
  days: undefined,
  showDays: true,
  label: undefined,
  disabled: false,
  readonly: false,
  required: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3TimePickerProps>;

export const timePickerMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    mode: { required: false, type: '"time" | "duration" | "range"', default: timePickerDefaults.mode },
    use24h: { required: false, type: "boolean", default: timePickerDefaults.use24h },
    minuteStep: { required: false, type: "number", default: timePickerDefaults.minuteStep },
    options: { required: false, type: "readonly (string | { value?: string; label?: string })[]" },
    start: { required: false, type: "string", default: timePickerDefaults.start },
    end: { required: false, type: "string", default: timePickerDefaults.end },
    days: { required: false, type: "readonly number[]" },
    showDays: { required: false, type: "boolean", default: timePickerDefaults.showDays },
    label: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: timePickerDefaults.disabled },
    readonly: { required: false, type: "boolean", default: timePickerDefaults.readonly },
    required: { required: false, type: "boolean", default: timePickerDefaults.required },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: string"] },
    "update:start": { payload: ["value: string"] },
    "update:end": { payload: ["value: string"] },
    "update:days": { payload: ["value: number[]"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3TimePickerProps, Record<never, never>, J3TimePickerEvents>;
