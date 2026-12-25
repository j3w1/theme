import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Board (C3 row 11, Data display > Lists): work-stage board with column WIP limits,
// keyboard arrow moves, pointer drag-and-drop and coarse-pointer rail/buttons from v1.38 (operations.js:78-112).

export interface J3BoardTask {
  /** Task identifier displayed above the title. Focus after a move follows the card by its id. Give every task a unique id (or keep the same object when you re-sort); two tasks with the same id can't be told apart. */
  id: string;
  /** Visible task label shown on the card button. */
  label: string;
}

export interface J3BoardColumn {
  /** Column heading shown in the stage header. */
  label: string;
  /** Optional WIP capacity limit; reaching it marks the column header as warning and refuses incoming tasks. */
  limit?: number | null;
  /** Ordered list of tasks in this column. */
  items: readonly J3BoardTask[];
}

export interface J3BoardMovePayload {
  /** The task that moved. */
  item: J3BoardTask;
  /** 0-based index of the source column. */
  from: number;
  /** 0-based index of the destination column. */
  to: number;
}

export interface J3BoardProps {
  /** Accessible name for the board group and coarse-pointer scroll area (defaults to "Work board"). */
  label?: string;
  /** Work stages and their tasks (defaults to []). */
  columns?: readonly J3BoardColumn[];
  /** Locks the board in read-only mode, disabling all task drags, keyboard moves and move buttons. */
  disabled?: boolean;
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3BoardEvents {
  move: [payload: J3BoardMovePayload];
  "update:columns": [columns: J3BoardColumn[]];
}

export interface J3BoardSlots {}

export const boardDefaults = {
  label: undefined,
  columns: undefined,
  disabled: false,
  selectable: undefined,
} as const satisfies Partial<J3BoardProps>;

export const boardMetadata = {
  props: {
    label: { required: false, type: "string" },
    columns: { required: false, type: "readonly J3BoardColumn[]" },
    disabled: { required: false, type: "boolean", default: boardDefaults.disabled },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    move: { payload: ["payload: J3BoardMovePayload"] },
    "update:columns": { payload: ["columns: J3BoardColumn[]"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3BoardProps, J3BoardSlots, J3BoardEvents>;

const BOARD_NUMBER_FORMAT = /* @__PURE__ */ new Intl.NumberFormat("en-US", { maximumFractionDigits: 15 });

/** Formats integer counts with en-US grouping matching v1.38 numbers.js `numberText()`. */
export function formatBoardNumber(value: number): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "0";
  return BOARD_NUMBER_FORMAT.format(value || 0).replace(/^-(?=0(?:\.0+)?$)/, "").replace(/^-/, "−");
}

/** Formats a column header status count (`n` or `n / limit`). */
export function formatBoardCount(count: number, limit?: number | null): string {
  return limit != null && Number.isFinite(limit)
    ? `${formatBoardNumber(count)} / ${formatBoardNumber(limit)}`
    : formatBoardNumber(count);
}

/** Reports whether a column has reached or exceeded its optional capacity limit. */
export function isBoardColumnAtLimit(column: J3BoardColumn): boolean {
  return column.limit != null && Number.isFinite(column.limit) && column.items.length >= column.limit;
}

/** Clones board columns and item lists so internal moves never mutate caller props. */
export function cloneBoardColumns(columns: readonly J3BoardColumn[] | undefined): Array<{
  label: string;
  limit?: number | null;
  items: J3BoardTask[];
}> {
  return (columns ?? []).map((column) => ({
    ...column,
    items: Array.isArray(column.items) ? [...column.items] : [],
  }));
}
