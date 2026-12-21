<script setup lang="ts">
import { computed, h, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef, toRaw, watch, type VNode } from "vue";
import { useSelectable } from "../config";
import { matches } from "../metadata/display";
import {
  dataTableDefaults,
  isTableMoneyCell,
  paginationTokens,
  resolveTableMoneyKind,
  SELECT_COLUMN_KEY,
  TABLE_DATATABLE_CONTEXT_KEY,
  tableColumnKey,
  tableColumnLabel,
  tableColumnObject,
  tableRowId,
  type J3DataTableBridge,
  type J3DataTableEvents,
  type J3DataTableProps,
  type J3DataTableSlots,
  type J3TableColumn,
  type J3TableRow,
  type J3TableRowKey,
  type J3TableSort,
} from "../metadata/tables";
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
  J3DataTableProps,
  J3DataTableSlots,
} from "../metadata/tables";

interface IndexedTableRow {
  row: J3TableRow;
  key: J3TableRowKey;
  sourceIndex: number;
}

const props = withDefaults(defineProps<J3DataTableProps>(), dataTableDefaults);
const emit = defineEmits<J3DataTableEvents>();
const slots = defineSlots<J3DataTableSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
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
const sourceRows = computed<readonly J3TableRow[]>(() => props.rows ?? []);
const selectedList = computed<readonly J3TableRowKey[]>(() => props.selected ?? []);

// Resolve one stable unique key per source row before filtering, sorting or paging. Explicit row keys are reserved
// first, surviving cached fallback owners are reserved before allocating new fallback keys, and displaced selection
// ownership is tracked by owning row across both prop replacements and in-place mutations (reviews a3.1, a4.1, a5.1-a5.3).
const fallbackKeyByRow = new WeakMap<J3TableRow, J3TableRowKey>();
const fallbackOwnerByKey = new Map<J3TableRowKey, J3TableRow>();

interface RowIdentityState {
  entries: IndexedTableRow[];
  currentKeyByRow: Map<J3TableRow, J3TableRowKey>;
  pendingDisplacements: Map<J3TableRowKey, J3TableRow>;
  remap: Map<J3TableRowKey, J3TableRowKey>;
}

const rowIdentity = shallowRef<RowIdentityState>({
  entries: [],
  currentKeyByRow: new Map(),
  pendingDisplacements: new Map(),
  remap: new Map(),
});

let lastChooseAck: { addedKeys: Set<J3TableRowKey>; emitted: readonly J3TableRowKey[] } | null = null;

function sameKeyArray(a: readonly J3TableRowKey[], b: readonly J3TableRowKey[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (!Object.is(a[i], b[i])) return false;
  }
  return true;
}

function buildDisplacementRemap(
  pendingDisplacements: ReadonlyMap<J3TableRowKey, J3TableRow>,
  currentKeyByRow: ReadonlyMap<J3TableRow, J3TableRowKey>,
): Map<J3TableRowKey, J3TableRowKey> {
  const remap = new Map<J3TableRowKey, J3TableRowKey>();
  for (const [staleKey, ownerRaw] of pendingDisplacements) {
    const ownerKey = currentKeyByRow.get(ownerRaw);
    if (ownerKey !== undefined) remap.set(staleKey, ownerKey);
  }
  return remap;
}

function recomputeRowIdentity(): void {
  const rows = sourceRows.value;
  const rowKeyProp = props.rowKey;
  const currentSelected = props.selected ?? [];
  const prevState = rowIdentity.value;

  // Pass 1: reserve all explicit row[rowKey] IDs first.
  const explicitByKey = new Map<J3TableRowKey, J3TableRow>();
  const usedKeys = new Set<J3TableRowKey>();
  for (const row of rows) {
    const raw = toRaw(row);
    const explicit = row[rowKeyProp];
    if (typeof explicit === "string" || typeof explicit === "number") {
      usedKeys.add(explicit);
      if (!explicitByKey.has(explicit)) explicitByKey.set(explicit, raw);
      const prevFallback = fallbackKeyByRow.get(raw);
      if (prevFallback !== undefined) {
        fallbackKeyByRow.delete(raw);
        if (fallbackOwnerByKey.get(prevFallback) === raw) {
          fallbackOwnerByKey.delete(prevFallback);
        }
      }
    }
  }

  // Detect fallback keys newly claimed by a different explicit-ID row.
  const newlyDisplaced = new Map<J3TableRowKey, J3TableRow>();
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
  const nextPendingDisplacements = new Map<J3TableRowKey, J3TableRow>();
  for (const [staleKey, ownerRaw] of prevState.pendingDisplacements) {
    if (currentSelected.includes(staleKey)) {
      nextPendingDisplacements.set(staleKey, ownerRaw);
    }
  }
  for (const [key, prevOwner] of newlyDisplaced) {
    if (currentSelected.includes(key) && !nextPendingDisplacements.has(key)) {
      nextPendingDisplacements.set(key, prevOwner);
    }
  }

  // Pass 2: reserve surviving cached fallback assignments before allocating any new fallback keys (review a5.2).
  const assignedKeyByRow = new Map<J3TableRow, J3TableRowKey>();
  for (const row of rows) {
    const raw = toRaw(row);
    const explicit = row[rowKeyProp];
    if (typeof explicit === "string" || typeof explicit === "number") continue;
    const cached = fallbackKeyByRow.get(raw);
    if (cached !== undefined && !usedKeys.has(cached) && !nextPendingDisplacements.has(cached)) {
      usedKeys.add(cached);
      assignedKeyByRow.set(raw, cached);
      fallbackOwnerByKey.set(cached, raw);
    }
  }

  // Pass 3: allocate non-colliding fallback keys for remaining keyless rows (new or displaced).
  let nextFallback = 0;
  const currentKeyByRow = new Map<J3TableRow, J3TableRowKey>();
  const entries: IndexedTableRow[] = rows.map((row, sourceIndex) => {
    const raw = toRaw(row);
    const explicit = row[rowKeyProp];
    if (typeof explicit === "string" || typeof explicit === "number") {
      currentKeyByRow.set(raw, explicit);
      return { row, key: explicit, sourceIndex };
    }
    let candidate = assignedKeyByRow.get(raw);
    if (candidate === undefined) {
      let numeric = sourceIndex;
      if (usedKeys.has(numeric) || nextPendingDisplacements.has(numeric)) {
        while (usedKeys.has(nextFallback) || nextPendingDisplacements.has(nextFallback)) nextFallback += 1;
        numeric = nextFallback;
      }
      candidate = numeric;
      usedKeys.add(candidate);
      assignedKeyByRow.set(raw, candidate);
      fallbackKeyByRow.set(raw, candidate);
      fallbackOwnerByKey.set(candidate, raw);
    }
    currentKeyByRow.set(raw, candidate);
    return { row, key: candidate, sourceIndex };
  });

  // Drop pending displacements once the owning row returns to its original key or is already selected directly.
  for (const [staleKey, ownerRaw] of [...nextPendingDisplacements.entries()]) {
    const ownerKey = currentKeyByRow.get(ownerRaw);
    if (ownerKey === staleKey || (ownerKey !== undefined && currentSelected.includes(ownerKey))) {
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
  };

  if (resolvedSelectionChanged) {
    const remapped: J3TableRowKey[] = [];
    const seen = new Set<J3TableRowKey>();
    for (const id of currentSelected) {
      const target = nextPendingDisplacements.has(id) ? nextRemap.get(id) : id;
      if (target === undefined || seen.has(target)) continue;
      seen.add(target);
      remapped.push(target);
    }
    emit("update:selected", remapped);
  }
}

watch(
  () => [props.rowKey, ...(props.rows ?? []).flatMap((row) => [row, row?.[props.rowKey]])],
  recomputeRowIdentity,
  { immediate: true, flush: "sync" },
);

watch(
  () => [props.selected, ...(props.selected ?? [])],
  () => {
    const next = props.selected ?? [];
    const { pendingDisplacements, currentKeyByRow, entries } = rowIdentity.value;
    if (!pendingDisplacements.size) {
      lastChooseAck = null;
      return;
    }
    let changed = false;
    const nextPending = new Map(pendingDisplacements);
    for (const [staleKey, ownerRaw] of pendingDisplacements) {
      const ownerKey = currentKeyByRow.get(ownerRaw);
      const ownerSelectedDirectly = ownerKey !== undefined && next.includes(ownerKey);
      const removedOwnerAck =
        ownerKey === undefined &&
        lastChooseAck !== null &&
        lastChooseAck.addedKeys.has(staleKey) &&
        sameKeyArray(next, lastChooseAck.emitted);
      if (!next.includes(staleKey) || ownerSelectedDirectly || removedOwnerAck) {
        nextPending.delete(staleKey);
        changed = true;
      }
    }
    lastChooseAck = null;
    if (changed) {
      const nextRemap = buildDisplacementRemap(nextPending, currentKeyByRow);
      rowIdentity.value = { entries, currentKeyByRow, pendingDisplacements: nextPending, remap: nextRemap };
    }
  },
  { flush: "sync" },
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
  const { pendingDisplacements, remap } = rowIdentity.value;
  const out: J3TableRowKey[] = [];
  const seen = new Set<J3TableRowKey>();
  for (const id of selectedList.value) {
    const resolved = pendingDisplacements.has(id) ? remap.get(id) : id;
    if (resolved === undefined || disabledRowKeySet.value.has(resolved) || seen.has(resolved)) continue;
    seen.add(resolved);
    out.push(resolved);
  }
  return out;
});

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

// Long-table row windowing (A117 / A57 pattern) is tracked in follow-up issue #481 (blocks Job F).
const visibleEntries = computed<IndexedTableRow[]>(() => {
  if (!validPageSize.value) return processedEntries.value;
  const start = isPhone.value ? 0 : (page.value - 1) * validPageSize.value;
  const end = page.value * validPageSize.value;
  return processedEntries.value.slice(start, end);
});

const visibleRows = computed<J3TableRow[]>(() => visibleEntries.value.map((entry) => entry.row));
const visibleRowKeys = computed<J3TableRowKey[]>(() => visibleEntries.value.map((entry) => entry.key));

const tableBridge = computed<J3DataTableBridge>(() => ({
  rows: visibleRows.value,
  rowKeys: visibleRowKeys.value,
}));

provide(TABLE_DATATABLE_CONTEXT_KEY, tableBridge);

onMounted(() => {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    coarseQuery = window.matchMedia("(pointer: coarse)");
    refreshPhone();
    coarseQuery.addEventListener("change", refreshPhone);
  }
});

onBeforeUnmount(() => {
  coarseQuery?.removeEventListener("change", refreshPhone);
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
  enabledRowIds.value.filter((id) => activeSelectedList.value.includes(id)).length,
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
  return visibleEntries.value[localIndex]?.key ?? tableRowId(row, props.rowKey, localIndex);
}

function setQuery(next: string): void {
  queryState.value = next;
  page.value = 1;
  emit("update:query", next);
}

function setFilter(key: string, value: J3ChoiceValue): void {
  const next = { ...filtersState.value, [key]: value };
  filtersState.value = next;
  page.value = 1;
  emit("update:filters", next);
}

function setSort(key: string): void {
  const next: J3TableSort = {
    key,
    direction: sortState.value?.key === key && sortState.value.direction === "asc" ? "desc" : "asc",
  };
  sortState.value = next;
  emit("update:sort", next);
}

function choose(checked: boolean, keys: readonly J3TableRowKey[]): void {
  const usableKeys = keys.filter((id) => !disabledRowKeySet.value.has(id));
  const next = checked
    ? [...new Set([...activeSelectedList.value, ...usableKeys])]
    : activeSelectedList.value.filter((item) => !keys.includes(item));
  lastChooseAck = checked ? { addedKeys: new Set(usableKeys), emitted: next } : null;
  emit("update:selected", next);
}

function setPage(next: number, source?: "prev" | "next"): void {
  const clamped = Math.min(totalPages.value, Math.max(1, next));
  page.value = clamped;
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

function resolveCurrency(col: J3TableColumn, row: J3TableRow): string {
  if (typeof row.currency === "string" && row.currency) return row.currency;
  return tableColumnObject(col)?.currency || "USD";
}
</script>

<template>
  <div
    :class="['j3-data-table', { 'j3-data-table--interactive': selectRows }]"
    data-j3-cmp="J3DataTable"
    :data-j3-selectable="String(resolvedSelectable)"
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
        @click="emit('update:selected', [])"
      >Clear selection</J3Button>
    </div>

    <J3Table
      class="j3-data-table-table"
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
        <tr class="j3-data-table-filters">
          <th v-if="numbersState" />
          <th v-if="selectRows" />
          <th v-for="(col, colIdx) in sourceColumns" :key="`filter-${tableColumnKey(col)}-${colIdx}`">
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
          :model-value="activeSelectedList.includes(entryKeyAt(row, index))"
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
        <J3Match
          v-else-if="cellQuery(column)"
          :text="formatTableCellText(value)"
          :query="cellQuery(column)"
          :selectable="resolvedSelectable"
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
