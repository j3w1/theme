import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Kbd, J3Match and J3Status: small text and status parts from the frozen
// v1.38 kit (ui.js J3Kbd, matches.js, layout.js J3Status and parts.js glyphs).

export type J3KbdVariant = "quiet" | "lit";

export interface J3KbdProps {
  /** quiet (default) is the minimal black key; lit is the opt-in showcase look. */
  variant?: J3KbdVariant;
  /** Shows the key held down, as while it is pressed. */
  pressed?: boolean;
  selectable?: J3Selectable;
}

export interface J3KbdSlots {
  default?(): unknown;
}

export const kbdDefaults = { variant: "quiet", pressed: false, selectable: undefined } as const satisfies Partial<J3KbdProps>;

export const kbdMetadata = {
  props: {
    variant: { required: false, type: '"quiet" | "lit"', default: kbdDefaults.variant },
    pressed: { required: false, type: "boolean", default: kbdDefaults.pressed },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3KbdProps, J3KbdSlots, Record<never, never>>;

export interface J3MatchProps {
  text: string | number;
  /** Words to mark; each word matches across accents and case, in any order. Unset or blank marks nothing. */
  query?: string;
  selectable?: J3Selectable;
}

export const matchDefaults = { query: undefined, selectable: undefined } as const satisfies Partial<J3MatchProps>;

export const matchMetadata = {
  props: {
    text: { required: true, type: "string | number" },
    query: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3MatchProps, Record<never, never>, Record<never, never>>;

/** One run of the text: marked when it matched a query word. */
export interface MatchRun {
  text: string;
  marked: boolean;
}

// Accents and case fold away, and final sigma folds to sigma, so a word matches in any of its forms.
export const foldText = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ς/g, "σ");

// User-perceived characters, so a mark never splits a letter from its accents and, where Intl.Segmenter
// exists (every current browser and Node), never splits an emoji sequence; the fallback keeps accents only.
const graphemes = (value: string): string[] => typeof Intl.Segmenter === "function"
  ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value)].map(part => part.segment)
  : value.match(/\P{M}\p{M}*|\p{M}+/gu) ?? [];

/** Positions of word in text: every exact occurrence, else (fuzzy, 3+ letters) the letters in order. */
function indices(text: string, word: string, fuzzy: boolean): number[] {
  const at = text.indexOf(word);
  if (at >= 0) {
    const hits: number[] = [];
    for (let start = at; start >= 0; start = text.indexOf(word, start + word.length)) {
      for (let i = 0; i < word.length; i++) hits.push(start + i);
    }
    return hits;
  }
  if (!fuzzy || word.length < 3) return [];
  const hits: number[] = [];
  let i = -1;
  for (const letter of word) {
    i = text.indexOf(letter, i + 1);
    if (i < 0) return [];
    hits.push(i);
  }
  return hits;
}

export const foldWords = (query: string) => foldText(query).split(/\s+/).filter(Boolean);

/** Whether every query word occurs in text, ignoring accents and case (fuzzy also allows letters in order). */
export function matches(text: string | number, query: string | undefined, fuzzy = false): boolean {
  const base = foldText(String(text));
  return foldWords(query ?? "").every((word) => indices(base, word, fuzzy).length > 0);
}

/**
 * The text split into runs, marked where a query word matched. Marks whole
 * characters (graphemes), so "Café" marks "é" for the query "cafe"; where
 * Intl.Segmenter exists, an emoji with a skin tone or a joined family is marked whole.
 */
export function matchRuns(value: string | number | null | undefined, query: string | undefined): MatchRun[] {
  const original = String(value ?? "");
  if (!query?.trim() || !original) return original ? [{ text: original, marked: false }] : [];
  const parts = graphemes(original);
  const owner: number[] = [];
  let base = "";
  parts.forEach((part, i) => {
    const folded = foldText(part);
    base += folded;
    for (let j = 0; j < folded.length; j++) owner.push(i);
  });
  const marked = new Set<number>();
  for (const word of foldWords(query)) for (const i of indices(base, word, true)) marked.add(owner[i]!);
  if (!marked.size) return [{ text: original, marked: false }];
  const runs: MatchRun[] = [];
  parts.forEach((part, i) => {
    const on = marked.has(i);
    const last = runs.at(-1);
    if (last?.marked === on) last.text += part;
    else runs.push({ text: part, marked: on });
  });
  return runs;
}

export type J3StatusState =
  | "online" | "away" | "busy" | "offline"
  | "working" | "review" | "merged" | "ok" | "success" | "failed" | "error" | "waiting" | "needs-you" | "blocked"
  | "idle" | "queued" | "unknown" | "absent" | "warning" | "info"
  | "warn" | "fail" | "down";
export type J3StatusTone = "ok" | "warn" | "danger" | "info" | "violet" | "quiet" | "bright" | "working" | "attention" | "review" | "merged" | "queued";
export type J3StatusVariant = "plain" | "tinted" | "boxed" | "solid";

export interface J3StatusProps {
  /** The word shown; a presence word (online, away, busy, offline) also sets the presence state. */
  label?: string;
  state?: J3StatusState;
  /** Overrides the state's tone. */
  tone?: J3StatusTone;
  /** Pulses the status glyph or presence dot. */
  live?: boolean;
  /** Same as variant "boxed". */
  boxed?: boolean;
  variant?: J3StatusVariant;
  size?: "sm";
  /** A count shown in the chip. */
  count?: number;
  selectable?: J3Selectable;
}

export interface J3StatusSlots {
  default?(): unknown;
  glyph?(): unknown;
}

export const statusDefaults = { variant: "tinted", live: false, boxed: false, selectable: undefined } as const satisfies Partial<J3StatusProps>;

export const statusMetadata = {
  props: {
    label: { required: false, type: "string" },
    state: {
      required: false,
      type: '"online" | "away" | "busy" | "offline" | "working" | "review" | "merged" | "ok" | "success" | "failed" | "error" | "waiting" | "needs-you" | "blocked" | "idle" | "queued" | "unknown" | "absent" | "warning" | "info" | "warn" | "fail" | "down"',
    },
    tone: { required: false, type: '"ok" | "warn" | "danger" | "info" | "violet" | "quiet" | "bright" | "working" | "attention" | "review" | "merged" | "queued"' },
    live: { required: false, type: "boolean", default: statusDefaults.live },
    boxed: { required: false, type: "boolean", default: statusDefaults.boxed },
    variant: { required: false, type: '"plain" | "tinted" | "boxed" | "solid"', default: statusDefaults.variant },
    size: { required: false, type: '"sm"' },
    count: { required: false, type: "number" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] }, glyph: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3StatusProps, J3StatusSlots, Record<never, never>>;

type Tone = Exclude<J3StatusTone, "violet" | "bright">;
export type J3BaseStatusTone = "ok" | "warn" | "danger" | "info" | "quiet";

/** Maps a J3Status state tone back to one of the five core tones used by badges, chips, text, stats and notices. */
export const baseStatusTone = (tone: Tone): J3BaseStatusTone =>
  tone === "attention" ? "warn" : tone === "working" || tone === "review" ? "info" : tone === "queued" ? "quiet" : tone === "merged" ? "ok" : tone;

/** Each state's glyph character, default word and tone (v1.38 parts.js glyphs). */
export const STATUS_STATES = /* @__PURE__ */ Object.freeze({
  online: ["●", "Online", "ok"],
  away: ["◐", "Away", "warn"],
  busy: ["⊖", "Busy", "danger"],
  working: ["◉", "Working", "working"],
  review: ["◇", "Review", "review"],
  merged: ["⑂", "Merged", "merged"],
  ok: ["✓", "OK", "ok"],
  success: ["✓", "Success", "ok"],
  failed: ["×", "Failed", "danger"],
  error: ["×", "Error", "danger"],
  waiting: ["!", "Waiting", "attention"],
  "needs-you": ["!", "Needs you", "attention"],
  blocked: ["×", "Blocked", "danger"],
  idle: ["○", "Idle", "quiet"],
  queued: ["◷", "Queued", "queued"],
  unknown: ["?", "Unknown", "quiet"],
  absent: ["–", "Absent", "quiet"],
  warning: ["!", "Warning", "warn"],
  info: ["i", "Info", "info"],
  offline: ["○", "Offline", "quiet"],
} as const satisfies Record<string, readonly [string, string, Tone]>);

type KnownState = keyof typeof STATUS_STATES;
export type J3StatusGlyph = "ok" | "danger" | "warn" | "review" | "merged" | "info" | "working" | "neutral" | "queued" | "unknown" | "absent";

/** The status glyphs, 10 by 10, filled with the text colour (kit v3.2.5 sprite, sg-*). */
export const STATUS_GLYPHS: Readonly<Record<J3StatusGlyph, { d: string; evenodd?: true }>> = /* @__PURE__ */ Object.freeze({
  ok: { d: "M-0.19 5.78L3.88 10L10.19 1.34L8.36 0L3.64 6.48L1.44 4.21Z" },
  danger: { d: "M0 1.57L8.43 10L10 8.43L1.57 0ZM8.43 0L0 8.43L1.57 10L10 1.57Z" },
  warn: { d: "M3.9 0L6.1 0L6.1 6.3L3.9 6.3ZM3.9 7.8L6.1 7.8L6.1 10L3.9 10Z" },
  review: { d: "M3.9 0L6.1 0L6.1 2.2L3.9 2.2ZM3.9 3.6L6.1 3.6L6.1 10L3.9 10ZM2 3.6L3.9 3.6L3.9 5.3L2 5.3ZM1.6 8.3L8.4 8.3L8.4 10L1.6 10Z" },
  merged: {
    d: "M2.9 0.2A1.8 1.8 0 1 1 2.9 3.8A1.8 1.8 0 1 1 2.9 0.2ZM2.9 1.2A0.8 0.8 0 1 0 2.9 2.8A0.8 0.8 0 1 0 2.9 1.2ZM2.9 6.2A1.8 1.8 0 1 1 2.9 9.8A1.8 1.8 0 1 1 2.9 6.2ZM2.9 7.2A0.8 0.8 0 1 0 2.9 8.8A0.8 0.8 0 1 0 2.9 7.2ZM7.5 5.8A1.8 1.8 0 1 1 7.5 9.4A1.8 1.8 0 1 1 7.5 5.8ZM7.5 6.8A0.8 0.8 0 1 0 7.5 8.4A0.8 0.8 0 1 0 7.5 6.8ZM2.2 3.4H3.6V6.6H2.2ZM3.5 3.1C5.8 3.2 7.0 4.4 7.0 6.1H8.2C8.2 3.7 6.5 2.0 3.5 1.9Z",
    evenodd: true,
  },
  info: { d: "M-0.16 6.04L8.15 6.04L8.15 3.96L-0.16 3.96ZM3.58 1.49L7.18 5L3.58 8.51L5.03 10L10.16 5L5.03 0Z" },
  working: { d: "M5 0A5 5 0 1 1 5 10A5 5 0 1 1 5 0ZM5 1.6A3.4 3.4 0 0 1 5 8.4Z", evenodd: true },
  neutral: { d: "M5 3.3A1.7 1.7 0 1 1 5 6.7A1.7 1.7 0 1 1 5 3.3Z" },
  queued: { d: "M5 0A5 5 0 1 1 5 10A5 5 0 1 1 5 0ZM5 1.5A3.5 3.5 0 1 0 5 8.5A3.5 3.5 0 1 0 5 1.5Z", evenodd: true },
  unknown: {
    d: "M5 0A5 5 0 1 1 5 10A5 5 0 1 1 5 0ZM5 1A4 4 0 1 0 5 9A4 4 0 1 0 5 1ZM3.86 4.05L4.05 3.29L4.49 2.98L5.51 2.97L5.97 3.32L6.04 3.71L5.71 4.16L4.42 4.92L4.42 6.3L5.58 6.3L5.58 5.58L6.49 5.04L7.26 3.99L7.03 2.68L5.89 1.82L4.11 1.82L3.05 2.61L2.74 3.75ZM4.4 6.95L5.6 6.95L5.6 8.15L4.4 8.15Z",
    evenodd: true,
  },
  absent: { d: "M5 1.5A3.5 3.5 0 1 1 5 8.5A3.5 3.5 0 1 1 5 1.5ZM5 2.75A2.25 2.25 0 1 0 5 7.25A2.25 2.25 0 1 0 5 2.75ZM2.33 10L8.67 0.68L7.67 0L1.33 9.32Z", evenodd: true },
});

const PRESENCE = /^(online|away|busy|offline)$/i;
const ALIASES: Partial<Record<string, KnownState>> = { warn: "warning", fail: "failed" };
const MARKS: Partial<Record<KnownState, J3StatusGlyph>> = {
  failed: "danger", error: "danger", waiting: "warn", "needs-you": "warn", blocked: "danger", warning: "warn", idle: "neutral", success: "ok",
  ok: "ok", review: "review", merged: "merged", info: "info", working: "working", queued: "queued", unknown: "unknown", absent: "absent",
};

export interface ResolvedStatus {
  /** The resolved state, or "unknown" for anything the table does not name. */
  state: KnownState;
  /** Presence states show the presence dot as their only glyph. */
  presence: boolean;
  glyph: J3StatusGlyph;
  tone: J3StatusTone;
  /** The word shown when neither the slot nor label gives one. */
  word: string;
  variant: J3StatusVariant;
}

/** How J3Status shows a label, state and tone (v1.38 layout.js J3Status). */
export function resolveStatus(props: Pick<J3StatusProps, "label" | "state" | "tone" | "boxed" | "variant">): ResolvedStatus {
  const label = props.label ?? "";
  // A workstation reported absent shows the label "offline" but is down.
  const down = props.state === "down" || (/^(absent|failed|fail|error|danger)$/.test(props.state ?? "") && /^offline$/i.test(label));
  const named = down ? "failed" : PRESENCE.test(label) ? label.toLowerCase() : ALIASES[props.state ?? ""] ?? props.state ?? "unknown";
  const state: KnownState = Object.hasOwn(STATUS_STATES, named) ? (named as KnownState) : "unknown";
  const [, word, tone] = STATUS_STATES[state];
  return {
    state,
    presence: PRESENCE.test(state),
    glyph: MARKS[state] ?? "unknown",
    tone: props.tone ?? tone,
    word: down ? "Down" : Object.hasOwn(STATUS_STATES, named) ? word : props.state || word,
    variant: props.boxed ? "boxed" : props.variant ?? "tinted",
  };
}
