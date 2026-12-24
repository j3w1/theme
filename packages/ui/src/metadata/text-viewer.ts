import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { foldText, foldWords } from "./display.ts";
import type { J3Shortcut } from "./shortcuts-dialog.ts";

// J3TextViewer (C5 row 9, Documents and media > Viewers): the read-only text file viewer from the frozen v1.38 kit
// (documents.js:765-836).

export interface J3TextViewerProps {
  /** File name in the bar and the viewer's accessible name (default "Text file"). */
  title?: string;
  /** The text to read. Lines split on LF, CRLF or CR; a missing or empty text shows the empty card. */
  text?: string;
  /** Show line numbers (default true). The Lines button switches them, and a later change of the prop applies too. */
  lineNumbers?: boolean;
  /** Wrap long lines (default true). The Wrap button and W switch it, and a later change of the prop applies too. */
  wrap?: boolean;
  /** Replaces the viewer with a four-line J3Skeleton. */
  loading?: boolean;
  /** Replaces the viewer with a J3ErrorState showing this message and a Retry button. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3TextViewerEvents {
  /** Emitted when the error state's Retry button is activated. */
  retry: [];
}

export interface J3TextViewerSlots {}

export const textViewerDefaults = {
  title: "Text file",
  text: undefined,
  lineNumbers: true,
  wrap: true,
  loading: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3TextViewerProps>;

export const textViewerMetadata = {
  props: {
    title: { required: false, type: "string", default: textViewerDefaults.title },
    text: { required: false, type: "string" },
    lineNumbers: { required: false, type: "boolean", default: textViewerDefaults.lineNumbers },
    wrap: { required: false, type: "boolean", default: textViewerDefaults.wrap },
    loading: { required: false, type: "boolean", default: textViewerDefaults.loading },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: { retry: { payload: [] } },
  methods: {},
} satisfies ComponentMetadata<J3TextViewerProps, J3TextViewerSlots, J3TextViewerEvents>;

export const TEXT_VIEWER = {
  /** v1.38's text size steps: 12 px at first, 10 to 18 px (rem, so they follow the reader's text size). */
  size: 12,
  minSize: 10,
  maxSize: 18,
  /** v1.38's 1.6 line height plus the line's 1 px padding above and below. */
  leading: 1.6,
  linePadding: 2,
  /** v1.38's scroll area height, assumed until the viewport is measured (and on the server). */
  viewport: 240,
  /** The text's padding above the first line and below the last. */
  padding: 10,
  /** Longer texts draw only the lines near the viewport. */
  windowAbove: 500,
  /** One monospace column in em (Hack), used only to estimate how many rows a line not drawn yet wraps to. */
  column: 0.602,
} as const;

/** v1.38's rows of the "?" sheet. */
export const TEXT_VIEWER_SHORTCUTS: readonly J3Shortcut[] = [
  { label: "Adjust text size", keys: ["+", "−"] },
  { label: "Toggle word wrap", keys: ["W"] },
  { label: "Toggle full screen", keys: ["F"] },
  { label: "Show keyboard shortcuts", keys: ["?"] },
];

/** The lines of a text file with Unix, Windows or old Mac line ends. */
export const textLines = (text: string): string[] => text.split(/\r\n|\r|\n/);

/** The next text size for + and -, kept inside v1.38's 10 to 18 px. */
export const stepTextSize = (size: number, by: number): number =>
  Math.min(TEXT_VIEWER.maxSize, Math.max(TEXT_VIEWER.minSize, size + by));

/** The estimated height of a line that has not been measured: its wrapped rows plus its padding. */
export const estimateLineHeight = (length: number, columns: number, row: number): number =>
  Math.max(1, Math.ceil(length / columns)) * row + TEXT_VIEWER.linePadding;

export interface TextHits {
  /** Whether line i holds every query word. */
  has(index: number): boolean;
  count: number;
}

/** Folds the lines once, so each query only compares strings (100,000 lines stay responsive while typing). */
export const foldLines = (lines: readonly string[]): string[] => foldText(lines.join("\n")).split("\n");

/** The lines that hold every query word, across case and accents (v1.38 matches()); null for a blank query. */
export function findHits(folded: () => readonly string[], query: string): TextHits | null {
  const words = foldWords(query);
  if (!words.length) return null;
  const hits = new Set<number>();
  folded().forEach((line, index) => {
    if (words.every(word => line.includes(word))) hits.add(index);
  });
  return { has: index => hits.has(index), count: hits.size };
}
