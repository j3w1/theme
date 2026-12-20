import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export type J3RangeTuple = readonly [number, number];

export interface J3RangeProps {
  /** The current value, for v-model. Unset starts at 0 clamped to [min, max]. */
  modelValue?: number;
  /** The visible label beside the track when standalone; inside a J3Field the field's label names the slider. */
  label?: string;
  /** The smallest allowed value, inclusive. */
  min?: number;
  /** The largest allowed value, inclusive. */
  max?: number;
  /** Positive step increment from min. */
  step?: number;
  /** Optional unit shown in the readout and aria-valuetext ("%" attaches directly; other units add a space). */
  unit?: string;
  /** Skipped by Tab and dimmed to 38 %. An enclosing J3Field or J3Fieldset can disable it too. */
  disabled?: boolean;
  /** Focusable with aria-readonly; pointer drags and keyboard adjustments are blocked. */
  readonly?: boolean;
  /** Marks the slider as required via an accessible description ("Required") rather than unsupported aria-required. An enclosing required J3Field does the same. */
  required?: boolean;
  /** An error shown under the control; marks it invalid and describes it. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3RangeEvents {
  "update:modelValue": [value: number];
}

export interface J3RangeMethods {
  focus(): void;
}

export const rangeDefaults = {
  modelValue: undefined,
  label: undefined,
  min: 0,
  max: 100,
  step: 1,
  unit: undefined,
  disabled: false,
  readonly: false,
  required: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3RangeProps>;

export const rangeMetadata = {
  props: {
    modelValue: { required: false, type: "number" },
    label: { required: false, type: "string" },
    min: { required: false, type: "number", default: rangeDefaults.min },
    max: { required: false, type: "number", default: rangeDefaults.max },
    step: { required: false, type: "number", default: rangeDefaults.step },
    unit: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: rangeDefaults.disabled },
    readonly: { required: false, type: "boolean", default: rangeDefaults.readonly },
    required: { required: false, type: "boolean", default: rangeDefaults.required },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: number"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3RangeProps, Record<never, never>, J3RangeEvents, J3RangeMethods>;

export interface J3RangeSliderProps {
  /** The [low, high] interval, for v-model. Unset starts at [25, 75] clamped to [min, max]. */
  modelValue?: J3RangeTuple;
  /** The visible label beside the track when standalone; inside a J3Field the field's label names both handles. */
  label?: string;
  /** The smallest allowed value, inclusive. */
  min?: number;
  /** The largest allowed value, inclusive. */
  max?: number;
  /** Positive step increment from min. */
  step?: number;
  /** Optional unit shown in the readout and aria-valuetext ("%" attaches directly; other units add a space). */
  unit?: string;
  /** Skipped by Tab and dimmed to 38 %. An enclosing J3Field or J3Fieldset can disable it too. */
  disabled?: boolean;
  /** Focusable with aria-readonly; pointer drags and keyboard adjustments are blocked. */
  readonly?: boolean;
  /** Marks both handles as required via an accessible description ("Required") rather than unsupported aria-required. An enclosing required J3Field does the same. */
  required?: boolean;
  /** An error shown under the control; marks both handles invalid and describes them. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3RangeSliderEvents {
  "update:modelValue": [value: [number, number]];
}

export interface J3RangeSliderMethods {
  focus(thumb?: "min" | "max"): void;
}

export const rangeSliderDefaults = {
  modelValue: undefined,
  label: undefined,
  min: 0,
  max: 100,
  step: 1,
  unit: undefined,
  disabled: false,
  readonly: false,
  required: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3RangeSliderProps>;

export const rangeSliderMetadata = {
  props: {
    modelValue: { required: false, type: "readonly [number, number]" },
    label: { required: false, type: "string" },
    min: { required: false, type: "number", default: rangeSliderDefaults.min },
    max: { required: false, type: "number", default: rangeSliderDefaults.max },
    step: { required: false, type: "number", default: rangeSliderDefaults.step },
    unit: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: rangeSliderDefaults.disabled },
    readonly: { required: false, type: "boolean", default: rangeSliderDefaults.readonly },
    required: { required: false, type: "boolean", default: rangeSliderDefaults.required },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: [number, number]"] },
  },
  methods: {
    focus: { parameters: ['thumb?: "min" | "max"'], returns: "void" },
  },
} satisfies ComponentMetadata<J3RangeSliderProps, Record<never, never>, J3RangeSliderEvents, J3RangeSliderMethods>;

const numberFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 15 });

export function rangeBounds(min: number, max: number): [number, number] {
  const low = Number.isFinite(min) ? min : 0;
  const high = Number.isFinite(max) && max >= low ? max : low;
  return [low, high];
}

export function clampRange(value: number, min: number, max: number): number {
  const [low, high] = rangeBounds(min, max);
  const n = Number.isFinite(value) ? value : low;
  return Math.min(high, Math.max(low, n));
}

function decimalPlaces(value: number): number {
  if (!Number.isFinite(value) || Number.isInteger(value)) return 0;
  const [mantissa, expPart] = value.toString().toLowerCase().split("e");
  const fraction = mantissa.split(".")[1]?.length ?? 0;
  const exponent = expPart ? Number.parseInt(expPart, 10) : 0;
  return Math.max(0, fraction - exponent);
}

function roundStepValue(raw: number, places: number): number {
  if (places === 0) return raw;
  if (places <= 100) return Number(raw.toFixed(places));
  return Number(raw.toPrecision(15));
}

export function snapRange(value: number, min: number, step: number, lower: number, upper: number): number {
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const stepsFromMin = (value - safeMin) / safeStep;
  const gridExact = Math.abs(stepsFromMin) <= 1e14;
  const raw = gridExact
    ? safeMin + Math.round(stepsFromMin) * safeStep
    : Math.abs(value / safeStep) <= 1e14
      ? Math.round(value / safeStep) * safeStep
      : value;
  const places = gridExact
    ? Math.max(decimalPlaces(safeMin), decimalPlaces(safeStep))
    : decimalPlaces(safeStep);
  const snapped = roundStepValue(raw, places);
  const clamped = Math.min(upper, Math.max(lower, snapped));
  return clamped || 0;
}

export function rangePercent(value: number, min: number, max: number): number {
  const [low, high] = rangeBounds(min, max);
  if (high === low) return 0;
  return 100 * Math.min(1, Math.max(0, (value - low) / (high - low)));
}

export function formatRangeNumber(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  const normalized = value || 0;
  const formatted = numberFormatter.format(normalized).replace(/^-(?=0(?:\.0+)?$)/, "");
  if (normalized !== 0 && formatted === "0") {
    return String(normalized).replace(/^-/, "−");
  }
  return formatted.replace(/^-/, "−");
}

export function formatRangeUnit(unit?: string): string {
  const trimmed = unit?.trim() ?? "";
  if (!trimmed) return "";
  return trimmed === "%" ? "%" : ` ${trimmed}`;
}

export function formatRangeValue(value: number, unit?: string): string {
  return `${formatRangeNumber(value)}${formatRangeUnit(unit)}`;
}

export function formatRangePair(low: number, high: number, unit?: string): string {
  return `${formatRangeNumber(low)}–${formatRangeNumber(high)}${formatRangeUnit(unit)}`;
}

export function isRangeHandleDisabled(handle: HTMLButtonElement | null | undefined): boolean {
  if (!handle) return false;
  if (handle.disabled || handle.matches?.(":disabled")) return true;
  let fieldset = handle.closest("fieldset[disabled]") as HTMLFieldSetElement | null;
  while (fieldset) {
    const firstLegend = fieldset.querySelector(":scope > legend");
    if (!firstLegend || !firstLegend.contains(handle)) return true;
    fieldset = fieldset.parentElement?.closest("fieldset[disabled]") as HTMLFieldSetElement | null;
  }
  return false;
}

export function rangeKeyTarget(
  event: KeyboardEvent,
  current: number,
  min: number,
  step: number,
  lower: number,
  upper: number,
): number | undefined {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return undefined;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const delta = event.shiftKey ? 10 * safeStep : safeStep;
  const stepBy = (signedDelta: number): number => {
    const candidate = current + signedDelta;
    const next = snapRange(candidate, min, safeStep, lower, upper);
    if (signedDelta > 0 ? next < current : next > current) {
      const direct = roundStepValue(candidate, decimalPlaces(safeStep));
      return Math.min(upper, Math.max(lower, direct)) || 0;
    }
    return next;
  };
  switch (event.key) {
    case "ArrowRight":
    case "ArrowUp":
      return stepBy(delta);
    case "ArrowLeft":
    case "ArrowDown":
      return stepBy(-delta);
    case "PageUp":
      return stepBy(10 * safeStep);
    case "PageDown":
      return stepBy(-10 * safeStep);
    case "Home":
      return lower;
    case "End":
      return upper;
    default:
      return undefined;
  }
}
