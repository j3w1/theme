import { FULL_MONTH_LABELS, MAX_YEAR, MIN_YEAR, MONTHS, pad, todayDate } from "./date-calendar";
import type { J3MonthPickerValue, J3MonthPreset, J3MonthSpan } from "../metadata/month-picker";

export const LAST_MONTH = MAX_YEAR * 12 - 1;

export type J3MonthDisabledMonths = readonly string[] | ((month: string) => boolean);

export function monthIndex(value: string): number {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value) || value.startsWith("0000")) return -1;
  return (Number(value.slice(0, 4)) - 1) * 12 + Number(value.slice(5)) - 1;
}

export const monthYear = (index: number) => Math.floor(index / 12) + 1;
export const yearStart = (year: number) => (year - 1) * 12;

export function monthIso(index: number): string {
  return `${pad(monthYear(index), 4)}-${pad(index % 12 + 1)}`;
}

export function monthLabel(index: number, full = false): string {
  return `${(full ? FULL_MONTH_LABELS : MONTHS)[index % 12]} ${pad(monthYear(index), 4)}`;
}

export function monthsBetween(start: number, end: number): number[] {
  return Array.from({ length: Math.max(0, end - start + 1) }, (_, offset) => start + offset);
}

export function currentLocalMonthIso(): string {
  const now = todayDate();
  const year = Math.min(MAX_YEAR, Math.max(MIN_YEAR, now.getFullYear()));
  return `${pad(year, 4)}-${pad(now.getMonth() + 1)}`;
}

export function isMonthDisabled(
  index: number,
  min?: string,
  max?: string,
  disabledMonths?: J3MonthDisabledMonths,
): boolean {
  if (index < 0 || index > LAST_MONTH) return true;
  const minIdx = min ? monthIndex(min) : -1;
  const maxIdx = max ? monthIndex(max) : -1;
  if (minIdx >= 0 && index < minIdx) return true;
  if (maxIdx >= 0 && index > maxIdx) return true;
  if (!disabledMonths) return false;
  const iso = monthIso(index);
  if (typeof disabledMonths === "function") return Boolean(disabledMonths(iso));
  return disabledMonths.includes(iso);
}

export function enabledMonthsBetween(
  a: number,
  b: number,
  min?: string,
  max?: string,
  disabledMonths?: J3MonthDisabledMonths,
): number[] {
  const lo = Math.max(0, Math.min(a, b));
  const hi = Math.min(LAST_MONTH, Math.max(a, b));
  const out: number[] = [];
  for (let idx = lo; idx <= hi; idx += 1) {
    if (!isMonthDisabled(idx, min, max, disabledMonths)) out.push(idx);
  }
  return out;
}

export function monthYearBounds(min?: string, max?: string): { minYear: number; maxYear: number } {
  const minIdx = min ? monthIndex(min) : -1;
  const maxIdx = max ? monthIndex(max) : -1;
  return {
    minYear: minIdx >= 0 ? monthYear(minIdx) : MIN_YEAR,
    maxYear: maxIdx >= 0 ? monthYear(maxIdx) : MAX_YEAR,
  };
}

export function isSpanObject(value: unknown): value is J3MonthSpan {
  return Boolean(value && typeof value === "object" && !Array.isArray(value) && "start" in value && "end" in value);
}

export function normalizeMonthSelection(
  value: J3MonthPickerValue | undefined,
  mode: "multiple" | "single" | "span",
): number[] {
  if (mode === "single") {
    if (typeof value !== "string") return [];
    const idx = monthIndex(value);
    return idx >= 0 ? [idx] : [];
  }
  if (mode === "span") {
    if (!isSpanObject(value)) return [];
    const s = monthIndex(value.start);
    const e = monthIndex(value.end);
    if (s < 0 || e < 0 || s > e) return [];
    return monthsBetween(s, e);
  }
  if (!Array.isArray(value)) return [];
  const seen = new Set<number>();
  for (const item of value) {
    if (typeof item !== "string") continue;
    const idx = monthIndex(item);
    if (idx >= 0) seen.add(idx);
  }
  return Array.from(seen).sort((a, b) => a - b);
}

export interface MonthValidationResult {
  valid: boolean;
  error?: string;
}

export function validateMonthSpan(
  startIso: string,
  endIso: string,
  options: { min?: string; max?: string; disabledMonths?: J3MonthDisabledMonths } = {},
): MonthValidationResult {
  if (!startIso && !endIso) return { valid: true };
  if (!startIso || !endIso) return { valid: false, error: "Choose both a start and end month." };
  const s = monthIndex(startIso);
  const e = monthIndex(endIso);
  if (s < 0 || e < 0) return { valid: false, error: "Enter valid months in YYYY-MM format." };
  if (s > e) return { valid: false, error: "End month must be on or after start month." };
  const minIdx = options.min ? monthIndex(options.min) : -1;
  const maxIdx = options.max ? monthIndex(options.max) : -1;
  if (minIdx >= 0 && s < minIdx) return { valid: false, error: `Months must be on or after ${options.min}.` };
  if (maxIdx >= 0 && e > maxIdx) return { valid: false, error: `Months must be on or before ${options.max}.` };
  for (let idx = s; idx <= e; idx += 1) {
    if (isMonthDisabled(idx, options.min, options.max, options.disabledMonths)) {
      return { valid: false, error: "Selected span includes unavailable months." };
    }
  }
  return { valid: true };
}

export function validateMonthValue(
  value: J3MonthPickerValue | undefined,
  mode: "multiple" | "single" | "span",
  options: { min?: string; max?: string; disabledMonths?: J3MonthDisabledMonths } = {},
): MonthValidationResult {
  if (value === undefined) return { valid: true };
  if (mode === "span") {
    if (!isSpanObject(value)) return { valid: false, error: "Choose a valid month span." };
    return validateMonthSpan(value.start, value.end, options);
  }
  if (mode === "single") {
    if (typeof value !== "string") return { valid: false, error: "Choose a valid month." };
    if (!value) return { valid: true };
    const idx = monthIndex(value);
    if (idx < 0) return { valid: false, error: "Enter a valid month in YYYY-MM format." };
    if (isMonthDisabled(idx, options.min, options.max, options.disabledMonths)) {
      return { valid: false, error: "Selected month is unavailable." };
    }
    return { valid: true };
  }
  if (!Array.isArray(value)) return { valid: false, error: "Choose valid months." };
  for (const item of value) {
    if (typeof item !== "string") return { valid: false, error: "Enter valid months in YYYY-MM format." };
    const idx = monthIndex(item);
    if (idx < 0) return { valid: false, error: "Enter valid months in YYYY-MM format." };
    if (isMonthDisabled(idx, options.min, options.max, options.disabledMonths)) {
      return { valid: false, error: "Selection includes unavailable months." };
    }
  }
  return { valid: true };
}

export function monthSummary(months: readonly number[], span: boolean): string {
  if (!months.length) return "";
  const first = months[0]!;
  const last = months[months.length - 1]!;
  if (first === last) return monthLabel(first);
  const sameYear = monthYear(first) === monthYear(last);
  if (span || (months.length > 2 && last - first + 1 === months.length)) {
    return `${sameYear ? MONTHS[first % 12] : monthLabel(first)}–${monthLabel(last)}`;
  }
  if (months.length === 2 && sameYear) return `${MONTHS[first % 12]}, ${monthLabel(last)}`;
  return `${months.length} months`;
}

export function monthFullSummary(months: readonly number[], span: boolean): string {
  if (!months.length) return "";
  const first = months[0]!;
  const last = months[months.length - 1]!;
  if (span) {
    return first === last ? monthLabel(first, true) : `${monthLabel(first, true)} to ${monthLabel(last, true)}`;
  }
  return months.map((idx) => monthLabel(idx, true)).join(", ");
}

export function defaultMonthPresets(mode: "multiple" | "single" | "span"): readonly J3MonthPreset[] {
  const fromRange = (start: number, end: number): J3MonthPickerValue => {
    const lo = Math.max(0, start);
    const hi = Math.min(LAST_MONTH, end);
    if (mode === "span") return { start: monthIso(lo), end: monthIso(hi) };
    if (mode === "single") return monthIso(hi);
    return monthsBetween(lo, hi).map(monthIso);
  };
  if (mode === "single") {
    return [
      {
        label: "This month",
        value: (currentMonth) => currentMonth,
      },
    ];
  }
  return [
    {
      label: "This month",
      value: (currentMonth) => {
        const idx = monthIndex(currentMonth);
        return idx < 0 ? (mode === "span" ? { start: "", end: "" } : []) : fromRange(idx, idx);
      },
    },
    {
      label: "Last 3 months",
      value: (currentMonth) => {
        const idx = monthIndex(currentMonth);
        return idx < 0 ? (mode === "span" ? { start: "", end: "" } : []) : fromRange(idx - 2, idx);
      },
    },
    {
      label: "This quarter",
      value: (currentMonth) => {
        const idx = monthIndex(currentMonth);
        if (idx < 0) return mode === "span" ? { start: "", end: "" } : [];
        const y = monthYear(idx);
        const qStart = Math.floor((idx % 12) / 3) * 3;
        return fromRange(yearStart(y) + qStart, yearStart(y) + qStart + 2);
      },
    },
    {
      label: "This year",
      value: (currentMonth) => {
        const idx = monthIndex(currentMonth);
        if (idx < 0) return mode === "span" ? { start: "", end: "" } : [];
        const y = monthYear(idx);
        return fromRange(yearStart(y), yearStart(y) + 11);
      },
    },
  ];
}
