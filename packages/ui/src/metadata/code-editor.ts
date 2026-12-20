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

// Bounded Thompson NFA regular-expression engine for J3CodeEditor search.
// Guarantees linear O(n * states) matching per start position (no exponential backtracking)
// plus a hard work-step budget so arbitrary user patterns never freeze the UI thread.

const MAX_PATTERN_LENGTH = 512;
const MAX_NFA_STATES = 512;
const MAX_QUANTIFIER_REPEAT = 100;
const DEFAULT_MAX_STEPS = 500_000;

type AnchorKind = "^" | "$" | "b" | "B";

type AstNode =
  | { kind: "empty" }
  | { kind: "char"; test: (code: number) => boolean }
  | { kind: "anchor"; anchor: AnchorKind }
  | { kind: "concat"; items: AstNode[] }
  | { kind: "alt"; branches: AstNode[] }
  | { kind: "repeat"; node: AstNode; min: number; max: number };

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
}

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
  return (
    code === 32 ||
    code === 9 ||
    code === 10 ||
    code === 13 ||
    code === 11 ||
    code === 12 ||
    code === 160 ||
    code === 0xfeff
  );
}

function foldCharCode(code: number): number {
  if (code >= 65 && code <= 90) return code + 32;
  if (code < 128) return code;
  const lower = String.fromCharCode(code).toLowerCase();
  return lower.length === 1 ? lower.charCodeAt(0) : code;
}

function literalTest(ch: string, ignoreCase: boolean): (code: number) => boolean {
  const raw = ch.charCodeAt(0);
  if (!ignoreCase) return (code) => code === raw;
  const folded = foldCharCode(raw);
  return (code) => code === raw || foldCharCode(code) === folded;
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

function decodeEscapeChar(esc: string): string {
  switch (esc) {
    case "n": return "\n";
    case "r": return "\r";
    case "t": return "\t";
    case "f": return "\f";
    case "v": return "\v";
    case "0": return "\0";
    default: return esc;
  }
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

  function parseCharClass(): AstNode | null {
    pos += 1; // skip '['
    let negated = false;
    if (pattern[pos] === "^") {
      negated = true;
      pos += 1;
    }
    const preds: Array<(code: number) => boolean> = [];
    let first = true;
    while (pos < pattern.length && (first || pattern[pos] !== "]")) {
      first = false;
      let startChar: string | null = null;
      if (pattern[pos] === "\\") {
        pos += 1;
        if (pos >= pattern.length) return null;
        const esc = pattern[pos++];
        const short = shorthandTest(esc);
        if (short) {
          preds.push(short);
          continue;
        }
        startChar = decodeEscapeChar(esc);
      } else {
        startChar = pattern[pos++];
      }
      if (pattern[pos] === "-" && pos + 1 < pattern.length && pattern[pos + 1] !== "]") {
        pos += 1; // skip '-'
        let endChar: string;
        if (pattern[pos] === "\\") {
          pos += 1;
          if (pos >= pattern.length) return null;
          const esc = pattern[pos++];
          if (shorthandTest(esc)) return null;
          endChar = decodeEscapeChar(esc);
        } else {
          endChar = pattern[pos++];
        }
        const lo = startChar.charCodeAt(0);
        const hi = endChar.charCodeAt(0);
        if (lo > hi) return null;
        if (!ignoreCase) {
          preds.push((c) => c >= lo && c <= hi);
        } else {
          preds.push((c) => {
            if (c >= lo && c <= hi) return true;
            const fc = foldCharCode(c);
            for (let k = lo; k <= hi; k += 1) {
              if (foldCharCode(k) === fc) return true;
            }
            return false;
          });
        }
      } else {
        preds.push(literalTest(startChar, ignoreCase));
      }
    }
    if (pos >= pattern.length || pattern[pos] !== "]") return null;
    pos += 1; // skip ']'
    const test = (code: number): boolean => {
      for (const pred of preds) {
        if (pred(code)) return !negated;
      }
      return negated;
    };
    return { kind: "char", test };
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
      return { kind: "char", test: (c) => c !== 10 && c !== 13 };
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
      pos += 1;
      if (pos >= pattern.length) return null;
      const esc = pattern[pos++];
      if ((esc >= "1" && esc <= "9") || esc === "k") return null;
      if (esc === "b" || esc === "B") return { kind: "anchor", anchor: esc };
      const short = shorthandTest(esc);
      if (short) return { kind: "char", test: short };
      return { kind: "char", test: literalTest(decodeEscapeChar(esc), ignoreCase) };
    }
    pos += 1;
    return { kind: "char", test: literalTest(ch, ignoreCase) };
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
    if (pattern[pos] === "?") pos += 1; // accept lazy modifier without backtracking risk
    // Reject double quantifiers like a++ or a*?+
    if (pattern[pos] === "*" || pattern[pos] === "+" || pattern[pos] === "?") return null;
    return { kind: "repeat", node: atom, min, max };
  }

  const ast = parseAlt();
  if (!ast || pos !== pattern.length) return null;
  return ast;
}

interface Frag {
  start: number;
  outs: Array<(target: number) => void>;
}

/** Compiles an editor search regular expression into a bounded Thompson NFA, returning null if invalid or oversized. */
export function compileEditorRegex(pattern: string, ignoreCase: boolean, wholeWord: boolean): CompiledEditorRegex | null {
  if (!pattern || pattern.length > MAX_PATTERN_LENGTH) return null;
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
        let acc = emit(node.branches[0]);
        for (let i = 1; i < node.branches.length; i += 1) {
          const rhs = emit(node.branches[i]);
          const split: NfaState = { kind: "split", out1: acc.start, out2: rhs.start };
          const id = addState(split);
          acc = { start: id, outs: [...acc.outs, ...rhs.outs] };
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
          const body = emit(node.node);
          const split: NfaState = { kind: "split", out1: body.start, out2: -1 };
          const splitId = addState(split);
          patch(body.outs, splitId);
          parts.push({ start: splitId, outs: [(t) => { split.out2 = t; }] });
        } else {
          for (let i = node.min; i < node.max; i += 1) {
            const body = emit(node.node);
            const split: NfaState = { kind: "split", out1: body.start, out2: -1 };
            const splitId = addState(split);
            parts.push({ start: splitId, outs: [...body.outs, (t) => { split.out2 = t; }] });
            if (overflow) return { start: 0, outs: [] };
          }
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

  return { states, start: frag.start, match: matchId, anchoredStart };
}

function anchorMatches(anchor: AnchorKind, source: string, pos: number): boolean {
  if (anchor === "^") return pos === 0;
  if (anchor === "$") return pos === source.length;
  const before = pos > 0 && isWordCode(source.charCodeAt(pos - 1));
  const after = pos < source.length && isWordCode(source.charCodeAt(pos));
  return anchor === "b" ? before !== after : before === after;
}

/** Runs a compiled Thompson NFA against `source` with a strict step budget, returning non-empty [start, length] matches. */
export function executeEditorRegex(
  source: string,
  program: CompiledEditorRegex,
  maxSteps = DEFAULT_MAX_STEPS,
): Array<[start: number, length: number]> {
  const { states, start, match } = program;
  const visited = new Uint32Array(states.length);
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
      if (steps > maxSteps) {
        budgetExceeded = true;
        return;
      }
      const st = states[id];
      if (st.kind === "split") {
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

  const matches: Array<[number, number]> = [];
  const limitStart = program.anchoredStart ? 0 : source.length;
  let startPos = 0;

  while (startPos <= limitStart && !budgetExceeded) {
    epoch += 1;
    current.length = 0;
    addClosure(current, start, startPos);
    if (budgetExceeded) break;

    let lastMatchEnd = -1;
    let pos = startPos;

    while (current.length > 0 && !budgetExceeded) {
      if (visited[match] === epoch && pos > startPos) {
        lastMatchEnd = pos;
      }
      if (pos >= source.length) break;
      const code = source.charCodeAt(pos);
      epoch += 1;
      next.length = 0;
      for (let i = 0; i < current.length; i += 1) {
        const st = states[current[i]];
        if (st.kind === "char" && st.test(code)) {
          addClosure(next, st.out, pos + 1);
          if (budgetExceeded) break;
        }
      }
      const tmp = current;
      current = next;
      next = tmp;
      pos += 1;
    }

    if (budgetExceeded) return [];
    if (lastMatchEnd > startPos) {
      matches.push([startPos, lastMatchEnd - startPos]);
      startPos = lastMatchEnd;
    } else {
      startPos += 1;
    }
  }

  return budgetExceeded ? [] : matches;
}

/** Returns true if `pattern` compiles into the bounded Thompson NFA regex engine (safe against ReDoS). */
export function isSafeEditorRegex(pattern: string): boolean {
  return compileEditorRegex(pattern, false, false) !== null;
}

/** Finds all non-empty match ranges [start, length] in `source` using original UTF-16 offsets and a bounded NFA for regex mode. */
export function findEditorMatches(
  source: string,
  query: string,
  modes: readonly J3EditorSearchMode[],
): Array<[start: number, length: number]> {
  if (!query) return [];
  const useRegex = modes.includes(".*");
  const wholeWord = modes.includes("ab");
  const matchCase = modes.includes("Aa");

  if (useRegex) {
    const compiled = compileEditorRegex(query, !matchCase, wholeWord);
    if (!compiled) return [];
    return executeEditorRegex(source, compiled);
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
    return matches;
  }

  // Escaped literal RegExp operates directly on original UTF-16 offsets (immune to Unicode case-folding length shifts such as 'İ')
  // with zero backtracking.
  const escaped = query.replace(/[.*+?^{}()|[\]\\$]/g, (ch) => "\\" + ch);
  const pattern = wholeWord ? `\\b(?:${escaped})\\b` : escaped;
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
