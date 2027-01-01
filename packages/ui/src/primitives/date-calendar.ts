export const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

export const FULL_MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
] as const;

export const FULL_MONTH_LABELS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

export const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;

export const MIN_YEAR = 1;
export const MAX_YEAR = 9999;

export interface J3DateRangeValue {
  start: string;
  end: string;
}

export type J3DateRangeDisabledDates = readonly string[] | ((iso: string) => boolean);

export interface J3DateRangePreset {
  label: string;
  value: J3DateRangeValue | ((todayIso: string) => J3DateRangeValue);
}

export interface CalendarDay {
  iso: string;
  day: number;
  weekday: string;
  enabled: boolean;
}

export const pad = (n: number, len = 2): string => String(n).padStart(len, "0");

export function civilDate(year: number, monthIndex: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, monthIndex, day);
  date.setUTCHours(12, 0, 0, 0);
  return date;
}

export function formatIso(date: Date): string {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function todayDate(): Date {
  return new Date();
}

export function todayLocalCivil(): Date {
  const now = todayDate();
  return civilDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export function inMinMax(iso: string, min?: string, max?: string): boolean {
  return (!min || iso >= min) && (!max || iso <= max);
}

export function isDateDisabled(
  iso: string,
  min?: string,
  max?: string,
  disabledDates?: J3DateRangeDisabledDates,
): boolean {
  if (!inMinMax(iso, min, max)) return true;
  if (!disabledDates) return false;
  if (typeof disabledDates === "function") return Boolean(disabledDates(iso));
  return disabledDates.includes(iso);
}

export function parseIso(iso: string, min?: string, max?: string, ignoreRange = false): Date | null {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = civilDate(year, month - 1, day);
  if (Number.isNaN(date.getTime()) || formatIso(date) !== iso) return null;
  return ignoreRange || inMinMax(iso, min, max) ? date : null;
}

export function addDays(iso: string, delta: number): string | null {
  const parsed = parseIso(iso, undefined, undefined, true);
  if (!parsed) return null;
  const next = civilDate(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate() + delta);
  const year = next.getUTCFullYear();
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  return formatIso(next);
}

export function spanDays(startIso: string, endIso: string): number {
  const start = parseIso(startIso, undefined, undefined, true);
  const end = parseIso(endIso, undefined, undefined, true);
  if (!start || !end) return 0;
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
}

export function rangeContainsDisabled(
  startIso: string,
  endIso: string,
  min?: string,
  max?: string,
  disabledDates?: J3DateRangeDisabledDates,
): boolean {
  if (!startIso || !endIso || startIso > endIso) return true;
  if (!inMinMax(startIso, min, max) || !inMinMax(endIso, min, max)) return true;
  if (!disabledDates) return false;
  if (typeof disabledDates !== "function") {
    return disabledDates.some((d) => d >= startIso && d <= endIso);
  }
  const days = spanDays(startIso, endIso);
  if (days <= 0) return true;
  const start = parseIso(startIso, undefined, undefined, true);
  if (!start) return true;
  const y = start.getUTCFullYear();
  const m = start.getUTCMonth();
  const d0 = start.getUTCDate();
  for (let i = 0; i < days; i += 1) {
    const iso = formatIso(civilDate(y, m, d0 + i));
    if (disabledDates(iso)) return true;
  }
  return false;
}

export function closestSelectableBase(base: Date, min?: string, max?: string): Date {
  const iso = formatIso(base);
  if (inMinMax(iso, min, max)) return base;
  const minDate = min ? parseIso(min, undefined, undefined, true) : null;
  const maxDate = max ? parseIso(max, undefined, undefined, true) : null;
  if (minDate && min && iso < min) return minDate;
  if (maxDate && max && iso > max) return maxDate;
  return base;
}

export function monthHasEnabledDay(
  year: number,
  monthIndex: number,
  min?: string,
  max?: string,
  disabledDates?: J3DateRangeDisabledDates,
): boolean {
  if (year < MIN_YEAR || year > MAX_YEAR) return false;
  const count = civilDate(year, monthIndex + 1, 0).getUTCDate();
  for (let day = 1; day <= count; day += 1) {
    if (!isDateDisabled(formatIso(civilDate(year, monthIndex, day)), min, max, disabledDates)) {
      return true;
    }
  }
  return false;
}

export function buildMonthGrid(
  year: number,
  monthIndex: number,
  min?: string,
  max?: string,
  disabledDates?: J3DateRangeDisabledDates,
): CalendarDay[] {
  const inYearDomain = year >= MIN_YEAR && year <= MAX_YEAR;
  const count = civilDate(year, monthIndex + 1, 0).getUTCDate();
  const firstDow = civilDate(year, monthIndex, 1).getUTCDay();
  const out: CalendarDay[] = [];
  for (let i = 0; i < count; i += 1) {
    const iso = formatIso(civilDate(year, monthIndex, i + 1));
    out.push({
      iso,
      day: i + 1,
      weekday: WEEKDAYS[(firstDow + 6 + i) % 7],
      enabled: inYearDomain && !isDateDisabled(iso, min, max, disabledDates),
    });
  }
  return out;
}

export function normalizeDateInput(raw: string): string {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return "";
  const match = trimmed.match(/^([A-Za-z]{3})([a-z]*)\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/);
  if (!match) return trimmed;
  const prefix = match[1].toLowerCase();
  const suffix = match[2].toLowerCase();
  const monthIdx = MONTHS.findIndex((m) => m.toLowerCase() === prefix);
  if (monthIdx < 0) return trimmed;
  const word = prefix + suffix;
  if (suffix && !FULL_MONTHS[monthIdx].startsWith(word)) return trimmed;
  const year = match[4] ?? pad(todayDate().getFullYear(), 4);
  const day = Number(match[3]);
  return `${year}-${pad(monthIdx + 1)}-${pad(day)}`;
}

export function formatShortDate(iso: string, mounted: boolean): string {
  const parsed = parseIso(iso, undefined, undefined, true);
  if (!parsed) return iso;
  // Before mount, always include the year so SSR HTML and client hydration
  // never depend on the host or browser timezone or clock.
  const currentYear = mounted ? todayDate().getFullYear() : null;
  return `${MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCDate()}${
    parsed.getUTCFullYear() === currentYear ? "" : ` ${pad(parsed.getUTCFullYear(), 4)}`
  }`;
}

export function formatWordDate(iso: string): string {
  const parsed = parseIso(iso, undefined, undefined, true);
  if (!parsed) return iso;
  return `${MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCDate()}, ${pad(parsed.getUTCFullYear(), 4)}`;
}

export function formatMonthHeading(date: Date): string {
  return `${FULL_MONTH_LABELS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function formatDayCount(days: number): string {
  return days === 1 ? "1 day" : `${days} days`;
}

export function formatRangeDisplay(startIso: string, endIso: string, mounted: boolean): string {
  if (!startIso && !endIso) return "";
  if (startIso && !endIso) return formatShortDate(startIso, mounted);
  if (!startIso && endIso) return formatShortDate(endIso, mounted);
  if (startIso === endIso) return formatShortDate(startIso, mounted);
  return `${formatShortDate(startIso, mounted)} – ${formatShortDate(endIso, mounted)}`;
}

export function formatRangeSummary(startIso: string, endIso: string, mounted = false): string {
  if (!startIso || !endIso) return "No range selected";
  const days = spanDays(startIso, endIso);
  if (startIso === endIso) {
    return `${formatShortDate(startIso, mounted)} · ${formatDayCount(days)}`;
  }
  return `${formatShortDate(startIso, mounted)} – ${formatShortDate(endIso, mounted)} · ${formatDayCount(days)}`;
}

export interface ParsedRangeInput {
  start: string;
  end: string;
  rawStart: string;
  rawEnd: string;
}

export function parseRangeInput(raw: string): ParsedRangeInput {
  const str = String(raw ?? "");
  const trimmed = str.trim();
  if (!trimmed) {
    return { start: "", end: "", rawStart: str, rawEnd: "" };
  }
  // Split on en-dash, em-dash, "..", " to ", or " - " (spaces around hyphen preserve YYYY-MM-DD).
  const match = trimmed.match(/^(.*?)(?:\s*[–—]\s*|\s+\.\.\s*|\.\.|\s+to\s+|\s+-\s+)(.*)$/i);
  if (!match) {
    const norm = normalizeDateInput(trimmed);
    return { start: norm, end: "", rawStart: trimmed, rawEnd: "" };
  }
  const rawStart = match[1].trim();
  const rawEnd = match[2].trim();
  return {
    start: normalizeDateInput(rawStart),
    end: normalizeDateInput(rawEnd),
    rawStart,
    rawEnd,
  };
}

export function defaultRangePresets(): readonly J3DateRangePreset[] {
  return [
    {
      label: "Today",
      value: (todayIso) => ({ start: todayIso, end: todayIso }),
    },
    {
      label: "Last 7 days",
      value: (todayIso) => ({ start: addDays(todayIso, -6) ?? todayIso, end: todayIso }),
    },
    {
      label: "Last 30 days",
      value: (todayIso) => ({ start: addDays(todayIso, -29) ?? todayIso, end: todayIso }),
    },
    {
      label: "This month",
      value: (todayIso) => {
        const d = parseIso(todayIso, undefined, undefined, true);
        if (!d) return { start: todayIso, end: todayIso };
        const y = d.getUTCFullYear();
        const m = d.getUTCMonth();
        return {
          start: formatIso(civilDate(y, m, 1)),
          end: formatIso(civilDate(y, m + 1, 0)),
        };
      },
    },
    {
      label: "Last month",
      value: (todayIso) => {
        const d = parseIso(todayIso, undefined, undefined, true);
        if (!d) return { start: todayIso, end: todayIso };
        const y = d.getUTCFullYear();
        const m = d.getUTCMonth();
        return {
          start: formatIso(civilDate(y, m - 1, 1)),
          end: formatIso(civilDate(y, m, 0)),
        };
      },
    },
  ];
}

export interface RangeValidationResult {
  valid: boolean;
  error?: string;
}

export function validateDateRange(
  startIso: string,
  endIso: string,
  options: {
    min?: string;
    max?: string;
    maxSpan?: number;
    disabledDates?: J3DateRangeDisabledDates;
  } = {},
): RangeValidationResult {
  if (!startIso && !endIso) {
    return { valid: true };
  }
  if (!startIso || !endIso) {
    return { valid: false, error: "Enter both a start and end date." };
  }
  const parsedStart = parseIso(startIso, undefined, undefined, true);
  const parsedEnd = parseIso(endIso, undefined, undefined, true);
  if (!parsedStart || !parsedEnd) {
    return { valid: false, error: "Enter valid dates in YYYY-MM-DD format." };
  }
  if (startIso > endIso) {
    return { valid: false, error: "End date must be on or after start date." };
  }
  if (options.min && startIso < options.min) {
    return { valid: false, error: `Dates must be on or after ${options.min}.` };
  }
  if (options.max && endIso > options.max) {
    return { valid: false, error: `Dates must be on or before ${options.max}.` };
  }
  if (
    options.maxSpan !== undefined &&
    Number.isFinite(options.maxSpan) &&
    options.maxSpan > 0 &&
    spanDays(startIso, endIso) > options.maxSpan
  ) {
    const limit = Math.floor(options.maxSpan);
    return {
      valid: false,
      error: `Range cannot exceed ${formatDayCount(limit)}.`,
    };
  }
  if (rangeContainsDisabled(startIso, endIso, options.min, options.max, options.disabledDates)) {
    return { valid: false, error: "Selected range includes unavailable dates." };
  }
  return { valid: true };
}
