import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3Shortcut } from "./shortcuts-dialog.ts";

/** One cell value. Numbers are right-aligned and counted in the sum and average; null and undefined show a dash. */
export type J3SheetValue = string | number | boolean | null | undefined;

export interface J3Sheet {
  /** Name shown on the sheet's tab and used as the grid's accessible name. */
  readonly name: string;
  /** Column headings, drawn beside the column letters. */
  readonly columns: readonly string[];
  /** Cell values by row, in column order. */
  readonly rows: readonly (readonly J3SheetValue[])[];
}

/** An inclusive block of selected cells, by zero-based row and column. */
export interface J3SheetRange {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface J3SheetSelection {
  /** Name of the sheet on show. */
  sheet: string;
  /** Zero-based row of the active cell. */
  row: number;
  /** Zero-based column of the active cell. */
  col: number;
  /** Spreadsheet address of the active cell, such as "B4". */
  ref: string;
  /** Value of the active cell. */
  value: J3SheetValue;
  /** Every selected block; the last one holds the active cell. */
  ranges: J3SheetRange[];
}

export interface J3SheetViewerProps {
  /** File name in the bar and the viewer's accessible name (default "Workbook"). */
  title?: string;
  /** The workbook's sheets, with rows already read by the app. */
  sheets?: readonly J3Sheet[];
  /** Replaces the viewer with a two-line J3Skeleton placeholder. */
  loading?: boolean;
  /** Replaces the viewer with a J3ErrorState showing the message and a Retry button. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3SheetViewerEvents {
  /** Emitted when a press or drag on the grid ends, and after each key that selects. */
  select: [selection: J3SheetSelection];
  /** Emitted when the error state Retry button is activated. */
  retry: [];
}

export interface J3SheetViewerSlots {}

/** v1.38's rows of the "?" sheet. */
export const SHEET_VIEWER_SHORTCUTS: readonly J3Shortcut[] = [
  { label: "Move cell selection", keys: ["↑", "↓", "←", "→"] },
  { label: "Extend a selection", keys: ["Shift", "→"] },
  { label: "Move across or down", keys: ["Tab", "Enter"] },
  { label: "Select all cells", keys: ["Ctrl", "A"] },
  { label: "Copy selection as TSV", keys: ["Ctrl", "C"] },
  { label: "Toggle full screen", keys: ["F"] },
  { label: "Show keyboard shortcuts", keys: ["?"] },
];

export const sheetViewerDefaults = {
  title: "Workbook",
  sheets: undefined,
  loading: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3SheetViewerProps>;

export const sheetViewerMetadata = {
  props: {
    title: { required: false, type: "string", default: sheetViewerDefaults.title },
    sheets: { required: false, type: "readonly J3Sheet[]" },
    loading: { required: false, type: "boolean", default: sheetViewerDefaults.loading },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["selection: J3SheetSelection"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3SheetViewerProps, J3SheetViewerSlots, J3SheetViewerEvents>;
