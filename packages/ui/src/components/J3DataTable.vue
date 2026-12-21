<script setup lang="ts">
import { computed, h, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef, toRaw, watch, type VNode } from "vue";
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
  tableColumnWidth,
  tableFillIndex,
  tableRowId,
  tableRowIndexOffset,
  tableWindowOverscan,
  type J3DataTableBridge,
  type J3DataTableEvents,
  type J3DataTableMethods,
  type J3DataTableProps,
  type J3DataTableSlots,
  type J3TableAriaSort,
  type J3TableColumn,
  type J3TableRow,
  type J3TableRowKey,
  type J3TableSort,
} from "../metadata/tables";
import type { J3VirtualListAlign } from "../metadata/virtual-list";
import { numberText } from "../primitives/money";
import type { J3ChoiceItem, J3ChoiceValue } from "../primitives/options";
import { filterTableRows, formatTableCellText, tableCountText, vTableRules } from "../primitives/table-rules";
import J3Button from "./J3Button.vue";
import J3Checkbox from "./J3Checkbox.vue";
import J3Match from "./J3Match.vue";
import J3Money from "./J3Money.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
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

interface IndexedTableRow {
  row: J3TableRow;
  key: J3TableRowKey;
  sourceIndex: number;
}

interface NormalizedWindowColumn {
  raw: J3TableColumn;
  key: string;
  label: string;
  numeric: boolean;
  currency?: string;
  widthStyle?: { width: string };
  ariaSort?: J3TableAriaSort;
}

interface RenderedWindowEntry {
  entry: IndexedTableRow;
  logicalIndex: number;
  pinned: boolean;
}

const props = withDefaults(defineProps<J3DataTableProps>(), dataTableDefaults);
const emit = defineEmits<J3DataTableEvents>();
const slots = defineSlots<J3DataTableSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const rootEl = ref<HTMLElement | null>(null);
const paginationNavEl = ref<HTMLElement | null>(null);
const windowScrollRef = ref<InstanceType<typeof J3ScrollArea> | null>(null);
const windowHeadRef = ref<HTMLTableSectionElement | null>(null);
const windowBodyRef = ref<HTMLTableSectionElement | null>(null);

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
    resetWindowScroll();
  }
});
watch(
  () => props.sort,
  (next) => {
    sortState.value = next ? { ...next } : undefined;
    resetWindowScroll();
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
      resetWindowScroll();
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
  const currentSelectedSet = new Set<J3TableRowKey>(currentSelected);
  const prevState = rowIdentity.value;

  // Pass 1: reserve all explicit row[rowKey] IDs first.
  const explicitByKey = new Map<J3TableRowKey, J3TableRow>();
  const usedKeys = new Set<J3TableRowKey>();
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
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
    if (currentSelectedSet.has(staleKey)) {
      nextPendingDisplacements.set(staleKey, ownerRaw);
    }
  }
  for (const [key, prevOwner] of newlyDisplaced) {
    if (currentSelectedSet.has(key) && !nextPendingDisplacements.has(key)) {
      nextPendingDisplacements.set(key, prevOwner);
    }
  }

  // Pass 2: reserve surviving cached fallback assignments before allocating any new fallback keys (review a5.2).
  const assignedKeyByRow = new Map<J3TableRow, J3TableRowKey>();
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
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
  const entries: IndexedTableRow[] = new Array(rows.length);
  for (let sourceIndex = 0; sourceIndex < rows.length; sourceIndex += 1) {
    const row = rows[sourceIndex]!;
    const raw = toRaw(row);
    const explicit = row[rowKeyProp];
    if (typeof explicit === "string" || typeof explicit === "number") {
      currentKeyByRow.set(raw, explicit);
      entries[sourceIndex] = { row, key: explicit, sourceIndex };
      continue;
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
    entries[sourceIndex] = { row, key: candidate, sourceIndex };
  }

  // Drop pending displacements once the owning row returns to its original key or is already selected directly.
  for (const [staleKey, ownerRaw] of [...nextPendingDisplacements.entries()]) {
    const ownerKey = currentKeyByRow.get(ownerRaw);
    if (ownerKey === staleKey || (ownerKey !== undefined && currentSelectedSet.has(ownerKey))) {
      nextPendingDisplacements.delete(staleKey);
    }
  }

  // Prune fallbackOwnerByKey entries that are neither active rows nor currently referenced by props.selected.
  for (const [key, ownerRaw] of [...fallbackOwnerByKey.entries()]) {
    if (!currentKeyByRow.has(ownerRaw) && !currentSelectedSet.has(key)) {
      fallbackOwnerByKey.delete(key);
    }
  }

  const nextRemap = buildDisplacementRemap(nextPendingDisplacements, currentKeyByRow);

  // Determine whether any key in currentSelected changed its resolved target (initial displacement or chained move).
  let resolvedSelectionChanged = false;
  for (let i = 0; i < currentSelected.length; i += 1) {
    const id = currentSelected[i]!;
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
    for (let i = 0; i < currentSelected.length; i += 1) {
      const id = currentSelected[i]!;
      const target = nextPendingDisplacements.has(id) ? nextRemap.get(id) : id;
      if (target === undefined || seen.has(target)) continue;
      seen.add(target);
      remapped.push(target);
    }
    emit("update:selected", remapped);
  }
}

watch(
  () => {
    const rows = props.rows ?? [];
    const rk = props.rowKey;
    const deps: unknown[] = new Array(rows.length * 2 + 1);
    deps[0] = rk;
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      deps[i * 2 + 1] = row;
      deps[i * 2 + 2] = row?.[rk];
    }
    return deps;
  },
  recomputeRowIdentity,
  { immediate: true, flush: "sync" },
);

watch(
  () => {
    const selected = props.selected ?? [];
    const deps: unknown[] = new Array(selected.length + 1);
    deps[0] = props.selected;
    for (let i = 0; i < selected.length; i += 1) {
      deps[i + 1] = selected[i];
    }
    return deps;
  },
  () => {
    const next = props.selected ?? [];
    const { pendingDisplacements, currentKeyByRow, entries } = rowIdentity.value;
    if (!pendingDisplacements.size) {
      lastChooseAck = null;
      return;
    }
    const nextSet = new Set<J3TableRowKey>(next);
    let changed = false;
    const nextPending = new Map(pendingDisplacements);
    for (const [staleKey, ownerRaw] of pendingDisplacements) {
      const ownerKey = currentKeyByRow.get(ownerRaw);
      const ownerSelectedDirectly = ownerKey !== undefined && nextSet.has(ownerKey);
      const removedOwnerAck =
        ownerKey === undefined &&
        lastChooseAck !== null &&
        lastChooseAck.addedKeys.has(staleKey) &&
        sameKeyArray(next, lastChooseAck.emitted);
      if (!nextSet.has(staleKey) || ownerSelectedDirectly || removedOwnerAck) {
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
  const rows = indexedSourceRows.value;
  for (let i = 0; i < rows.length; i += 1) {
    const entry = rows[i]!;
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
  const list = selectedList.value;
  const disabled = disabledRowKeySet.value;
  for (let i = 0; i < list.length; i += 1) {
    const id = list[i]!;
    const resolved = pendingDisplacements.has(id) ? remap.get(id) : id;
    if (resolved === undefined || disabled.has(resolved) || seen.has(resolved)) continue;
    seen.add(resolved);
    out.push(resolved);
  }
  return out;
});

const activeSelectedSet = computed<ReadonlySet<J3TableRowKey>>(() => new Set(activeSelectedList.value));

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
    // Function-local collator (zero module-scope stateful allocation) keeps 10k-row numeric sort fast.
    const collator = new Intl.Collator(undefined, { numeric: true });
    list = list.slice().sort((a, b) =>
      collator.compare(String(a.row[sortKey] ?? ""), String(b.row[sortKey] ?? "")) * factor,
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

// Analyst A57: row windowing activates strictly above 200 rows (or when virtual is set) while keeping small and
// small-page tables on the exact J3Table path with zero parity or DOM regression. Basing auto-activation on
// sourceRows (capped by pageSize on fine pointers) keeps the table shell mounted while typing in inline filters.
const shouldWindow = computed(() => {
  if (props.loading || props.error) return false;
  if (props.virtual === true) return true;
  if (props.virtual === false) return false;
  if (validPageSize.value) {
    const maxPageRows = isPhone.value
      ? visibleEntries.value.length
      : Math.min(sourceRows.value.length, validPageSize.value);
    return maxPageRows > DATA_TABLE_WINDOW.threshold;
  }
  return sourceRows.value.length > DATA_TABLE_WINDOW.threshold;
});

const visibleRows = computed<J3TableRow[]>(() =>
  shouldWindow.value ? [] : visibleEntries.value.map((entry) => entry.row),
);
const visibleRowKeys = computed<J3TableRowKey[]>(() =>
  shouldWindow.value ? [] : visibleEntries.value.map((entry) => entry.key),
);

const tableBridge = computed<J3DataTableBridge>(() => ({
  rows: visibleRows.value,
  rowKeys: visibleRowKeys.value,
}));

provide(TABLE_DATATABLE_CONTEXT_KEY, tableBridge);

// Windowing state (SSR-safe: pre-mount uses fixed height or 360 px default and estimated row height so hydration matches).
const scrollOffset = ref(0);
const measuredViewportHeight = ref<number | null>(null);
const measuredHeaderHeight = ref(0);
const measuredRowHeight = ref<number | null>(null);
const focusedRowKey = ref<J3TableRowKey | null>(null);

const fixedHeight = computed(() =>
  props.height !== undefined && Number.isFinite(props.height) && props.height > 0 ? props.height : undefined,
);
const explicitRowHeight = computed(() =>
  props.rowHeight !== undefined && Number.isFinite(props.rowHeight) && props.rowHeight > 0 ? props.rowHeight : undefined,
);
const effectiveOverscan = computed(() => tableWindowOverscan(props.overscan));
const effectiveRowHeight = computed(() =>
  explicitRowHeight.value ??
  measuredRowHeight.value ??
  (props.selectRows ? DATA_TABLE_WINDOW.selectableRowHeight : DATA_TABLE_WINDOW.rowHeight),
);
const effectiveViewportHeight = computed(() => {
  const measured = measuredViewportHeight.value;
  const total = measured && measured > 0 ? measured : (fixedHeight.value ?? DATA_TABLE_WINDOW.viewport);
  return Math.max(effectiveRowHeight.value, total - measuredHeaderHeight.value);
});
const windowStyle = computed(() =>
  fixedHeight.value !== undefined ? { "--_j3-table-height": `${fixedHeight.value}px` } : undefined,
);

const headerRowCount = computed(() => (inlineFilters.value ? 2 : 1));
const windowZebra = computed(() => visibleEntries.value.length >= DATA_TABLE_WINDOW.zebraFrom);

const windowState = computed(() => {
  if (!shouldWindow.value) {
    return { start: 0, end: visibleEntries.value.length, topSpacer: 0, bottomSpacer: 0, totalHeight: 0 };
  }
  return computeTableWindow({
    count: visibleEntries.value.length,
    rowHeight: effectiveRowHeight.value,
    overscan: effectiveOverscan.value,
    offset: scrollOffset.value,
    viewport: effectiveViewportHeight.value,
  });
});

const visibleIndexByKey = computed<ReadonlyMap<J3TableRowKey, number>>(() => {
  const map = new Map<J3TableRowKey, number>();
  if (!shouldWindow.value) return map;
  const entries = visibleEntries.value;
  for (let i = 0; i < entries.length; i += 1) {
    map.set(entries[i]!.key, i);
  }
  return map;
});

const renderedWindowEntries = computed<RenderedWindowEntry[]>(() => {
  if (!shouldWindow.value) return [];
  const entries = visibleEntries.value;
  const { start, end } = windowState.value;
  const out: RenderedWindowEntry[] = [];
  const fKey = focusedRowKey.value;
  const fIdx = fKey !== null ? visibleIndexByKey.value.get(fKey) : undefined;

  if (fIdx !== undefined && fIdx < start) {
    out.push({ entry: entries[fIdx]!, logicalIndex: fIdx, pinned: true });
  }
  for (let i = start; i < end; i += 1) {
    out.push({ entry: entries[i]!, logicalIndex: i, pinned: false });
  }
  if (fIdx !== undefined && fIdx >= end) {
    out.push({ entry: entries[fIdx]!, logicalIndex: fIdx, pinned: true });
  }
  return out;
});

function resetWindowScroll(): void {
  scrollOffset.value = 0;
  const view = windowScrollRef.value?.view;
  if (view && view.scrollTop !== 0) {
    windowScrollRef.value?.hush?.();
    view.scrollTop = 0;
  }
}

function syncWindowMetrics(): void {
  const view = windowScrollRef.value?.view ?? null;
  if (!view) return;
  scrollOffset.value = view.scrollTop;
  if (view.clientHeight > 0) {
    measuredViewportHeight.value = view.clientHeight;
  }
  const headH = windowHeadRef.value?.getBoundingClientRect().height ?? 0;
  if (headH > 0) {
    measuredHeaderHeight.value = headH;
  }
  if (!explicitRowHeight.value) {
    const sampleRow = windowBodyRef.value?.querySelector<HTMLTableRowElement>(
      "tr.j3-data-table-row:not(.j3-data-table-row--pinned)",
    );
    const rowH = sampleRow?.getBoundingClientRect().height ?? 0;
    if (rowH >= 16 && (measuredRowHeight.value === null || Math.abs(rowH - measuredRowHeight.value) >= 1)) {
      if (scrollOffset.value > 0 && measuredRowHeight.value !== null) {
        const topRow = scrollOffset.value / measuredRowHeight.value;
        measuredRowHeight.value = rowH;
        const nextTop = topRow * rowH;
        windowScrollRef.value?.hush?.();
        view.scrollTop = nextTop;
        scrollOffset.value = view.scrollTop;
      } else {
        measuredRowHeight.value = rowH;
      }
    }
  }
}

function onWindowScroll(event: Event): void {
  const view = windowScrollRef.value?.view ?? null;
  if (!view || event.target !== view) return;
  scrollOffset.value = view.scrollTop;
  if (measuredViewportHeight.value === null || (!explicitRowHeight.value && measuredRowHeight.value === null)) {
    syncWindowMetrics();
  }
}

function measure(): void {
  windowScrollRef.value?.measure();
  syncWindowMetrics();
}

function scrollToIndex(index: number, align: J3VirtualListAlign = "start"): void {
  if (!visibleEntries.value.length) return;
  if (!shouldWindow.value) {
    const rows = rootEl.value?.querySelectorAll<HTMLElement>(
      ":scope > .j3-data-table-table > .j3-scroll-area-viewport > .j3-scroll-area-content > .j3-table > tbody:not(.j3-table-column-set) > tr",
    );
    const clamped = Math.min(visibleEntries.value.length - 1, Math.max(0, Number.isFinite(index) ? Math.trunc(index) : 0));
    rows?.[clamped]?.scrollIntoView?.({ block: align === "center" ? "center" : align === "end" ? "end" : "nearest" });
    return;
  }
  const view = windowScrollRef.value?.view ?? null;
  if (!view) return;
  syncWindowMetrics();
  const nextTop = tableRowIndexOffset(index, align, {
    count: visibleEntries.value.length,
    rowHeight: effectiveRowHeight.value,
    offset: scrollOffset.value,
    viewport: effectiveViewportHeight.value,
  });
  view.scrollTop = nextTop;
  scrollOffset.value = view.scrollTop;
}

let windowResizeObserver: ResizeObserver | undefined;
function connectWindowObserver(): void {
  windowResizeObserver?.disconnect();
  windowResizeObserver = undefined;
  if (!shouldWindow.value || typeof ResizeObserver !== "function") return;
  const view = windowScrollRef.value?.view;
  if (!view) return;
  windowResizeObserver = new ResizeObserver(syncWindowMetrics);
  windowResizeObserver.observe(view);
  if (windowHeadRef.value) windowResizeObserver.observe(windowHeadRef.value);
  syncWindowMetrics();
}

watch(
  [shouldWindow, () => windowScrollRef.value?.view, windowHeadRef],
  () => {
    void nextTick(connectWindowObserver);
  },
);

watch(
  () => [props.selectRows, inlineFilters.value, props.stack],
  () => {
    if (!shouldWindow.value) return;
    measuredRowHeight.value = null;
    void nextTick(syncWindowMetrics);
  },
);

watch(
  () => visibleEntries.value.length,
  (nextCount) => {
    if (!shouldWindow.value) return;
    const maxScroll = Math.max(0, nextCount * effectiveRowHeight.value - effectiveViewportHeight.value);
    if (scrollOffset.value > maxScroll) {
      const view = windowScrollRef.value?.view;
      if (view) {
        windowScrollRef.value?.hush?.();
        view.scrollTop = maxScroll;
        scrollOffset.value = view.scrollTop;
      } else {
        scrollOffset.value = maxScroll;
      }
    }
    void nextTick(() => {
      syncWindowMetrics();
      windowScrollRef.value?.measure();
    });
  },
);

// When sorting or filtering removes a previously focused row from the visible set, move focus cleanly inside the table
// rather than letting focus fall to document.body.
watch(visibleEntries, () => {
  if (!shouldWindow.value || focusedRowKey.value === null) return;
  if (visibleIndexByKey.value.has(focusedRowKey.value)) return;
  const active = typeof document !== "undefined" ? document.activeElement : null;
  const focusWasInBody = Boolean(active && windowBodyRef.value?.contains(active));
  focusedRowKey.value = null;
  if (!focusWasInBody) return;
  void nextTick(() => {
    const after = typeof document !== "undefined" ? document.activeElement : null;
    if (after && after !== document.body && after !== document.documentElement) return;
    const fallback = windowBodyRef.value?.querySelector<HTMLElement>(
      'tr.j3-data-table-row:not([aria-disabled="true"]) button:not(:disabled), tr.j3-data-table-row a[href], tr.j3-data-table-row [tabindex]:not([tabindex="-1"])',
    );
    (fallback ?? windowScrollRef.value?.view)?.focus({ preventScroll: true });
  });
});

onMounted(() => {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    coarseQuery = window.matchMedia("(pointer: coarse)");
    refreshPhone();
    coarseQuery.addEventListener("change", refreshPhone);
  }
  connectWindowObserver();
});

onBeforeUnmount(() => {
  coarseQuery?.removeEventListener("change", refreshPhone);
  windowResizeObserver?.disconnect();
  windowResizeObserver = undefined;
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

const windowedColumns = computed<NormalizedWindowColumn[]>(() =>
  tableColumns.value.map((raw) => {
    const obj = tableColumnObject(raw);
    return {
      raw,
      key: tableColumnKey(raw),
      label: tableColumnLabel(raw),
      numeric: Boolean(obj?.numeric),
      currency: obj?.currency,
      widthStyle: tableColumnWidth(raw),
      ariaSort: obj?.ariaSort,
    };
  }),
);

const totalTableColumns = computed(() => Math.max(1, windowedColumns.value.length + (numbersState.value ? 1 : 0)));

const windowFillColIndex = computed(() => {
  const cols = windowedColumns.value;
  if (!cols.length) return -1;
  const computedIndex = tableFillIndex(tableColumns.value, numbersState.value);
  if (computedIndex >= 0) return computedIndex;
  const offset = numbersState.value ? 1 : 0;
  for (let i = cols.length - 1; i >= 0; i -= 1) {
    if (!cols[i]!.numeric) return offset + i;
  }
  return offset + cols.length - 1;
});

const windowDataFillAttr = computed(() =>
  windowedColumns.value.length && windowFillColIndex.value >= 0 ? String(windowFillColIndex.value) : undefined,
);

const columnSetEntries = computed<readonly J3TableRow[]>(() => props.columnSet ?? []);

function windowColCellIndex(colIndex: number): number {
  return (numbersState.value ? 1 : 0) + colIndex;
}

function isWindowFillCell(cellIndex: number): boolean {
  return windowFillColIndex.value >= 0 && cellIndex === windowFillColIndex.value;
}

const enabledRowIds = computed<J3TableRowKey[]>(() => {
  const out: J3TableRowKey[] = [];
  const entries = processedEntries.value;
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i]!;
    if (!entry.row.disabled) out.push(entry.key);
  }
  return out;
});

const selectedEnabledCount = computed(() => {
  const ids = enabledRowIds.value;
  const selected = activeSelectedSet.value;
  if (!selected.size || !ids.length) return 0;
  let count = 0;
  for (let i = 0; i < ids.length; i += 1) {
    if (selected.has(ids[i]!)) count += 1;
  }
  return count;
});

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
  resetWindowScroll();
  emit("update:query", next);
}

function setFilter(key: string, value: J3ChoiceValue): void {
  const next = { ...filtersState.value, [key]: value };
  filtersState.value = next;
  page.value = 1;
  resetWindowScroll();
  emit("update:filters", next);
}

function setSort(key: string): void {
  const next: J3TableSort = {
    key,
    direction: sortState.value?.key === key && sortState.value.direction === "asc" ? "desc" : "asc",
  };
  sortState.value = next;
  resetWindowScroll();
  emit("update:sort", next);
}

function choose(checked: boolean, keys: readonly J3TableRowKey[]): void {
  const disabled = disabledRowKeySet.value;
  const usableKeys: J3TableRowKey[] = [];
  for (let i = 0; i < keys.length; i += 1) {
    const id = keys[i]!;
    if (!disabled.has(id)) usableKeys.push(id);
  }
  let next: J3TableRowKey[];
  if (checked) {
    const merged = new Set<J3TableRowKey>(activeSelectedList.value);
    for (let i = 0; i < usableKeys.length; i += 1) merged.add(usableKeys[i]!);
    next = Array.from(merged);
  } else {
    const removeSet = new Set<J3TableRowKey>(keys);
    next = activeSelectedList.value.filter((item) => !removeSet.has(item));
  }
  lastChooseAck = checked ? { addedKeys: new Set(usableKeys), emitted: next } : null;
  emit("update:selected", next);
}

function setPage(next: number, source?: "prev" | "next"): void {
  const clamped = Math.min(totalPages.value, Math.max(1, next));
  page.value = clamped;
  resetWindowScroll();
  if ((source === "prev" && clamped <= 1) || (source === "next" && clamped >= totalPages.value)) {
    void nextTick(() => {
      const currentBtn = paginationNavEl.value?.querySelector<HTMLElement>(
        '.j3-data-table-page-btn[aria-current="page"]',
      );
      currentBtn?.focus();
    });
  }
}

function onBodyFocusIn(event: FocusEvent): void {
  const target = event.target as HTMLElement | null;
  const tr = target?.closest<HTMLTableRowElement>("tr.j3-data-table-row");
  if (!tr || !windowBodyRef.value?.contains(tr)) return;
  const idx = Number(tr.dataset.rowIndex);
  const entry = Number.isInteger(idx) ? visibleEntries.value[idx] : undefined;
  if (entry) focusedRowKey.value = entry.key;
}

function onBodyFocusOut(event: FocusEvent): void {
  const nextTarget = event.relatedTarget as Node | null;
  if (!nextTarget || !windowBodyRef.value?.contains(nextTarget)) {
    focusedRowKey.value = null;
  }
}

function isEditableTarget(el: HTMLElement): boolean {
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  const role = el.getAttribute("role");
  return role === "combobox" || role === "listbox" || role === "slider" || role === "spinbutton";
}

function findNextNavigableRow(startIndex: number, step: 1 | -1, skipDisabled: boolean): number {
  const entries = visibleEntries.value;
  const count = entries.length;
  if (!count) return -1;
  const clamped = Math.min(count - 1, Math.max(0, startIndex));
  if (!skipDisabled) return clamped;
  for (let i = clamped; i >= 0 && i < count; i += step) {
    if (!entries[i]!.row.disabled) return i;
  }
  for (let i = clamped - step; i >= 0 && i < count; i -= step) {
    if (!entries[i]!.row.disabled) return i;
  }
  return -1;
}

function focusRowControl(targetIdx: number, cellIndex: number): void {
  const body = windowBodyRef.value;
  if (!body) return;
  const tr = body.querySelector<HTMLTableRowElement>(`tr.j3-data-table-row[data-row-index="${targetIdx}"]`);
  if (!tr) return;
  const focusSelector =
    'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
  const sameCell = cellIndex >= 0 ? tr.cells[cellIndex] : undefined;
  const control =
    sameCell?.querySelector<HTMLElement>(focusSelector) ??
    tr.querySelector<HTMLElement>(focusSelector);
  control?.focus({ preventScroll: true });
}

function onBodyKeydown(event: KeyboardEvent): void {
  if (event.isComposing || event.altKey || event.metaKey) return;
  const target = event.target as HTMLElement | null;
  if (!target || isEditableTarget(target)) return;
  const tr = target.closest<HTMLTableRowElement>("tr.j3-data-table-row");
  if (!tr || !windowBodyRef.value?.contains(tr)) return;
  const currentIdx = Number(tr.dataset.rowIndex);
  if (!Number.isInteger(currentIdx)) return;

  if ((event.key === " " || event.key === "Enter") && tr.classList.contains("j3-data-table-row--pinned")) {
    scrollToIndex(currentIdx, "nearest");
    return;
  }

  const key = event.key;
  if (
    key !== "ArrowDown" &&
    key !== "ArrowUp" &&
    key !== "PageDown" &&
    key !== "PageUp" &&
    key !== "Home" &&
    key !== "End"
  ) {
    return;
  }
  if (event.ctrlKey && key !== "Home" && key !== "End") return;

  const count = visibleEntries.value.length;
  if (!count) return;
  const pageStep = Math.max(1, Math.floor(effectiveViewportHeight.value / effectiveRowHeight.value));
  let rawTarget = currentIdx;
  let step: 1 | -1 = 1;
  let align: J3VirtualListAlign = "nearest";

  if (key === "ArrowDown") {
    rawTarget = Math.min(count - 1, currentIdx + 1);
    step = 1;
  } else if (key === "ArrowUp") {
    rawTarget = Math.max(0, currentIdx - 1);
    step = -1;
  } else if (key === "PageDown") {
    rawTarget = Math.min(count - 1, currentIdx + pageStep);
    step = 1;
  } else if (key === "PageUp") {
    rawTarget = Math.max(0, currentIdx - pageStep);
    step = -1;
  } else if (key === "Home") {
    rawTarget = 0;
    step = 1;
    align = "start";
  } else if (key === "End") {
    rawTarget = count - 1;
    step = -1;
    align = "end";
  }

  const isCheckbox = target.classList.contains("j3-checkbox-control");
  const targetIdx = findNextNavigableRow(rawTarget, step, isCheckbox);
  if (targetIdx < 0) return;

  event.preventDefault();
  const td = target.closest<HTMLTableCellElement>("td");
  const cellIndex = td ? td.cellIndex : -1;
  const targetEntry = visibleEntries.value[targetIdx];
  if (targetEntry) focusedRowKey.value = targetEntry.key;
  scrollToIndex(targetIdx, align);
  void nextTick(() => focusRowControl(targetIdx, cellIndex));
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

const FilterRow = (p: { rowindex?: number }) =>
  h("tr", { class: "j3-data-table-filters", "aria-rowindex": p.rowindex }, [
    numbersState.value ? h("th") : null,
    props.selectRows ? h("th") : null,
    ...sourceColumns.value.map((col, colIdx) => {
      const key = tableColumnKey(col);
      const opts = isColumnFilterOptions(col);
      return h(
        "th",
        { key: `filter-${key}-${colIdx}` },
        opts
          ? h(J3Select, {
              modelValue: filtersState.value[key] ?? "",
              options: selectFilterOptions(opts),
              label: `Filter ${tableColumnLabel(col).toLowerCase()}`,
              selectable: resolvedSelectable.value,
              "onUpdate:modelValue": (v) => setFilter(key, v as J3ChoiceValue),
            })
          : isColumnFilterText(col)
            ? h(J3TextField, {
                modelValue: String(filtersState.value[key] ?? ""),
                label: `Filter ${tableColumnLabel(col).toLowerCase()}`,
                placeholder: "Filter",
                clearable: true,
                selectable: resolvedSelectable.value,
                "onUpdate:modelValue": (v: string) => setFilter(key, v),
              })
            : undefined,
      );
    }),
  ]);

const HeaderContent = (p: { column: J3TableColumn }) => {
  const key = tableColumnKey(p.column);
  if (key === SELECT_COLUMN_KEY) {
    return h(
      J3Checkbox,
      {
        modelValue: allSelected.value,
        indeterminate: someSelected.value,
        disabled: !enabledRowIds.value.length,
        label: "All",
        selectable: resolvedSelectable.value,
        "onUpdate:modelValue": (checked: boolean) => choose(checked, enabledRowIds.value),
      },
      {
        default: () => (inlineFilters.value ? h("em", { class: "j3-table-sr" }, "Select all") : "All"),
      },
    );
  }
  if (isColumnSortable(p.column)) {
    return h(
      J3Button,
      {
        variant: "tertiary",
        class: ["j3-table-sort-btn", { "j3-table-sort-btn--numeric": Boolean(tableColumnObject(p.column)?.numeric) }],
        selectable: resolvedSelectable.value,
        onClick: () => setSort(key),
      },
      { default: () => sortHeaderText(p.column) },
    );
  }
  return tableColumnLabel(p.column);
};

const CellContent = (p: {
  row: J3TableRow;
  column: J3TableColumn;
  value: unknown;
  index: number;
  id: J3TableRowKey;
}) => {
  if (tableColumnKey(p.column) === SELECT_COLUMN_KEY) {
    const keyText = String(p.id);
    return h(
      J3Checkbox,
      {
        modelValue: activeSelectedSet.value.has(p.id),
        disabled: Boolean(p.row.disabled),
        label: keyText,
        selectable: resolvedSelectable.value,
        "onUpdate:modelValue": (checked: boolean) => {
          if (!p.row.disabled) choose(checked, [p.id]);
        },
      },
      {
        default: () =>
          inlineFilters.value
            ? h("em", { class: "j3-table-sr" }, `Select ${keyText}`)
            : queryState.value
              ? h(J3Match, { text: keyText, query: queryState.value, selectable: resolvedSelectable.value })
              : keyText,
      },
    );
  }
  if (slots.cell) {
    return slots.cell({
      row: p.row,
      column: p.column,
      value: p.value,
      index: p.index,
      highlight: createHighlight(cellQuery(p.column)),
    });
  }
  if (isTableMoneyCell(p.column, p.value)) {
    return h(J3Money, {
      amount: Number(p.value),
      currency: resolveCurrency(p.column, p.row),
      disabled: Boolean(p.row.disabled),
      kind: resolveTableMoneyKind(p.column, p.row),
      selectable: resolvedSelectable.value,
    });
  }
  const q = cellQuery(p.column);
  if (q) {
    return h(J3Match, {
      text: formatTableCellText(p.value),
      query: q,
      selectable: resolvedSelectable.value,
    });
  }
  return formatTableCellText(p.value);
};

defineExpose<J3DataTableMethods>({ measure, scrollToIndex });
</script>

<template>
  <div
    ref="rootEl"
    :class="['j3-data-table', { 'j3-data-table--interactive': selectRows, 'j3-data-table--windowed': shouldWindow }]"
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

    <J3ScrollArea
      v-if="shouldWindow"
      ref="windowScrollRef"
      class="j3-table-wrap j3-data-table-table j3-data-table-window"
      both
      :label="label || 'Table'"
      :selectable="resolvedSelectable"
      :style="windowStyle"
      @scroll.capture.passive="onWindowScroll"
    >
      <table
        v-table-rules
        :class="['j3-table', 'j3-data-table-windowed', { 'j3-table--stack': stack }]"
        :data-fill="windowDataFillAttr"
        :data-zebra="windowZebra ? 'true' : undefined"
        :aria-label="label || 'Data'"
        :aria-rowcount="headerRowCount + visibleEntries.length"
        :data-j3-selectable="String(resolvedSelectable)"
      >
        <thead ref="windowHeadRef">
          <tr :aria-rowindex="1">
            <th
              v-if="numbersState"
              scope="col"
              class="j3-table-numeric"
              :data-flexible="isWindowFillCell(0) ? '' : undefined"
            >#</th>
            <th
              v-for="(col, colIdx) in windowedColumns"
              :key="`${col.key}-${colIdx}`"
              scope="col"
              :style="col.widthStyle"
              :aria-sort="col.ariaSort"
              :class="{ 'j3-table-numeric': col.numeric }"
              :data-flexible="isWindowFillCell(windowColCellIndex(colIdx)) ? '' : undefined"
            >
              <HeaderContent :column="col.raw" />
            </th>
          </tr>
          <FilterRow v-if="inlineFilters" :rowindex="2" />
        </thead>
        <tbody
          ref="windowBodyRef"
          @focusin="onBodyFocusIn"
          @focusout="onBodyFocusOut"
          @keydown="onBodyKeydown"
        >
          <template v-if="visibleEntries.length">
            <tr
              v-if="windowState.topSpacer > 0"
              class="j3-data-table-spacer j3-data-table-spacer--top"
              aria-hidden="true"
              role="presentation"
            >
              <td
                :colspan="totalTableColumns"
                data-flexible=""
                :style="{ height: `${windowState.topSpacer}px` }"
              />
            </tr>
            <tr
              v-for="item in renderedWindowEntries"
              :key="item.entry.key"
              :class="[
                'j3-data-table-row',
                {
                  'j3-data-table-row--even': item.logicalIndex % 2 === 1,
                  'j3-data-table-row--last': item.logicalIndex === visibleEntries.length - 1,
                  'j3-data-table-row--pinned': item.pinned,
                },
              ]"
              :data-row-index="item.logicalIndex"
              :aria-rowindex="headerRowCount + item.logicalIndex + 1"
              :aria-selected="selectRows && activeSelectedSet.has(item.entry.key) ? 'true' : undefined"
              :aria-disabled="item.entry.row.disabled ? 'true' : undefined"
            >
              <td
                v-if="numbersState"
                class="j3-table-numeric"
                :data-flexible="isWindowFillCell(0) ? '' : undefined"
              >{{ numberText(item.logicalIndex + 1) }}</td>
              <td
                v-for="(col, colIdx) in windowedColumns"
                :key="`${col.key}-${colIdx}`"
                :class="{ 'j3-table-numeric': col.numeric }"
                :data-column="col.key === SELECT_COLUMN_KEY ? 'Select' : col.label"
                :data-flexible="isWindowFillCell(windowColCellIndex(colIdx)) ? '' : undefined"
              >
                <CellContent
                  :row="item.entry.row"
                  :column="col.raw"
                  :value="item.entry.row[col.key]"
                  :index="item.logicalIndex"
                  :id="item.entry.key"
                />
              </td>
            </tr>
            <tr
              v-if="windowState.bottomSpacer > 0"
              class="j3-data-table-spacer j3-data-table-spacer--bottom"
              aria-hidden="true"
              role="presentation"
            >
              <td
                :colspan="totalTableColumns"
                data-flexible=""
                :style="{ height: `${windowState.bottomSpacer}px` }"
              />
            </tr>
          </template>
          <tr v-else class="j3-table-empty-row">
            <td :colspan="totalTableColumns" data-flexible="">
              <slot name="empty">{{ empty ?? "No matching rows" }}</slot>
            </td>
          </tr>
        </tbody>
        <tbody
          v-if="columnSetEntries.length"
          class="j3-table-column-set"
          aria-hidden="true"
          inert
        >
          <tr v-for="(row, rowIdx) in columnSetEntries" :key="`colset-${rowIdx}`">
            <td
              v-if="numbersState"
              class="j3-table-numeric"
              :data-flexible="isWindowFillCell(0) ? '' : undefined"
            >{{ numberText(rowIdx + 1) }}</td>
            <td
              v-for="(col, colIdx) in windowedColumns"
              :key="`colset-${col.key}-${colIdx}`"
              :class="{ 'j3-table-numeric': col.numeric }"
              :data-flexible="isWindowFillCell(windowColCellIndex(colIdx)) ? '' : undefined"
            >
              <template v-if="col.key === SELECT_COLUMN_KEY" />
              <J3Money
                v-else-if="isTableMoneyCell(col.raw, row[col.key])"
                :amount="Number(row[col.key])"
                :currency="resolveCurrency(col.raw, row)"
                :disabled="Boolean(row.disabled)"
                :kind="resolveTableMoneyKind(col.raw, row)"
                :selectable="resolvedSelectable"
              />
              <template v-else>{{ formatTableCellText(row[col.key]) }}</template>
            </td>
          </tr>
        </tbody>
      </table>
    </J3ScrollArea>

    <J3Table
      v-else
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
        <FilterRow />
      </template>

      <template #header="{ column }">
        <HeaderContent :column="column" />
      </template>

      <template #cell="{ row, column, value, index }">
        <CellContent
          :row="row"
          :column="column"
          :value="value"
          :index="index"
          :id="entryKeyAt(row, index)"
        />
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
