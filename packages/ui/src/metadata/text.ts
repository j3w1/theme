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

/** v1.38 numberText: a finite number with grouped digits and a true minus (never "−0"); anything else as text, a dash when unset. */
export function textOf(value: string | number | null | undefined, locale: string): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return String(value ?? "—");
  let format = numberFormats.get(locale);
  if (!format) numberFormats.set(locale, format = new Intl.NumberFormat(locale, { maximumFractionDigits: 15 }));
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

/** The zone the times are shown in when neither the provider nor the app sets one: v1.38's j3w1 local time. */
export const RELATIVE_TIME_ZONE = "Asia/Shanghai";
/** How often a mounted J3RelativeTime reads the clock again (v1.38: every 30 s, so the label is never a minute late). */
export const RELATIVE_TIME_REFRESH = 30_000;
const MINUTE = 60_000;
const HOUR_MINUTES = 60;
const DAY_MINUTES = 1440;

const zones = new Map<string, string>();
/** The zone to show times in: the one given when Intl knows it, else Asia/Shanghai, so a bad zone never throws in render. */
export function relativeZone(timeZone: string | undefined): string {
  if (!timeZone) return RELATIVE_TIME_ZONE;
  let zone = zones.get(timeZone);
  if (zone === undefined) {
    try {
      new Intl.DateTimeFormat("en-GB", { timeZone });
      zone = timeZone;
    } catch {
      zone = RELATIVE_TIME_ZONE;
    }
    zones.set(timeZone, zone);
  }
  return zone;
}

const formats = new Map<string, Intl.DateTimeFormat>();
function parts(date: Date, given: string, locale: "en-GB" | "en-US", options: Intl.DateTimeFormatOptions) {
  const timeZone = relativeZone(given);
  const key = [timeZone, locale, JSON.stringify(options)].join("|");
  let format = formats.get(key);
  if (!format) formats.set(key, format = new Intl.DateTimeFormat(locale, { timeZone, ...options }));
  return Object.fromEntries(format.formatToParts(date).map(({ type, value }) => [type, value])) as Record<string, string>;
}

// Built from parts, so the server's and the browser's ICU give the same text.
const clock = (date: Date, timeZone: string) => {
  const p = parts(date, timeZone, "en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return { weekday: p.weekday, time: `${p.hour}:${p.minute}` };
};
const day = (date: Date, timeZone: string) => {
  const p = parts(date, timeZone, "en-US", { month: "short", day: "numeric" });
  return `${p.month} ${p.day}`;
};

/** Parses the time prop; null when it names no instant. */
export function relativeInstant(time: string | number | Date | null | undefined): Date | null {
  if (time === null || time === undefined || time === "") return null;
  const date = new Date(time);
  return Number.isFinite(date.getTime()) ? date : null;
}

/** The tooltip text, v1.38's short local time: weekday and 24-hour time, "Thu 07:57". */
export function relativeTip(date: Date, timeZone = RELATIVE_TIME_ZONE): string {
  const { weekday, time } = clock(date, timeZone);
  return `${weekday} ${time}`;
}

/** Before the component has mounted (and on the server) it shows the absolute short date and time, "Dec 31, 07:57". */
export function relativeAbsolute(date: Date, timeZone = RELATIVE_TIME_ZONE): string {
  return `${day(date, timeZone)}, ${clock(date, timeZone).time}`;
}

/**
 * v1.38's wording and thresholds, in whole minutes elapsed: "Now" up to the first minute (and for a future time),
 * "3 min ago" under an hour, "4 hr ago" under a day, "Wed 19:02" under six days, then "Nov 3".
 */
export function relativeLabel(date: Date, now: number, timeZone = RELATIVE_TIME_ZONE): string {
  const minutes = Math.floor((now - date.getTime()) / MINUTE);
  if (minutes <= 0) return "Now";
  if (minutes < HOUR_MINUTES) return `${minutes} min ago`;
  if (minutes < DAY_MINUTES) return `${Math.floor(minutes / HOUR_MINUTES)} hr ago`;
  if (minutes < DAY_MINUTES * 6) return relativeTip(date, timeZone);
  return day(date, timeZone);
}
