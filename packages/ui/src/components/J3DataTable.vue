<script setup lang="ts">
import { computed, createTextVNode, defineComponent, getCurrentInstance, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, provide, ref, shallowRef, toRaw, useAttrs, watch, type VNode } from "vue";
import { useSelectable } from "../config";
import { matches } from "../metadata/display";
import {
  computeTableWindow,
  DATA_TABLE_WINDOW,
  dataTableDefaults,
  isTableMoneyCell,
  paginationTokens,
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
import { filterTableRows, formatTableCellText, tableCountText } from "../primitives/table-rules";
import J3Button from "./J3Button.vue";
import J3Checkbox from "./J3Checkbox.vue";
import J3Match from "./J3Match.vue";
import J3Money from "./J3Money.vue";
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
const paginationNavEl = ref<HTMLElement | null>(null);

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

// Resolve one stable unique key per source row before filtering, sorting or paging. Explicit row keys are reserved
// first, surviving cached fallback owners are reserved before allocating new fallback keys, and displaced selection
// ownership is tracked by owning row across both prop replacements and in-place mutations (reviews a3.1, a4.1, a5.1-a5.3).
const fallbackKeyByRow = new WeakMap<RowOwner, J3TableRowKey>();
const fallbackOwnerByKey = new Map<J3TableRowKey, RowOwner>();
const repeatedRow = new WeakMap<RowOwner, J3TableRow>();
const renderKeyByOwner = new WeakMap<RowOwner, symbol>();

interface RowIdentityState {
  entries: IndexedTableRow[];
  currentKeyByRow: Map<RowOwner, J3TableRowKey>;
  pendingDisplacements: Map<J3TableRowKey, RowOwner>;
  remap: Map<J3TableRowKey, J3TableRowKey>;
  /** NaN and infinite IDs in an older selection, and the one row that can claim each. */
  nonFinite: Map<number, J3TableRowKey | undefined>;
}

const rowIdentity = shallowRef<RowIdentityState>({
  entries: [],
  currentKeyByRow: new Map(),
  pendingDisplacements: new Map(),
  remap: new Map(),
  nonFinite: new Map(),
});

let lastEmitted: readonly J3TableRowKey[] | null = null;
// The selection as of the last update: rows and selection that change together are worked out in that order.
let knownSelected: readonly J3TableRowKey[] = [...(props.selected ?? [])];
// Selected keys that some row has had. A new row without an ID never gets one of them.
let heldKeys = new Set<J3TableRowKey>();
let lastChooseAck: { addedKeys: Set<J3TableRowKey>; emitted: readonly J3TableRowKey[] } | null = null;

function sameItems(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
}

function sameKeySet(a: readonly J3TableRowKey[], b: readonly J3TableRowKey[] | null): boolean {
  return b !== null && a.length === b.length && b.every((id) => a.includes(id));
}

function buildDisplacementRemap(
  pendingDisplacements: ReadonlyMap<J3TableRowKey, RowOwner>,
  currentKeyByRow: ReadonlyMap<RowOwner, J3TableRowKey>,
): Map<J3TableRowKey, J3TableRowKey> {
  const remap = new Map<J3TableRowKey, J3TableRowKey>();
  for (const [staleKey, ownerRaw] of pendingDisplacements) {
    const ownerKey = currentKeyByRow.get(ownerRaw);
    if (ownerKey !== undefined) remap.set(staleKey, ownerKey);
  }
  return remap;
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
  owners.forEach((raw, i) => {
    if (isRowKey(rows[i]![rowKeyProp])) return;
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
      for (const owner of new Set([...rowIdentity.value.pendingDisplacements.values(), ...fallbackOwnerByKey.values()])) {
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

// Returns whether a selected key now stands for a different row than before. `together`: the parent set a new selection
// in the same update, so its keys mean the new rows, not the rows that had them before.
function recomputeRowIdentity(together = false): boolean {
  const sourceIndexes: number[] = [];
  const rows = sourceRows.value.filter((row, i) => row && sourceIndexes.push(i));
  const rowKeyProp = rowKeyName.value;
  const currentSelected = knownSelected;
  const prevState = rowIdentity.value;
  const held = new Set<J3TableRowKey>();
  const previousKeys = new Set(prevState.entries.map((entry) => entry.key));
  for (const id of currentSelected) if (heldKeys.has(id) || previousKeys.has(id)) held.add(id);
  heldKeys = held;
  const reserved = together ? new Set(currentSelected) : held;
  const owners = rowOwners(rows, rowKeyProp);

  // Pass 1: reserve all explicit row[rowKey] IDs first.
  const explicitByKey = new Map<J3TableRowKey, RowOwner>();
  const usedKeys = new Set<J3TableRowKey>();
  const newlyDisplaced = new Map<J3TableRowKey, RowOwner>();
  for (const [i, row] of rows.entries()) {
    const raw = owners[i]!;
    const explicit = row[rowKeyProp];
    if (isRowKey(explicit)) {
      usedKeys.add(explicit);
      if (!explicitByKey.has(explicit)) explicitByKey.set(explicit, raw);
      const prevFallback = fallbackKeyByRow.get(raw);
      if (prevFallback !== undefined) {
        // The row was given an ID: a selection of its fallback key moves to that ID.
        if (!Object.is(prevFallback, explicit)) newlyDisplaced.set(prevFallback, raw);
        fallbackKeyByRow.delete(raw);
        if (fallbackOwnerByKey.get(prevFallback) === raw) {
          fallbackOwnerByKey.delete(prevFallback);
        }
      }
    }
  }

  // Detect fallback keys newly claimed by a different explicit-ID row.
  for (const [key, prevOwner] of [...fallbackOwnerByKey.entries()]) {
    const explicitOwner = explicitByKey.get(key);
    if (explicitOwner && explicitOwner !== prevOwner) {
      newlyDisplaced.set(key, prevOwner);
      fallbackOwnerByKey.delete(key);
      if (fallbackKeyByRow.get(prevOwner) === key) {
        fallbackKeyByRow.delete(prevOwner);
      }
    }
  }

  // Carry forward pending stale-key -> owning-row displacements while the stale key remains in props.selected.
  const carried = new Map<J3TableRowKey, RowOwner>();
  for (const [staleKey, ownerRaw] of [...prevState.pendingDisplacements, ...newlyDisplaced]) {
    if (currentSelected.includes(staleKey) && !carried.has(staleKey)) carried.set(staleKey, ownerRaw);
  }
  const nextPendingDisplacements = together ? new Map<J3TableRowKey, RowOwner>() : carried;

  // Pass 2: reserve surviving cached fallback assignments before allocating any new fallback keys (review a5.2).
  const assignedKeyByRow = new Map<RowOwner, J3TableRowKey>();
  for (const [i, row] of rows.entries()) {
    const raw = owners[i]!;
    if (isRowKey(row[rowKeyProp])) continue;
    const cached = fallbackKeyByRow.get(raw);
    // While a row was away, its number may have gone to another row.
    const other = cached !== undefined && fallbackOwnerByKey.has(cached) && fallbackOwnerByKey.get(cached) !== raw;
    if (cached !== undefined && !other && !usedKeys.has(cached) && !nextPendingDisplacements.has(cached)) {
      usedKeys.add(cached);
      assignedKeyByRow.set(raw, cached);
      fallbackOwnerByKey.set(cached, raw);
    }
  }

  // Pass 3: allocate non-colliding fallback keys for remaining keyless rows (new or displaced).
  let nextFallback = 0;
  const currentKeyByRow = new Map<RowOwner, J3TableRowKey>();
  const nonFinite = new Map<number, J3TableRowKey | undefined>();
  const entries: IndexedTableRow[] = rows.map((row, i) => {
    const sourceIndex = sourceIndexes[i]!;
    const raw = owners[i]!;
    const explicit = row[rowKeyProp];
    if (isRowKey(explicit)) {
      currentKeyByRow.set(raw, explicit);
      return { row, key: explicit, sourceIndex, owner: raw, renderKey: explicit };
    }
    let candidate = assignedKeyByRow.get(raw);
    if (candidate === undefined) {
      let numeric = sourceIndex;
      // A new row never takes over the selection of a removed one.
      const removed = fallbackOwnerByKey.get(numeric);
      if (removed && removed !== raw && !usedKeys.has(numeric) && reserved.has(numeric)) {
        if (!together) nextPendingDisplacements.set(numeric, removed);
        fallbackOwnerByKey.delete(numeric);
        fallbackKeyByRow.delete(removed);
      }
      if (usedKeys.has(numeric) || nextPendingDisplacements.has(numeric) ||
        (!together && held.has(numeric) && prevState.currentKeyByRow.get(raw) !== numeric)) {
        while (usedKeys.has(nextFallback) || nextPendingDisplacements.has(nextFallback) || reserved.has(nextFallback)) nextFallback += 1;
        numeric = nextFallback;
      }
      candidate = numeric;
      usedKeys.add(candidate);
      assignedKeyByRow.set(raw, candidate);
      fallbackKeyByRow.set(raw, candidate);
      fallbackOwnerByKey.set(candidate, raw);
    }
    currentKeyByRow.set(raw, candidate);
    if (typeof explicit === "number") nonFinite.set(explicit, nonFinite.has(explicit) ? undefined : candidate);
    return { row, key: candidate, sourceIndex, owner: raw, renderKey: renderKeyFor(raw) };
  });

  // A key that no new row has still means the listed row that had it, such as a row that was just given an ID.
  if (together) {
    for (const [staleKey, ownerRaw] of carried) {
      if (!usedKeys.has(staleKey) && currentKeyByRow.has(ownerRaw)) nextPendingDisplacements.set(staleKey, ownerRaw);
    }
  }

  // Drop pending displacements once the owning row returns to its original key or is already selected directly.
  for (const [staleKey, ownerRaw] of [...nextPendingDisplacements.entries()]) {
    const ownerKey = currentKeyByRow.get(ownerRaw);
    if (ownerKey === staleKey ||
      (ownerKey !== undefined && currentSelected.includes(ownerKey) && !nextPendingDisplacements.has(ownerKey))) {
      nextPendingDisplacements.delete(staleKey);
    }
  }

  // Prune fallbackOwnerByKey entries that are neither active rows nor currently referenced by props.selected.
  for (const [key, ownerRaw] of [...fallbackOwnerByKey.entries()]) {
    if (!currentKeyByRow.has(ownerRaw) && !currentSelected.includes(key)) {
      fallbackOwnerByKey.delete(key);
    }
  }

  const nextRemap = buildDisplacementRemap(nextPendingDisplacements, currentKeyByRow);

  // Determine whether any key in currentSelected changed its resolved target (initial displacement or chained move).
  let resolvedSelectionChanged = false;
  for (const id of currentSelected) {
    const prevResolved = prevState.pendingDisplacements.has(id) ? prevState.remap.get(id) : id;
    const nextResolved = nextPendingDisplacements.has(id) ? nextRemap.get(id) : id;
    if (!Object.is(prevResolved, nextResolved)) {
      resolvedSelectionChanged = true;
      break;
    }
  }

  rowIdentity.value = {
    entries,
    currentKeyByRow,
    pendingDisplacements: nextPendingDisplacements,
    remap: nextRemap,
    nonFinite,
  };

  return resolvedSelectionChanged;
}

// The parent's selection changed: drop the displaced keys that it settles.
function settleSelection(next: readonly J3TableRowKey[]): void {
  knownSelected = [...next];
  const { pendingDisplacements, currentKeyByRow } = rowIdentity.value;
  if (pendingDisplacements.size) {
    // The parent took over the emitted keys, in any order: every one of them now means itself.
    const accepted = sameKeySet(next, lastEmitted);
    const nextPending = new Map(pendingDisplacements);
    for (const [staleKey, ownerRaw] of pendingDisplacements) {
      const ownerKey = currentKeyByRow.get(ownerRaw);
      const ownerSelectedDirectly = ownerKey !== undefined && next.includes(ownerKey) && !pendingDisplacements.has(ownerKey);
      const removedOwnerAck =
        ownerKey === undefined &&
        lastChooseAck !== null &&
        lastChooseAck.addedKeys.has(staleKey) &&
        sameItems(next, lastChooseAck.emitted);
      if (accepted || !next.includes(staleKey) || ownerSelectedDirectly || removedOwnerAck) nextPending.delete(staleKey);
    }
    if (nextPending.size !== pendingDisplacements.size) {
      rowIdentity.value = {
        ...rowIdentity.value,
        pendingDisplacements: nextPending,
        remap: buildDisplacementRemap(nextPending, currentKeyByRow),
      };
    }
  }
  lastChooseAck = null;
}

// Once per update, not per write: halfway through an in-place sort or swap the same row is listed twice.
watch(
  [
    () => [rowKeyName.value, ...(props.rows ?? []).flatMap((row) => [row, row?.[rowKeyName.value]])] as unknown[],
    () => [props.selected, ...(props.selected ?? [])] as unknown[],
  ],
  ([rows, selection], [rowsBefore, selectionBefore]) => {
    if (!rowsBefore || !selectionBefore) {
      recomputeRowIdentity();
      return;
    }
    const next = props.selected ?? [];
    // Many apps pass a fresh copy of the same selection on every render. A copy says nothing new, unless it answers a
    // report that has the same keys.
    const keysChanged = !sameItems(next, knownSelected);
    const selectionChanged = keysChanged || (!sameItems(selection, selectionBefore) && sameKeySet(next, lastEmitted));
    // An answer to the last report refers to the rows of that report, any other selection to the rows it came with.
    const rowsChanged = !sameItems(rows, rowsBefore);
    const together = rowsChanged && keysChanged && !sameKeySet(next, lastEmitted);
    if (together) {
      knownSelected = [...next];
      lastChooseAck = null;
    } else if (selectionChanged) settleSelection(next);
    // The selection moved on: the same keys in a later update are no answer to that report any more.
    if (selectionChanged) lastEmitted = null;
    const moved = rowsChanged && recomputeRowIdentity(together);
    if (!moved) return;
    const { pendingDisplacements, remap } = rowIdentity.value;
    const targets = next.map((id) => (pendingDisplacements.has(id) ? remap.get(id) : id));
    const report = [...new Set(targets.filter((id) => id !== undefined))];
    if (selectionChanged && sameItems(report, next)) return;
    lastEmitted = report;
    emit("update:selected", report);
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

// Active selection excludes rows currently marked disabled and resolves displaced fallback keys to their owning row's
// current key while preserving enabled selections hidden by filters (reviews a2.5, a4.1, a5.1-a5.3).
const activeSelectedList = computed<J3TableRowKey[]>(() => {
  const { pendingDisplacements, remap, nonFinite } = rowIdentity.value;
  const out: J3TableRowKey[] = [];
  const seen = new Set<J3TableRowKey>();
  for (const id of selectedList.value) {
    const resolved = typeof id === "number" && !Number.isFinite(id)
      ? nonFinite.get(id)
      : pendingDisplacements.has(id) ? remap.get(id) : id;
    if (resolved === undefined || disabledRowKeySet.value.has(resolved) || seen.has(resolved)) continue;
    seen.add(resolved);
    out.push(resolved);
  }
  return out;
});

const activeSelectedSet = computed(() => new Set(activeSelectedList.value));

const inlineFilters = computed(() =>
  Boolean(props.filterable && sourceColumns.value.some((col) => Boolean(tableColumnObject(col)?.filter))),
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
    list = list.slice().sort((a, b) =>
      String(a.row[sortKey] ?? "").localeCompare(String(b.row[sortKey] ?? ""), undefined, { numeric: true }) * factor,
    );
  }
  return list;
});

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
const measured = ref({ viewport: 0, header: 0, row: 0, font: "" });
const maxHeight = computed(() => tableWindowRowHeight(props.height, DATA_TABLE_WINDOW.viewport));
const rowSize = computed(() => measured.value.row || tableWindowRowHeight(
  props.rowHeight, props.selectRows ? DATA_TABLE_WINDOW.selectableRowHeight : DATA_TABLE_WINDOW.rowHeight,
));
const bodyHeight = computed(() =>
  Math.max(rowSize.value, (measured.value.viewport || maxHeight.value) - measured.value.header),
);
const windowStyle = computed(() => windowed.value
  ? {
    "--_j3-table-height": `${maxHeight.value}px`,
    "--_j3-table-header": `${measured.value.header}px`,
    "--_j3-table-row": measured.value.row ? `${measured.value.row}px` : undefined,
  }
  : undefined);

// The focused row, and the row keyboard navigation moves to, stay rendered while they are outside the window.
const pinnedKeys = ref<readonly J3TableRowKey[]>([]);
const pinnedIndexes = computed(() => pinnedKeys.value
  .map((key) => visibleRowKeys.value.indexOf(key)).filter((index) => index >= 0).sort((a, b) => a - b));

const rowWindow = computed<J3TableRowWindow | undefined>(() => {
  if (!windowed.value) return undefined;
  const rows = visibleRows.value;
  const { start, end, topSpacer, bottomSpacer } = computeTableWindow({
    count: rows.length,
    rowHeight: rowSize.value,
    overscan: tableWindowOverscan(props.overscan),
    offset: scrollOffset.value,
    // J3Table needs six rows in the DOM to draw stripes instead of dividers.
    viewport: Math.max(bodyHeight.value, DATA_TABLE_WINDOW.zebraFrom * rowSize.value),
  });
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
}));

provide(TABLE_DATATABLE_CONTEXT_KEY, tableBridge);

const scrollView = () => ownTable()?.closest<HTMLElement>(".j3-scroll-area-viewport");

function measure(): void {
  const view = scrollView();
  if (!windowed.value || !view) return;
  scrollOffset.value = view.scrollTop;
  const table = ownTable()!;
  // The computed height is in the table's own pixels: a rect also has the zoom or scale of every parent in it.
  const height = (el?: Element | null) =>
    el ? Number.parseFloat(getComputedStyle(el).height) || el.getBoundingClientRect().height : 0;
  const rowsHeight = () => Math.max(0, ...Array.from(
    table.querySelectorAll(".j3-data-table-row:not(.j3-data-table-row--pinned)"), height,
  ));
  const now = measured.value;
  const font = getComputedStyle(table).fontSize;
  let row = rowsHeight();
  if (font === now.font) {
    // Every row is as tall as the tallest one seen (a money cell is taller than an empty one), so the height never flips.
    // Differences below a twentieth of a pixel are rounding.
    row = row - now.row > 0.05 ? row : now.row;
  } else if (now.row) {
    // The text size changed: read the rows without the height that was enforced for the old size.
    const host = table.closest<HTMLElement>(".j3-data-table-window")!;
    host.style.removeProperty("--_j3-table-row");
    row = rowsHeight();
    host.style.setProperty("--_j3-table-row", `${now.row}px`);
  }
  const next = { viewport: view.clientHeight, header: height(table.tHead), row, font };
  if (next.viewport !== now.viewport || next.header !== now.header || next.row !== now.row || font !== now.font) measured.value = next;
}

function onScroll(event: Event): void {
  if (windowed.value && event.target === scrollView()) scrollOffset.value = (event.target as HTMLElement).scrollTop;
}

function setScrollTop(top: number): void {
  const view = windowed.value && scrollView();
  if (!view) return;
  view.scrollTop = top;
  scrollOffset.value = view.scrollTop;
}

function scrollToIndex(index: number, align: J3VirtualListAlign = "start"): void {
  if (!windowed.value) {
    const at = Math.min(visibleRows.value.length - 1, Math.max(0, Math.trunc(index) || 0));
    ownTable()?.tBodies[0]?.children[at]?.scrollIntoView({ block: align });
    return;
  }
  const size = rowSize.value;
  measure();
  setScrollTop(tableRowIndexOffset(index, align, {
    count: visibleRows.value.length, rowHeight: rowSize.value, offset: scrollOffset.value, viewport: bodyHeight.value,
  }));
  // Rows that only now render can be taller than any before. Go again once the spacers have the new height.
  void nextTick(() => {
    measure();
    if (rowSize.value !== size) void nextTick(() => scrollToIndex(index, align));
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
  const index = windowed.value ? rowIndexOf(event.target) : -1;
  if (index < 0 || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === " " || event.key === "Enter") return scrollToIndex(index, "nearest");
  const last = visibleRows.value.length - 1;
  const page = Math.max(1, Math.floor(bodyHeight.value / rowSize.value));
  const moves: Record<string, number> = {
    ArrowDown: index + 1, ArrowUp: index - 1, PageDown: index + page, PageUp: index - page, Home: 0, End: last,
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
  return props.selectRows ? [{ key: SELECT_COLUMN_KEY, label: "" }, ...mapped] : mapped;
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

// Private internal pagination tokens (v1.38 navigation.js:331-340; removal trigger: C2-09 #389 J3Pagination).
const showPagination = computed(() => !props.loading && !props.error && totalPages.value > 1);
const pageItems = computed(() => paginationTokens(page.value, totalPages.value));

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

function choose(checked: boolean, keys: readonly J3TableRowKey[]): void {
  const usableKeys = keys.filter((id) => !disabledRowKeySet.value.has(id));
  const targets = new Set(keys);
  const next = checked
    ? [...new Set([...activeSelectedList.value, ...usableKeys])]
    : activeSelectedList.value.filter((item) => !targets.has(item));
  lastChooseAck = checked ? { addedKeys: new Set(usableKeys), emitted: next } : null;
  lastEmitted = next;
  emit("update:selected", next);
}

function clearSelection(): void {
  lastChooseAck = null;
  lastEmitted = [];
  emit("update:selected", []);
}

function setPage(next: number, source?: "prev" | "next"): void {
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
  if ((source === "prev" && clamped <= 1) || (source === "next" && clamped >= totalPages.value)) {
    void nextTick(() => {
      const currentBtn = paginationNavEl.value?.querySelector<HTMLElement>(
        '.j3-data-table-page-btn[aria-current="page"]',
      );
      currentBtn?.focus();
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
    :class="['j3-data-table', { 'j3-data-table--interactive': selectRows }]"
    data-j3-cmp="J3DataTable"
    :data-j3-selectable="String(resolvedSelectable)"
    @scroll.capture.passive="onScroll"
    @focusin="onFocusin"
    @focusout="onFocusout"
    @keydown="onKeydown"
  >
    <div class="j3-data-table-toolbar">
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
        :model-value="numbersState"
        label="Show numbers"
        :selectable="resolvedSelectable"
        @update:model-value="numbersState = $event"
      />
      <slot name="actions" />
    </div>

    <div v-if="selectRows && activeSelectedList.length" class="j3-data-table-bulk">
      <span class="j3-data-table-bulk-count">{{ bulkCountLabel }}</span>
      <slot name="bulk" :selected="activeSelectedList">
        <J3Button
          class="j3-data-table-bulk-apply"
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
      :selected="selectRows ? activeSelectedList : []"
      :selectable="resolvedSelectable"
      @retry="emit('retry')"
    >
      <template v-if="inlineFilters" #filters>
        <tr class="j3-data-table-filters" :aria-rowindex="windowed ? 2 : undefined">
          <th v-if="numbersState" />
          <th v-if="selectRows" />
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
          @update:model-value="choose($event, enabledRowIds)"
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
          @update:model-value="!row.disabled && choose($event, [entryKeyAt(row, index)])"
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

    <!-- Private internal pagination matching v1.38 navigation.js:331-340; removal trigger: C2-09 (#389) J3Pagination. -->
    <nav
      v-if="showPagination && isPhone"
      class="j3-data-table-pagination j3-data-table-pagination--more"
      aria-label="Pagination"
    >
      <J3Button
        variant="secondary"
        class="j3-data-table-page-more"
        :disabled="page >= totalPages"
        :selectable="resolvedSelectable"
        @click="setPage(page + 1)"
      >Load more</J3Button>
    </nav>
    <nav
      v-else-if="showPagination"
      ref="paginationNavEl"
      class="j3-data-table-pagination"
      aria-label="Pagination"
    >
      <J3Button
        variant="secondary"
        class="j3-data-table-page-prev"
        :disabled="page <= 1"
        :selectable="resolvedSelectable"
        @click="setPage(page - 1, 'prev')"
      >Previous</J3Button>
      <span class="j3-data-table-page-numbers">
        <template v-for="(token, tokenIdx) in pageItems" :key="token === '…' ? `gap-${tokenIdx}` : `page-${token}`">
          <span v-if="token === '…'" class="j3-data-table-page-gap" aria-hidden="true">…</span>
          <J3Button
            v-else
            variant="tertiary"
            class="j3-data-table-page-btn"
            :aria-label="`Page ${token}`"
            :aria-current="token === page ? 'page' : undefined"
            :selectable="resolvedSelectable"
            @click="setPage(token)"
          >{{ token }}</J3Button>
        </template>
      </span>
      <J3Button
        variant="secondary"
        class="j3-data-table-page-next"
        :disabled="page >= totalPages"
        :selectable="resolvedSelectable"
        @click="setPage(page + 1, 'next')"
      >Next</J3Button>
    </nav>
  </div>
</template>
