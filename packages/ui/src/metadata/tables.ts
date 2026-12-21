import type { ComputedRef, InjectionKey } from "vue";
import type { J3Selectable } from "../config";
import type { J3ChoiceItem, J3ChoiceValue } from "../primitives/options";
import type { ComponentMetadata } from "./component";
import type { J3MoneyKind } from "./money";
import type { J3TabsItem } from "./tabs";
import { virtualWindow, type J3VirtualListAlign } from "./virtual-list.ts";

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
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3TableEvents {
  retry: [];
}

export interface J3TableSlots {
  default?(): unknown;
  header?(scope: { column: J3TableColumn }): unknown;
  filters?(): unknown;
  cell?(scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number }): unknown;
  row?(scope: { row: J3TableRow; index: number }): unknown;
  empty?(): unknown;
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
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    header: { props: ["scope: { column: J3TableColumn }"] },
    filters: { props: [] },
    cell: { props: ["scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number }"] },
    row: { props: ["scope: { row: J3TableRow; index: number }"] },
    empty: { props: [] },
  },
  events: {
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3TableProps, J3TableSlots, J3TableEvents>;

export interface J3DataTableProps extends Omit<J3TableProps, "selected"> {
  /** Unique strings and finite numbers are IDs. Other values use stable numeric fallback keys. */
  rowKey?: string;
  /** Controlled active sort state (`v-model:sort`). */
  sort?: J3TableSort;
  /** Controlled selected row keys (`v-model:selected`). */
  selected?: readonly J3TableRowKey[];
  /** Show row selection checkboxes (select-all in header + per-row checkboxes + bulk action bar). */
  selectRows?: boolean;
  /** Enable toolbar search or inline per-column filter inputs when any column defines `filter`. */
  filterable?: boolean;
  /** Controlled inline per-column filter values (`v-model:filters`). */
  filters?: Readonly<Record<string, J3ChoiceValue>>;
  /** Controlled toolbar search query (`v-model:query`). */
  query?: string;
  /** Client-side page size; renders a private pagination nav when filtered rows span more than one page. */
  pageSize?: number;
  /** Label for the default bulk action button (defaults to `"Apply to selection"`). */
  bulkLabel?: string;
  /** Enable or disable A57 table-row windowing (defaults to auto: activates strictly above 200 displayed rows). */
  virtual?: boolean;
  /** Scroll viewport height in pixels when row windowing is active (defaults to 360 px). */
  height?: number;
  /** Initial pixel estimate for unmeasured rows. Tiny estimates can render every row, including during SSR. */
  rowHeight?: number;
  /** Extra rows rendered above and below the visible window when windowing is active (default 4). Large values can render all rows. */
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
  empty?(): unknown;
  actions?(): unknown;
}

export interface J3DataTableMethods {
  measure(): void;
  scrollToIndex(index: number, align?: J3VirtualListAlign): void;
}

/** Geometry defaults for A57 table-row windowing on J3DataTable; none of these is a colour. */
export const DATA_TABLE_WINDOW = Object.freeze({
  /** Analyst A57: row windowing activates strictly above 200 displayed rows when `virtual` is unset. */
  threshold: 200,
  /** Default estimated body row height in pixels before DOM measurement (plain row: 18 px line + 12 px padding). */
  rowHeight: 30,
  /** Default estimated body row height in pixels when row selection checkboxes are shown (24 px control + 12 px padding). */
  selectableRowHeight: 36,
  /** Rows rendered beyond each edge of the visible window (matches J3VirtualList). */
  overscan: 4,
  /** Default viewport height in pixels when row windowing is active and `height` is omitted. */
  viewport: 360,
  /** Tables with at least this many displayed rows use zebra stripes; shorter tables use hairline dividers. */
  zebraFrom: 6,
});

export interface DataTableWindowInput {
  count: number;
  rowHeight: number;
  /** Cumulative heights, including the terminal offset, once rows have been measured. */
  offsets?: Float64Array;
  overscan: number;
  offset: number;
  viewport: number;
}

export interface DataTableWindow {
  start: number;
  end: number;
  topSpacer: number;
  bottomSpacer: number;
  totalHeight: number;
}

export const dataTableDefaults = {
  ...tableDefaults,
  sort: undefined,
  selectRows: false,
  filterable: false,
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
    rowKey: { required: false, type: "string", default: dataTableDefaults.rowKey },
    label: { required: false, type: "string" },
    empty: { required: false, type: "string" },
    loading: { required: false, type: "boolean", default: dataTableDefaults.loading },
    error: { required: false, type: "string" },
    showNumbers: { required: false, type: "boolean", default: dataTableDefaults.showNumbers },
    sort: { required: false, type: "J3TableSort" },
    selected: { required: false, type: "readonly J3TableRowKey[]" },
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
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3FilterBarEvents {
  "update:modelValue": [value: string];
  "update:active": [value: J3ChoiceValue | undefined];
  clear: [];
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
  selectable: undefined,
} as const satisfies Partial<J3FilterBarProps>;

export const filterBarMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    filters: { required: false, type: "readonly J3TabsItem[]" },
    active: { required: false, type: "J3ChoiceValue" },
    label: { required: false, type: "string" },
    count: { required: false, type: "number" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    actions: { props: [] },
  },
  events: {
    "update:modelValue": { payload: ["value: string"] },
    "update:active": { payload: ["value: J3ChoiceValue | undefined"] },
    clear: { payload: [] },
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

export interface J3DataTableBridge {
  rows: readonly J3TableRow[];
  rowKeys: readonly J3TableRowKey[];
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

/** Builds visible page numbers and ellipsis gaps matching v1.38 navigation.js:334. */
export function paginationTokens(current: number, pages: number): Array<number | "…"> {
  const nums = [...new Set([1, Math.max(2, current - 1), current, current + 1, pages])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  const out: Array<number | "…"> = [];
  for (let i = 0; i < nums.length; i += 1) {
    const n = nums[i]!;
    if (i > 0 && n - nums[i - 1]! > 1) out.push("…");
    out.push(n);
  }
  return out;
}

/** Sanitizes an explicit positive row height, falling back to `fallback`. */
export function tableWindowRowHeight(value: number | undefined, fallback: number = DATA_TABLE_WINDOW.rowHeight): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : fallback;
}

/** Sanitizes a whole, non-negative overscan row count. */
export function tableWindowOverscan(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value >= 0 ? Math.floor(value) : DATA_TABLE_WINDOW.overscan;
}

/** Find the row containing a pixel, or the first row starting at/after it for an exclusive end. */
export function tableRowAt(offsets: Float64Array, pixel: number, end = false): number {
  let low = 0;
  let high = offsets.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (end ? offsets[mid]! < pixel : offsets[mid + 1]! <= pixel) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** Computes the rendered row window `[start, end)` and top/bottom tbody spacer heights (A57 pattern). */
export function computeTableWindow(input: DataTableWindowInput): DataTableWindow {
  const count = Number.isFinite(input.count) && input.count > 0 ? Math.floor(input.count) : 0;
  if (count <= 0) {
    return { start: 0, end: 0, topSpacer: 0, bottomSpacer: 0, totalHeight: 0 };
  }
  const itemHeight = tableWindowRowHeight(input.rowHeight);
  const overscan = tableWindowOverscan(input.overscan);
  const viewport = Number.isFinite(input.viewport) && input.viewport > 0 ? input.viewport : DATA_TABLE_WINDOW.viewport;
  const rawOffset = Number.isFinite(input.offset) ? input.offset : 0;
  const offsets = input.offsets;
  const totalHeight = offsets?.[count] ?? count * itemHeight;
  const top = Math.min(Math.max(0, rawOffset), Math.max(0, totalHeight - viewport));
  const { start, end } = offsets ? {
    start: Math.max(0, tableRowAt(offsets, top) - overscan),
    end: Math.min(count, tableRowAt(offsets, top + viewport, true) + overscan),
  } : virtualWindow({ count, itemHeight, overscan, offset: top, viewport });
  const topSpacer = offsets?.[start] ?? start * itemHeight;
  const bottomSpacer = Math.max(0, totalHeight - (offsets?.[end] ?? end * itemHeight));
  return { start, end, topSpacer, bottomSpacer, totalHeight };
}

/** Computes the clamped vertical scroll offset that brings logical row `index` into view. */
export function tableRowIndexOffset(
  index: number,
  align: J3VirtualListAlign,
  input: Omit<DataTableWindowInput, "overscan">,
): number {
  const count = Number.isFinite(input.count) && input.count > 0 ? Math.floor(input.count) : 0;
  if (count <= 0) return 0;
  const itemHeight = tableWindowRowHeight(input.rowHeight);
  const viewport = Number.isFinite(input.viewport) && input.viewport > 0 ? input.viewport : DATA_TABLE_WINDOW.viewport;
  const offset = Number.isFinite(input.offset) ? input.offset : 0;
  const row = Math.min(count - 1, Math.max(0, Number.isFinite(index) ? Math.trunc(index) : 0));
  const offsets = input.offsets;
  const max = Math.max(0, (offsets?.[count] ?? count * itemHeight) - viewport);
  const top = offsets?.[row] ?? row * itemHeight;
  const bottom = (offsets?.[row + 1] ?? top + itemHeight) - viewport;
  let to: number;
  if (align === "center") to = (top + bottom) / 2;
  else if (align === "end") to = bottom;
  else if (align === "nearest") to = top < offset ? top : bottom > offset ? bottom : offset;
  else to = top;
  return Math.min(max, Math.max(0, to));
}
