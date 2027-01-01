import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3FollowUpValue {
  /** Local date in ISO YYYY-MM-DD format. */
  date: string;
  /** Optional 24-hour local time in HH:mm format. Omitted in date-only mode. */
  time?: string;
}

export interface J3FollowUpClock {
  /** Local date in ISO YYYY-MM-DD format. */
  date: string;
  /** Local 24-hour time in HH:mm format. */
  time: string;
}

export type J3FollowUpNow = Date | string | J3FollowUpClock;

export interface J3FollowUpDefaultTimes {
  /** Time for "Later today" (HH:mm). Defaults to "17:00". */
  laterToday: string;
  /** Time for "Tomorrow" (HH:mm). Defaults to "09:00". */
  tomorrow: string;
  /** Time for "This weekend" (HH:mm). Defaults to "10:00". */
  weekend: string;
  /** Time for "Next week" (HH:mm). Defaults to "09:00". */
  nextWeek: string;
}

export interface J3FollowUpChoiceContext {
  /** Current local date and time used to compute relative choices. */
  now: J3FollowUpClock;
  /** Configured working weekday numbers (0 = Sunday .. 6 = Saturday). */
  workingDays: readonly number[];
  /** Effective default times for built-in choices. */
  defaultTimes: J3FollowUpDefaultTimes;
  /** Whether the picker is in date-only mode. */
  dateOnly: boolean;
}

export interface J3FollowUpChoice {
  /** Stable identifier for the choice. */
  id?: string;
  /** Visible label on the left of the quick-choice row. */
  label: string;
  /** Target local date in ISO YYYY-MM-DD format (when not using resolve). */
  date?: string;
  /** Optional target local time in HH:mm format (ignored in date-only mode). */
  time?: string;
  /** Computes the target value from the current local clock; return null to omit. */
  resolve?: (context: J3FollowUpChoiceContext) => J3FollowUpValue | null;
  /** Explicitly disables this quick choice. */
  disabled?: boolean;
}

export type J3FollowUpVariant = "field" | "button";
export type J3FollowUpPastChoices = "hide" | "disable";
export type J3FollowUpDisabledDays = readonly (string | number)[] | ((isoDate: string) => boolean);

export interface J3FollowUpPickerProps {
  /** Selected follow-up date and optional time (v-model). Null or undefined means no follow-up set. */
  modelValue?: J3FollowUpValue | null;
  /** Visible label above the field (suppressed inside a J3Field, which draws its own label). */
  label?: string;
  /** Placeholder shown when no follow-up is chosen; defaults to "Set follow-up". */
  placeholder?: string;
  /** Trigger presentation: "field" (default) or compact "button". */
  variant?: J3FollowUpVariant;
  /** Omits time selection and stores only local dates (YYYY-MM-DD). */
  dateOnly?: boolean;
  /** Reference current time for quick choices, relative wording and overdue detection. */
  now?: J3FollowUpNow;
  /** Optional IANA time zone (e.g. "Asia/Shanghai") used when converting Date or instant now values. */
  timeZone?: string;
  /** Custom quick choices; replaces the built-in Later today, Tomorrow, This weekend and Next week list. */
  choices?: readonly J3FollowUpChoice[];
  /** Overrides default HH:mm times for the built-in quick choices. */
  defaultTimes?: Partial<J3FollowUpDefaultTimes>;
  /** Initial HH:mm time used when picking an exact date without a prior time; defaults to "09:00". */
  defaultTime?: string;
  /** Working days of the week (0 = Sunday .. 6 = Saturday); defaults to Monday-Friday [1, 2, 3, 4, 5]. */
  workingDays?: readonly number[];
  /** How quick choices already in the past are handled: "hide" (default) or "disable". */
  pastChoices?: J3FollowUpPastChoices;
  /** Inclusive earliest selectable date (YYYY-MM-DD) or local date-time (YYYY-MM-DDTHH:mm). */
  min?: string;
  /** Inclusive latest selectable date (YYYY-MM-DD) or local date-time (YYYY-MM-DDTHH:mm). */
  max?: string;
  /** Disabled ISO dates, weekday numbers (0 = Sunday .. 6 = Saturday), or predicate function. */
  disabledDays?: J3FollowUpDisabledDays;
  /** Formats times in 24-hour clock when true (default) or 12-hour AM/PM when false. */
  use24h?: boolean;
  /** Minute interval for the exact time list; defaults to 30. */
  minuteStep?: number;
  /** Optional hidden form input name for the chosen date (YYYY-MM-DD). */
  dateName?: string;
  /** Optional hidden form input name for the chosen time (HH:mm). */
  timeName?: string;
  /** Controlled open state of the popover (v-model:open). */
  open?: boolean;
  /** Disables the trigger and clear action at 38 % opacity. */
  disabled?: boolean;
  /** Keeps the trigger focusable while blocking edits and opening the panel. */
  readonly?: boolean;
  /** Marks the control required; an enclosing J3Field's required does the same. */
  required?: boolean;
  /** External error message shown under the field. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3FollowUpPickerEvents {
  "update:modelValue": [value: J3FollowUpValue | null];
  "update:open": [open: boolean];
  change: [value: J3FollowUpValue | null];
}

export interface J3FollowUpPickerMethods {
  focus(): void;
  clear(): void;
}

export const followUpPickerDefaults = {
  modelValue: undefined,
  label: undefined,
  placeholder: "Set follow-up",
  variant: "field" as J3FollowUpVariant,
  dateOnly: false,
  now: undefined,
  timeZone: undefined,
  choices: undefined,
  defaultTimes: undefined,
  defaultTime: "09:00",
  workingDays: undefined,
  pastChoices: "hide" as J3FollowUpPastChoices,
  min: undefined,
  max: undefined,
  disabledDays: undefined,
  use24h: true,
  minuteStep: 30,
  dateName: undefined,
  timeName: undefined,
  open: undefined,
  disabled: false,
  readonly: false,
  required: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3FollowUpPickerProps>;

export const followUpPickerMetadata = {
  props: {
    modelValue: { required: false, type: "J3FollowUpValue | null" },
    label: { required: false, type: "string" },
    placeholder: { required: false, type: "string", default: followUpPickerDefaults.placeholder },
    variant: { required: false, type: '"field" | "button"', default: followUpPickerDefaults.variant },
    dateOnly: { required: false, type: "boolean", default: followUpPickerDefaults.dateOnly },
    now: { required: false, type: "Date | string | J3FollowUpClock" },
    timeZone: { required: false, type: "string" },
    choices: { required: false, type: "readonly J3FollowUpChoice[]" },
    defaultTimes: { required: false, type: "Partial<J3FollowUpDefaultTimes>" },
    defaultTime: { required: false, type: "string", default: followUpPickerDefaults.defaultTime },
    workingDays: { required: false, type: "readonly number[]" },
    pastChoices: { required: false, type: '"hide" | "disable"', default: followUpPickerDefaults.pastChoices },
    min: { required: false, type: "string" },
    max: { required: false, type: "string" },
    disabledDays: { required: false, type: "readonly (string | number)[] | ((isoDate: string) => boolean)" },
    use24h: { required: false, type: "boolean", default: followUpPickerDefaults.use24h },
    minuteStep: { required: false, type: "number", default: followUpPickerDefaults.minuteStep },
    dateName: { required: false, type: "string" },
    timeName: { required: false, type: "string" },
    open: { required: false, type: "boolean" },
    disabled: { required: false, type: "boolean", default: followUpPickerDefaults.disabled },
    readonly: { required: false, type: "boolean", default: followUpPickerDefaults.readonly },
    required: { required: false, type: "boolean", default: followUpPickerDefaults.required },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: J3FollowUpValue | null"] },
    "update:open": { payload: ["open: boolean"] },
    change: { payload: ["value: J3FollowUpValue | null"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
    clear: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3FollowUpPickerProps, Record<never, never>, J3FollowUpPickerEvents, J3FollowUpPickerMethods>;
