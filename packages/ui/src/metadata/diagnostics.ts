import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Diagnostics (C6 row 18, Developer tools > Runtime): actionable list of diagnostic
// rows with glyph, message and tabular file:line location from the frozen v1.38 kit (data.js:295-301).

export type J3DiagnosticState = "error" | "warning" | "info";

export interface J3DiagnosticItem {
  /** Optional stable row key. */
  id?: string | number;
  /** Severity level: error (default), warning or info. */
  state?: J3DiagnosticState;
  /** Diagnostic message; falls back to label when omitted. */
  message?: string;
  /** Fallback text when message is omitted. */
  label?: string;
  /** Source file path or name shown in the trailing location column. */
  file?: string;
  /** 1-based source line number shown after the file name. */
  line?: number | string;
  /** Optional 1-based column number shown after the line number. */
  column?: number | string;
}

export interface J3DiagnosticsProps {
  /** Diagnostic rows to display; an empty list renders the clean 0 problems status (defaults to []). */
  items?: readonly J3DiagnosticItem[];
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3DiagnosticsEvents {
  select: [item: J3DiagnosticItem];
}

export interface J3DiagnosticsSlots {
  item?(scope: { item: J3DiagnosticItem; index: number }): unknown;
}

export const diagnosticsDefaults = {
  items: undefined,
  selectable: undefined,
} as const satisfies Partial<J3DiagnosticsProps>;

export const diagnosticsMetadata = {
  props: {
    items: { required: false, type: "readonly J3DiagnosticItem[]" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    item: { props: ["scope: { item: J3DiagnosticItem; index: number }"] },
  },
  events: {
    select: { payload: ["item: J3DiagnosticItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3DiagnosticsProps, J3DiagnosticsSlots, J3DiagnosticsEvents>;

const DIAGNOSTIC_GLYPHS: Record<J3DiagnosticState, string> = {
  error: "×",
  warning: "!",
  info: "i",
};

/** Normalises a diagnostic severity to error (default), warning or info. */
export function resolveDiagnosticState(state: string | undefined): J3DiagnosticState {
  if (state === "warning" || state === "info" || state === "error") return state;
  return state ? "info" : "error";
}

/** Returns the severity glyph (× for error, ! for warning, i for info). */
export function diagnosticGlyph(state: string | undefined): string {
  return DIAGNOSTIC_GLYPHS[resolveDiagnosticState(state)];
}

/** Formats the header error/warning counts matching v1.38 (`1 error · 0 warnings`). */
export function diagnosticSummary(items: readonly J3DiagnosticItem[]): string {
  return (["error", "warning"] as const)
    .map((severity) => {
      const count = items.filter((item) => (item.state || "error") === severity).length;
      return `${count} ${severity}${count === 1 ? "" : "s"}`;
    })
    .join(" · ");
}

/** Formats the trailing `file:line[:column]` location text (v1.38 data.js:301). */
export function diagnosticLocation(item: J3DiagnosticItem): string {
  const file = item.file ?? "";
  const hasLine = item.line != null && item.line !== "";
  const hasColumn = item.column != null && item.column !== "";
  if (!file && !hasLine) return "";
  const base = hasLine ? `${file}:${item.line}` : file;
  return hasColumn ? `${base}:${item.column}` : base;
}

/** Extracts display text for a diagnostic row (v1.38 data.js:300). */
export function diagnosticMessage(item: J3DiagnosticItem): string {
  return item.message ?? item.label ?? "";
}
