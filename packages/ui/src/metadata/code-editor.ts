import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3EditorSearchMode } from "./editor-search";

// J3CodeEditor: editable source view with gutter line numbers, markers, indent guides,
// lazy Shiki syntax colouring via code-registry, and inline J3EditorSearch (v1.38 data.js:235-262).

export interface J3CodeEditorToken {
  text: string;
  style?: string;
  italic?: boolean;
}

export type J3CodeEditorMarker = "error" | "warning" | "info";
export type J3CodeEditorMarkers = Readonly<Record<number, J3CodeEditorMarker>>;

const VALID_MARKERS: ReadonlySet<string> = new Set(["error", "warning", "info"]);
const MAX_MATCHES = 10_000;

export interface J3CodeEditorProps {
  /** Source text bound with v-model. */
  modelValue?: string;
  /** Syntax language loaded lazily through the registered @j3w1/ui/code highlighter. */
  language?: string;
  /** Visible toolbar label and accessible name for the editor region and textarea (falls back to "Source"). */
  label?: string;
  /** Shows the Read-only lock tag and prevents edits while keeping syntax colours and copy. */
  readonly?: boolean;
  /** Disables the native textarea and fades the editor frame to 38 %. */
  disabled?: boolean;
  /** Visible line count controlling the viewport height (rows * 20 + 8 px, default 8). */
  rows?: number;
  /** 1-based line map of gutter markers and underlines ("error", "warning" or "info"). */
  markers?: J3CodeEditorMarkers;
  /** 1-based line highlighted at rest until the user moves the caret. */
  activeLine?: number;
  /** Soft-wraps long lines instead of scrolling horizontally. */
  wrap?: boolean;
  /** Controls text selection (defaults to content selectable; toolbar chrome stays non-selectable). */
  selectable?: J3Selectable;
}

export interface J3CodeEditorEvents {
  "update:modelValue": [value: string];
  save: [value: string];
}

export interface J3CodeEditorSlots {
  toolbar?(): unknown;
}

export interface J3CodeEditorMethods {
  focus(): void;
}

export const codeEditorDefaults = {
  modelValue: undefined,
  language: undefined,
  label: undefined,
  readonly: false,
  disabled: false,
  rows: 8,
  markers: undefined,
  activeLine: undefined,
  wrap: false,
  selectable: undefined,
} as const satisfies Partial<J3CodeEditorProps>;

export const codeEditorMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    language: { required: false, type: "string" },
    label: { required: false, type: "string" },
    readonly: { required: false, type: "boolean", default: codeEditorDefaults.readonly },
    disabled: { required: false, type: "boolean", default: codeEditorDefaults.disabled },
    rows: { required: false, type: "number", default: codeEditorDefaults.rows },
    markers: { required: false, type: "J3CodeEditorMarkers" },
    activeLine: { required: false, type: "number" },
    wrap: { required: false, type: "boolean", default: codeEditorDefaults.wrap },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    toolbar: { props: [] },
  },
  events: {
    "update:modelValue": { payload: ["value: string"] },
    save: { payload: ["value: string"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3CodeEditorProps, J3CodeEditorSlots, J3CodeEditorEvents, J3CodeEditorMethods>;

/** Resolves a finite positive row count to the v1.38 editor viewport height in pixels (rows * 20 + 8). */
export function resolveEditorHeight(rows: number | undefined): number {
  const count = typeof rows === "number" && Number.isFinite(rows) && rows >= 1
    ? Math.floor(rows)
    : codeEditorDefaults.rows;
  return Math.max(1, count) * 20 + 8;
}

/** Validates a gutter marker value against the closed set of editor severities. */
export function resolveEditorMarker(value: string | undefined): J3CodeEditorMarker | undefined {
  return value && VALID_MARKERS.has(value) ? (value as J3CodeEditorMarker) : undefined;
}

/** Returns the gutter glyph for a line: marker symbol (×, !, i) or block-open fold mark (▾). */
export function editorGutterMark(line: string, marker: J3CodeEditorMarker | undefined): string {
  if (marker === "error") return "×";
  if (marker === "warning") return "!";
  if (marker === "info") return "i";
  return /[{[(]\s*$/.test(line) ? "▾" : "";
}

/** Counts leading ASCII space characters used for indent guides. */
export function countLeadingSpaces(line: string): number {
  let count = 0;
  while (count < line.length && line.charCodeAt(count) === 32) count += 1;
  return count;
}

/** Strips `lead` leading characters across token runs so indent guides align 1:1 with the textarea. */
export function sliceLeadingTokens(
  tokens: readonly J3CodeEditorToken[] | null | undefined,
  line: string,
  lead: number,
): J3CodeEditorToken[] {
  if (!line) return [];
  const source: readonly J3CodeEditorToken[] = tokens && tokens.length ? tokens : [{ text: line }];
  if (lead <= 0) return [...source];
  let remaining = lead;
  const out: J3CodeEditorToken[] = [];
  for (const token of source) {
    if (remaining <= 0) {
      out.push(token);
      continue;
    }
    if (token.text.length <= remaining) {
      remaining -= token.text.length;
      continue;
    }
    const text = token.text.slice(remaining);
    remaining = 0;
    if (text) {
      const next: J3CodeEditorToken = { text };
      if (token.style) next.style = token.style;
      if (token.italic) next.italic = true;
      out.push(next);
    }
  }
  return out;
}

/** Finds non-empty match ranges [start, length] in `source`, catching invalid regular expressions safely. */
export function findEditorMatches(
  source: string,
  query: string,
  modes: readonly J3EditorSearchMode[],
): Array<[start: number, length: number]> {
  if (!query) return [];
  const useRegex = modes.includes(".*");
  const needle = useRegex ? query : query.replace(/[.*+?^{}()|[\]\\$]/g, (ch) => "\\" + ch);
  const pattern = modes.includes("ab") ? `\\b(?:${needle})\\b` : needle;
  const flags = modes.includes("Aa") ? "g" : "gi";
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags);
  } catch {
    return [];
  }
  const matches: Array<[number, number]> = [];
  for (const match of source.matchAll(regex)) {
    if (match[0].length === 0) continue;
    matches.push([match.index ?? 0, match[0].length]);
    if (matches.length >= MAX_MATCHES) break;
  }
  return matches;
}

/** Replaces one [start, length] range with a literal replacement string. */
export function replaceEditorRange(
  source: string,
  range: readonly [start: number, length: number],
  replacement: string,
): string {
  const [start, length] = range;
  return source.slice(0, start) + replacement + source.slice(start + length);
}

/** Replaces all non-overlapping sorted [start, length] ranges in one linear pass. */
export function replaceAllEditorRanges(
  source: string,
  ranges: readonly (readonly [start: number, length: number])[],
  replacement: string,
): string {
  if (!ranges.length) return source;
  let out = "";
  let cursor = 0;
  for (const [start, length] of ranges) {
    if (start < cursor) continue;
    out += source.slice(cursor, start) + replacement;
    cursor = start + length;
  }
  return out + source.slice(cursor);
}
