import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { matches } from "./display.ts";
import { numberText } from "./number-field.ts";

// J3LogViewer (C6 row 16, Developer tools > Runtime): virtualized streaming log viewer
// from the frozen v1.38 kit (data.js:166-181).

export type J3LogLevel =
  | "ok"
  | "success"
  | "warning"
  | "warn"
  | "error"
  | "danger"
  | "info"
  | "quiet"
  | "muted"
  | (string & {});

export interface J3LogViewerItemObject {
  /** Optional stable row key for virtualized rendering. */
  id?: string | number;
  /** Severity level displayed in the 5 ch badge column. */
  level?: J3LogLevel;
  /** Primary log line text; falls back to label when omitted. */
  text?: string;
  /** Fallback text when text is omitted. */
  label?: string;
}

export type J3LogViewerItem = string | J3LogViewerItemObject;

export interface J3LogViewerProps {
  /** Log entries to filter and render in the virtualized window (defaults to []). */
  items?: readonly J3LogViewerItem[];
  /** Height of the virtualized log window in pixels (default 240). */
  height?: number;
  /** Keep the viewport scrolled to the latest matching entry (v-model:follow, default false). */
  follow?: boolean;
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3LogViewerEvents {
  "update:follow": [follow: boolean];
}

export interface J3LogViewerSlots {
  line?(scope: { item: J3LogViewerItem; index: number }): unknown;
}

export const logViewerDefaults = {
  items: undefined,
  height: 240,
  follow: false,
  selectable: undefined,
} as const satisfies Partial<J3LogViewerProps>;

export const logViewerMetadata = {
  props: {
    items: { required: false, type: "readonly J3LogViewerItem[]" },
    height: { required: false, type: "number", default: logViewerDefaults.height },
    follow: { required: false, type: "boolean", default: logViewerDefaults.follow },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    line: { props: ["scope: { item: J3LogViewerItem; index: number }"] },
  },
  events: {
    "update:follow": { payload: ["follow: boolean"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3LogViewerProps, J3LogViewerSlots, J3LogViewerEvents>;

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

/** Resolves a finite positive pixel height for J3LogViewer, defaulting to 240 px. */
export function resolveLogHeight(height: number | undefined): number {
  return typeof height === "number" && Number.isFinite(height) && height > 0 ? height : logViewerDefaults.height;
}

/** Extracts the raw level string from a log item, if any. */
export function logItemLevel(item: J3LogViewerItem): string {
  return typeof item === "string" ? "" : item.level ?? "";
}

/** Formats the uppercase badge text for a log item's level (v1.38 data.js:168). */
export function logLevelText(item: J3LogViewerItem): string {
  const level = logItemLevel(item);
  if (!level) return "";
  if (level === "warning") return "WARN";
  if (level === "error") return "ERR";
  return level.toUpperCase();
}

/** Returns the CSS modifier class for a log item's severity level. */
export function logLevelModifier(level: string | undefined): string | undefined {
  const key = level?.toLowerCase();
  const mod = key && Object.hasOwn(LEVEL_MODIFIERS, key) ? LEVEL_MODIFIERS[key] : undefined;
  return mod ? `j3-log-viewer-level--${mod}` : undefined;
}

/** Extracts display text for a log item (v1.38 data.js:180). */
export function logItemText(item: J3LogViewerItem): string {
  if (typeof item === "string") return item;
  return item.text ?? item.label ?? "";
}

/** Filters log entries with v1.38's two-pass direct-then-fuzzy query matching per visible field. */
export function filterLogItems(items: readonly J3LogViewerItem[], query: string): readonly J3LogViewerItem[] {
  const trimmed = query.trim();
  if (!trimmed) return items;
  const queryWords = trimmed.split(/\s+/).filter(Boolean);
  const direct = items.filter((item) => {
    const raw = logItemLevel(item);
    const badge = logLevelText(item);
    const text = logItemText(item);
    return queryWords.every(
      (word) => matches(text, word, false) || matches(badge, word, false) || (raw.length > 0 && matches(raw, word, false)),
    );
  });
  if (direct.length) return direct;
  return items.filter((item) => {
    const raw = logItemLevel(item);
    const badge = logLevelText(item);
    const text = logItemText(item);
    return queryWords.every(
      (word) => matches(text, word, true) || matches(badge, word, true) || (raw.length > 0 && matches(raw, word, false)),
    );
  });
}

/** Maps query words matching a raw level name (such as "warning") onto its short badge ("WARN") for J3Match highlighting. */
export function logLevelQuery(item: J3LogViewerItem, query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return "";
  const rawLevel = logItemLevel(item);
  const badge = logLevelText(item);
  if (!badge) return "";
  return trimmed
    .split(/\s+/)
    .map((word) => (rawLevel && matches(rawLevel, word, false) && !matches(badge, word, false) ? badge : word))
    .join(" ");
}

/** Formats a 1-based log line number using v1.38's tabular US number formatting. */
export function logLineNumber(index: number): string {
  return numberText(index + 1);
}
