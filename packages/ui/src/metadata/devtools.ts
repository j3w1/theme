import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3DiffView and J3Terminal: unified/split diff viewer and ANSI terminal session
// from the frozen v1.38 kit (data.js:263-294).

export type J3DiffLineKind = "context" | "add" | "remove" | "change";

export interface J3DiffLine {
  /** Line text to display; falls back to label when omitted. */
  text?: string;
  /** Fallback text when text is omitted. */
  label?: string;
  /** Diff classification: context (default), add, remove or change. */
  kind?: J3DiffLineKind;
  /** Explicit line number shown in the gutter (defaults to 1-based row index). */
  line?: number | string;
  /** Changed substring inside the line highlighted with <mark class="j3-diff-word">. */
  mark?: string;
  /** Optional per-line syntax language override loaded lazily through @j3w1/ui/code. */
  language?: string;
}

export interface J3DiffViewProps {
  /** Diff rows rendered in unified or split mode. */
  lines?: readonly J3DiffLine[];
  /** Accessible name for the scrolling diff region (default "Difference"). */
  label?: string;
  /** Optional syntax language loaded lazily through @j3w1/ui/code; omitted or plain renders plain text. */
  language?: string;
  /** Renders side-by-side Before and After sections (collapsing to one column at <= 540 px). */
  split?: boolean;
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3DiffViewSlots {
  line?(scope: { line: J3DiffLine }): unknown;
}

export const diffViewDefaults = {
  lines: undefined,
  label: "Difference",
  language: undefined,
  split: false,
  selectable: undefined,
} as const satisfies Partial<J3DiffViewProps>;

export const diffViewMetadata = {
  props: {
    lines: { required: false, type: "readonly J3DiffLine[]" },
    label: { required: false, type: "string", default: diffViewDefaults.label },
    language: { required: false, type: "string" },
    split: { required: false, type: "boolean", default: diffViewDefaults.split },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    line: { props: ["scope: { line: J3DiffLine }"] },
  },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3DiffViewProps, J3DiffViewSlots, Record<never, never>>;

const DIFF_KINDS: ReadonlySet<string> = new Set(["context", "add", "remove", "change"]);
const DIFF_MARKERS: Record<J3DiffLineKind, string> = {
  context: " ",
  add: "+",
  remove: "−",
  change: "~",
};

/** Normalises a diff line kind to one of the four approved kinds. */
export function resolveDiffKind(kind: string | undefined): J3DiffLineKind {
  return kind && DIFF_KINDS.has(kind) ? (kind as J3DiffLineKind) : "context";
}

/** Returns the gutter sign (+, −, ~ or space) for a diff line kind. */
export function diffMarker(kind: string | undefined): string {
  return DIFF_MARKERS[resolveDiffKind(kind)];
}

/** Extracts display text for a diff line (v1.38 data.js:264). */
export function diffLineText(line: J3DiffLine): string {
  return String(line.text ?? line.label ?? "");
}

/** Formats the gutter line number (explicit line number or 1-based row index). */
export function diffLineNumber(line: J3DiffLine, index: number): string {
  return line.line != null && line.line !== "" ? String(line.line) : String(index + 1);
}

export type J3TerminalTone =
  | "user"
  | "path"
  | "branch"
  | "dim"
  | "skip"
  | "sigil"
  | "cmd"
  | "hi"
  | "add"
  | "ok"
  | "del"
  | "fail"
  | "err"
  | "warn"
  | "error"
  | "key"
  | "str"
  | "num"
  | "bool"
  | "link"
  | "bold"
  | "italic"
  | "underline"
  | "inverse"
  | "select"
  | "strikethrough";

export type J3TerminalLevel =
  | "ok"
  | "success"
  | "warn"
  | "warning"
  | "error"
  | "danger"
  | "info"
  | "quiet"
  | "muted"
  | (string & {});

export interface J3TerminalPrompt {
  user?: string;
  path?: string;
  branch?: string;
}

export type J3TerminalPart = string | readonly [text: string, tone?: J3TerminalTone];

export interface J3TerminalLineObject {
  /** Structured shell prompt line (`user path (branch) $ cmd`). */
  prompt?: J3TerminalPrompt;
  /** Command text following the prompt sigil. */
  cmd?: string;
  /** Inline styled parts (`string` or `[text, tone]`). */
  parts?: readonly J3TerminalPart[];
  /** Determinate inline progress percentage (0 to 100). */
  progress?: number;
  /** Progress label or fallback text when `text` is omitted. */
  label?: string;
  /** Trailing detail text beside an inline progress bar. */
  detail?: string;
  /** Renders a blank spacer line. */
  blank?: boolean;
  /** Optional severity level tag rendered in a 7 ch column with an 8 px end margin. */
  level?: J3TerminalLevel;
  /** Plain line text, optionally preceded by a level tag. */
  text?: string;
}

export type J3TerminalLine = string | J3TerminalLineObject;

export interface J3TerminalProps {
  /** Transcript lines (strings or structured prompt, parts, progress, blank or level objects). */
  lines?: readonly J3TerminalLine[];
  /** Accessible name for the scrolling terminal region (default "Terminal"). */
  label?: string;
  /** Maximum height of the terminal frame in pixels (default 240). */
  height?: number;
  /** Appends an active prompt with a block cursor at the end of the session. */
  cursor?: boolean;
  /** Non-empty accessible label that draws a 3 px indeterminate progressbar inside the bottom edge. */
  running?: string;
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3TerminalSlots {
  line?(scope: { line: J3TerminalLine; index: number }): unknown;
}

export const terminalDefaults = {
  lines: undefined,
  label: "Terminal",
  height: 240,
  cursor: false,
  running: undefined,
  selectable: undefined,
} as const satisfies Partial<J3TerminalProps>;

export const terminalMetadata = {
  props: {
    lines: { required: false, type: "readonly J3TerminalLine[]" },
    label: { required: false, type: "string", default: terminalDefaults.label },
    height: { required: false, type: "number", default: terminalDefaults.height },
    cursor: { required: false, type: "boolean", default: terminalDefaults.cursor },
    running: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    line: { props: ["scope: { line: J3TerminalLine; index: number }"] },
  },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3TerminalProps, J3TerminalSlots, Record<never, never>>;

const TERMINAL_TONES: ReadonlySet<string> = new Set([
  "user", "path", "branch", "dim", "skip", "sigil", "cmd", "hi",
  "add", "ok", "del", "fail", "err", "warn", "error",
  "key", "str", "num", "bool", "link",
  "bold", "italic", "underline", "inverse", "select", "strikethrough",
]);

const LEVEL_MODIFIERS: Record<string, string> = {
  ok: "ok",
  success: "ok",
  warn: "warning",
  warning: "warning",
  error: "error",
  danger: "error",
  info: "info",
  quiet: "muted",
  muted: "muted",
};

/** Resolves a finite positive pixel height for J3Terminal, defaulting to 240 px. */
export function resolveTerminalHeight(height: number | undefined): number {
  return typeof height === "number" && Number.isFinite(height) && height > 0 ? height : terminalDefaults.height;
}

/** Clamps a terminal inline progress value to [0, 100]. */
export function clampTerminalProgress(progress: number): number {
  if (!Number.isFinite(progress)) return 0;
  return Math.min(100, Math.max(0, progress));
}

/** Returns the CSS class for a known ANSI/session tone, or undefined if unrecognised. */
export function terminalToneClass(tone: string | undefined): string | undefined {
  return tone && TERMINAL_TONES.has(tone) ? `j3-terminal-t-${tone}` : undefined;
}

/** Returns the CSS modifier class for a terminal level tag. */
export function terminalLevelModifier(level: string | undefined): string | undefined {
  const key = level?.toLowerCase();
  const mod = key ? LEVEL_MODIFIERS[key] : undefined;
  return mod ? `j3-terminal-level--${mod}` : undefined;
}
