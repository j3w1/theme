import type { ComputedRef, InjectionKey } from "vue";
import type { J3Selectable } from "../config";
import type { J3ChoiceItem, J3ChoiceValue } from "../primitives/options";
import type { ComponentMetadata } from "./component";
import type { J3MoneyKind } from "./money";
import type { J3TabsItem } from "./tabs";
import type { J3VirtualListAlign } from "./virtual-list.ts";

// J3Table (C3 row 12), J3DataTable (C3 row 13) and J3FilterBar (C3 row 14):
// Data display > Tables, ported from frozen v1.38 data.js:1-96 and layout.js:109-112.

export type J3TableSortDirection = "asc" | "desc";

export interface J3TableSort {
  /** Key of the sorted column. */
  key: string;
  /** Sort direction. */
  direction: J3TableSortDirection;
}

export type J3TableAriaSort = "ascending" | "descending" | "none" | "other";

export type J3TableColumnFilter = "text" | boolean | readonly J3ChoiceItem[];

export interface J3TableColumnObject {
  /** Property key read from each row object (defaults to value, id, label, title or name). */
  key?: string;
  /** Fallback property key matching v1.38 parts.js:6 when `key` is omitted. */
  value?: string;
  /** Fallback property key matching v1.38 parts.js:6 when `key` and `value` are omitted. */
  id?: string;
  /** Header text shown in the column header cell. */
  label?: string;
  /** Fallback header text when `label` is omitted. */
  title?: string;
  /** Fallback header text when `label` and `title` are omitted. */
  name?: string;
  /** Right-align header and body cells with tabular figures. */
  numeric?: boolean;
  /** Render finite numeric cell values through J3Money (pass a J3MoneyKind to set the default kind). */
  money?: boolean | J3MoneyKind;
  /** Default ISO 4217 currency code for money cells when the row does not specify `currency`. */
  currency?: string;
  /** Explicit column width in pixels (number) or CSS length string. */
  width?: number | string;
  /** Designate this column as the flexible column absorbing remaining table width. */
  fill?: boolean;
  /** In J3DataTable, set false to render a static non-sortable header. */
  sortable?: boolean;
  /** In J3DataTable, enable an inline column filter ("text"/true for J3TextField, or an options array for J3Select). */
  filter?: J3TableColumnFilter;
  /** Exposed aria-sort value on the header cell (set automatically by J3DataTable). */
  ariaSort?: J3TableAriaSort;
}

export type J3TableColumn = string | J3TableColumnObject;

export type J3TableRowKey = string | number;

export type J3TableRow = Readonly<Record<string, unknown>>;

export interface J3TableProps {
  /** Render stacked label/value cards on coarse pointers instead of a horizontally scrolled table. */
  stack?: boolean;
  /** Column definitions (strings or column objects). */
  columns?: readonly J3TableColumn[];
  /** Hidden width-sizing rows sharing a stable column template across filtered views or tabs. */
  columnSet?: readonly J3TableRow[];
  /** Data rows rendered in `<tbody>`. */
  rows?: readonly J3TableRow[];
  /** Property name providing each row's unique key (defaults to `"id"`). */
  rowKey?: string;
  /** Accessible name for the scroll region and table. */
  label?: string;
  /** Empty-state copy when `rows` is empty and no `#empty` slot is supplied. */
  empty?: string;
  /** Render the synchronized two-row table skeleton instead of the table. */
  loading?: boolean;
  /** Render J3ErrorState with Retry instead of the table. */
  error?: string;
  /** Prepend a 1-based tabular row-number (`#`) column. */
  showNumbers?: boolean;
  /** Row keys marked with `aria-selected="true"`. */
  selected?: readonly J3TableRowKey[];
  /** Enables standard multi-select with hidden-until-hover checkboxes, selection mode, Shift ranges, touch long-press and Escape/Done (default false). */
  multiSelect?: boolean;
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3TableEvents {
  retry: [];
  "update:selected": [selected: J3TableRowKey[]];
}

export interface J3TableSlots {
  default?(): unknown;
  header?(scope: { column: J3TableColumn }): unknown;
  filters?(): unknown;
  cell?(scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number }): unknown;
  row?(scope: { row: J3TableRow; index: number }): unknown;
  empty?(): unknown;
  selectionActions?(scope: { selected: readonly J3TableRowKey[]; clear: () => void }): unknown;
}

export const tableDefaults = {
  stack: false,
  columns: undefined,
  columnSet: undefined,
  rows: undefined,
  rowKey: "id",
  label: undefined,
  empty: undefined,
  loading: false,
  error: undefined,
  showNumbers: false,
  selected: undefined,
  multiSelect: false,
  selectable: undefined,
} as const satisfies Partial<J3TableProps>;

export const tableMetadata = {
  props: {
    stack: { required: false, type: "boolean", default: tableDefaults.stack },
    columns: { required: false, type: "readonly J3TableColumn[]" },
    columnSet: { required: false, type: "readonly J3TableRow[]" },
    rows: { required: false, type: "readonly J3TableRow[]" },
    rowKey: { required: false, type: "string", default: tableDefaults.rowKey },
    label: { required: false, type: "string" },
    empty: { required: false, type: "string" },
    loading: { required: false, type: "boolean", default: tableDefaults.loading },
    error: { required: false, type: "string" },
    showNumbers: { required: false, type: "boolean", default: tableDefaults.showNumbers },
    selected: { required: false, type: "readonly J3TableRowKey[]" },
    multiSelect: { required: false, type: "boolean", default: tableDefaults.multiSelect },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    header: { props: ["scope: { column: J3TableColumn }"] },
    filters: { props: [] },
    cell: { props: ["scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number }"] },
    row: { props: ["scope: { row: J3TableRow; index: number }"] },
    empty: { props: [] },
    selectionActions: { props: ["scope: { selected: readonly J3TableRowKey[]; clear: () => void }"] },
  },
  events: {
    retry: { payload: [] },
    "update:selected": { payload: ["selected: J3TableRowKey[]"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3TableProps, J3TableSlots, J3TableEvents>;

export interface J3DataTableProps extends Omit<J3TableProps, "selected"> {
  /** Property holding each row's unique ID (reads `"id"` when omitted). Row windowing needs it to be set explicitly.
   * A row without an ID is known by its object, so a new object is a new row, without the old tick or unsaved edit. */
  rowKey?: string;
  /** Controlled active sort state (`v-model:sort`). */
  sort?: J3TableSort;
  /** Controlled selected row keys (`v-model:selected`). */
  selected?: readonly J3TableRowKey[];
  /** Enables standard multi-select with hidden-until-hover checkboxes, selection mode, Shift ranges, touch long-press and Escape/Done (default false). */
  multiSelect?: boolean;
  /** Compatible alias for `multiSelect` (default false). */
  selectRows?: boolean;
  /** Enable toolbar search or inline per-column filter inputs when any column defines `filter`. */
  filterable?: boolean;
  /** Show the toolbar switch for row numbers. The caller can set showNumbers with or without the switch. */
  showNumbersToggle?: boolean;
  /** Controlled inline per-column filter values (`v-model:filters`). */
  filters?: Readonly<Record<string, J3ChoiceValue>>;
  /** Controlled toolbar search query (`v-model:query`). */
  query?: string;
  /** Client-side page size; renders a private pagination nav when filtered rows span more than one page. */
  pageSize?: number;
  /** Label for the default bulk action button (defaults to `"Apply to selection"`). */
  bulkLabel?: string;
  /** Row windowing: automatic above 200 displayed rows, `true` for any count, `false` for never. Only read-only tables
   * with an explicit `rowKey` and unique IDs are windowed; every other table renders all rows, even with `true`. */
  virtual?: boolean;
  /** Maximum height of a windowed table's scroll region in pixels (default 360). */
  height?: number;
  /** Row height estimate in pixels, used on the server and until a row is measured. */
  rowHeight?: number;
  /** Extra rows rendered above and below the visible window (default 4). */
  overscan?: number;
}

export interface J3DataTableEvents {
  "update:sort": [sort: J3TableSort];
  "update:selected": [selected: J3TableRowKey[]];
  "update:query": [query: string];
  "update:filters": [filters: Record<string, J3ChoiceValue>];
  bulk: [selected: J3TableRowKey[]];
  retry: [];
}

export interface J3DataTableSlots {
  cell?(scope: {
    row: J3TableRow;
    column: J3TableColumn;
    value: unknown;
    index: number;
    highlight: (value: unknown) => unknown;
  }): unknown;
  bulk?(scope: { selected: readonly J3TableRowKey[] }): unknown;
  selectionActions?(scope: { selected: readonly J3TableRowKey[]; clear: () => void }): unknown;
  empty?(): unknown;
  actions?(): unknown;
}

export interface J3DataTableMethods {
  measure(): void;
  scrollToIndex(index: number, align?: J3VirtualListAlign): void;
}

/** Row windowing geometry (Analyst A57); none of these is a colour. */
export const DATA_TABLE_WINDOW = {
  /** Windowing starts strictly above this many displayed rows. */
  threshold: 200,
  /** Row height estimate in pixels: an 18 px line plus 12 px padding. */
  rowHeight: 30,
  /** Row height estimate in pixels with selection checkboxes: a 24 px control plus 12 px padding. */
  selectableRowHeight: 36,
  /** Rows rendered beyond each edge of the visible window. */
  overscan: 4,
  /** Default scroll region height in pixels. */
  viewport: 360,
  /** J3Table draws zebra stripes from this many rows. */
  zebraFrom: 6,
} as const;

export const dataTableDefaults = {
  ...tableDefaults,
  // Left undefined so the table can tell an ID source the application named from the "id" fallback.
  rowKey: undefined,
  sort: undefined,
  multiSelect: false,
  selectRows: false,
  filterable: false,
  showNumbersToggle: true,
  filters: undefined,
  query: undefined,
  pageSize: undefined,
  bulkLabel: undefined,
  virtual: undefined,
  height: undefined,
  rowHeight: undefined,
  overscan: undefined,
} as const satisfies Partial<J3DataTableProps>;

export const dataTableMetadata = {
  props: {
    stack: { required: false, type: "boolean", default: dataTableDefaults.stack },
    columns: { required: false, type: "readonly J3TableColumn[]" },
    columnSet: { required: false, type: "readonly J3TableRow[]" },
    rows: { required: false, type: "readonly J3TableRow[]" },
    rowKey: { required: false, type: "string" },
    label: { required: false, type: "string" },
    empty: { required: false, type: "string" },
    loading: { required: false, type: "boolean", default: dataTableDefaults.loading },
    error: { required: false, type: "string" },
    showNumbers: { required: false, type: "boolean", default: dataTableDefaults.showNumbers },
    showNumbersToggle: { required: false, type: "boolean", default: dataTableDefaults.showNumbersToggle },
    sort: { required: false, type: "J3TableSort" },
    selected: { required: false, type: "readonly J3TableRowKey[]" },
    multiSelect: { required: false, type: "boolean", default: dataTableDefaults.multiSelect },
    selectRows: { required: false, type: "boolean", default: dataTableDefaults.selectRows },
    filterable: { required: false, type: "boolean", default: dataTableDefaults.filterable },
    filters: { required: false, type: "Readonly<Record<string, J3ChoiceValue>>" },
    query: { required: false, type: "string" },
    pageSize: { required: false, type: "number" },
    bulkLabel: { required: false, type: "string" },
    virtual: { required: false, type: "boolean" },
    height: { required: false, type: "number" },
    rowHeight: { required: false, type: "number" },
    overscan: { required: false, type: "number" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    cell: { props: ["scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number; highlight: (value: unknown) => unknown }"] },
    bulk: { props: ["scope: { selected: readonly J3TableRowKey[] }"] },
    selectionActions: { props: ["scope: { selected: readonly J3TableRowKey[]; clear: () => void }"] },
    empty: { props: [] },
    actions: { props: [] },
  },
  events: {
    "update:sort": { payload: ["sort: J3TableSort"] },
    "update:selected": { payload: ["selected: J3TableRowKey[]"] },
    "update:query": { payload: ["query: string"] },
    "update:filters": { payload: ["filters: Record<string, J3ChoiceValue>"] },
    bulk: { payload: ["selected: J3TableRowKey[]"] },
    retry: { payload: [] },
  },
  methods: {
    measure: { parameters: [], returns: "void" },
    scrollToIndex: { parameters: ["index: number", 'align?: "start" | "center" | "end" | "nearest"'], returns: "void" },
  },
} satisfies ComponentMetadata<J3DataTableProps, J3DataTableSlots, J3DataTableEvents, J3DataTableMethods>;

export interface J3FilterBarOption {
  /** Unique key stored in the `values` map. */
  readonly key: string;
  /** Row label shown in the filter sheet (e.g. "Group by", "Sort by"). */
  readonly label: string;
  /** Row kind: "choice" drills into sub-choices inside the same sheet; "toggle" switches inline on the root view. */
  readonly kind?: "choice" | "toggle";
  /** Sub-choices for a "choice" row. */
  readonly choices?: readonly J3ChoiceItem[];
  /** Default value used to detect changes (for Reset) and to restore on Reset. */
  readonly defaultValue?: J3ChoiceValue | boolean;
  /** Show an inline search field in the sub-view (defaults to true when 5 or more choices). */
  readonly searchable?: boolean;
}

export type J3FilterBarValues = Readonly<Record<string, J3ChoiceValue | boolean>>;

export interface J3FilterBarProps {
  /** Controlled search query (`v-model`). */
  modelValue?: string;
  /** Optional quick-filter tabs rendered with J3Tabs when non-empty. */
  filters?: readonly J3TabsItem[];
  /** Controlled active quick-filter key (`v-model:active`). */
  active?: J3ChoiceValue;
  /** Accessible label and placeholder for the search field (defaults to `"Search"`). */
  label?: string;
  /** Optional matching result count shown inside J3SearchField. */
  count?: number;
  /** Optional multi-choice and toggle filter options opened in one drill-down sheet (`overlay.sheet-drilldown`). */
  options?: readonly J3FilterBarOption[];
  /** Controlled option values for the filter sheet (`v-model:values`). */
  values?: J3FilterBarValues;
  /** Heading shown in the filter sheet (defaults to `"Filters"`). */
  sheetTitle?: string;
  /** Label on the button that opens the filter sheet (defaults to `"Filters"`). */
  sheetTriggerLabel?: string;
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3FilterBarEvents {
  "update:modelValue": [value: string];
  "update:active": [value: J3ChoiceValue | undefined];
  "update:values": [values: Record<string, J3ChoiceValue | boolean>];
  clear: [];
  reset: [];
}

export interface J3FilterBarSlots {
  default?(): unknown;
  actions?(): unknown;
}

export const filterBarDefaults = {
  modelValue: undefined,
  filters: undefined,
  active: undefined,
  label: undefined,
  count: undefined,
  options: undefined,
  values: undefined,
  sheetTitle: undefined,
  sheetTriggerLabel: undefined,
  selectable: undefined,
} as const satisfies Partial<J3FilterBarProps>;

export const filterBarMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    filters: { required: false, type: "readonly J3TabsItem[]" },
    active: { required: false, type: "J3ChoiceValue" },
    label: { required: false, type: "string" },
    count: { required: false, type: "number" },
    options: { required: false, type: "readonly J3FilterBarOption[]" },
    values: { required: false, type: "J3FilterBarValues" },
    sheetTitle: { required: false, type: "string" },
    sheetTriggerLabel: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    actions: { props: [] },
  },
  events: {
    "update:modelValue": { payload: ["value: string"] },
    "update:active": { payload: ["value: J3ChoiceValue | undefined"] },
    "update:values": { payload: ["values: Record<string, J3ChoiceValue | boolean>"] },
    clear: { payload: [] },
    reset: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3FilterBarProps, J3FilterBarSlots, J3FilterBarEvents>;

// Shared helpers matching frozen v1.38 data.js, count.js and matches.js.

export const TABLE_NEUTRAL_MONEY_KINDS: ReadonlySet<string> = new Set([
  "bill",
  "credit",
  "fee",
  "charge",
  "loan",
  "refund",
]);

export const SELECT_COLUMN_KEY = "__selected";

/** The part of a windowed table's rows that J3Table renders; indexes count every displayed row. */
export interface J3TableRowWindow {
  rows: readonly { row: J3TableRow; index: number; pinned: boolean }[];
  topSpacer: number;
  bottomSpacer: number;
  rowCount: number;
  headerRows: number;
}

export interface J3DataTableBridge {
  rows: readonly J3TableRow[];
  rowKeys: readonly J3TableRowKey[];
  /** Follows a row without an ID when it moves; never handed to a different row. */
  renderKeys: readonly PropertyKey[];
  windowFor(rows: readonly J3TableRow[]): J3TableRowWindow | undefined;
  /** Optional multi-select row interaction bridge from J3DataTable to J3Table rows. */
  multiSelect?: {
    enabled: boolean;
    selecting: boolean;
    onRowClick: (event: MouseEvent, key: J3TableRowKey) => boolean;
    onRowKeydown: (event: KeyboardEvent, key: J3TableRowKey) => boolean;
    onRowPointerDown: (event: PointerEvent, key: J3TableRowKey) => void;
    onRowPointerMove: (event: PointerEvent) => void;
    cancelHold: () => void;
    onRowContextMenu: (event: Event) => void;
  };
}

/** Module-internal bridge letting J3DataTable supply stable source row keys to J3Table without extra public props. */
export const TABLE_DATATABLE_CONTEXT_KEY: InjectionKey<ComputedRef<J3DataTableBridge>> = Symbol("j3DataTableBridge");

export function tableColumnObject(column: J3TableColumn): J3TableColumnObject | null {
  return column !== null && typeof column === "object" ? column : null;
}

export function tableColumnLabel(column: J3TableColumn): string {
  const obj = tableColumnObject(column);
  if (obj) return obj.label ?? obj.title ?? obj.name ?? "";
  return String(column ?? "");
}

export function tableColumnKey(column: J3TableColumn): string {
  const obj = tableColumnObject(column);
  if (obj) return obj.key ?? obj.value ?? obj.id ?? tableColumnLabel(obj);
  return String(column ?? "");
}

/**
 * Render keys that follow a column when it moves, is renamed, or another column on the same field joins or leaves.
 * Call once per table: columns are matched to the previous list by field and label, then by field alone.
 */
export function tableColumnTracker(): (columns: readonly J3TableColumn[]) => string[] {
  let last: { key: string; label: string; id: string }[] = [];
  let count = 0;
  return (columns) => {
    const free = [...last];
    const next = columns.map((column) => ({ key: tableColumnKey(column), label: tableColumnLabel(column), id: "" }));
    for (const byLabel of [true, false]) {
      for (const column of next) {
        if (column.id) continue;
        const at = free.findIndex((old) => old.key === column.key && (!byLabel || old.label === column.label));
        if (at >= 0) column.id = free.splice(at, 1)[0]!.id;
      }
    }
    for (const column of next) column.id ||= `${column.key}-${count++}`;
    last = next;
    return next.map((column) => column.id);
  };
}

export function tableColumnWidth(column: J3TableColumn): { width: string } | undefined {
  const width = tableColumnObject(column)?.width;
  if (width == null || width === "") return undefined;
  return { width: typeof width === "number" ? `${width}px` : width };
}

export function tableFillIndex(columns: readonly J3TableColumn[], showNumbers: boolean): number {
  const offset = showNumbers ? 1 : 0;
  const explicit = columns.findIndex((col) => Boolean(tableColumnObject(col)?.fill));
  if (explicit >= 0) return offset + explicit;
  for (let i = columns.length - 1; i >= 0; i -= 1) {
    const col = columns[i]!;
    const obj = tableColumnObject(col);
    const key = tableColumnKey(col);
    if (!obj?.numeric && !obj?.money && !obj?.width && key !== SELECT_COLUMN_KEY) {
      return offset + i;
    }
  }
  return -1;
}

export function tableRowId(row: J3TableRow, rowKey: string, index: number): J3TableRowKey {
  const value = row[rowKey];
  if (typeof value === "string" || typeof value === "number") return value;
  return index;
}

export function isTableMoneyCell(column: J3TableColumn, value: unknown): value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) return false;
  const obj = tableColumnObject(column);
  const key = tableColumnKey(column);
  return Boolean(obj?.money || key === "amount");
}

export function resolveTableMoneyKind(column: J3TableColumn, row: J3TableRow): J3MoneyKind | undefined {
  const rowKind = typeof row.kind === "string" ? row.kind : undefined;
  if (rowKind && TABLE_NEUTRAL_MONEY_KINDS.has(rowKind)) {
    return rowKind as J3MoneyKind;
  }
  const direction = typeof row.direction === "string" ? row.direction : undefined;
  const moneyKind = typeof row.moneyKind === "string" ? row.moneyKind : undefined;
  const obj = tableColumnObject(column);
  const colKind = typeof obj?.money === "string" ? obj.money : undefined;
  return (direction || moneyKind || rowKind || colKind) as J3MoneyKind | undefined;
}

export interface DataTableWindowInput {
  count: number;
  rowHeight: number;
  /** The top of each row and, last, the total height. Without it every row is `rowHeight` tall. */
  tops?: readonly number[];
  overscan: number;
  offset: number;
  viewport: number;
}

/** A positive pixel row height; anything else gives `fallback`. */
export function tableWindowRowHeight(value: number | undefined, fallback: number = DATA_TABLE_WINDOW.rowHeight): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : fallback;
}

/** A whole, non-negative overscan; anything else gives the default. */
export function tableWindowOverscan(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value >= 0 ? Math.floor(value) : DATA_TABLE_WINDOW.overscan;
}

type RowGeometry = Pick<DataTableWindowInput, "count" | "rowHeight" | "tops">;

/** The top of each row and, last, the total height. `heightOf` gives a row that is not `rowHeight` tall. */
export function tableRowTops(count: number, rowHeight: number, heightOf?: (index: number) => number | undefined): number[] {
  // Equal rows stay exact multiples of the height; only the differences add up.
  let extra = 0;
  return Array.from({ length: count + 1 }, (_, i) => {
    const top = i * rowHeight + extra;
    extra += (heightOf?.(i) ?? rowHeight) - rowHeight;
    return top;
  });
}

const topsOf = ({ count, rowHeight, tops }: RowGeometry) => tops ?? tableRowTops(count, rowHeight);

/** The first row that starts below `offset`, or the row count. */
const rowBelow = (tops: readonly number[], offset: number) => {
  const row = tops.findIndex((top) => top > offset);
  return row < 0 ? tops.length - 1 : row;
};

/** The row at `offset`. */
export const tableRowAt = (tops: readonly number[], offset: number) => Math.max(0, rowBelow(tops, offset) - 1);

// Tops that differ by less than this are rounding.
const ROUNDING = 0.01;

/** The rows to render, `[start, end)`, and the heights of the spacer rows that stand in for the rest. */
export function computeTableWindow({ overscan, offset, viewport, ...rows }: DataTableWindowInput) {
  const { count } = rows;
  const tops = topsOf(rows);
  const totalHeight = tops[count]!;
  const top = Math.min(Math.max(0, offset), Math.max(0, totalHeight - viewport));
  const last = Math.min(count, rowBelow(tops, top + viewport - ROUNDING) + overscan);
  // J3Table needs six rows in the DOM to draw stripes instead of dividers.
  const start = Math.max(0, Math.min(tableRowAt(tops, top) - overscan, last - DATA_TABLE_WINDOW.zebraFrom));
  const end = Math.max(last, Math.min(count, start + DATA_TABLE_WINDOW.zebraFrom));
  return { start, end, topSpacer: tops[start]!, bottomSpacer: totalHeight - tops[end]!, totalHeight };
}

/** The row `distance` pixels below row `index`, or above it when negative; always at least one row away. */
export function tableRowPage(index: number, distance: number, rows: RowGeometry): number {
  const tops = topsOf(rows);
  const to = tops[index]! + distance;
  return distance > 0
    ? Math.max(index + 1, tableRowAt(tops, to + ROUNDING))
    : Math.min(index - 1, rowBelow(tops, to - ROUNDING));
}

/** The scroll offset that shows row `index` with the given alignment, clamped to the table. */
export function tableRowIndexOffset(index: number, align: J3VirtualListAlign, input: Omit<DataTableWindowInput, "overscan">): number {
  const { count, offset, viewport } = input;
  if (!count) return 0;
  const tops = topsOf(input);
  const row = Math.min(count - 1, Math.max(0, Number.isFinite(index) ? Math.trunc(index) : 0));
  const top = tops[row]!;
  const bottom = tops[row + 1]! - viewport;
  const to = align === "center" ? (top + bottom) / 2
    : align === "end" ? bottom
      // A row taller than the view shows its start.
      : align === "nearest" ? Math.min(top, Math.max(offset, bottom))
        : top;
  return Math.min(Math.max(0, tops[count]! - viewport), Math.max(0, to));
}
