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
const MAX_REGEX_LENGTH = 512;
const MAX_QUANTIFIER_REPEAT = 200;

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

/** Normalises CRLF and CR line endings to LF to match native <textarea> selection offset space. */
export function normalizeEditorNewlines(source: string): string {
  return source.includes("\r") ? source.replace(/\r\n?/g, "\n") : source;
}

/** Maps sorted LF-normalised [start, length] ranges back into raw source offsets in one linear pass. */
export function mapNormalizedRangesToRaw(
  raw: string,
  ranges: readonly (readonly [start: number, length: number])[],
): Array<[start: number, length: number]> {
  if (!ranges.length) return [];
  if (!raw.includes("\r")) return ranges.map(([start, length]) => [start, length]);
  const out: Array<[number, number]> = [];
  let rawIdx = 0;
  let normIdx = 0;
  const advanceTo = (target: number): number => {
    while (normIdx < target && rawIdx < raw.length) {
      if (raw.charCodeAt(rawIdx) === 13 && raw.charCodeAt(rawIdx + 1) === 10) rawIdx += 2;
      else rawIdx += 1;
      normIdx += 1;
    }
    return rawIdx;
  };
  for (const [start, length] of ranges) {
    const rawStart = advanceTo(start);
    const rawEnd = advanceTo(start + length);
    out.push([rawStart, rawEnd - rawStart]);
  }
  return out;
}

interface QuantifierToken {
  end: number;
  repeating: boolean;
  tooLarge: boolean;
}

function readQuantifier(pattern: string, index: number): QuantifierToken | null {
  const ch = pattern[index];
  if (ch === "*" || ch === "+") {
    const end = pattern[index + 1] === "?" ? index + 2 : index + 1;
    return { end, repeating: true, tooLarge: false };
  }
  if (ch === "?") {
    const end = pattern[index + 1] === "?" ? index + 2 : index + 1;
    return { end, repeating: false, tooLarge: false };
  }
  if (ch === "{") {
    const match = /^\{(\d+)(?:,(\d*))?\}/.exec(pattern.slice(index));
    if (!match) return null;
    const min = Number(match[1]);
    const hasComma = match[0].includes(",");
    const max = match[2] ? Number(match[2]) : hasComma ? Infinity : min;
    let end = index + match[0].length;
    if (pattern[end] === "?") end += 1;
    const tooLarge = min > MAX_QUANTIFIER_REPEAT || (Number.isFinite(max) && max > MAX_QUANTIFIER_REPEAT);
    const repeating = hasComma ? max > 1 : min > 1;
    return { end, repeating, tooLarge };
  }
  return null;
}

/** Rejects regular-expression patterns prone to catastrophic backtracking (ReDoS) before execution. */
export function isSafeEditorRegex(pattern: string): boolean {
  if (pattern.length > MAX_REGEX_LENGTH) return false;
  interface GroupFrame {
    hasRepeating: boolean;
    hasAlternation: boolean;
    lastQuantifiedAtom: string | null;
  }
  const stack: GroupFrame[] = [{ hasRepeating: false, hasAlternation: false, lastQuantifiedAtom: null }];
  let i = 0;
  while (i < pattern.length) {
    const frame = stack[stack.length - 1];
    const ch = pattern[i];
    if (ch === "|") {
      frame.hasAlternation = true;
      frame.lastQuantifiedAtom = null;
      i += 1;
      continue;
    }
    if (ch === "(") {
      if (pattern[i + 1] === "?") {
        const next = pattern[i + 2];
        // Reject lookahead/lookbehind assertions; allow non-capturing (?:...) and named groups (?<name>...).
        if (next === "=" || next === "!") return false;
        if (next === "<") {
          const after = pattern[i + 3];
          if (after === "=" || after === "!") return false;
          const closeAngle = pattern.indexOf(">", i + 3);
          if (closeAngle === -1) return false;
          i = closeAngle + 1;
        } else if (next === ":") {
          i += 3;
        } else {
          return false;
        }
      } else {
        i += 1;
      }
      stack.push({ hasRepeating: false, hasAlternation: false, lastQuantifiedAtom: null });
      continue;
    }
    if (ch === ")") {
      if (stack.length <= 1) return false;
      const closed = stack.pop()!;
      const parent = stack[stack.length - 1];
      i += 1;
      const quant = readQuantifier(pattern, i);
      if (quant) {
        if (quant.tooLarge) return false;
        if (quant.repeating) {
          // Reject nested quantifiers such as (a+)+ and quantified alternations such as (a|aa)+.
          if (closed.hasRepeating || closed.hasAlternation) return false;
          parent.hasRepeating = true;
          parent.lastQuantifiedAtom = "()";
        } else {
          parent.lastQuantifiedAtom = null;
        }
        i = quant.end;
      } else {
        if (closed.hasRepeating) parent.hasRepeating = true;
        parent.lastQuantifiedAtom = null;
      }
      continue;
    }
    let atomTag = ch;
    if (ch === "\\") {
      const escaped = pattern[i + 1];
      if (!escaped) return false;
      // Reject backreferences (\1..\9 and \k<name>).
      if ((escaped >= "1" && escaped <= "9") || escaped === "k") return false;
      atomTag = `\\${escaped}`;
      i += 2;
    } else if (ch === "[") {
      const start = i;
      i += 1;
      if (pattern[i] === "^") i += 1;
      if (pattern[i] === "]") i += 1;
      while (i < pattern.length && pattern[i] !== "]") {
        if (pattern[i] === "\\") i += 2;
        else i += 1;
      }
      if (i >= pattern.length) return false;
      i += 1;
      atomTag = pattern.slice(start, i);
    } else {
      i += 1;
    }
    const quant = readQuantifier(pattern, i);
    if (quant) {
      if (quant.tooLarge) return false;
      if (quant.repeating) {
        // Reject chained overlapping quantifiers such as .*.* or a+a+ or \w+\w+.
        if (
          frame.lastQuantifiedAtom !== null &&
          (atomTag === "." || frame.lastQuantifiedAtom === "." || atomTag === frame.lastQuantifiedAtom)
        ) {
          return false;
        }
        frame.hasRepeating = true;
        frame.lastQuantifiedAtom = atomTag;
      } else {
        frame.lastQuantifiedAtom = null;
      }
      i = quant.end;
    } else {
      frame.lastQuantifiedAtom = null;
    }
  }
  return stack.length === 1;
}

/** Finds all non-empty match ranges [start, length] in `source`, rejecting invalid or unsafe regular expressions. */
export function findEditorMatches(
  source: string,
  query: string,
  modes: readonly J3EditorSearchMode[],
): Array<[start: number, length: number]> {
  if (!query) return [];
  const useRegex = modes.includes(".*");
  const wholeWord = modes.includes("ab");
  const matchCase = modes.includes("Aa");

  // Fast linear-time path for plain literal search (no regex overhead, exact match count with no truncation).
  if (!useRegex && !wholeWord) {
    const haystack = matchCase ? source : source.toLowerCase();
    const needle = matchCase ? query : query.toLowerCase();
    if (!needle) return [];
    const matches: Array<[number, number]> = [];
    let pos = 0;
    while (pos <= haystack.length - needle.length) {
      const found = haystack.indexOf(needle, pos);
      if (found === -1) break;
      matches.push([found, needle.length]);
      pos = found + needle.length;
    }
    return matches;
  }

  if (useRegex && !isSafeEditorRegex(query)) return [];
  const needle = useRegex ? query : query.replace(/[.*+?^{}()|[\]\\$]/g, (ch) => "\\" + ch);
  const pattern = wholeWord ? `\\b(?:${needle})\\b` : needle;
  const flags = matchCase ? "g" : "gi";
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
