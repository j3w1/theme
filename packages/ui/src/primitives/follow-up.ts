import type {
  J3FollowUpChoice,
  J3FollowUpClock,
  J3FollowUpDefaultTimes,
  J3FollowUpDisabledDays,
  J3FollowUpNow,
  J3FollowUpPastChoices,
  J3FollowUpValue,
} from "../metadata/follow-up-picker";

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
export const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const CALENDAR_WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;

export const DEFAULT_WORKING_DAYS: readonly number[] = [1, 2, 3, 4, 5];
export const DEFAULT_FOLLOW_UP_TIMES: J3FollowUpDefaultTimes = {
  laterToday: "17:00",
  tomorrow: "09:00",
  weekend: "10:00",
  nextWeek: "09:00",
};

const MIN_YEAR = 1;
const MAX_YEAR = 9999;

export const pad = (n: number, len = 2): string => String(n).padStart(len, "0");

export function civilDate(year: number, monthIndex: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, monthIndex, day);
  date.setUTCHours(12, 0, 0, 0);
  return date;
}

export function formatIsoDate(date: Date): string {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function parseIsoDate(raw: string | undefined | null): Date | null {
  if (!raw) return null;
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = civilDate(year, month - 1, day);
  if (Number.isNaN(date.getTime()) || formatIsoDate(date) !== raw) return null;
  return date;
}

export function parseClockTime(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const match = raw.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (!Number.isFinite(hh) || !Number.isFinite(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return `${pad(hh)}:${pad(mm)}`;
}

export function formatClockTime(time: string, use24h: boolean): string {
  const norm = parseClockTime(time);
  if (!norm) return time;
  if (use24h) return norm;
  const [hh, mm] = norm.split(":").map(Number);
  const h12 = hh % 12 || 12;
  return `${h12}:${pad(mm)} ${hh >= 12 ? "PM" : "AM"}`;
}

export function addDays(isoDate: string, days: number): string | null {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return null;
  const next = civilDate(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate() + days);
  const year = next.getUTCFullYear();
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  return formatIsoDate(next);
}

export function weekdayOfIso(isoDate: string): number {
  const parsed = parseIsoDate(isoDate);
  return parsed ? parsed.getUTCDay() : 0;
}

export function diffDays(aIso: string, bIso: string): number | null {
  const a = parseIsoDate(aIso);
  const b = parseIsoDate(bIso);
  if (!a || !b) return null;
  return Math.round((a.getTime() - b.getTime()) / 86_400_000);
}

export interface ParsedBound {
  date: string;
  time: string | null;
}

export function parseBound(raw: string | undefined | null): ParsedBound | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const dateOnly = parseIsoDate(trimmed);
  if (dateOnly) return { date: trimmed, time: null };
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{1,2}:\d{2})(?::\d{2})?$/);
  if (!match) return null;
  const date = parseIsoDate(match[1]);
  const time = parseClockTime(match[2]);
  if (!date || !time) return null;
  return { date: match[1], time };
}

function formatDateInTimeZone(date: Date, timeZone: string): J3FollowUpClock | null {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const parts = formatter.formatToParts(date);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    const year = get("year");
    const month = get("month");
    const day = get("day");
    let hour = get("hour");
    const minute = get("minute");
    if (hour === "24") hour = "00";
    const iso = `${year}-${month}-${day}`;
    const time = parseClockTime(`${hour}:${minute}`);
    if (!parseIsoDate(iso) || !time) return null;
    return { date: iso, time };
  } catch {
    return null;
  }
}

function formatLocalSystemDate(date: Date): J3FollowUpClock | null {
  if (Number.isNaN(date.getTime())) return null;
  const iso = `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  if (!parseIsoDate(iso)) return null;
  return { date: iso, time };
}

/**
 * Resolves the effective local clock (date + HH:mm) in an SSR-safe way.
 * Before mount, only deterministic inputs (J3FollowUpClock, local YYYY-MM-DDTHH:mm string,
 * or an instant with an explicit timeZone) return a clock; otherwise null is returned so
 * server HTML and client hydration match in any year and any time zone.
 */
export function resolveLocalClock(
  now: J3FollowUpNow | null | undefined,
  timeZone: string | undefined,
  mounted: boolean,
): J3FollowUpClock | null {
  if (now !== undefined && now !== null) {
    if (typeof now === "object" && !(now instanceof Date)) {
      const date = parseIsoDate(now.date) ? now.date : null;
      const time = parseClockTime(now.time);
      return date && time ? { date, time } : null;
    }
    if (typeof now === "string") {
      const trimmed = now.trim();
      const localMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{1,2}:\d{2})(?::\d{2})?)?$/);
      if (localMatch) {
        const date = parseIsoDate(localMatch[1]) ? localMatch[1] : null;
        const time = localMatch[2] ? parseClockTime(localMatch[2]) : "00:00";
        return date && time ? { date, time } : null;
      }
      const parsedInstant = new Date(trimmed);
      if (!Number.isNaN(parsedInstant.getTime())) {
        if (timeZone) {
          const zoned = formatDateInTimeZone(parsedInstant, timeZone);
          if (zoned) return zoned;
        }
        return mounted ? formatLocalSystemDate(parsedInstant) : null;
      }
      return null;
    }
    if (now instanceof Date) {
      if (Number.isNaN(now.getTime())) return null;
      if (timeZone) {
        const zoned = formatDateInTimeZone(now, timeZone);
        if (zoned) return zoned;
      }
      return mounted ? formatLocalSystemDate(now) : null;
    }
  }
  if (!mounted) return null;
  const live = new Date();
  if (timeZone) {
    const zoned = formatDateInTimeZone(live, timeZone);
    if (zoned) return zoned;
  }
  return formatLocalSystemDate(live);
}

export function normalizeWorkingDays(workingDays?: readonly number[]): readonly number[] {
  if (!workingDays?.length) return DEFAULT_WORKING_DAYS;
  const valid = [...new Set(workingDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))];
  return valid.length ? valid : DEFAULT_WORKING_DAYS;
}

export function normalizeDefaultTimes(overrides?: Partial<J3FollowUpDefaultTimes>): J3FollowUpDefaultTimes {
  return {
    laterToday: parseClockTime(overrides?.laterToday) ?? DEFAULT_FOLLOW_UP_TIMES.laterToday,
    tomorrow: parseClockTime(overrides?.tomorrow) ?? DEFAULT_FOLLOW_UP_TIMES.tomorrow,
    weekend: parseClockTime(overrides?.weekend) ?? DEFAULT_FOLLOW_UP_TIMES.weekend,
    nextWeek: parseClockTime(overrides?.nextWeek) ?? DEFAULT_FOLLOW_UP_TIMES.nextWeek,
  };
}

export function normalizeFollowUpValue(
  value: J3FollowUpValue | null | undefined,
  dateOnly: boolean,
): J3FollowUpValue | null {
  if (!value || !parseIsoDate(value.date)) return null;
  if (dateOnly) return { date: value.date };
  const time = parseClockTime(value.time);
  return time ? { date: value.date, time } : { date: value.date };
}

export function serializeFollowUpValue(value: J3FollowUpValue | null | undefined, dateOnly: boolean): string {
  const norm = normalizeFollowUpValue(value, dateOnly);
  if (!norm) return "";
  return !dateOnly && norm.time ? `${norm.date}T${norm.time}` : norm.date;
}

export function isDateDisabled(
  isoDate: string,
  min?: string,
  max?: string,
  disabledDays?: J3FollowUpDisabledDays,
): boolean {
  if (!parseIsoDate(isoDate)) return true;
  const minBound = parseBound(min);
  const maxBound = parseBound(max);
  if (minBound && isoDate < minBound.date) return true;
  if (maxBound && isoDate > maxBound.date) return true;
  if (!disabledDays) return false;
  if (typeof disabledDays === "function") return Boolean(disabledDays(isoDate));
  const weekday = weekdayOfIso(isoDate);
  for (const entry of disabledDays) {
    if (typeof entry === "number" && entry === weekday) return true;
    if (typeof entry === "string" && entry === isoDate) return true;
  }
  return false;
}

export function isValueAllowed(
  value: J3FollowUpValue | null | undefined,
  min?: string,
  max?: string,
  disabledDays?: J3FollowUpDisabledDays,
  dateOnly = false,
): boolean {
  const norm = normalizeFollowUpValue(value, dateOnly);
  if (!norm) return false;
  if (isDateDisabled(norm.date, min, max, disabledDays)) return false;
  if (dateOnly || !norm.time) return true;
  const minBound = parseBound(min);
  const maxBound = parseBound(max);
  if (minBound && minBound.time && norm.date === minBound.date && norm.time < minBound.time) return false;
  if (maxBound && maxBound.time && norm.date === maxBound.date && norm.time > maxBound.time) return false;
  return true;
}

export function isValueInPast(
  value: J3FollowUpValue,
  clock: J3FollowUpClock | null,
  dateOnly: boolean,
): boolean {
  if (!clock) return false;
  if (value.date < clock.date) return true;
  if (value.date > clock.date) return false;
  if (dateOnly || !value.time) return false;
  return value.time <= clock.time;
}

export function isFollowUpOverdue(
  value: J3FollowUpValue | null | undefined,
  clock: J3FollowUpClock | null,
  dateOnly: boolean,
): boolean {
  const norm = normalizeFollowUpValue(value, dateOnly);
  if (!norm || !clock) return false;
  if (norm.date < clock.date) return true;
  if (norm.date > clock.date) return false;
  if (dateOnly || !norm.time) return false;
  return norm.time < clock.time;
}

function nextWeekendDate(todayIso: string, workingDays: readonly number[]): string | null {
  const workingSet = new Set(workingDays);
  const nonWorking = [0, 1, 2, 3, 4, 5, 6].filter((d) => !workingSet.has(d));
  const weekendSet = new Set(nonWorking.length ? nonWorking : [6, 0]);
  for (let offset = 1; offset <= 7; offset += 1) {
    const candidate = addDays(todayIso, offset);
    if (candidate && weekendSet.has(weekdayOfIso(candidate))) return candidate;
  }
  return null;
}

function nextWeekWorkingDate(todayIso: string, workingDays: readonly number[]): string | null {
  const workingSet = new Set(workingDays);
  const todayWeekday = weekdayOfIso(todayIso);
  // Advance to Monday of the next calendar week (Monday-first weeks).
  const daysToNextMonday = todayWeekday === 0 ? 1 : 8 - todayWeekday;
  for (let offset = 0; offset < 7; offset += 1) {
    const candidate = addDays(todayIso, daysToNextMonday + offset);
    if (candidate && workingSet.has(weekdayOfIso(candidate))) return candidate;
  }
  return addDays(todayIso, daysToNextMonday);
}

export interface ResolvedQuickChoice {
  id: string;
  label: string;
  value: J3FollowUpValue;
  detail: string;
  disabled: boolean;
  past: boolean;
}

export function formatChoiceDetail(
  value: J3FollowUpValue,
  clock: J3FollowUpClock | null,
  dateOnly: boolean,
  use24h: boolean,
): string {
  const parsed = parseIsoDate(value.date);
  if (!parsed) return value.date;
  const weekday = SHORT_WEEKDAYS[parsed.getUTCDay()];
  const day = parsed.getUTCDate();
  const month = MONTHS[parsed.getUTCMonth()];
  const year = parsed.getUTCFullYear();
  const clockYear = clock ? Number(clock.date.slice(0, 4)) : null;
  const datePart = `${weekday} ${day} ${month}${clockYear === year ? "" : ` ${pad(year, 4)}`}`;
  if (dateOnly || !value.time) return datePart;
  return `${datePart}, ${formatClockTime(value.time, use24h)}`;
}

export function formatFollowUpSummary(
  value: J3FollowUpValue | null | undefined,
  clock: J3FollowUpClock | null,
  dateOnly: boolean,
  use24h: boolean,
): string {
  const norm = normalizeFollowUpValue(value, dateOnly);
  if (!norm) return "";
  const parsed = parseIsoDate(norm.date);
  if (!parsed) return norm.date;
  const weekday = SHORT_WEEKDAYS[parsed.getUTCDay()];
  const day = parsed.getUTCDate();
  const month = MONTHS[parsed.getUTCMonth()];
  const year = parsed.getUTCFullYear();
  const timePart = !dateOnly && norm.time ? formatClockTime(norm.time, use24h) : null;

  if (!clock) {
    const absDate = `${weekday} ${day} ${month} ${pad(year, 4)}`;
    return timePart ? `${absDate}, ${timePart}` : absDate;
  }

  const clockYear = Number(clock.date.slice(0, 4));
  const dateLabel = `${weekday} ${day} ${month}${clockYear === year ? "" : ` ${pad(year, 4)}`}`;
  const delta = diffDays(norm.date, clock.date);

  if (delta === 0) {
    return timePart ? `Today ${timePart}, ${dateLabel}` : `Today, ${dateLabel}`;
  }
  if (delta === 1) {
    return timePart ? `Tomorrow ${timePart}, ${dateLabel}` : `Tomorrow, ${dateLabel}`;
  }
  if (delta === -1) {
    return timePart ? `Yesterday ${timePart}, ${dateLabel}` : `Yesterday, ${dateLabel}`;
  }
  return timePart ? `${dateLabel}, ${timePart}` : dateLabel;
}

export function buildDefaultChoices(
  clock: J3FollowUpClock,
  workingDays: readonly number[],
  defaultTimes: J3FollowUpDefaultTimes,
  dateOnly: boolean,
): J3FollowUpChoice[] {
  const tomorrow = addDays(clock.date, 1);
  const weekend = nextWeekendDate(clock.date, workingDays);
  const nextWeek = nextWeekWorkingDate(clock.date, workingDays);

  const items: J3FollowUpChoice[] = [
    {
      id: "later-today",
      label: dateOnly ? "Today" : "Later today",
      date: clock.date,
      time: dateOnly ? undefined : defaultTimes.laterToday,
    },
  ];
  if (tomorrow) {
    items.push({
      id: "tomorrow",
      label: "Tomorrow",
      date: tomorrow,
      time: dateOnly ? undefined : defaultTimes.tomorrow,
    });
  }
  if (weekend) {
    items.push({
      id: "this-weekend",
      label: "This weekend",
      date: weekend,
      time: dateOnly ? undefined : defaultTimes.weekend,
    });
  }
  if (nextWeek) {
    items.push({
      id: "next-week",
      label: "Next week",
      date: nextWeek,
      time: dateOnly ? undefined : defaultTimes.nextWeek,
    });
  }
  return items;
}

export function resolveQuickChoices(options: {
  choices?: readonly J3FollowUpChoice[];
  clock: J3FollowUpClock | null;
  workingDays: readonly number[];
  defaultTimes: J3FollowUpDefaultTimes;
  dateOnly: boolean;
  use24h: boolean;
  pastChoices: J3FollowUpPastChoices;
  min?: string;
  max?: string;
  disabledDays?: J3FollowUpDisabledDays;
}): ResolvedQuickChoice[] {
  const { choices, clock, workingDays, defaultTimes, dateOnly, use24h, pastChoices, min, max, disabledDays } = options;

  let source: readonly J3FollowUpChoice[];
  if (choices !== undefined) {
    source = choices;
  } else if (clock) {
    source = buildDefaultChoices(clock, workingDays, defaultTimes, dateOnly);
  } else {
    return [];
  }

  const out: ResolvedQuickChoice[] = [];
  for (let i = 0; i < source.length; i += 1) {
    const entry = source[i];
    let rawValue: J3FollowUpValue | null = null;
    if (entry.resolve) {
      if (!clock) continue;
      rawValue = entry.resolve({ now: clock, workingDays, defaultTimes, dateOnly });
    } else if (entry.date) {
      rawValue = { date: entry.date, time: entry.time };
    }
    const norm = normalizeFollowUpValue(rawValue, dateOnly);
    if (!norm) continue;
    const past = isValueInPast(norm, clock, dateOnly);
    if (past && pastChoices === "hide") continue;
    const allowed = isValueAllowed(norm, min, max, disabledDays, dateOnly);
    const disabled = Boolean(entry.disabled) || past || !allowed;
    out.push({
      id: entry.id || `choice-${i}`,
      label: entry.label,
      value: norm,
      detail: formatChoiceDetail(norm, clock, dateOnly, use24h),
      disabled,
      past,
    });
  }
  return out;
}
