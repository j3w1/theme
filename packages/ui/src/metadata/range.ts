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

const numberFormatter = /* @__PURE__ */ new Intl.NumberFormat("en-US", { maximumFractionDigits: 15 });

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

interface ExactDecimal {
  coef: bigint;
  exp: number;
}

function parseDecimal(value: number): ExactDecimal {
  const [mantissa, expPart] = value.toString().toLowerCase().split("e");
  const dot = mantissa.indexOf(".");
  const digits = dot === -1 ? mantissa : mantissa.slice(0, dot) + mantissa.slice(dot + 1);
  const fraction = dot === -1 ? 0 : mantissa.length - dot - 1;
  const exponent = (expPart ? Number.parseInt(expPart, 10) : 0) - fraction;
  return { coef: BigInt(digits), exp: exponent };
}

function exactDecimalToNumber(coef: bigint, exp: number): number {
  if (coef === 0n) return 0;
  const negative = coef < 0n;
  let digits = (negative ? -coef : coef).toString();
  let trimmed = digits.length;
  while (trimmed > 1 && digits.charCodeAt(trimmed - 1) === 48) trimmed -= 1;
  const shift = digits.length - trimmed;
  if (shift > 0) {
    digits = digits.slice(0, trimmed);
    exp += shift;
  }
  return Number(`${negative ? "-" : ""}${digits}e${exp}`);
}

function snapExactDecimal(value: ExactDecimal, min: ExactDecimal, step: ExactDecimal): number {
  const exp = Math.min(value.exp, min.exp, step.exp);
  const v = value.coef * 10n ** BigInt(value.exp - exp);
  const m = min.coef * 10n ** BigInt(min.exp - exp);
  const s = step.coef * 10n ** BigInt(step.exp - exp);
  const diff = v - m;
  let k = diff / s;
  const remainder = diff % s;
  if (diff >= 0n) {
    if (2n * remainder >= s) k += 1n;
  } else if (2n * -remainder > s) {
    k -= 1n;
  }
  return exactDecimalToNumber(m + k * s, exp);
}

export function snapRange(value: number, min: number, step: number, lower: number, upper: number): number {
  const [low, high] = rangeBounds(lower, upper);
  if (!Number.isFinite(value)) {
    return (value === Infinity ? high : low) || 0;
  }
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const snapped = snapExactDecimal(parseDecimal(value), parseDecimal(safeMin), parseDecimal(safeStep));
  const clamped = Math.min(high, Math.max(low, snapped));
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
  const [low, high] = rangeBounds(lower, upper);
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const safeCurrent = Number.isFinite(current) ? current : low;
  const stepBy = (signedSteps: bigint): number => {
    const c = parseDecimal(safeCurrent);
    const m = parseDecimal(safeMin);
    const s = parseDecimal(safeStep);
    const exp = Math.min(c.exp, m.exp, s.exp);
    const candidate: ExactDecimal = {
      coef: c.coef * 10n ** BigInt(c.exp - exp) + signedSteps * s.coef * 10n ** BigInt(s.exp - exp),
      exp,
    };
    const snapped = snapExactDecimal(candidate, m, s);
    return Math.min(high, Math.max(low, snapped)) || 0;
  };
  const stepCount = event.shiftKey ? 10n : 1n;
  switch (event.key) {
    case "ArrowRight":
    case "ArrowUp":
      return stepBy(stepCount);
    case "ArrowLeft":
    case "ArrowDown":
      return stepBy(-stepCount);
    case "PageUp":
      return stepBy(10n);
    case "PageDown":
      return stepBy(-10n);
    case "Home":
      return low || 0;
    case "End":
      return high || 0;
    default:
      return undefined;
  }
}
