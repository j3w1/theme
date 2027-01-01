<script setup lang="ts">
import { computed, createTextVNode, defineComponent, getCurrentInstance, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, provide, ref, shallowRef, toRaw, useAttrs, watch, type ComponentPublicInstance, type VNode } from "vue";
import { useSelectable } from "../config";
import { matches } from "../metadata/display";
import {
  computeTableWindow,
  DATA_TABLE_WINDOW,
  dataTableDefaults,
  isTableMoneyCell,
  resolveTableMoneyKind,
  SELECT_COLUMN_KEY,
  TABLE_DATATABLE_CONTEXT_KEY,
  tableColumnKey,
  tableColumnLabel,
  tableColumnObject,
  tableColumnTracker,
  tableDefaults,
  tableRowId,
  tableRowIndexOffset,
  tableRowAt,
  tableRowPage,
  tableRowTops,
  tableWindowOverscan,
  tableWindowRowHeight,
  type J3DataTableBridge,
  type J3DataTableEvents,
  type J3DataTableMethods,
  type J3DataTableProps,
  type J3DataTableSlots,
  type J3TableColumn,
  type J3TableRow,
  type J3TableRowKey,
  type J3TableRowWindow,
  type J3TableSort,
} from "../metadata/tables";
import type { J3VirtualListAlign } from "../metadata/virtual-list";
import type { J3ChoiceItem, J3ChoiceValue } from "../primitives/options";
import { useMultiSelect } from "../primitives/multi-select";
import { filterTableRows, formatTableCellText, tableCountText } from "../primitives/table-rules";
import J3Button from "./J3Button.vue";
import J3Checkbox from "./J3Checkbox.vue";
import J3Match from "./J3Match.vue";
import J3Money from "./J3Money.vue";
import J3Pagination from "./J3Pagination.vue";
import J3SearchField from "./J3SearchField.vue";
import J3Select from "./J3Select.vue";
import J3Switch from "./J3Switch.vue";
import J3Table from "./J3Table.vue";
import J3TextField from "./J3TextField.vue";

defineOptions({ name: "J3DataTable" });

export type {
  J3DataTableEvents,
  J3DataTableMethods,
  J3DataTableProps,
  J3DataTableSlots,
} from "../metadata/tables";

// What stays the same while a row without an ID moves: its object, or a token of its own for each further time that
// the same object is listed.
type RowOwner = object;

interface IndexedTableRow {
  row: J3TableRow;
  key: J3TableRowKey;
  owner: RowOwner;
  renderKey: PropertyKey;
  sourceIndex: number;
}

const props = withDefaults(defineProps<J3DataTableProps>(), dataTableDefaults);
const emit = defineEmits<J3DataTableEvents>();
const slots = defineSlots<J3DataTableSlots>();
const attrs = useAttrs();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const rowKeyName = computed(() => props.rowKey ?? tableDefaults.rowKey);
const rootEl = ref<HTMLElement | null>(null);
const pager = ref<ComponentPublicInstance | null>(null);

// Coarse-pointer layout switches only after mount so SSR and initial hydration markup match identically.
const isPhone = ref(false);
let coarseQuery: MediaQueryList | null = null;
const refreshPhone = () => {
  isPhone.value = Boolean(coarseQuery?.matches);
};

const queryState = ref(props.query ?? "");
const page = ref(1);
const sortState = ref<J3TableSort | undefined>(props.sort ? { ...props.sort } : undefined);
const numbersState = ref(Boolean(props.showNumbers));
const filtersState = ref<Record<string, J3ChoiceValue>>({ ...(props.filters ?? {}) });

function sameFilters(
  a: Readonly<Record<string, J3ChoiceValue>>,
  b: Readonly<Record<string, J3ChoiceValue>>,
): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || !Object.is(a[key], b[key])) return false;
  }
  return true;
}

watch(() => props.query, (next) => {
  const normalized = next ?? "";
  if (queryState.value !== normalized) {
    queryState.value = normalized;
    page.value = 1;
  }
});
watch(
  () => props.sort,
  (next) => {
    sortState.value = next ? { ...next } : undefined;
  },
  { deep: true },
);
watch(() => props.showNumbers, (next) => {
  numbersState.value = Boolean(next);
});
watch(
  () => props.filters,
  (next) => {
    const normalized = { ...(next ?? {}) };
    if (!sameFilters(filtersState.value, normalized)) {
      filtersState.value = normalized;
      page.value = 1;
    }
  },
  { deep: true },
);

const sourceColumns = computed<readonly J3TableColumn[]>(() => props.columns ?? []);
const trackColumns = tableColumnTracker();
const columnRenderKeys = computed(() => trackColumns(sourceColumns.value));
const sourceRows = computed<readonly J3TableRow[]>(() => props.rows ?? []);
const selectedList = computed<readonly J3TableRowKey[]>(() => props.selected ?? []);

// A row with an ID is known by that ID. A row without one is known by its object, and by its place among the copies when
// the object is listed more than once; it gets a number as its key. For every key in the selection, and in a report that
// the parent has not answered yet, the table remembers which row was meant. So a key can go to another row without
// taking the tick along, and a number is free again only when nobody means its old row.
type RowRef = RowOwner | J3TableRowKey;

interface RowIdentityState {
  entries: IndexedTableRow[];
  /** The listed row behind each key: its ID, or the owner of a row without one. */
  refByKey: ReadonlyMap<J3TableRowKey, RowRef>;
  keyByOwner: ReadonlyMap<RowOwner, J3TableRowKey>;
  /** The row that each selected key means. A key that no row has had yet is not in here. */
  meaning: ReadonlyMap<J3TableRowKey, RowRef>;
  /** NaN and infinite IDs in an older selection, and the one row that can claim each. */
  nonFinite: ReadonlyMap<number, J3TableRowKey | undefined>;
}

interface SelectionReport {
  keys: readonly J3TableRowKey[];
  meaning: ReadonlyMap<J3TableRowKey, RowRef>;
}

const repeatedRow = new WeakMap<RowOwner, J3TableRow>();
const renderKeyByOwner = new WeakMap<RowOwner, symbol>();
const numberByOwner = new Map<RowOwner, number>();

const rowIdentity = shallowRef<RowIdentityState>({
  entries: [],
  refByKey: new Map(),
  keyByOwner: new Map(),
  meaning: new Map(),
  nonFinite: new Map(),
});

// Reports the parent has not answered, oldest first.
let reports: SelectionReport[] = [];
const REPORT_LIMIT = 20;
// The selection as of the last update, and the rows' keys it stood for.
let knownSelected: readonly J3TableRowKey[] = [];
let shownSelected: readonly J3TableRowKey[] = [];

function sameItems(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
}

function sameKeySet(a: readonly J3TableRowKey[], b: readonly J3TableRowKey[]): boolean {
  if (a.length !== b.length) return false;
  const keys = new Set(a);
  return b.every((id) => keys.has(id));
}

function isOwner(ref: RowRef | undefined): ref is RowOwner {
  return typeof ref === "object";
}

function isRowKey(value: unknown): value is J3TableRowKey {
  return typeof value === "string" || (typeof value === "number" && Number.isFinite(value));
}

// Pair up two lists in order, so that as many equal items as possible match (longest common subsequence).
function alignRows(before: readonly unknown[], after: readonly unknown[]): Map<number, number> {
  const pairs = new Map<number, number>();
  let start = 0;
  let a = before.length;
  let b = after.length;
  while (start < a && start < b && before[start] === after[start]) { pairs.set(start, start); start += 1; }
  while (a > start && b > start && before[a - 1] === after[b - 1]) { a -= 1; b -= 1; pairs.set(b, a); }
  const width = b - start + 1;
  // A very long changed stretch is not worth the time: its repeats then keep their order.
  if ((a - start) * width > 1_000_000) return pairs;
  const best = new Uint32Array((a - start + 1) * width);
  for (let i = a - 1; i >= start; i -= 1) {
    for (let j = b - 1; j >= start; j -= 1) {
      const at = (i - start) * width + j - start;
      best[at] = before[i] === after[j] ? best[at + width + 1]! + 1 : Math.max(best[at + width]!, best[at + 1]!);
    }
  }
  for (let i = start, j = start; i < a && j < b;) {
    const at = (i - start) * width + j - start;
    if (before[i] === after[j]) { pairs.set(j, i); i += 1; j += 1; }
    else if (best[at + width]! >= best[at + 1]!) i += 1;
    else j += 1;
  }
  return pairs;
}

// One owner per listed row. Only an object listed more than once needs work: each of its copies keeps its own owner.
function rowOwners(rows: readonly J3TableRow[], rowKeyProp: string): RowOwner[] {
  const owners: RowOwner[] = rows.map((row) => toRaw(row));
  const previous = rowIdentity.value.entries;
  const now = new Map<J3TableRow, number[]>();
  // Copies that were told apart stay apart when their object gets an ID.
  const apart = new Set(previous.filter(({ row, owner }) => owner !== toRaw(row)).map(({ row }) => toRaw(row)));
  owners.forEach((raw, i) => {
    if (isRowKey(rows[i]![rowKeyProp]) && !apart.has(raw as J3TableRow)) return;
    const at = now.get(raw as J3TableRow);
    if (at) at.push(i);
    else now.set(raw as J3TableRow, [i]);
  });
  const before = new Map<J3TableRow, number[]>();
  previous.forEach(({ row, owner }, i) => {
    const raw = toRaw(row);
    if (owner === raw && !now.has(raw)) return;
    const was = before.get(raw);
    if (was) was.push(i);
    else before.set(raw, [i]);
  });
  let pairs: Map<number, number> | undefined;
  let absent: Map<J3TableRow, RowOwner[]> | undefined;
  for (const [raw, at] of now) {
    const was = (before.get(raw) ?? []).map((i) => previous[i]!.owner);
    if (at.length === 1 && was.every((owner) => owner === raw)) continue;
    if (at.length === was.length && new Set(was).size === was.length) {
      at.forEach((i, nth) => { owners[i] = was[nth]!; });
      continue;
    }
    const token = (row: J3TableRow) => (isRowKey(row[rowKeyProp]) ? row[rowKeyProp] : toRaw(row));
    pairs ??= alignRows(previous.map(({ row }) => token(row)), rows.map(token));
    const taken = new Set<RowOwner>();
    const matched = at.map((i) => {
      const from = pairs!.get(i);
      const owner = from === undefined ? undefined : previous[from]!.owner;
      if (!owner || taken.has(owner)) return undefined;
      taken.add(owner);
      return owner;
    });
    // A copy that returns takes back the owner that is still selected; otherwise it gets a new one.
    if (!absent) {
      absent = new Map();
      const meanings = [rowIdentity.value.meaning, ...reports.map((report) => report.meaning)];
      for (const owner of new Set(meanings.flatMap((meaning) => [...meaning.values()]).filter(isOwner))) {
        const row = repeatedRow.get(owner) ?? (owner as J3TableRow);
        const list = absent.get(row);
        if (list) list.push(owner);
        else absent.set(row, [owner]);
      }
    }
    const spare = [...new Set([...was, ...(absent.get(raw) ?? [])])].filter((owner) => !taken.has(owner));
    at.forEach((i, nth) => {
      const owner = matched[nth] ?? spare.shift() ?? (taken.has(raw) ? {} : raw);
      if (owner !== raw) repeatedRow.set(owner, raw);
      taken.add(owner);
      owners[i] = owner;
    });
  }
  return owners;
}

function renderKeyFor(owner: RowOwner): symbol {
  let key = renderKeyByOwner.get(owner);
  if (!key) renderKeyByOwner.set(owner, key = Symbol("row"));
  return key;
}

// The key that the row behind a selected key has now, or undefined when that row is gone.
function resolveSelected(id: J3TableRowKey): J3TableRowKey | undefined {
  const { meaning, keyByOwner, nonFinite } = rowIdentity.value;
  if (typeof id === "number" && !Number.isFinite(id)) return nonFinite.get(id);
  const ref = meaning.get(id);
  if (ref === undefined) return id;
  return isOwner(ref) ? keyByOwner.get(ref) : ref;
}

function resolveSelection(keys: readonly J3TableRowKey[]): J3TableRowKey[] {
  const resolved = new Set<J3TableRowKey>();
  for (const id of keys) {
    const key = resolveSelected(id);
    if (key !== undefined) resolved.add(key);
  }
  return [...resolved];
}

function reportSelection(keys: readonly J3TableRowKey[]): void {
  const { refByKey, meaning } = rowIdentity.value;
  const means = new Map<J3TableRowKey, RowRef>();
  for (const id of keys) {
    const ref = refByKey.get(id) ?? meaning.get(id);
    if (ref !== undefined) means.set(id, ref);
  }
  reports.push({ keys, meaning: means });
  if (reports.length > REPORT_LIMIT) reports.shift();
  emit("update:selected", keys as J3TableRowKey[]);
}

// `together`: the parent set a new selection in the same update, so its keys mean the new rows first.
function recomputeRowIdentity(together = false): void {
  const sourceIndexes: number[] = [];
  const rows = sourceRows.value.filter((row, i) => row && sourceIndexes.push(i));
  const rowKeyProp = rowKeyName.value;
  const previous = rowIdentity.value;
  const owners = rowOwners(rows, rowKeyProp);
  const listed = new Set(owners);

  // The keys and owners that somebody still means. New rows get none of these.
  const reserved = new Set<J3TableRowKey>();
  const meant = new Set<RowOwner>();
  for (const meaning of [...(together ? [] : [previous.meaning]), ...reports.map((report) => report.meaning)]) {
    for (const [id, ref] of meaning) {
      reserved.add(id);
      if (isOwner(ref)) meant.add(ref);
    }
  }

  // The first rows are the ones that the selection was made for, so the next free number may be a selected one. It may
  // not while an earlier row still holds a key: that shifts the numbers, and a row would get another one's tick.
  // Nobody means a number from before then, so every row is numbered by its place, also one that returns.
  const firstRows = !previous.entries.length && !reserved.size;
  if (firstRows) numberByOwner.clear();

  // IDs come first. A row without an ID keeps its number unless an ID claims it.
  const taken = new Set<J3TableRowKey>();
  const withId = new Set<RowOwner>();
  rows.forEach((row, i) => {
    const id = row[rowKeyProp];
    if (!isRowKey(id)) return;
    taken.add(id);
    withId.add(owners[i]!);
  });
  for (const [owner, number] of numberByOwner) {
    if (withId.has(owner) || taken.has(number) || !(listed.has(owner) || meant.has(owner))) numberByOwner.delete(owner);
  }
  for (const number of numberByOwner.values()) taken.add(number);

  const selectedKeys = new Set(knownSelected);
  const refByKey = new Map<J3TableRowKey, RowRef>();
  const keyByOwner = new Map<RowOwner, J3TableRowKey>();
  const nonFinite = new Map<number, J3TableRowKey | undefined>();
  let free = 0;
  const entries: IndexedTableRow[] = rows.map((row, i) => {
    const sourceIndex = sourceIndexes[i]!;
    const owner = owners[i]!;
    const id = row[rowKeyProp];
    if (isRowKey(id)) {
      refByKey.set(id, id);
      keyByOwner.set(owner, id);
      return { row, key: id, sourceIndex, owner, renderKey: id };
    }
    let number = numberByOwner.get(owner);
    if (number === undefined) {
      number = sourceIndex;
      if (taken.has(number) || reserved.has(number)) {
        while (taken.has(free) || reserved.has(free) || (!firstRows && selectedKeys.has(free))) free += 1;
        number = free;
      }
      taken.add(number);
      numberByOwner.set(owner, number);
    }
    refByKey.set(number, owner);
    keyByOwner.set(owner, number);
    if (typeof id === "number") nonFinite.set(id, nonFinite.has(id) ? undefined : number);
    return { row, key: number, sourceIndex, owner, renderKey: renderKeyFor(owner) };
  });

  // A listed row that lost its ID is still the row that the ID meant.
  const lostIds = new Map<J3TableRowKey, RowOwner>();
  for (const { key, owner, renderKey } of previous.entries) {
    if (typeof renderKey === "symbol" || refByKey.get(key) === key || lostIds.has(key)) continue;
    if (listed.has(owner) && !withId.has(owner)) lostIds.set(key, owner);
  }
  const current = (ref: RowRef): RowRef => {
    if (isOwner(ref)) return withId.has(ref) ? keyByOwner.get(ref)! : ref;
    return lostIds.get(ref) ?? ref;
  };

  const meaning = new Map<J3TableRowKey, RowRef>();
  for (const id of knownSelected) {
    const before = previous.meaning.get(id);
    // A new selection for an empty list means the rows that come next, not the ones that left.
    const ref = together ? refByKey.get(id) ?? (rows.length ? before : undefined) : before ?? refByKey.get(id);
    if (ref !== undefined) meaning.set(id, current(ref));
  }
  reports = reports.map((report) => ({
    keys: report.keys,
    meaning: new Map([...report.meaning].map(([id, ref]) => [id, current(ref)])),
  }));

  rowIdentity.value = { entries, refByKey, keyByOwner, meaning, nonFinite };
}

// The parent changed only the selection, on its own account.
function readSelection(next: readonly J3TableRowKey[]): Map<J3TableRowKey, RowRef> {
  const { entries, meaning, refByKey } = rowIdentity.value;
  const keys = new Set(next);
  const means = new Map<J3TableRowKey, RowRef>();
  // With no rows listed, the keys mean the rows that come next.
  if (!entries.length) return means;
  for (const id of next) {
    // A key that was there before still means its row, unless that row is now also selected under its new key.
    const key = meaning.has(id) ? resolveSelected(id) : id;
    const kept = key === undefined || Object.is(key, id) || !keys.has(key);
    const ref = (kept ? meaning.get(id) : undefined) ?? refByKey.get(id);
    if (ref !== undefined) means.set(id, ref);
  }
  return means;
}

// Once per update, not per write: halfway through an in-place sort or swap the same row is listed twice.
watch(
  [
    () => [rowKeyName.value, ...(props.rows ?? []).flatMap((row) => [row, row?.[rowKeyName.value]])] as unknown[],
    () => [props.selected, ...(props.selected ?? [])] as unknown[],
  ],
  ([rows, selection], [rowsBefore, selectionBefore]) => {
    const next = [...(props.selected ?? [])];
    if (!rowsBefore || !selectionBefore) {
      knownSelected = next;
      recomputeRowIdentity();
      shownSelected = resolveSelection(next);
      return;
    }
    const rowsChanged = !sameItems(rows, rowsBefore);
    const keysChanged = !sameItems(next, knownSelected);
    // Many apps pass a fresh copy of the same selection on every render. A copy says nothing new, unless it answers the
    // last report, which can have the same keys.
    const copied = !keysChanged && !sameItems(selection, selectionBefore);
    const last = reports.length - 1;
    let answered = -1;
    if (keysChanged) {
      for (let i = last; i >= 0 && answered < 0; i -= 1) if (sameKeySet(next, reports[i]!.keys)) answered = i;
    } else if (copied && last >= 0 && sameKeySet(next, reports[last]!.keys)) answered = last;
    const isAnswer = answered >= 0;
    const together = rowsChanged && keysChanged && !isAnswer;
    if (isAnswer) {
      // An answer means the rows of its report, whatever happened to the rows since.
      rowIdentity.value = { ...rowIdentity.value, meaning: reports[answered]!.meaning };
      reports = reports.slice(answered + 1);
    } else if (keysChanged) {
      if (!together) rowIdentity.value = { ...rowIdentity.value, meaning: readSelection(next) };
      reports = [];
    }
    knownSelected = next;
    if (rowsChanged) recomputeRowIdentity(together);

    const resolved = resolveSelection(next);
    const moved = rowsChanged && !sameItems(resolved, shownSelected);
    // An empty list is often one that is loading: it says nothing about the ticked rows yet.
    if (!rowIdentity.value.entries.length) {
      if (keysChanged || isAnswer) shownSelected = next;
      return;
    }
    shownSelected = resolved;
    if (!isAnswer && !moved) return;
    // Say nothing when the parent already has these keys, or when it still has a newer report to answer.
    if (sameItems(resolved, next) ? isAnswer || !reports.length : isAnswer && reports.length) return;
    reportSelection(resolved);
  },
  { immediate: true },
);

const indexedSourceRows = computed<IndexedTableRow[]>(() => rowIdentity.value.entries);

const disabledRowKeySet = computed<ReadonlySet<J3TableRowKey>>(() => {
  const disabled = new Set<J3TableRowKey>();
  for (const entry of indexedSourceRows.value) {
    if (entry.row.disabled) disabled.add(entry.key);
  }
  return disabled;
});

const inlineFilters = computed(() =>
  Boolean(props.filterable && sourceColumns.value.some((col) => Boolean(tableColumnObject(col)?.filter))),
);

const hasActiveFilter = computed(() =>
  Boolean(queryState.value.trim()) ||
  Object.values(filtersState.value).some((value) => value !== null && value !== undefined && value !== ""),
);

const processedEntries = computed<IndexedTableRow[]>(() => {
  let list = filterTableRows(indexedSourceRows.value, queryState.value, ({ row }) =>
    Object.values(row)
      .filter((v) => v !== null && v !== undefined && typeof v !== "object")
      .join(" "),
  );

  if (inlineFilters.value) {
    for (const col of sourceColumns.value) {
      const obj = tableColumnObject(col);
      if (!obj?.filter) continue;
      const key = tableColumnKey(col);
      const filterValue = filtersState.value[key];
      if (filterValue == null || filterValue === "") continue;
      if (Array.isArray(obj.filter)) {
        // Preserve strict value identity matching J3Select and v1.38 data.js:59 (review a2.7).
        list = list.filter(({ row }) => Object.is(row[key], filterValue));
      } else {
        list = list.filter(({ row }) => matches(String(row[key] ?? ""), String(filterValue), true));
      }
    }
  }

  const activeSort = sortState.value;
  if (activeSort?.key) {
    const sortKey = activeSort.key;
    const factor = activeSort.direction === "desc" ? -1 : 1;
    list = list.slice().sort((a, b) => {
      const left = a.row[sortKey];
      const right = b.row[sortKey];
      // The numeric option of localeCompare compares runs of digits, so it misplaces decimals and minus signs.
      if (Number.isFinite(left) && Number.isFinite(right)) return (Number(left) - Number(right)) * factor;
      return String(left ?? "").localeCompare(String(right ?? ""), undefined, { numeric: true }) * factor;
    });
  }
  return list;
});

const processedRowKeys = computed<J3TableRowKey[]>(() => processedEntries.value.map((entry) => entry.key));
const processedRowKeySet = computed<ReadonlySet<J3TableRowKey>>(() => new Set(processedRowKeys.value));

// Active selection excludes disabled rows, resolves displaced fallback keys, and (per D-100) never silently retains
// rows hidden by an active filter.
const activeSelectedList = computed<J3TableRowKey[]>(() => {
  const out: J3TableRowKey[] = [];
  const seen = new Set<J3TableRowKey>();
  const filterHidden = hasActiveFilter.value && Boolean(props.rows?.length);
  for (const id of selectedList.value) {
    const resolved = resolveSelected(id);
    if (resolved === undefined || disabledRowKeySet.value.has(resolved) || seen.has(resolved)) continue;
    if (filterHidden && !processedRowKeySet.value.has(resolved)) continue;
    seen.add(resolved);
    out.push(resolved);
  }
  return out;
});

const activeSelectedSet = computed(() => new Set(activeSelectedList.value));

const validPageSize = computed(() =>
  typeof props.pageSize === "number" && Number.isFinite(props.pageSize) && props.pageSize > 0
    ? Math.floor(props.pageSize)
    : 0,
);

const totalPages = computed(() =>
  validPageSize.value ? Math.max(1, Math.ceil(processedEntries.value.length / validPageSize.value)) : 1,
);

watch(totalPages, (pagesCount) => {
  page.value = Math.min(Math.max(1, pagesCount), Math.max(1, page.value));
});

const visibleEntries = computed<IndexedTableRow[]>(() => {
  if (!validPageSize.value) return processedEntries.value;
  const start = isPhone.value ? 0 : (page.value - 1) * validPageSize.value;
  const end = page.value * validPageSize.value;
  return processedEntries.value.slice(start, end);
});

// The arrays handed to this table's own J3Table; a table inside a slot never gets the window.
const ownRows = new WeakSet<readonly J3TableRow[]>();
const visibleRows = computed<J3TableRow[]>(() => {
  const rows = visibleEntries.value.map((entry) => entry.row);
  ownRows.add(rows);
  return rows;
});
const visibleRowKeys = computed<J3TableRowKey[]>(() => visibleEntries.value.map((entry) => entry.key));

// Row windowing (Analyst A57) removes rows from the DOM, so it is limited to read-only tables whose rows the
// application identifies. When either is in doubt J3Table renders every row, as it does without windowing.
const hasStableIds = computed(() => {
  if (!props.rowKey) return false;
  const seen = new Set<unknown>();
  return visibleRows.value.every((row) => {
    const id = row[rowKeyName.value];
    if (id === "" || (typeof id !== "string" && !Number.isFinite(id)) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
});

const ownTable = () => rootEl.value?.querySelector<HTMLTableElement>(":scope > .j3-data-table-table table.j3-table");

// Custom cells, or anything that is or might be editable here. Once seen, the table keeps all its rows for good.
const mayHoldEdits = ref(false);
// Plain cells then get the guarded renderer (CellText), unless it was typing that gave the table away: changing the
// renderer at that point would itself redraw the edited cell.
const guardCells = ref(false);
let typing = false;
function checkEditing(): void {
  if (mayHoldEdits.value) return;
  const body = ownTable()?.tBodies[0] ?? rootEl.value;
  mayHoldEdits.value = Boolean(
    slots.cell || (attrs.contenteditable ?? attrs.contentEditable) !== undefined ||
    (body && (
      body.isContentEditable || body.closest("[contenteditable]") || body.getRootNode() instanceof ShadowRoot ||
      document.designMode === "on" ||
      body.querySelector("tr[contenteditable], tr:not(.j3-table-empty-row) > td :is([contenteditable], input, textarea, select), td[contenteditable]")
    )),
  );
  guardCells.value = mayHoldEdits.value && !typing;
}
checkEditing();
onBeforeUpdate(checkEditing);

// Typing is the last chance to notice a table that was moved into an editable place.
function onDocumentInput(event: Event): void {
  const body = ownTable()?.tBodies[0];
  const target = event.target as Node;
  if (body?.contains(target)) mayHoldEdits.value ||= !(target as Element).closest?.(".j3-table-empty-row");
  else if (body && target.contains(body)) {
    typing = true;
    checkEditing();
    typing = false;
  }
}

const canWindow = computed(() =>
  props.virtual !== false && !mayHoldEdits.value && !props.stack && !props.loading && !props.error && hasStableIds.value,
);
const windowed = computed(() => {
  const count = visibleRows.value.length;
  return canWindow.value && count > (props.virtual ? 0 : DATA_TABLE_WINDOW.threshold);
});

// Before the first measurement, and on the server, the window uses the height and rowHeight props or their defaults.
const scrollOffset = ref(0);
const measured = ref({ viewport: 0, header: 0, row: 0, layout: "" });
// The measured rows that are not as tall as the estimate, which stands for every other row.
const rowHeights = shallowRef<ReadonlyMap<J3TableRowKey, number>>(new Map());
const canSelect = computed(() => Boolean(props.multiSelect || props.selectRows));
let selfSelectionUpdate = false;
const ms = useMultiSelect<J3TableRowKey>({
  enabled: () => canSelect.value,
  keys: () => processedRowKeys.value,
  disabledKeys: () => disabledRowKeySet.value,
  modelValue: () => activeSelectedList.value,
  pruneWhen: () => hasActiveFilter.value && Boolean(props.rows?.length),
  onChange: (next) => {
    selfSelectionUpdate = true;
    reportSelection(next);
    void nextTick(() => {
      selfSelectionUpdate = false;
    });
  },
});

watch(activeSelectedList, (next) => {
  if (!next.length && !selfSelectionUpdate) ms.selecting.value = false;
});

// D-100: when multiSelect/selectRows is on and a filter hides previously selected rows (including on initial mount),
// emit update:selected with hidden rows pruned and announce the updated count so the parent never holds hidden rows.
watch(
  [canSelect, hasActiveFilter, processedRowKeySet, selectedList],
  ([enabled, filtered, allowed, current]) => {
    if (!enabled || !filtered || !props.rows?.length) return;
    const hasHidden = current.some((id) => {
      const resolved = resolveSelected(id);
      return resolved !== undefined && !disabledRowKeySet.value.has(resolved) && !allowed.has(resolved);
    });
    if (!hasHidden) return;
    const next = activeSelectedList.value;
    reportSelection(next);
    ms.announcement.value = `${next.length} selected`;
  },
  { immediate: true },
);

const maxHeight = computed(() => tableWindowRowHeight(props.height, DATA_TABLE_WINDOW.viewport));
const rowSize = computed(() => measured.value.row || tableWindowRowHeight(
  props.rowHeight, canSelect.value ? DATA_TABLE_WINDOW.selectableRowHeight : DATA_TABLE_WINDOW.rowHeight,
));
const bodyHeight = computed(() =>
  Math.max(rowSize.value, (measured.value.viewport || maxHeight.value) - measured.value.header),
);
const windowStyle = computed(() => windowed.value
  ? {
    "--_j3-table-height": `${maxHeight.value}px`,
    "--_j3-table-header": `${measured.value.header}px`,
  }
  : undefined);

// The focused row, and the row keyboard navigation moves to, stay rendered while they are outside the window.
const pinnedKeys = ref<readonly J3TableRowKey[]>([]);
const pinnedIndexes = computed(() => pinnedKeys.value
  .map((key) => visibleRowKeys.value.indexOf(key)).filter((index) => index >= 0).sort((a, b) => a - b));

const rowTops = computed(() => {
  const keys = visibleRowKeys.value;
  const known = rowHeights.value;
  return tableRowTops(keys.length, rowSize.value, (i) => known.get(keys[i]!));
});
const rowGeometry = () => ({
  count: visibleRows.value.length, rowHeight: rowSize.value, tops: rowTops.value, offset: scrollOffset.value, viewport: bodyHeight.value,
});

const rowWindow = computed<J3TableRowWindow | undefined>(() => {
  if (!windowed.value) return undefined;
  const rows = visibleRows.value;
  const { start, end, topSpacer, bottomSpacer } = computeTableWindow({ ...rowGeometry(), overscan: tableWindowOverscan(props.overscan) });
  const pin = (index: number) => ({ row: rows[index]!, index, pinned: true });
  return {
    rows: [
      ...pinnedIndexes.value.filter((index) => index < start).map(pin),
      ...rows.slice(start, end).map((row, i) => ({ row, index: start + i, pinned: false })),
      ...pinnedIndexes.value.filter((index) => index >= end).map(pin),
    ],
    topSpacer,
    bottomSpacer,
    rowCount: rows.length,
    headerRows: inlineFilters.value ? 2 : 1,
  };
});
// Runs before the changed window renders, so a table that became editable never drops a row.
watch(rowWindow, checkEditing);

const tableBridge = computed<J3DataTableBridge>(() => ({
  rows: visibleRows.value,
  rowKeys: visibleRowKeys.value,
  renderKeys: visibleEntries.value.map((entry) => entry.renderKey),
  windowFor: (rows) => (ownRows.has(rows) ? rowWindow.value : undefined),
  multiSelect: canSelect.value
    ? {
      enabled: true,
      selecting: ms.selecting.value,
      onRowClick: ms.onRowClick,
      onRowKeydown: ms.onRowKeydown,
      onRowPointerDown: ms.onRowPointerDown,
      onRowPointerMove: ms.onRowPointerMove,
      cancelHold: ms.cancelHold,
      onRowContextMenu: ms.onRowContextMenu,
    }
    : undefined,
}));

provide(TABLE_DATATABLE_CONTEXT_KEY, tableBridge);

const scrollView = () => ownTable()?.closest<HTMLElement>(".j3-scroll-area-viewport");

// The keys of the rows in the DOM. A sort or filter changes visibleRows before the DOM follows.
let renderedKeys: readonly J3TableRowKey[] = [];
// Where the view stands while a correction of its position waits to be written.
let correctedFrom: number | undefined;

function measure(): void {
  const view = scrollView();
  if (!windowed.value || !view) return;
  // Rows lower than expected shorten the content, and the browser then moves the view up to the new end by itself.
  const cutFrom = (top: number) => view.scrollTop < top && view.scrollTop >= view.scrollHeight - view.clientHeight - 1;
  const from = view.scrollTop;
  // The corrected window is measured again before the correction is written: only another scroll replaces it.
  const expected = correctedFrom ?? scrollOffset.value;
  const moved = from !== expected && !cutFrom(expected);
  if (moved) scrollOffset.value = from;
  if (correctedFrom !== undefined) correctedFrom = moved ? undefined : from;
  const table = ownTable()!;
  // The computed height is in the table's own pixels: a rect also has the zoom or scale of every parent in it.
  const height = (el?: Element | null) =>
    el ? Number.parseFloat(getComputedStyle(el).height) || el.getBoundingClientRect().height : 0;
  const seen = Array.from(
    table.querySelectorAll<HTMLElement>(".j3-data-table-row:not(.j3-data-table-row--pinned)"),
    (el) => [renderedKeys[Number(el.dataset.rowIndex)]!, height(el)] as const,
  ).filter(([, tall]) => tall);
  const now = measured.value;
  // Another text size or width makes every known height wrong; the rows of this window then give the usual height again.
  const layout = `${getComputedStyle(table).fontSize} ${view.clientWidth}`;
  const fresh = seen.length > 0 && layout !== now.layout;
  const row = fresh ? seen.map(([, tall]) => tall).sort((a, b) => a - b)[seen.length >> 1]! : now.row;
  const next = { viewport: view.clientHeight, header: height(table.tHead), row, layout: fresh ? layout : now.layout };
  const known = fresh ? new Map<J3TableRowKey, number>() : rowHeights.value;
  // Differences below a twentieth of a pixel are rounding.
  const other = seen.filter(([key, tall]) => Math.abs(tall - (known.get(key) ?? row)) > 0.05);
  const top = scrollOffset.value;
  const before = rowTops.value;
  const end = before.at(-1)! - bodyHeight.value;
  if (fresh || next.viewport !== now.viewport || next.header !== now.header) measured.value = next;
  if (!fresh && !other.length) return;
  rowHeights.value = new Map([...known, ...other]);
  // Rows above the view that turn out taller or lower must not move what is in view, and the end stays the end.
  const at = tableRowAt(before, top);
  // The first rows, also those from the server, already stand at their real heights: there the view keeps its place.
  const first = !now.layout;
  const atEnd = first ? top > 0 && top >= view.scrollHeight - view.clientHeight - 1 : end > 0 && top >= end - 1;
  scrollOffset.value = Math.max(0, atEnd
    ? rowTops.value.at(-1)! - bodyHeight.value
    : first ? top : top + rowTops.value[at]! - before[at]!);
  // Scroll once the spacers have their new height, still before the browser paints. A scroll or focus made since then wins.
  correctedFrom = from;
  void nextTick(() => {
    const start = correctedFrom;
    correctedFrom = undefined;
    if (start !== undefined && (view.scrollTop === start || cutFrom(start))) setScrollTop(scrollOffset.value);
  });
}

// Newly rendered rows are measured before they are painted.
watch(rowWindow, () => {
  renderedKeys = visibleRowKeys.value;
  measure();
}, { flush: "post" });

function onScroll(event: Event): void {
  if (windowed.value && event.target === scrollView()) scrollOffset.value = (event.target as HTMLElement).scrollTop;
}

function setScrollTop(top: number): void {
  const view = windowed.value && scrollView();
  if (!view) return;
  view.scrollTop = top;
  scrollOffset.value = view.scrollTop;
}

function scrollToIndex(index: number, align: J3VirtualListAlign = "start", tries = 10): void {
  if (!windowed.value) {
    const at = Math.min(visibleRows.value.length - 1, Math.max(0, Math.trunc(index) || 0));
    ownTable()?.tBodies[0]?.children[at]?.scrollIntoView({ block: align });
    return;
  }
  const known = rowHeights.value;
  measure();
  setScrollTop(tableRowIndexOffset(index, align, rowGeometry()));
  // Rows that only now render can have another height than expected. Go again once the spacers have the new height.
  void nextTick(() => {
    measure();
    if (tries && rowHeights.value !== known) void nextTick(() => scrollToIndex(index, align, tries - 1));
  });
}

function rowIndexOf(target: EventTarget | null): number {
  const row = target instanceof Element ? target.closest<HTMLTableRowElement>("tbody > tr") : null;
  if (!row || row.closest("table") !== ownTable()) return -1;
  return Number(row.dataset.rowIndex ?? row.sectionRowIndex);
}

function onFocusin(event: FocusEvent): void {
  const key = visibleRowKeys.value[rowIndexOf(event.target)];
  pinnedKeys.value = key === undefined ? [] : [key];
}

function onFocusout(): void {
  // Wait until focus has settled: moving a row in the DOM can drop its focus before it is returned below.
  void nextTick(() => {
    if (rowIndexOf(document.activeElement) < 0) pinnedKeys.value = [];
  });
}

// An update can move the focused control, which drops its focus, or remove it. Give focus back to a moved control with
// its text selection; when a row or its action is gone, hand focus to the toolbar. Focus that went elsewhere stays there.
let focused: { el: HTMLElement; inBody: boolean; value: string | undefined; caret: Parameters<HTMLInputElement["setSelectionRange"]> | null } | null = null;
onBeforeUpdate(() => {
  const el = document.activeElement as HTMLElement | null;
  const table = ownTable();
  if (!el || !table?.contains(el)) { focused = null; return; }
  const { selectionStart: start, selectionEnd: end, selectionDirection: direction } = el as HTMLInputElement;
  focused = {
    el,
    inBody: Boolean(table.tBodies[0]?.contains(el)),
    value: (el as HTMLInputElement).value,
    caret: typeof start === "number" ? [start, end, direction ?? undefined] : null,
  };
});
function restoreFocus(): void {
  const last = focused;
  focused = null;
  if (!last) return;
  const { value, selectionStart } = last.el as HTMLInputElement;
  if (document.activeElement === last.el && last.caret && value !== last.value &&
    selectionStart === value.length && last.caret[0] !== last.value?.length) {
    // The browser moves the caret to the end when the parent sets a new value.
    (last.el as HTMLInputElement).setSelectionRange(...last.caret);
  }
  if (document.activeElement !== document.body) return;
  if (last.el.isConnected) {
    last.el.focus({ preventScroll: true });
    if (last.caret) (last.el as HTMLInputElement).setSelectionRange(...last.caret);
  } else if (last.inBody) {
    rootEl.value?.querySelector<HTMLElement>(":scope > .j3-data-table-toolbar > .j3-switch")?.focus({ preventScroll: true });
  }
}
onUpdated(restoreFocus);

// Keep the focused row in view after a sort or when windowing starts.
const sortOrder = computed(() => `${sortState.value?.direction} ${sortState.value?.key}`);
watch([visibleRows, windowed, sortOrder], ([, isWindowed, order], [, wasWindowed, previousOrder]) => {
  restoreFocus();
  const index = rowIndexOf(document.activeElement);
  if (index >= 0 && isWindowed && (!wasWindowed || order !== previousOrder)) scrollToIndex(index, "nearest");
}, { flush: "post" });

function onKeydown(event: KeyboardEvent): void {
  if (ms.onContainerKeydown(event)) return;
  const index = windowed.value ? rowIndexOf(event.target) : -1;
  if (index < 0 || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === " " || event.key === "Enter") return scrollToIndex(index, "nearest");
  const last = visibleRows.value.length - 1;
  const moves: Record<string, number> = {
    ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: last,
    PageDown: tableRowPage(index, bodyHeight.value, rowGeometry()), PageUp: tableRowPage(index, -bodyHeight.value, rowGeometry()),
  };
  const wanted = moves[event.key];
  if (wanted === undefined) return;
  event.preventDefault();
  const step = event.key === "Home" || wanted > index && event.key !== "End" ? 1 : -1;
  const from = Math.min(last, Math.max(0, wanted));
  const enabled = (start: number, by: number) => {
    let i = start;
    while (visibleRows.value[i]?.disabled) i += by;
    return visibleRows.value[i] ? i : -1;
  };
  const target = [enabled(from, step), enabled(from, -step)].find((i) => i >= 0) ?? index;
  pinnedKeys.value = [visibleRowKeys.value[index]!, visibleRowKeys.value[target]!];
  scrollToIndex(target, "nearest");
  void nextTick(() => ownTable()
    ?.querySelector<HTMLElement>(`[data-row-index="${target}"] .j3-checkbox-control`)?.focus({ preventScroll: true }));
}

let resizeObserver: ResizeObserver | undefined;
let editingObserver: MutationObserver | undefined;
function observeWindow(): void {
  resizeObserver?.disconnect();
  if (!windowed.value) return;
  renderedKeys = visibleRowKeys.value;
  // Scrolling is not followed while the table is not windowed, or before it hydrates.
  scrollOffset.value = scrollView()?.scrollTop ?? 0;
  measure();
  if (typeof ResizeObserver !== "function") return;
  resizeObserver = new ResizeObserver(measure);
  for (const el of [scrollView(), ownTable(), ownTable()?.tHead]) if (el) resizeObserver.observe(el);
}
watch(windowed, observeWindow, { flush: "post" });

onMounted(() => {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    coarseQuery = window.matchMedia("(pointer: coarse)");
    refreshPhone();
    coarseQuery.addEventListener("change", refreshPhone);
  }
  checkEditing();
  editingObserver = new MutationObserver(checkEditing);
  editingObserver.observe(document, { subtree: true, attributes: true, attributeFilter: ["contenteditable"] });
  document.addEventListener("input", onDocumentInput, true);
  observeWindow();
});

onBeforeUnmount(() => {
  coarseQuery?.removeEventListener("change", refreshPhone);
  editingObserver?.disconnect();
  document.removeEventListener("input", onDocumentInput, true);
  resizeObserver?.disconnect();
});

const tableColumns = computed<J3TableColumn[]>(() => {
  const mapped: J3TableColumn[] = sourceColumns.value.map((col) => {
    const key = tableColumnKey(col);
    const ariaSort = sortState.value?.key === key
      ? (sortState.value.direction === "asc" ? "ascending" : "descending")
      : undefined;
    if (typeof col !== "object" || col === null) {
      return ariaSort ? { key: String(col), label: String(col), ariaSort } : col;
    }
    return { ...col, ariaSort };
  });
  return canSelect.value ? [{ key: SELECT_COLUMN_KEY, label: "" }, ...mapped] : mapped;
});

const enabledRowIds = computed<J3TableRowKey[]>(() =>
  processedEntries.value.flatMap((entry) => (entry.row.disabled ? [] : [entry.key])),
);

const selectedEnabledCount = computed(() =>
  enabledRowIds.value.filter((id) => activeSelectedSet.value.has(id)).length,
);

const allSelected = computed(
  () => enabledRowIds.value.length > 0 && selectedEnabledCount.value === enabledRowIds.value.length,
);

const someSelected = computed(
  () => selectedEnabledCount.value > 0 && selectedEnabledCount.value < enabledRowIds.value.length,
);

const bulkCountLabel = computed(() => tableCountText(activeSelectedList.value.length, "selected item"));

const showPagination = computed(() => !props.loading && !props.error && totalPages.value > 1);

function entryKeyAt(row: J3TableRow, localIndex: number): J3TableRowKey {
  return visibleEntries.value[localIndex]?.key ?? tableRowId(row, rowKeyName.value, localIndex);
}

function setQuery(next: string): void {
  queryState.value = next;
  page.value = 1;
  setScrollTop(0);
  emit("update:query", next);
}

function setFilter(key: string, value: J3ChoiceValue): void {
  const next = { ...filtersState.value, [key]: value };
  filtersState.value = next;
  page.value = 1;
  setScrollTop(0);
  emit("update:filters", next);
}

function setSort(key: string): void {
  const next: J3TableSort = {
    key,
    direction: sortState.value?.key === key && sortState.value.direction === "asc" ? "desc" : "asc",
  };
  sortState.value = next;
  setScrollTop(0);
  emit("update:sort", next);
}

function clearSelection(): void {
  ms.clear();
}

function setPage(next: number): void {
  const clamped = Math.min(totalPages.value, Math.max(1, next));
  const shown = visibleRows.value.length;
  const wasWindowed = windowed.value;
  page.value = clamped;
  if (!isPhone.value) setScrollTop(0);
  else if (!wasWindowed && windowed.value) {
    // Load more keeps its place. When the new rows start windowing, show where they join the old ones.
    void nextTick(() => {
      scrollToIndex(shown, "center");
      scrollView()?.scrollIntoView?.({ block: "center" });
    });
  }
  // Previous and Next go disabled on the first and last page, so focus moves to the current page's button.
  if (clamped <= 1 || clamped >= totalPages.value) {
    void nextTick(() => {
      (pager.value?.$el as HTMLElement | undefined)?.querySelector<HTMLElement>('.j3-pagination-page[aria-current="page"]')?.focus();
    });
  }
}

function isColumnFilterOptions(col: J3TableColumn): readonly J3ChoiceItem[] | null {
  const filter = tableColumnObject(col)?.filter;
  return Array.isArray(filter) ? filter : null;
}

function isColumnFilterText(col: J3TableColumn): boolean {
  const filter = tableColumnObject(col)?.filter;
  return Boolean(filter) && !Array.isArray(filter);
}

function selectFilterOptions(options: readonly J3ChoiceItem[]): J3ChoiceItem[] {
  return [{ label: "Any", value: "" }, ...options];
}

function sortHeaderText(col: J3TableColumn): string {
  const obj = tableColumnObject(col);
  const key = tableColumnKey(col);
  const text = tableColumnLabel(col);
  const arrow = sortState.value?.key === key ? (sortState.value.direction === "asc" ? "↑" : "↓") : "";
  if (!arrow) return text;
  return obj?.numeric ? `${arrow} ${text}` : `${text} ${arrow}`;
}

function isColumnSortable(col: J3TableColumn): boolean {
  return tableColumnObject(col)?.sortable !== false;
}

function cellQuery(col: J3TableColumn): string {
  const key = tableColumnKey(col);
  const colFilter = filtersState.value[key];
  return String(queryState.value || (colFilter != null ? colFilter : ""));
}

function createHighlight(query: string): (value: unknown) => VNode {
  return (value: unknown) => {
    const text = value == null || value === "" ? "—" : String(value);
    return h(J3Match, { text, query, selectable: resolvedSelectable.value });
  };
}

// In an editable table, a cell that someone edited in place stays exactly as they left it, whatever the search does next.
const CellText = defineComponent({
  props: { text: { type: String, required: true }, query: { type: String, required: true } },
  setup(cell) {
    const self = getCurrentInstance()!;
    let td: HTMLElement | null = null;
    let drawn = "";
    let shown = { text: cell.text, query: cell.query };
    let edited = false;
    const remember = () => {
      if (edited) return;
      td = (self.subTree.el as Node | null)?.parentElement ?? null;
      drawn = td?.innerHTML ?? "";
    };
    onMounted(remember);
    onUpdated(remember);
    return () => {
      const next = { text: cell.text, query: cell.query };
      edited = mayHoldEdits.value && td !== null && td.innerHTML !== drawn;
      if (!edited) shown = next;
      return shown.query
        ? h(J3Match, { ...shown, selectable: resolvedSelectable.value })
        : createTextVNode(shown.text);
    };
  },
});

function resolveCurrency(col: J3TableColumn, row: J3TableRow): string {
  if (typeof row.currency === "string" && row.currency) return row.currency;
  return tableColumnObject(col)?.currency || "USD";
}

defineExpose<J3DataTableMethods>({ measure, scrollToIndex });
</script>

<template>
  <div
    ref="rootEl"
    :class="['j3-data-table', { 'j3-data-table--interactive': canSelect }]"
    data-j3-cmp="J3DataTable"
    :data-j3-selectable="String(resolvedSelectable)"
    @scroll.capture.passive="onScroll"
    @focusin="onFocusin"
    @focusout="onFocusout"
    @keydown="onKeydown"
  >
    <div v-if="(filterable && !inlineFilters) || showNumbersToggle || slots.actions" class="j3-data-table-toolbar">
      <J3SearchField
        v-if="filterable && !inlineFilters"
        :model-value="queryState"
        label="Filter rows"
        placeholder="Filter rows"
        :count="processedEntries.length"
        :selectable="resolvedSelectable"
        @update:model-value="setQuery"
      />
      <J3Switch
        v-if="showNumbersToggle"
        :model-value="numbersState"
        label="Show numbers"
        :selectable="resolvedSelectable"
        @update:model-value="numbersState = $event"
      />
      <slot name="actions" />
    </div>

    <span v-if="canSelect" class="j3-ms-sr" role="status" aria-live="polite" aria-atomic="true">{{ ms.announcement.value }}</span>

    <div v-if="canSelect && (activeSelectedList.length || ms.selecting.value)" class="j3-data-table-bulk">
      <span class="j3-data-table-bulk-count">{{ bulkCountLabel }}</span>
      <slot v-if="slots.selectionActions" name="selectionActions" :selected="activeSelectedList" :clear="clearSelection" />
      <slot v-else name="bulk" :selected="activeSelectedList">
        <J3Button
          class="j3-data-table-bulk-apply"
          :disabled="!activeSelectedList.length"
          :selectable="resolvedSelectable"
          @click="emit('bulk', [...activeSelectedList])"
        >{{ bulkLabel || "Apply to selection" }}</J3Button>
      </slot>
      <J3Button
        variant="tertiary"
        class="j3-data-table-bulk-clear"
        :selectable="resolvedSelectable"
        @click="clearSelection"
      >Clear selection</J3Button>
    </div>

    <J3Table
      :class="['j3-data-table-table', { 'j3-data-table-window': windowed }]"
      :style="windowStyle"
      :stack="stack"
      :columns="tableColumns"
      :column-set="columnSet"
      :rows="visibleRows"
      :row-key="rowKey"
      :label="label"
      :empty="empty"
      :loading="loading"
      :error="error"
      :show-numbers="numbersState"
      :selected="canSelect ? activeSelectedList : []"
      :selectable="resolvedSelectable"
      @retry="emit('retry')"
    >
      <template v-if="inlineFilters" #filters>
        <tr class="j3-data-table-filters" :aria-rowindex="windowed ? 2 : undefined">
          <th v-if="numbersState" />
          <th v-if="canSelect" />
          <th v-for="(col, colIdx) in sourceColumns" :key="columnRenderKeys[colIdx]">
            <J3Select
              v-if="isColumnFilterOptions(col)"
              :model-value="filtersState[tableColumnKey(col)] ?? ''"
              :options="selectFilterOptions(isColumnFilterOptions(col)!)"
              :label="`Filter ${tableColumnLabel(col).toLowerCase()}`"
              :selectable="resolvedSelectable"
              @update:model-value="setFilter(tableColumnKey(col), $event)"
            />
            <J3TextField
              v-else-if="isColumnFilterText(col)"
              :model-value="String(filtersState[tableColumnKey(col)] ?? '')"
              :label="`Filter ${tableColumnLabel(col).toLowerCase()}`"
              placeholder="Filter"
              clearable
              :selectable="resolvedSelectable"
              @update:model-value="setFilter(tableColumnKey(col), $event)"
            />
          </th>
        </tr>
      </template>

      <template #header="{ column }">
        <J3Checkbox
          v-if="tableColumnKey(column) === SELECT_COLUMN_KEY"
          :model-value="allSelected"
          :indeterminate="someSelected"
          :disabled="!enabledRowIds.length"
          label="All"
          :selectable="resolvedSelectable"
          @update:model-value="ms.toggleAll($event)"
        >
          <em v-if="inlineFilters" class="j3-table-sr">Select all</em>
          <template v-else>All</template>
        </J3Checkbox>
        <J3Button
          v-else-if="isColumnSortable(column)"
          variant="tertiary"
          :class="['j3-table-sort-btn', { 'j3-table-sort-btn--numeric': Boolean(tableColumnObject(column)?.numeric) }]"
          :selectable="resolvedSelectable"
          @click="setSort(tableColumnKey(column))"
        >{{ sortHeaderText(column) }}</J3Button>
        <template v-else>{{ tableColumnLabel(column) }}</template>
      </template>

      <template #cell="{ row, column, value, index }">
        <J3Checkbox
          v-if="tableColumnKey(column) === SELECT_COLUMN_KEY"
          :model-value="activeSelectedSet.has(entryKeyAt(row, index))"
          :disabled="Boolean(row.disabled)"
          :label="String(entryKeyAt(row, index))"
          :selectable="resolvedSelectable"
          v-bind="ms.checkboxAttrs(entryKeyAt(row, index))"
        >
          <em v-if="inlineFilters" class="j3-table-sr">Select {{ entryKeyAt(row, index) }}</em>
          <J3Match
            v-else-if="queryState"
            :text="String(entryKeyAt(row, index))"
            :query="queryState"
            :selectable="resolvedSelectable"
          />
          <template v-else>{{ entryKeyAt(row, index) }}</template>
        </J3Checkbox>
        <slot
          v-else-if="slots.cell"
          name="cell"
          :row="row"
          :column="column"
          :value="value"
          :index="index"
          :highlight="createHighlight(cellQuery(column))"
        />
        <J3Money
          v-else-if="isTableMoneyCell(column, value)"
          :amount="Number(value)"
          :currency="resolveCurrency(column, row)"
          :disabled="Boolean(row.disabled)"
          :kind="resolveTableMoneyKind(column, row)"
          :selectable="resolvedSelectable"
        />
        <CellText
          v-else-if="cellQuery(column) || guardCells"
          :text="formatTableCellText(value)"
          :query="cellQuery(column)"
        />
        <template v-else>{{ formatTableCellText(value) }}</template>
      </template>

      <template v-if="slots.empty" #empty>
        <slot name="empty" />
      </template>
    </J3Table>

    <J3Pagination
      v-if="showPagination"
      ref="pager"
      :model-value="page"
      :pages="totalPages"
      :selectable="resolvedSelectable"
      @update:model-value="setPage"
    />
  </div>
</template>
