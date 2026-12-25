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
  return value === "error" || value === "warning" || value === "info" ? value : undefined;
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

// Bounded Pike VM (ordered Thompson NFA) regular-expression engine for J3CodeEditor search.
// Guarantees linear O(n * states) matching per start position (no exponential backtracking),
// preserves lazy quantifier and left-to-right alternation priority, uses O(1) character-class
// checks, skips directly to literal prefixes when present, and enforces a hard work-step budget
// returning `{ matches, incomplete }` so budget exhaustion never masquerades as "No results".

const MAX_PATTERN_LENGTH = 512;
const MAX_NFA_STATES = 512;
const MAX_CLASS_ITEMS = 64;
const MAX_QUANTIFIER_REPEAT = 100;
const DEFAULT_MAX_STEPS = 500_000;
const MAX_NATIVE_MATCHES = 100_000;
const MAX_NATIVE_MS = 25;
const DEFAULT_WORKER_DEADLINE_MS = 50;
// A worker that has not started by then counts as one that cannot start.
const WORKER_START_MS = 5000;

type AnchorKind = "^" | "$" | "b" | "B";

type AstNode =
  | { kind: "empty" }
  | { kind: "char"; test: (code: number) => boolean; literal?: string }
  | { kind: "anchor"; anchor: AnchorKind }
  | { kind: "concat"; items: AstNode[] }
  | { kind: "alt"; branches: AstNode[] }
  | { kind: "repeat"; node: AstNode; min: number; max: number; lazy: boolean };

type NfaState =
  | { kind: "match" }
  | { kind: "char"; test: (code: number) => boolean; out: number }
  | { kind: "anchor"; anchor: AnchorKind; out: number }
  | { kind: "split"; out1: number; out2: number };

export interface CompiledEditorRegex {
  readonly states: readonly NfaState[];
  readonly start: number;
  readonly match: number;
  readonly anchoredStart: boolean;
  readonly literalPrefix: string;
  readonly ignoreCase: boolean;
}

export interface EditorSearchResult {
  readonly matches: Array<[start: number, length: number]>;
  readonly incomplete: boolean;
}

const UNICODE_SPACE_RE = /^\s$/u;

function isWordCode(code: number): boolean {
  return (
    (code >= 48 && code <= 57) ||
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122) ||
    code === 95
  );
}

function isDigitCode(code: number): boolean {
  return code >= 48 && code <= 57;
}

function isSpaceCode(code: number): boolean {
  if (code < 128) {
    return code === 32 || code === 9 || code === 10 || code === 13 || code === 11 || code === 12;
  }
  return UNICODE_SPACE_RE.test(String.fromCharCode(code));
}

function isLineTerminatorCode(code: number): boolean {
  return code === 10 || code === 13 || code === 0x2028 || code === 0x2029;
}

function isAsciiOnly(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) >= 128) return false;
  }
  return true;
}

function literalTest(ch: string, ignoreCase: boolean): (code: number) => boolean {
  const raw = ch.charCodeAt(0);
  if (!ignoreCase) return (code) => code === raw;
  // Strict non-Unicode ECMAScript Canonicalize for ASCII: only ASCII letters fold to each other
  // (non-ASCII characters such as K U+212A and ſ U+017F never fold to ASCII without the `u` flag).
  if ((raw >= 65 && raw <= 90) || (raw >= 97 && raw <= 122)) {
    const alt = raw ^ 32;
    return (code) => code === raw || code === alt;
  }
  return (code) => code === raw;
}

function shorthandTest(esc: string): ((code: number) => boolean) | null {
  switch (esc) {
    case "d": return isDigitCode;
    case "D": return (c) => !isDigitCode(c);
    case "w": return isWordCode;
    case "W": return (c) => !isWordCode(c);
    case "s": return isSpaceCode;
    case "S": return (c) => !isSpaceCode(c);
    default: return null;
  }
}

function isHexDigit(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 70) || (code >= 97 && code <= 102);
}

function isAsciiLetter(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

type DecodedEscape =
  | { kind: "shorthand"; test: (code: number) => boolean }
  | { kind: "anchor"; anchor: AnchorKind }
  | { kind: "literal"; text: string };

function readEscape(pattern: string, startPos: number, inCharClass: boolean): { value: DecodedEscape; nextPos: number } | null {
  if (startPos >= pattern.length) return null;
  const esc = pattern[startPos];
  const after = startPos + 1;

  if (!inCharClass && (esc === "b" || esc === "B")) {
    return { value: { kind: "anchor", anchor: esc }, nextPos: after };
  }
  if (inCharClass && esc === "b") {
    return { value: { kind: "literal", text: "\b" }, nextPos: after };
  }
  const short = shorthandTest(esc);
  if (short) {
    return { value: { kind: "shorthand", test: short }, nextPos: after };
  }
  switch (esc) {
    case "n": return { value: { kind: "literal", text: "\n" }, nextPos: after };
    case "r": return { value: { kind: "literal", text: "\r" }, nextPos: after };
    case "t": return { value: { kind: "literal", text: "\t" }, nextPos: after };
    case "f": return { value: { kind: "literal", text: "\f" }, nextPos: after };
    case "v": return { value: { kind: "literal", text: "\v" }, nextPos: after };
    case "0": {
      const next = pattern[after];
      if (next && next >= "0" && next <= "9") return null;
      return { value: { kind: "literal", text: "\0" }, nextPos: after };
    }
    case "x": {
      const hex = pattern.slice(after, after + 2);
      if (hex.length !== 2 || !isHexDigit(hex[0]) || !isHexDigit(hex[1])) return null;
      const code = parseInt(hex, 16);
      if (code >= 128) return null;
      return { value: { kind: "literal", text: String.fromCharCode(code) }, nextPos: after + 2 };
    }
    case "u": {
      const hex = pattern.slice(after, after + 4);
      if (hex.length !== 4) return null;
      for (let i = 0; i < 4; i += 1) {
        if (!isHexDigit(hex[i])) return null;
      }
      const code = parseInt(hex, 16);
      if (code >= 128) return null;
      return { value: { kind: "literal", text: String.fromCharCode(code) }, nextPos: after + 4 };
    }
    case "c": {
      const ctrl = pattern[after];
      if (!ctrl || !isAsciiLetter(ctrl)) return null;
      return { value: { kind: "literal", text: String.fromCharCode(ctrl.charCodeAt(0) & 31) }, nextPos: after + 1 };
    }
    default: {
      // Reject backreferences (\1-\9, \k), Unicode property escapes (\p/\P), and unknown letter escapes.
      if ((esc >= "1" && esc <= "9") || isAsciiLetter(esc)) return null;
      return { value: { kind: "literal", text: esc }, nextPos: after };
    }
  }
}

function escapeLiteralForRegex(text: string): string {
  return text.replace(/[.*+?^{}()|[\]\\$]/g, (ch) => "\\" + ch);
}

function literalStringToAst(text: string, ignoreCase: boolean): AstNode {
  if (text.length === 1) {
    return { kind: "char", test: literalTest(text, ignoreCase), literal: text };
  }
  const items: AstNode[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    items.push({ kind: "char", test: literalTest(ch, ignoreCase), literal: ch });
  }
  return { kind: "concat", items };
}

function parsePatternAst(pattern: string, ignoreCase: boolean): AstNode | null {
  let pos = 0;

  function parseAlt(): AstNode | null {
    const branches: AstNode[] = [];
    const first = parseConcat();
    if (!first) return null;
    branches.push(first);
    while (pos < pattern.length && pattern[pos] === "|") {
      pos += 1;
      const next = parseConcat();
      if (!next) return null;
      branches.push(next);
    }
    return branches.length === 1 ? branches[0] : { kind: "alt", branches };
  }

  function parseConcat(): AstNode | null {
    const items: AstNode[] = [];
    while (pos < pattern.length && pattern[pos] !== "|" && pattern[pos] !== ")") {
      const piece = parseQuantified();
      if (!piece) return null;
      if (piece.kind !== "empty") items.push(piece);
    }
    if (!items.length) return { kind: "empty" };
    return items.length === 1 ? items[0] : { kind: "concat", items };
  }

  function encodeClassUnit(ch: string): string {
    return `\\u${ch.charCodeAt(0).toString(16).padStart(4, "0")}`;
  }

  function parseCharClass(): AstNode | null {
    pos += 1; // skip '['
    const negated = pattern[pos] === "^";
    if (negated) {
      pos += 1;
    }
    // Valid JS empty classes: [] matches nothing, [^] matches any code unit including line terminators.
    if (pattern[pos] === "]") {
      pos += 1;
      return { kind: "char", test: () => negated };
    }
    const reParts: string[] = [];
    let itemCount = 0;

    function readClassAtom(): { kind: "shorthand"; esc: string } | { kind: "char"; ch: string } | null {
      if (pattern[pos] === "\\") {
        const escChar = pattern[pos + 1];
        const decoded = readEscape(pattern, pos + 1, true);
        if (!decoded) return null;
        pos = decoded.nextPos;
        if (decoded.value.kind === "shorthand") {
          return { kind: "shorthand", esc: escChar };
        }
        if (decoded.value.kind !== "literal" || decoded.value.text.length !== 1) return null;
        return { kind: "char", ch: decoded.value.text };
      }
      return { kind: "char", ch: pattern[pos++] };
    }

    while (pos < pattern.length && pattern[pos] !== "]") {
      itemCount += 1;
      if (itemCount > MAX_CLASS_ITEMS) return null;

      const first = readClassAtom();
      if (!first) return null;
      if (pattern[pos] === "-" && pos + 1 < pattern.length && pattern[pos + 1] !== "]") {
        pos += 1; // skip '-'
        const second = readClassAtom();
        if (!second) return null;
        // Reject Annex B shorthand-adjacent hyphen ranges (e.g. [\d--/], [a-\d]); they fail closed as incomplete.
        if (first.kind !== "char" || second.kind !== "char") return null;
        if (first.ch.charCodeAt(0) > second.ch.charCodeAt(0)) return null;
        reParts.push(`${encodeClassUnit(first.ch)}-${encodeClassUnit(second.ch)}`);
      } else {
        reParts.push(first.kind === "shorthand" ? `\\${first.esc}` : encodeClassUnit(first.ch));
      }
    }
    if (pos >= pattern.length || pattern[pos] !== "]") return null;
    pos += 1; // skip ']'
    let classRe: RegExp;
    try {
      classRe = new RegExp(`^[${negated ? "^" : ""}${reParts.join("")}]$`, ignoreCase ? "i" : "");
    } catch {
      return null;
    }
    // Single-code-unit compiled character-class matcher rebuilt from decoded units so escapes
    // such as [\u{61}] keep identical semantics through execution with O(1) work per visit.
    return { kind: "char", test: (code) => classRe.test(String.fromCharCode(code)) };
  }

  function parseAtom(): AstNode | null {
    const ch = pattern[pos];
    if (ch === "*" || ch === "+" || ch === "?" || ch === ")") return null;
    if (ch === "(") {
      pos += 1;
      if (pattern[pos] === "?") {
        const next = pattern[pos + 1];
        if (next === ":") {
          pos += 2;
        } else {
          // Reject lookarounds and unsupported group extensions cleanly.
          return null;
        }
      }
      const inner = parseAlt();
      if (!inner || pattern[pos] !== ")") return null;
      pos += 1;
      return inner;
    }
    if (ch === "[") return parseCharClass();
    if (ch === ".") {
      pos += 1;
      return { kind: "char", test: (c) => !isLineTerminatorCode(c) };
    }
    if (ch === "^") {
      pos += 1;
      return { kind: "anchor", anchor: "^" };
    }
    if (ch === "$") {
      pos += 1;
      return { kind: "anchor", anchor: "$" };
    }
    if (ch === "\\") {
      const decoded = readEscape(pattern, pos + 1, false);
      if (!decoded) return null;
      pos = decoded.nextPos;
      if (decoded.value.kind === "anchor") return { kind: "anchor", anchor: decoded.value.anchor };
      if (decoded.value.kind === "shorthand") return { kind: "char", test: decoded.value.test };
      return literalStringToAst(decoded.value.text, ignoreCase);
    }
    pos += 1;
    return { kind: "char", test: literalTest(ch, ignoreCase), literal: ch };
  }

  function parseQuantified(): AstNode | null {
    const atom = parseAtom();
    if (!atom) return null;
    const ch = pattern[pos];
    let min = 1;
    let max = 1;
    if (ch === "*") {
      pos += 1;
      min = 0;
      max = Infinity;
    } else if (ch === "+") {
      pos += 1;
      min = 1;
      max = Infinity;
    } else if (ch === "?") {
      pos += 1;
      min = 0;
      max = 1;
    } else if (ch === "{") {
      const m = /^\{(\d+)(?:,(\d*))?\}/.exec(pattern.slice(pos));
      if (!m) {
        return atom;
      }
      min = Number(m[1]);
      const hasComma = m[0].includes(",");
      max = m[2] ? Number(m[2]) : hasComma ? Infinity : min;
      if (min > MAX_QUANTIFIER_REPEAT || (Number.isFinite(max) && max > MAX_QUANTIFIER_REPEAT) || max < min) {
        return null;
      }
      pos += m[0].length;
    } else {
      return atom;
    }
    if (atom.kind === "anchor") return null;
    const lazy = pattern[pos] === "?";
    if (lazy) pos += 1;
    // Reject chained quantifiers such as a++, a*?+, or a{1}{2}.
    if (
      pattern[pos] === "*" ||
      pattern[pos] === "+" ||
      pattern[pos] === "?" ||
      (pattern[pos] === "{" && /^\{(\d+)(?:,(\d*))?\}/.test(pattern.slice(pos)))
    ) {
      return null;
    }
    return { kind: "repeat", node: atom, min, max, lazy };
  }

  const ast = parseAlt();
  if (!ast || pos !== pattern.length) return null;
  return ast;
}

function extractLiteralPrefix(node: AstNode): { text: string; complete: boolean } {
  if (node.kind === "char") {
    return node.literal ? { text: node.literal, complete: true } : { text: "", complete: false };
  }
  if (node.kind === "empty") return { text: "", complete: true };
  if (node.kind === "concat") {
    let text = "";
    let complete = true;
    for (const item of node.items) {
      if (item.kind === "anchor") {
        complete = false;
        if (text.length > 0) break;
        continue;
      }
      const part = extractLiteralPrefix(item);
      text += part.text;
      if (!part.complete) {
        complete = false;
        break;
      }
    }
    return { text, complete };
  }
  return { text: "", complete: false };
}

function canMatchEmpty(node: AstNode): boolean {
  switch (node.kind) {
    case "empty":
    case "anchor":
      return true;
    case "char":
      return false;
    case "concat":
      return node.items.every(canMatchEmpty);
    case "alt":
      return node.branches.some(canMatchEmpty);
    case "repeat":
      return node.min === 0 || canMatchEmpty(node.node);
  }
}

interface Frag {
  start: number;
  outs: Array<(target: number) => void>;
}

/** Compiles a strict ASCII non-Unicode editor search regular expression into a bounded Pike VM NFA, returning null if invalid or outside engine scope. */
export function compileEditorRegex(pattern: string, ignoreCase: boolean, wholeWord: boolean): CompiledEditorRegex | null {
  if (!pattern || pattern.length > MAX_PATTERN_LENGTH || !isAsciiOnly(pattern)) return null;
  // Validate strictly against non-Unicode JS RegExp syntax; Unicode-only or Annex B forms fail closed as incomplete.
  try {
    new RegExp(pattern, ignoreCase ? "i" : "");
  } catch {
    return null;
  }
  const inner = parsePatternAst(pattern, ignoreCase);
  if (!inner) return null;
  const root: AstNode = wholeWord
    ? { kind: "concat", items: [{ kind: "anchor", anchor: "b" }, inner, { kind: "anchor", anchor: "b" }] }
    : inner;

  const states: NfaState[] = [];
  let overflow = false;

  const addState = (state: NfaState): number => {
    if (states.length >= MAX_NFA_STATES) {
      overflow = true;
      return 0;
    }
    states.push(state);
    return states.length - 1;
  };

  const patch = (outs: Array<(target: number) => void>, target: number): void => {
    for (const fn of outs) fn(target);
  };

  /**
   * Emits a 2-layer NFA fragment (Layer 0 = 0 chars consumed, Layer 1 = >=1 char consumed) for an
   * optional repeat iteration. Preserves exact assertions, lazy/greedy branch order, and nested
   * repeats while rejecting empty completion of the iteration per ECMAScript RepeatMatcher.
   */
  function emitNonEmpty(node: AstNode): Frag {
    const startIdx = states.length;
    const inner = emit(node);
    if (overflow) return { start: 0, outs: [] };
    const endIdx = states.length;
    const count = endIdx - startIdx;
    const l0Base = states.length;
    const remap0 = (id: number): number => (id >= startIdx && id < endIdx ? l0Base + (id - startIdx) : id);
    const outs: Array<(target: number) => void> = [...inner.outs];
    for (let i = 0; i < count; i += 1) {
      const src = states[startIdx + i];
      if (src.kind === "char") {
        // Consuming a char transitions from Layer 0 into Layer 1 (or directly to fragment exit if src.out === -1).
        const copy: NfaState = { kind: "char", test: src.test, out: src.out };
        addState(copy);
        if (src.out === -1) {
          outs.push((t) => { copy.out = t; });
        }
      } else if (src.kind === "split") {
        addState({ kind: "split", out1: remap0(src.out1), out2: remap0(src.out2) });
      } else if (src.kind === "anchor") {
        addState({ kind: "anchor", anchor: src.anchor, out: remap0(src.out) });
      } else {
        addState({ kind: "match" });
      }
      if (overflow) return { start: 0, outs: [] };
    }
    return { start: l0Base + (inner.start - startIdx), outs };
  }

  function emit(node: AstNode): Frag {
    if (overflow) return { start: 0, outs: [] };
    switch (node.kind) {
      case "empty": {
        const s: NfaState = { kind: "split", out1: -1, out2: -1 };
        const id = addState(s);
        return { start: id, outs: [(t) => { s.out1 = t; s.out2 = t; }] };
      }
      case "char": {
        const s: NfaState = { kind: "char", test: node.test, out: -1 };
        const id = addState(s);
        return { start: id, outs: [(t) => { s.out = t; }] };
      }
      case "anchor": {
        const s: NfaState = { kind: "anchor", anchor: node.anchor, out: -1 };
        const id = addState(s);
        return { start: id, outs: [(t) => { s.out = t; }] };
      }
      case "concat": {
        if (!node.items.length) return emit({ kind: "empty" });
        let acc = emit(node.items[0]);
        for (let i = 1; i < node.items.length; i += 1) {
          const next = emit(node.items[i]);
          patch(acc.outs, next.start);
          acc = { start: acc.start, outs: next.outs };
        }
        return acc;
      }
      case "alt": {
        // Left-to-right alternation priority: out1 is earlier branch, out2 is later branch.
        let acc = emit(node.branches[node.branches.length - 1]);
        for (let i = node.branches.length - 2; i >= 0; i -= 1) {
          const lhs = emit(node.branches[i]);
          const split: NfaState = { kind: "split", out1: lhs.start, out2: acc.start };
          const id = addState(split);
          acc = { start: id, outs: [...lhs.outs, ...acc.outs] };
        }
        return acc;
      }
      case "repeat": {
        const parts: Frag[] = [];
        for (let i = 0; i < node.min; i += 1) {
          parts.push(emit(node.node));
          if (overflow) return { start: 0, outs: [] };
        }
        if (node.max === Infinity) {
          const body = canMatchEmpty(node.node) ? emitNonEmpty(node.node) : emit(node.node);
          const split: NfaState = node.lazy
            ? { kind: "split", out1: -1, out2: body.start }
            : { kind: "split", out1: body.start, out2: -1 };
          const splitId = addState(split);
          patch(body.outs, splitId);
          parts.push({
            start: splitId,
            outs: [node.lazy ? (t) => { split.out1 = t; } : (t) => { split.out2 = t; }],
          });
        } else {
          let tail: Frag | null = null;
          for (let i = node.max - 1; i >= node.min; i -= 1) {
            const body = canMatchEmpty(node.node) ? emitNonEmpty(node.node) : emit(node.node);
            if (tail) patch(body.outs, tail.start);
            const split: NfaState = node.lazy
              ? { kind: "split", out1: -1, out2: body.start }
              : { kind: "split", out1: body.start, out2: -1 };
            const splitId = addState(split);
            const exitOut = node.lazy ? (t: number) => { split.out1 = t; } : (t: number) => { split.out2 = t; };
            tail = {
              start: splitId,
              outs: tail ? [...tail.outs, exitOut] : [...body.outs, exitOut],
            };
            if (overflow) return { start: 0, outs: [] };
          }
          if (tail) parts.push(tail);
        }
        if (!parts.length) return emit({ kind: "empty" });
        let acc = parts[0];
        for (let i = 1; i < parts.length; i += 1) {
          patch(acc.outs, parts[i].start);
          acc = { start: acc.start, outs: parts[i].outs };
        }
        return acc;
      }
    }
  }

  const frag = emit(root);
  const matchId = addState({ kind: "match" });
  if (overflow) return null;
  patch(frag.outs, matchId);

  const anchoredStart = root.kind === "anchor"
    ? root.anchor === "^"
    : root.kind === "concat" && root.items[0]?.kind === "anchor" && root.items[0].anchor === "^";
  const literalPrefix = extractLiteralPrefix(root).text;

  return { states, start: frag.start, match: matchId, anchoredStart, literalPrefix, ignoreCase };
}

function anchorMatches(anchor: AnchorKind, source: string, pos: number): boolean {
  if (anchor === "^") return pos === 0;
  if (anchor === "$") return pos === source.length;
  const before = pos > 0 && isWordCode(source.charCodeAt(pos - 1));
  const after = pos < source.length && isWordCode(source.charCodeAt(pos));
  return anchor === "b" ? before !== after : before === after;
}

/** Runs a compiled Pike VM NFA against `source` with a strict step and wall-clock budget, preserving matches and flagging incomplete runs. */
export function executeEditorRegexWithStatus(
  source: string,
  program: CompiledEditorRegex,
  maxSteps = DEFAULT_MAX_STEPS,
  maxMs = MAX_NATIVE_MS,
  maxMatches = Math.min(MAX_NATIVE_MATCHES, maxSteps),
): EditorSearchResult {
  const { states, start, literalPrefix, ignoreCase } = program;
  const visited = new Uint32Array(states.length);
  const startMs = typeof performance !== "undefined" ? performance.now() : Date.now();
  let epoch = 0;
  let steps = 0;
  let budgetExceeded = false;

  const stack: number[] = [];
  let current: number[] = [];
  let next: number[] = [];

  function addClosure(out: number[], stateId: number, pos: number): void {
    stack.length = 0;
    stack.push(stateId);
    while (stack.length > 0) {
      const id = stack.pop()!;
      if (visited[id] === epoch) continue;
      visited[id] = epoch;
      steps += 1;
      if (steps > maxSteps || ((steps & 4095) === 0 && (typeof performance !== "undefined" ? performance.now() : Date.now()) - startMs > maxMs)) {
        budgetExceeded = true;
        return;
      }
      const st = states[id];
      if (st.kind === "split") {
        // Push out2 first so out1 (higher priority) is popped and explored first.
        if (st.out2 >= 0) stack.push(st.out2);
        if (st.out1 >= 0) stack.push(st.out1);
      } else if (st.kind === "anchor") {
        if (anchorMatches(st.anchor, source, pos) && st.out >= 0) {
          stack.push(st.out);
        }
      } else {
        out.push(id);
      }
    }
  }

  // Strict non-Unicode ASCII case-insensitive prefix scan without invoking RegExp.prototype.exec.
  let prefixLowerCodes: Uint8Array | null = null;
  if (literalPrefix && ignoreCase) {
    prefixLowerCodes = new Uint8Array(literalPrefix.length);
    for (let i = 0; i < literalPrefix.length; i += 1) {
      const c = literalPrefix.charCodeAt(i);
      prefixLowerCodes[i] = c >= 65 && c <= 90 ? c | 32 : c;
    }
  }

  function nextCandidateStart(from: number): number {
    if (program.anchoredStart) return from === 0 ? 0 : source.length + 1;
    if (!literalPrefix) return from;
    const len = literalPrefix.length;
    const maxStart = source.length - len;
    if (from > maxStart) return source.length + 1;
    if (!ignoreCase) {
      const first = literalPrefix.charCodeAt(0);
      outer: for (let i = from; i <= maxStart; i += 1) {
        steps += 1;
        if (steps > maxSteps || ((steps & 4095) === 0 && (typeof performance !== "undefined" ? performance.now() : Date.now()) - startMs > maxMs)) {
          budgetExceeded = true;
          return source.length + 1;
        }
        if (source.charCodeAt(i) !== first) continue;
        for (let j = 1; j < len; j += 1) {
          steps += 1;
          if (steps > maxSteps || ((steps & 4095) === 0 && (typeof performance !== "undefined" ? performance.now() : Date.now()) - startMs > maxMs)) {
            budgetExceeded = true;
            return source.length + 1;
          }
          if (source.charCodeAt(i + j) !== literalPrefix.charCodeAt(j)) continue outer;
        }
        return i;
      }
      return source.length + 1;
    }
    if (prefixLowerCodes) {
      const first = prefixLowerCodes[0];
      outer: for (let i = from; i <= maxStart; i += 1) {
        steps += 1;
        if (steps > maxSteps || ((steps & 4095) === 0 && (typeof performance !== "undefined" ? performance.now() : Date.now()) - startMs > maxMs)) {
          budgetExceeded = true;
          return source.length + 1;
        }
        const c0 = source.charCodeAt(i);
        if ((c0 >= 65 && c0 <= 90 ? c0 | 32 : c0) !== first) continue;
        for (let j = 1; j < len; j += 1) {
          steps += 1;
          if (steps > maxSteps || ((steps & 4095) === 0 && (typeof performance !== "undefined" ? performance.now() : Date.now()) - startMs > maxMs)) {
            budgetExceeded = true;
            return source.length + 1;
          }
          const cj = source.charCodeAt(i + j);
          if ((cj >= 65 && cj <= 90 ? cj | 32 : cj) !== prefixLowerCodes[j]) continue outer;
        }
        return i;
      }
      return source.length + 1;
    }
    return from;
  }

  const matches: Array<[number, number]> = [];
  const limitStart = program.anchoredStart ? 0 : source.length;
  let startPos = nextCandidateStart(0);

  while (startPos <= limitStart && !budgetExceeded) {
    epoch += 1;
    current.length = 0;
    addClosure(current, start, startPos);
    if (budgetExceeded) break;

    let bestEnd = -1;
    let pos = startPos;

    while (current.length > 0 && !budgetExceeded) {
      const hasChar = pos < source.length;
      const code = hasChar ? source.charCodeAt(pos) : -1;
      epoch += 1;
      next.length = 0;
      for (let i = 0; i < current.length; i += 1) {
        const st = states[current[i]];
        if (st.kind === "match") {
          bestEnd = pos;
          // Higher-priority threads are before `i`; lower-priority threads after `i` cannot beat this match
          // (including a winning empty match such as `a*?|b` on `"b"`).
          break;
        }
        if (hasChar && st.kind === "char") {
          steps += 1;
          if (steps > maxSteps) {
            budgetExceeded = true;
            break;
          }
          if (st.test(code)) {
            addClosure(next, st.out, pos + 1);
            if (budgetExceeded) break;
          }
        }
      }
      if (budgetExceeded || !hasChar) break;
      const tmp = current;
      current = next;
      next = tmp;
      pos += 1;
    }

    if (budgetExceeded) break;
    if (bestEnd > startPos) {
      if (matches.length >= maxMatches) {
        budgetExceeded = true;
        break;
      }
      matches.push([startPos, bestEnd - startPos]);
      startPos = nextCandidateStart(bestEnd);
    } else {
      startPos = nextCandidateStart(startPos + 1);
    }
  }

  const endMs = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (endMs - startMs > maxMs) budgetExceeded = true;
  return { matches, incomplete: budgetExceeded };
}

/** Runs a compiled Pike VM NFA against `source` with a strict step budget, returning non-empty [start, length] matches. */
export function executeEditorRegex(
  source: string,
  program: CompiledEditorRegex,
  maxSteps = DEFAULT_MAX_STEPS,
): Array<[start: number, length: number]> {
  return executeEditorRegexWithStatus(source, program, maxSteps).matches;
}

function readQuantifierBounds(pattern: string, pos: number): { max: number; nextPos: number } | null {
  const ch = pattern[pos];
  if (ch === "*") return { max: Infinity, nextPos: pos + 1 + (pattern[pos + 1] === "?" ? 1 : 0) };
  if (ch === "+") return { max: Infinity, nextPos: pos + 1 + (pattern[pos + 1] === "?" ? 1 : 0) };
  if (ch === "?") return { max: 1, nextPos: pos + 1 + (pattern[pos + 1] === "?" ? 1 : 0) };
  if (ch === "{") {
    const m = /^\{(\d+)(?:,(\d*))?\}\??/.exec(pattern.slice(pos));
    if (!m) return null;
    const min = Number(m[1]);
    const hasComma = m[0].includes(",");
    const max = m[2] ? Number(m[2]) : hasComma ? Infinity : min;
    return { max, nextPos: pos + m[0].length };
  }
  return null;
}

/**
 * Detects structural catastrophic-backtracking hazards (nested quantifiers, repeated alternations,
 * chained unbounded wildcards, or quantified backreferences) so safe patterns run directly on native
 * JS RegExp (Analyst A118) while hazardous patterns route to the linear-time Pike VM or fail closed safely.
 */
function hasCatastrophicBacktrackingRisk(pattern: string): boolean {
  interface Frame {
    hasQuantifier: boolean;
    hasUnboundedQuantifier: boolean;
    hasAlt: boolean;
    hasBackref: boolean;
    unboundedBroad: number;
  }
  const stack: Frame[] = [{ hasQuantifier: false, hasUnboundedQuantifier: false, hasAlt: false, hasBackref: false, unboundedBroad: 0 }];
  let inClass = false;
  let lastAtomBroad = false;
  let lastAtomBackref = false;

  for (let i = 0; i < pattern.length; ) {
    const ch = pattern[i];
    if (inClass) {
      if (ch === "\\") {
        i += 2;
      } else if (ch === "]") {
        inClass = false;
        i += 1;
      } else {
        i += 1;
      }
      continue;
    }
    if (ch === "\\") {
      const next = pattern[i + 1];
      lastAtomBroad = false;
      lastAtomBackref = Boolean(next && ((next >= "1" && next <= "9") || next === "k"));
      if (lastAtomBackref) stack[stack.length - 1].hasBackref = true;
      i += 2;
      continue;
    }
    if (ch === "[") {
      inClass = true;
      lastAtomBroad = pattern[i + 1] === "^";
      lastAtomBackref = false;
      i += 1;
      continue;
    }
    if (ch === "(") {
      stack.push({ hasQuantifier: false, hasUnboundedQuantifier: false, hasAlt: false, hasBackref: false, unboundedBroad: 0 });
      lastAtomBroad = false;
      lastAtomBackref = false;
      if (pattern[i + 1] === "?") {
        const after = pattern[i + 2];
        if (after === ":" || after === "=" || after === "!") {
          i += 3;
        } else if (after === "<") {
          if (pattern[i + 3] === "=" || pattern[i + 3] === "!") {
            i += 4;
          } else {
            const close = pattern.indexOf(">", i + 3);
            i = close === -1 ? i + 2 : close + 1;
          }
        } else {
          i += 1;
        }
      } else {
        i += 1;
      }
      continue;
    }
    if (ch === ")") {
      const frame = stack.length > 1 ? stack.pop()! : stack[0];
      const parent = stack[stack.length - 1];
      const q = readQuantifierBounds(pattern, i + 1);
      if (q) {
        if (frame.hasBackref && q.max > 1) return true;
        if (q.max === Infinity && (frame.hasQuantifier || frame.hasAlt)) return true;
        if (q.max > 1 && frame.hasUnboundedQuantifier) return true;
        if (q.max >= 8 && (frame.hasQuantifier || frame.hasAlt)) return true;
        parent.hasQuantifier = true;
        if (q.max === Infinity) parent.hasUnboundedQuantifier = true;
        i = q.nextPos;
      } else {
        if (frame.hasQuantifier) parent.hasQuantifier = true;
        if (frame.hasUnboundedQuantifier) parent.hasUnboundedQuantifier = true;
        if (frame.hasBackref) parent.hasBackref = true;
        parent.unboundedBroad += frame.unboundedBroad;
        if (parent.unboundedBroad >= 2) return true;
        i += 1;
      }
      lastAtomBroad = false;
      lastAtomBackref = false;
      continue;
    }
    if (ch === "|") {
      const top = stack[stack.length - 1];
      top.hasAlt = true;
      top.unboundedBroad = 0;
      lastAtomBroad = false;
      lastAtomBackref = false;
      i += 1;
      continue;
    }
    if (ch === "*" || ch === "+" || ch === "?" || ch === "{") {
      const q = readQuantifierBounds(pattern, i);
      if (q) {
        const top = stack[stack.length - 1];
        if (lastAtomBackref && q.max > 1) return true;
        top.hasQuantifier = true;
        if (q.max === Infinity) {
          top.hasUnboundedQuantifier = true;
          if (lastAtomBroad) {
            top.unboundedBroad += 1;
            if (top.unboundedBroad >= 2) return true;
          }
        }
        lastAtomBroad = false;
        lastAtomBackref = false;
        i = q.nextPos;
        continue;
      }
    }
    lastAtomBroad = ch === ".";
    lastAtomBackref = false;
    i += 1;
  }
  return false;
}

/** Returns true if `pattern` is valid non-Unicode JS RegExp and runs safely (native or bounded Pike VM). */
export function isSafeEditorRegex(pattern: string): boolean {
  if (!pattern) return false;
  try {
    new RegExp(pattern, "g");
  } catch {
    return false;
  }
  if (!hasCatastrophicBacktrackingRisk(pattern)) return true;
  return compileEditorRegex(pattern, false, false) !== null;
}

/** Finds all non-empty match ranges [start, length] in `source` and reports whether regex execution hit safety guards. */
export function searchEditorMatches(
  source: string,
  query: string,
  modes: readonly J3EditorSearchMode[],
  maxSteps = DEFAULT_MAX_STEPS,
  maxMs = MAX_NATIVE_MS,
): EditorSearchResult {
  if (!query) return { matches: [], incomplete: false };
  const useRegex = modes.includes(".*");
  const wholeWord = modes.includes("ab");
  const matchCase = modes.includes("Aa");

  if (useRegex) {
    const flags = matchCase ? "g" : "gi";
    const effective = wholeWord ? `\\b(?:${query})\\b` : query;
    let nativeRe: RegExp;
    try {
      // Analyst A118: match v1.38's native JS RegExp(needle, Aa ? 'g' : 'gi') (no u flag); throwing patterns yield no matches.
      new RegExp(query, flags);
      nativeRe = new RegExp(effective, flags);
    } catch {
      return { matches: [], incomplete: false };
    }
    const matchLimit = Math.min(MAX_NATIVE_MATCHES, maxSteps);
    if (hasCatastrophicBacktrackingRisk(query)) {
      const compiled = compileEditorRegex(query, !matchCase, wholeWord);
      if (!compiled) {
        return { matches: [], incomplete: true };
      }
      return executeEditorRegexWithStatus(source, compiled, maxSteps, maxMs, matchLimit);
    }
    const matches: Array<[number, number]> = [];
    const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
    const startMs = now();
    let iterations = 0;
    let incomplete = false;
    let match: RegExpExecArray | null;
    while ((match = nativeRe.exec(source)) !== null) {
      iterations += 1;
      if (now() - startMs > maxMs) {
        incomplete = true;
        break;
      }
      if (match[0].length === 0) {
        if (nativeRe.lastIndex >= source.length) break;
        nativeRe.lastIndex += 1;
        if (iterations > maxSteps) {
          incomplete = true;
          break;
        }
        continue;
      }
      if (matches.length >= matchLimit) {
        incomplete = true;
        break;
      }
      matches.push([match.index, match[0].length]);
    }
    if (now() - startMs > maxMs) {
      incomplete = true;
    }
    return { matches, incomplete };
  }

  // Exact case-sensitive plain literal search in O(n) without regex overhead.
  if (matchCase && !wholeWord) {
    const matches: Array<[number, number]> = [];
    let pos = 0;
    while (pos <= source.length - query.length) {
      const found = source.indexOf(query, pos);
      if (found === -1) break;
      matches.push([found, query.length]);
      pos = found + query.length;
    }
    return { matches, incomplete: false };
  }

  // Escaped literal RegExp with Unicode mode (`u`) preserves Unicode case folding (e.g. k/K, 𐐨/𐐀)
  // while returning exact original UTF-16 offsets (immune to case-expansion shifts such as 'İ').
  const escaped = escapeLiteralForRegex(query);
  const pattern = wholeWord ? `\\b(?:${escaped})\\b` : escaped;
  const unicodeFlags = matchCase ? "gu" : "giu";
  const fallbackFlags = matchCase ? "g" : "gi";
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, unicodeFlags);
  } catch {
    try {
      regex = new RegExp(pattern, fallbackFlags);
    } catch {
      return { matches: [], incomplete: false };
    }
  }
  const matches: Array<[number, number]> = [];
  for (const match of source.matchAll(regex)) {
    if (match[0].length === 0) continue;
    matches.push([match.index ?? 0, match[0].length]);
  }
  return { matches, incomplete: false };
}

/** Finds all non-empty match ranges [start, length] in `source` using original UTF-16 offsets and a bounded NFA for regex mode. */
export function findEditorMatches(
  source: string,
  query: string,
  modes: readonly J3EditorSearchMode[],
): Array<[start: number, length: number]> {
  return searchEditorMatches(source, query, modes).matches;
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

export interface AsyncEditorSearchHandle {
  cancel(): void;
}

export interface AsyncEditorSearchOptions {
  maxSteps?: number;
  deadlineMs?: number;
  maxMatches?: number;
  onResult: (result: EditorSearchResult) => void;
}

/**
 * Strictly bounded UI-thread fallback when Web Workers are unavailable or fail at startup (a9.1):
 * uses only the linear-time Pike VM (never unrestricted native RegExp.exec on the UI thread) so
 * ordinary expressions like `app.e` still match cleanly while non-VM expressions fail closed as incomplete.
 */
function fallbackBoundedRegex(
  source: string,
  query: string,
  ignoreCase: boolean,
  wholeWord: boolean,
  maxSteps: number,
  deadlineMs: number,
  maxMatches: number,
): EditorSearchResult {
  const compiled = compileEditorRegex(query, ignoreCase, wholeWord);
  if (!compiled) {
    return { matches: [], incomplete: true };
  }
  return executeEditorRegexWithStatus(source, compiled, maxSteps, deadlineMs, maxMatches);
}

/**
 * Runs native non-u RegExp search off the UI thread inside a same-origin module Web Worker
 * (`worker-src 'self'` compatible, no Blob URLs) with a hard `worker.terminate()` deadline so
 * in-flight slow exec calls can be interrupted without blocking UI. The deadline counts from the
 * worker's start, not from its fetch (#869). When Workers are unavailable
 * or fail to start, falls back strictly to the linear-time bounded Pike VM (never unrestricted
 * native exec on the UI thread).
 */
export function runEditorRegexAsync(
  source: string,
  query: string,
  modes: readonly J3EditorSearchMode[],
  options: AsyncEditorSearchOptions,
): AsyncEditorSearchHandle {
  const maxSteps = options.maxSteps ?? DEFAULT_MAX_STEPS;
  const deadlineMs = options.deadlineMs ?? DEFAULT_WORKER_DEADLINE_MS;
  const maxMatches = Math.min(options.maxMatches ?? MAX_NATIVE_MATCHES, maxSteps);
  const noop: AsyncEditorSearchHandle = { cancel() {} };

  if (!query || !modes.includes(".*")) {
    options.onResult(searchEditorMatches(source, query, modes, maxSteps, deadlineMs));
    return noop;
  }

  const wholeWord = modes.includes("ab");
  const matchCase = modes.includes("Aa");
  const flags = matchCase ? "g" : "gi";
  const effective = wholeWord ? `\\b(?:${query})\\b` : query;
  try {
    new RegExp(query, flags);
    new RegExp(effective, flags);
  } catch {
    options.onResult({ matches: [], incomplete: false });
    return noop;
  }

  // Linear-time Pike VM fast path for ASCII ReDoS patterns that would otherwise always hit the worker deadline.
  if (hasCatastrophicBacktrackingRisk(query)) {
    const compiled = compileEditorRegex(query, !matchCase, wholeWord);
    if (compiled) {
      options.onResult(executeEditorRegexWithStatus(source, compiled, maxSteps, deadlineMs, maxMatches));
      return noop;
    }
  }

  if (typeof Worker !== "function") {
    options.onResult(fallbackBoundedRegex(source, query, !matchCase, wholeWord, maxSteps, deadlineMs, maxMatches));
    return noop;
  }

  let settled = false;
  let started = false;
  let worker: Worker | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const cleanup = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (worker) {
      try {
        worker.terminate();
      } catch {
        // Ignore termination errors on already-closed workers.
      }
      worker = null;
    }
  };

  try {
    worker = new Worker(new URL("../primitives/regex-worker.ts", import.meta.url), { type: "module" });
  } catch {
    cleanup();
    options.onResult(fallbackBoundedRegex(source, query, !matchCase, wholeWord, maxSteps, deadlineMs, maxMatches));
    return noop;
  }

  const finish = (result: EditorSearchResult) => {
    if (settled) return;
    settled = true;
    cleanup();
    options.onResult(result);
  };

  worker.onmessage = (event: MessageEvent<Partial<EditorSearchResult> & { started?: true }>) => {
    const data = event.data;
    if (data?.started) {
      if (settled || started) return;
      started = true;
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => {
        finish({ matches: [], incomplete: true });
      }, deadlineMs);
    } else if (data && Array.isArray(data.matches)) {
      finish({ matches: data.matches, incomplete: Boolean(data.incomplete) });
    } else {
      finish(fallbackBoundedRegex(source, query, !matchCase, wholeWord, maxSteps, deadlineMs, maxMatches));
    }
  };
  worker.onerror = () => {
    finish(fallbackBoundedRegex(source, query, !matchCase, wholeWord, maxSteps, deadlineMs, maxMatches));
  };

  timer = setTimeout(() => {
    finish(fallbackBoundedRegex(source, query, !matchCase, wholeWord, maxSteps, deadlineMs, maxMatches));
  }, WORKER_START_MS);

  try {
    worker.postMessage({ source, effective, flags, maxMatches, maxSteps, deadlineMs });
  } catch {
    finish(fallbackBoundedRegex(source, query, !matchCase, wholeWord, maxSteps, deadlineMs, maxMatches));
  }

  return {
    cancel() {
      if (settled) return;
      settled = true;
      cleanup();
    },
  };
}
