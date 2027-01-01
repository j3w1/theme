import { FULL_MONTH_LABELS, MAX_YEAR, MONTHS, pad } from "./date-calendar";

export const LAST_MONTH = MAX_YEAR * 12 - 1;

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
