import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { STATUS_STATES, type J3StatusState } from "./display.ts";

// J3Text and J3RelativeTime: short text and an elapsed time from the frozen v1.38 kit (layout.js J3Text and
// J3RelativeTime, numbers.js numberText, parts.js tone).

/** The element J3Text renders; anything else is a span. */
export type J3TextKind = "span" | "h1" | "h2" | "h3" | "h4" | "p" | "strong" | "small" | "code" | "pre" | "em";

/** The ink J3Text draws in: normal (the rest body), bright or violet for emphasis, or a semantic tone. */
export type J3TextTone = "normal" | "bright" | "violet" | "ok" | "warn" | "danger" | "info" | "quiet";

export interface J3TextProps {
  /** The text; a number is shown with grouped digits and a true minus sign. The default slot replaces it. */
  text?: string | number;
  kind?: J3TextKind;
  /** A text tone, or a J3Status state, which takes that state's tone (failed and down are danger, waiting is warn). */
  tone?: J3TextTone | J3StatusState;
  /** Keeps the text on one line and ends it with an ellipsis where its box is too narrow. */
  truncate?: boolean;
  lang?: string;
  selectable?: J3Selectable;
}

export interface J3TextSlots {
  default?(): unknown;
}

export const textDefaults = {
  text: undefined, kind: "span", tone: "normal", truncate: false, lang: undefined, selectable: undefined,
} as const satisfies Partial<J3TextProps>;

export const textMetadata = {
  props: {
    text: { required: false, type: "string | number" },
    kind: { required: false, type: '"span" | "h1" | "h2" | "h3" | "h4" | "p" | "strong" | "small" | "code" | "pre" | "em"', default: textDefaults.kind },
    tone: {
      required: false,
      type: '"normal" | "bright" | "violet" | "ok" | "warn" | "danger" | "info" | "quiet" | "online" | "away" | "busy" | "offline" | "working" | "review" | "success" | "failed" | "error" | "waiting" | "idle" | "queued" | "unknown" | "absent" | "warning" | "fail" | "down"',
      default: textDefaults.tone,
    },
    truncate: { required: false, type: "boolean", default: textDefaults.truncate },
    lang: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3TextProps, J3TextSlots, Record<never, never>>;

const KINDS: ReadonlySet<string> = new Set(["h1", "h2", "h3", "h4", "p", "strong", "small", "code", "pre", "em"]);
const TONES: ReadonlySet<string> = new Set(["normal", "bright", "violet", "ok", "warn", "danger", "info", "quiet"]);
const STATE_ALIASES: Partial<Record<string, keyof typeof STATUS_STATES>> = { fail: "failed", down: "failed" };

/** The element for a kind: v1.38 renders a span for anything it does not list. */
export const textTag = (kind: string | undefined): string => kind && KINDS.has(kind) ? kind : "span";

/** The tone a J3Text draws in (v1.38 parts.js tone): a text tone as it is, a status state as its tone, else normal. */
export function textTone(tone: string | undefined): J3TextTone {
  if (!tone) return "normal";
  if (TONES.has(tone)) return tone as J3TextTone;
  const state = STATE_ALIASES[tone] ?? tone;
  return Object.hasOwn(STATUS_STATES, state) ? STATUS_STATES[state as keyof typeof STATUS_STATES][2] : "normal";
}

const numberFormats = new Map<string, Intl.NumberFormat>();
const locales = new Map<string, boolean>();

/** Whether Intl accepts a locale tag; a malformed one (such as "en_US") would throw in every Intl constructor. */
export function knownLocale(locale: string): boolean {
  let known = locales.get(locale);
  if (known === undefined) {
    try {
      known = Intl.getCanonicalLocales(locale).length > 0;
    } catch {
      known = false;
    }
    locales.set(locale, known);
  }
  return known;
}

/** v1.38 numberText: a finite number with grouped digits and a true minus (never "−0"); anything else as text, a dash when unset. */
export function textOf(value: string | number | null | undefined, locale: string): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return String(value ?? "—");
  const tag = knownLocale(locale) ? locale : "en";
  let format = numberFormats.get(tag);
  if (!format) numberFormats.set(tag, format = new Intl.NumberFormat(tag, { maximumFractionDigits: 15 }));
  return format.format(value || 0).replace(/^-(?=0(?:\.0+)?$)/, "").replace(/^-/, "−");
}

export interface J3RelativeTimeProps {
  /** The instant: a Date, epoch milliseconds or a date string that Date parses. */
  time: string | number | Date;
  selectable?: J3Selectable;
}

export const relativeTimeDefaults = { selectable: undefined } as const satisfies Partial<J3RelativeTimeProps>;

export const relativeTimeMetadata = {
  props: {
    time: { required: true, type: "string | number | Date" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3RelativeTimeProps, Record<never, never>, Record<never, never>>;

/** How often a mounted J3RelativeTime reads the clock again (v1.38: every 30 s, so the label is never a minute late). */
export const RELATIVE_TIME_REFRESH = 30_000;
const MINUTE = 60_000;
const HOUR_MINUTES = 60;
const DAY_MINUTES = 1440;

const zones = new Map<string, boolean>();
/** Whether Intl knows the zone; "UTC+8" or "Mars/Phobos" would make Intl.DateTimeFormat throw in render. */
export function knownZone(timeZone: string): boolean {
  let known = zones.get(timeZone);
  if (known === undefined) {
    try {
      new Intl.DateTimeFormat("en-GB", { timeZone });
      known = true;
    } catch {
      known = false;
    }
    zones.set(timeZone, known);
  }
  return known;
}

/**
 * The zone to show times in (ruling A22): the given zone when Intl knows it, else undefined, the reader's own zone
 * (Intl's default). v1.38's fixed Asia/Shanghai was the docs page's own setting, not the component's.
 */
export function relativeZone(timeZone: string | undefined): string | undefined {
  return timeZone && knownZone(timeZone) ? timeZone : undefined;
}

/**
 * The language of the texts (ruling A22): undefined, v1.38's own English ladder, for an English or unset locale (the
 * kit resolves an unset provider locale to "en") or a tag Intl does not accept; any other locale, whose texts come
 * from Intl in that locale.
 */
export function relativeLanguage(locale: string | undefined): string | undefined {
  return !locale || /^en(?:-|$)/i.test(locale) || !knownLocale(locale) ? undefined : locale;
}

const formats = new Map<string, Intl.DateTimeFormat>();
function format(locale: string, given: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const timeZone = relativeZone(given);
  const key = [timeZone ?? "", locale, JSON.stringify(options)].join("|");
  let found = formats.get(key);
  if (!found) formats.set(key, found = new Intl.DateTimeFormat(locale, { ...(timeZone ? { timeZone } : {}), ...options }));
  return found;
}
const parts = (date: Date, timeZone: string | undefined, locale: "en-GB" | "en-US", options: Intl.DateTimeFormatOptions) =>
  Object.fromEntries(format(locale, timeZone, options).formatToParts(date).map(({ type, value }) => [type, value])) as Record<string, string>;

const relatives = new Map<string, Intl.RelativeTimeFormat>();
function relative(locale: string, value: number, unit: Intl.RelativeTimeFormatUnit): string {
  let found = relatives.get(locale);
  if (!found) relatives.set(locale, found = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" }));
  return found.format(value, unit);
}

// English is built from parts, so the server's and the browser's ICU give the same text; another language is
// Intl's own form in that locale.
const WEEK_TIME: Intl.DateTimeFormatOptions = { weekday: "short", hour: "2-digit", minute: "2-digit" };
const DAY: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
const DAY_TIME: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" };
const clock = (date: Date, timeZone: string | undefined) => {
  const p = parts(date, timeZone, "en-GB", { ...WEEK_TIME, hourCycle: "h23" });
  return { weekday: p.weekday, time: `${p.hour}:${p.minute}` };
};
const weekTime = (date: Date, timeZone?: string, locale?: string) => {
  const language = relativeLanguage(locale);
  if (language) return format(language, timeZone, WEEK_TIME).format(date);
  const { weekday, time } = clock(date, timeZone);
  return `${weekday} ${time}`;
};
const day = (date: Date, timeZone?: string, locale?: string) => {
  const language = relativeLanguage(locale);
  if (language) return format(language, timeZone, DAY).format(date);
  const p = parts(date, timeZone, "en-US", DAY);
  return `${p.month} ${p.day}`;
};

/** Parses the time prop; null when it names no instant. */
export function relativeInstant(time: string | number | Date | null | undefined): Date | null {
  if (time === null || time === undefined || time === "") return null;
  const date = new Date(time);
  return Number.isFinite(date.getTime()) ? date : null;
}

/** The short date and time, "Dec 31, 07:57": the first render with a provider zone, and the tooltip from six days. */
export function relativeAbsolute(date: Date, timeZone?: string, locale?: string): string {
  const language = relativeLanguage(locale);
  if (language) return format(language, timeZone, DAY_TIME).format(date);
  return `${day(date, timeZone)}, ${clock(date, timeZone).time}`;
}

/**
 * The first render with no provider zone, on the server and while hydrating, which cannot know the reader's zone:
 * the short date and time in UTC, marked so, "Dec 31, 23:57 UTC". The one place this form is written.
 */
export function relativeZoneFree(date: Date, locale?: string): string {
  return `${relativeAbsolute(date, "UTC", locale)} UTC`;
}

/** The tooltip (ruling A22): the weekday and time under six days, "Thu 07:57", then the short date and time, "Nov 3, 19:02". */
export function relativeTip(date: Date, now: number, timeZone?: string, locale?: string): string {
  return Math.floor((now - date.getTime()) / MINUTE) < DAY_MINUTES * 6 ? weekTime(date, timeZone, locale) : relativeAbsolute(date, timeZone, locale);
}

/**
 * v1.38's wording and thresholds, in whole minutes elapsed: "Now" up to the first minute (and for a future time),
 * "3 min ago" under an hour, "4 hr ago" under a day, "Wed 19:02" under six days, then "Nov 3". In another language
 * Now, minutes and hours come from Intl.RelativeTimeFormat (numeric auto, short) and the dates from Intl.DateTimeFormat.
 */
export function relativeLabel(date: Date, now: number, timeZone?: string, locale?: string): string {
  const minutes = Math.floor((now - date.getTime()) / MINUTE);
  const language = relativeLanguage(locale);
  if (minutes <= 0) return language ? relative(language, 0, "second") : "Now";
  if (minutes < HOUR_MINUTES) return language ? relative(language, -minutes, "minute") : `${minutes} min ago`;
  const hours = Math.floor(minutes / HOUR_MINUTES);
  if (minutes < DAY_MINUTES) return language ? relative(language, -hours, "hour") : `${hours} hr ago`;
  if (minutes < DAY_MINUTES * 6) return weekTime(date, timeZone, locale);
  return day(date, timeZone, locale);
}
