<script setup lang="ts">
import { computed, defineComponent, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, provide, ref, shallowRef, toRaw, useAttrs, watch, type VNode } from "vue";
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
  tableColumnDomKeys,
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
  owner: J3TableRow;
  fallback?: boolean;
}

interface NormalizedWindowColumn {
  raw: J3TableColumn;
  key: string;
  label: string;
  numeric: boolean;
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
// Keep spare owners for removed repeats until they return, as a controlled
// selection may still refer to them. Slots always receive the actual record.
const repeatOwners = new WeakMap<J3TableRow, J3TableRow[]>();
const fallbackKeyByRow = new WeakMap<J3TableRow, J3TableRowKey>();

// Match repetitions in source order between surviving neighbors. For example,
// [A, B, A] -> [B, A] keeps the A after B. A refreshed keyed neighbor can still
// anchor a run, but its own editor must never be reused for the new record.
function sourceOwners(
  rows: readonly J3TableRow[],
  previous: readonly IndexedTableRow[],
  explicitKeys: ReadonlySet<J3TableRowKey>,
): J3TableRow[] {
  type Anchor = J3TableRow | J3TableRowKey | undefined;
  const owners: J3TableRow[] = [];
  const counts = new Map<J3TableRow, number>();
  const repeats = new Map<J3TableRow, {
    prior: J3TableRow[];
    runs: Map<Anchor, number[]>;
    matched: Set<J3TableRow>;
    unmatched: number[];
  }>();
  rows.forEach((row, index) => {
    if (!row) return;
    const raw = toRaw(row);
    owners[index] = raw;
    counts.set(raw, (counts.get(raw) ?? 0) + 1);
    if (!repeats.has(raw) && (counts.get(raw) === 2 || repeatOwners.has(raw))) {
      repeats.set(raw, { prior: [], runs: new Map(), matched: new Set(), unmatched: [] });
    }
  });
  if (!repeats.size) return owners;

  for (const entry of previous) repeats.get(toRaw(entry.row))?.prior.push(entry.owner);
  // A stable sort preserves the order of equal records. When the count stays
  // the same each occurrence also anchors the next run, even for [A, B, A, B].
  const anchors = new Set<Anchor>();
  let anchor: Anchor;
  for (const [position, entry] of previous.entries()) {
    const raw = toRaw(entry.row);
    const group = repeats.get(raw);
    if (!group) {
      if (counts.has(raw)) anchor = raw;
      else if (!entry.fallback && explicitKeys.has(entry.key)) anchor = entry.key;
      else continue;
      anchors.add(anchor);
      continue;
    }
    if (group.prior.length === counts.get(raw)) {
      anchor = entry.owner;
      continue;
    }
    const run = group.runs.get(anchor) ?? [];
    run.push(position);
    group.runs.set(anchor, run);
  }
  for (const group of repeats.values()) {
    for (const run of group.runs.values()) run.reverse();
  }
  anchor = undefined;
  let lastMatched = -1;
  owners.forEach((raw, index) => {
    const group = repeats.get(raw);
    if (!group) {
      const id = rows[index]![props.rowKey];
      if (anchors.has(raw)) anchor = raw;
      else if (isRowKey(id) && anchors.has(id)) anchor = id;
      else return;
      lastMatched = -1;
      return;
    }
    if (group.prior.length === counts.get(raw)) {
      lastMatched = -1;
      anchor = group.prior[group.matched.size]!;
      owners[index] = anchor;
      group.matched.add(anchor);
      return;
    }
    // Within a run, matching one repeat narrows the remaining candidates
    // for every other repeat. Never walk back across a surviving neighbor.
    const run = group.runs.get(anchor);
    while (run?.length && run[run.length - 1]! <= lastMatched) run.pop();
    const position = run?.pop();
    if (position !== undefined) {
      lastMatched = position;
      const owner = previous[position]!.owner;
      owners[index] = owner;
      group.matched.add(owner);
    } else group.unmatched.push(index);
  });
  // Reserve all anchored survivors before reusing an unmatched or retired owner.
  for (const [raw, { prior, matched, unmatched }] of repeats) {
    if (!unmatched.length) continue;
    const pool = repeatOwners.get(raw) ?? [raw];
    repeatOwners.set(raw, pool);
    const available = [...new Set([...prior, ...pool])].filter((owner) => !matched.has(owner));
    unmatched.forEach((index, ordinal) => {
      const owner = available[ordinal] ?? {};
      if (!available[ordinal]) pool.push(owner);
      owners[index] = owner;
    });
  }
  return owners;
}

// Public keys can move between records. A mounted editor belongs to the specific
// source occurrence, even when its fallback is displaced or an ID is reused.
const domKeys = new WeakMap<J3TableRow, symbol>();
function rowDomKey({ owner }: IndexedTableRow): symbol {
  const cached = domKeys.get(owner);
  if (cached) return cached;
  const key = Symbol();
  domKeys.set(owner, key);
  return key;
}

interface RowIdentityState {
  entries: IndexedTableRow[];
  legacyKeys: Map<number, J3TableRowKey | undefined>;
  currentKeyByRow: Map<J3TableRow, J3TableRowKey>;
  pendingDisplacements: Map<J3TableRowKey, J3TableRow>;
  remap: Map<J3TableRowKey, J3TableRowKey>;
}

const rowIdentity = shallowRef<RowIdentityState>({
  entries: [],
  legacyKeys: new Map(),
  currentKeyByRow: new Map(),
  pendingDisplacements: new Map(),
  remap: new Map(),
});

let pendingSelection: readonly J3TableRowKey[] | undefined;

function emitSelection(keys: J3TableRowKey[]): void {
  pendingSelection = rowIdentity.value.pendingDisplacements.size ? [...keys] : undefined;
  emit("update:selected", keys);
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

function isRowKey(value: unknown): value is J3TableRowKey {
  return typeof value === "string" || (typeof value === "number" && Number.isFinite(value));
}

function resolveSelectedKey(id: J3TableRowKey): J3TableRowKey | undefined {
  const { legacyKeys, pendingDisplacements, remap } = rowIdentity.value;
  if (typeof id === "number" && !Number.isFinite(id)) return legacyKeys.get(id);
  return pendingDisplacements.has(id) ? remap.get(id) : id;
}

function recomputeRowIdentity(): void {
  const rows = sourceRows.value;
  const rowKeyProp = props.rowKey;
  const currentSelected = props.selected ?? [];
  const currentSelectedSet = new Set<J3TableRowKey>(currentSelected);
  const prevState = rowIdentity.value;

  // Pass 1: reserve all explicit row[rowKey] IDs first.
  const usedKeys = new Set<J3TableRowKey>();
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row) continue;
    const explicit = row[rowKeyProp];
    if (isRowKey(explicit)) {
      usedKeys.add(explicit);
    }
  }

  // Carry forward pending stale-key -> owning-row displacements while the stale key remains in props.selected.
  const nextPendingDisplacements = new Map<J3TableRowKey, J3TableRow>();
  for (const [staleKey, ownerRaw] of prevState.pendingDisplacements) {
    if (currentSelectedSet.has(staleKey)) {
      nextPendingDisplacements.set(staleKey, ownerRaw);
    }
  }
  // Reserve selected fallbacks before either cached or fresh assignments. A
  // removed occurrence has no target until it returns or the parent reconciles.
  for (const { key, fallback, owner } of prevState.entries) {
    if (fallback && currentSelectedSet.has(key) && !nextPendingDisplacements.has(key)) {
      nextPendingDisplacements.set(key, owner);
    }
  }

  // Pass 2: reserve surviving cached fallback assignments before allocating any new fallback keys (review a5.2).
  const owners = sourceOwners(rows, prevState.entries, usedKeys);
  const assignedKeyByRow = new Map<J3TableRow, J3TableRowKey>();
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row) continue;
    const raw = owners[i]!;
    if (isRowKey(row[rowKeyProp])) {
      fallbackKeyByRow.delete(raw);
      continue;
    }
    const cached = fallbackKeyByRow.get(raw);
    if (cached === undefined || usedKeys.has(cached)) continue;
    const reserved = nextPendingDisplacements.get(cached);
    if (!reserved || reserved === raw) {
      usedKeys.add(cached);
      assignedKeyByRow.set(raw, cached);
    }
  }

  // Pass 3: allocate non-colliding fallback keys for remaining keyless rows (new or displaced).
  let nextFallback = 0;
  const legacyKeys = new Map<number, J3TableRowKey | undefined>();
  const currentKeyByRow = new Map<J3TableRow, J3TableRowKey>();
  const entries: IndexedTableRow[] = [];
  for (let sourceIndex = 0; sourceIndex < rows.length; sourceIndex += 1) {
    const row = rows[sourceIndex];
    if (!row) continue;
    const raw = owners[sourceIndex]!;
    const explicit = row[rowKeyProp];
    if (isRowKey(explicit)) {
      currentKeyByRow.set(raw, explicit);
      entries.push({ row, key: explicit, owner: raw });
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
      fallbackKeyByRow.set(raw, candidate);
    }
    currentKeyByRow.set(raw, candidate);
    // Older controlled selections could contain NaN or infinities. Only a unique owner can claim one.
    if (typeof explicit === "number") legacyKeys.set(explicit, legacyKeys.has(explicit) ? undefined : candidate);
    entries.push({ row, key: candidate, owner: raw, fallback: true });
  }

  // Read the whole previous ownership map before retiring any displacement.
  // For A: 0 -> 1 and B: 1 -> 2, selected [0, 1] still names A and B.
  const previousKeys = new Set(nextPendingDisplacements.keys());
  for (const [staleKey, ownerRaw] of nextPendingDisplacements) {
    const ownerKey = currentKeyByRow.get(ownerRaw);
    if (ownerKey === staleKey ||
      (ownerKey !== undefined && currentSelectedSet.has(ownerKey) && !previousKeys.has(ownerKey))) {
      nextPendingDisplacements.delete(staleKey);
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
    legacyKeys,
    currentKeyByRow,
    pendingDisplacements: nextPendingDisplacements,
    remap: nextRemap,
  };

  if (resolvedSelectionChanged) {
    const remapped: J3TableRowKey[] = [];
    const seen = new Set<J3TableRowKey>();
    for (let i = 0; i < currentSelected.length; i += 1) {
      const id = currentSelected[i]!;
      const target = resolveSelectedKey(id);
      if (target === undefined || seen.has(target)) continue;
      seen.add(target);
      remapped.push(target);
    }
    emitSelection(remapped);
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
  // Batch the intermediate writes of a reactive sort into one source order.
  { immediate: true, flush: "pre" },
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
    const { pendingDisplacements, currentKeyByRow } = rowIdentity.value;
    if (!pendingDisplacements.size) {
      pendingSelection = undefined;
      return;
    }
    // Parents may sort the emitted selection before returning it. Compare
    // membership without changing either the event or the parent's order.
    const nextSet = new Set<J3TableRowKey>(next);
    const acknowledged = pendingSelection?.length === nextSet.size &&
      pendingSelection.every((key) => nextSet.has(key));
    pendingSelection = undefined;
    let changed = false;
    const nextPending = new Map(pendingDisplacements);
    for (const [staleKey, ownerRaw] of pendingDisplacements) {
      const ownerKey = currentKeyByRow.get(ownerRaw);
      const ownerSelectedDirectly = ownerKey !== undefined && nextSet.has(ownerKey) && !pendingDisplacements.has(ownerKey);
      if (acknowledged || !nextSet.has(staleKey) || ownerSelectedDirectly) {
        nextPending.delete(staleKey);
        changed = true;
      }
    }
    if (changed) {
      const nextRemap = buildDisplacementRemap(nextPending, currentKeyByRow);
      rowIdentity.value = { ...rowIdentity.value, pendingDisplacements: nextPending, remap: nextRemap };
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
  const out: J3TableRowKey[] = [];
  const seen = new Set<J3TableRowKey>();
  const list = selectedList.value;
  const disabled = disabledRowKeySet.value;
  for (let i = 0; i < list.length; i += 1) {
    const id = list[i]!;
    const resolved = resolveSelectedKey(id);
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

// Cell slots can own edits we cannot observe, even when the editor is blurred.
// Vue updates slots in place, so recheck before rendering a changed set of slots.
const attrs = useAttrs();
function editingValue(value: unknown): boolean | undefined {
  switch (String(value).toLowerCase()) {
    case "":
    case "true":
    case "plaintext-only": return true;
    case "false": return false;
    default: return undefined;
  }
}
function hasEditingSurface(): boolean {
  if (slots.cell) return true;
  const own = editingValue(attrs.contenteditable ?? attrs.contentEditable ?? rootEl.value?.getAttribute("contenteditable"));
  if (own !== undefined) return own;
  // A shadow boundary or a projected slot can change the editable context
  // independently of the light DOM. Keep these tables fully mounted.
  if (rootEl.value && "host" in rootEl.value.getRootNode()) return true;
  for (let el = rootEl.value; el; el = el.parentElement) {
    if (el.assignedSlot || el.parentElement?.shadowRoot) return true;
  }
  // Invalid and absent values inherit. The closest valid value wins, including
  // an explicit false inside another editing host.
  for (let el = rootEl.value?.parentElement?.closest("[contenteditable]"); el;
    el = el.parentElement?.closest("[contenteditable]")) {
    const inherited = editingValue(el.getAttribute("contenteditable"));
    if (inherited !== undefined) return inherited;
  }
  return Boolean(rootEl.value?.parentElement?.isContentEditable);
}
const editable = ref(hasEditingSurface());
let editingObserver: MutationObserver | undefined;
function checkEditingSurface() {
  editable.value = hasEditingSurface();
}
onBeforeUpdate(checkEditingSurface);

const canWindow = computed(() =>
  !editable.value && !props.stack && !props.loading && !props.error && props.virtual !== false,
);
const shouldWindow = computed(() => canWindow.value &&
  (props.virtual || visibleEntries.value.length > DATA_TABLE_WINDOW.threshold));
// Keep an inline filter mounted during live searches, drawing every short result.
const editingWindowFilter = ref(false);
const useWindowShell = computed(() => shouldWindow.value ||
  (canWindow.value && editingWindowFilter.value &&
    (Boolean(queryState.value) || Object.values(filtersState.value).some((v) => v != null && v !== ""))));

const visibleRows = computed<J3TableRow[]>(() =>
  useWindowShell.value ? [] : visibleEntries.value.map((entry) => entry.row),
);
const visibleRowKeys = computed<J3TableRowKey[]>(() =>
  useWindowShell.value ? [] : visibleEntries.value.map((entry) => entry.key),
);

const tableBridge = computed<J3DataTableBridge>(() => ({
  rows: visibleRows.value,
  rowKeys: visibleRowKeys.value,
  domKeys: useWindowShell.value ? [] : visibleEntries.value.map(rowDomKey),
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
  measuredRowHeight.value ??
  explicitRowHeight.value ??
  (props.selectRows ? DATA_TABLE_WINDOW.selectableRowHeight : DATA_TABLE_WINDOW.rowHeight),
);
const effectiveViewportHeight = computed(() => {
  const measured = measuredViewportHeight.value;
  const total = measured && measured > 0 ? measured : (fixedHeight.value ?? DATA_TABLE_WINDOW.viewport);
  return Math.max(1, total - measuredHeaderHeight.value);
});
const windowStyle = computed(() =>
  fixedHeight.value !== undefined ? { "--_j3-table-height": `${fixedHeight.value}px` } : undefined,
);

const headerRowCount = computed(() => (inlineFilters.value ? 2 : 1));
const windowZebra = computed(() => visibleEntries.value.length >= DATA_TABLE_WINDOW.zebraFrom);

function geometry() {
  return {
    count: visibleEntries.value.length,
    rowHeight: effectiveRowHeight.value,
    offset: scrollOffset.value,
    viewport: effectiveViewportHeight.value,
  };
}

const windowState = computed(() => {
  if (!shouldWindow.value) {
    return { start: 0, end: visibleEntries.value.length, topSpacer: 0, bottomSpacer: 0, totalHeight: 0 };
  }
  return computeTableWindow({ ...geometry(), overscan: effectiveOverscan.value });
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
  if (!useWindowShell.value) return [];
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

function setWindowTop(top: number): void {
  const view = windowScrollRef.value?.view;
  if (!view) return;
  if (view.scrollTop !== top) {
    windowScrollRef.value?.hush?.();
    view.scrollTop = top;
  }
  scrollOffset.value = view.scrollTop;
}

function syncWindowMetrics(): void {
  const view = windowScrollRef.value?.view;
  if (!view || !shouldWindow.value) return;
  scrollOffset.value = view.scrollTop;
  if (view.clientHeight > 0) measuredViewportHeight.value = view.clientHeight;
  measuredHeaderHeight.value = windowHeadRef.value?.getBoundingClientRect().height ?? 0;
  const row = windowBodyRef.value?.querySelector("tr[data-row-index]:not(.j3-data-table-row--pinned)");
  const height = row?.getBoundingClientRect().height;
  if (height && height > 0 && height !== effectiveRowHeight.value) {
    const anchor = view.scrollTop / effectiveRowHeight.value;
    measuredRowHeight.value = height;
    setWindowTop(anchor * height);
  }
}

watch(() => windowScrollRef.value?.view, (view, _, onCleanup) => {
  if (!view) return;
  const onScroll = () => { scrollOffset.value = view.scrollTop; };
  view.addEventListener("scroll", onScroll, { passive: true });
  onCleanup(() => view.removeEventListener("scroll", onScroll));
}, { flush: "post" });

function measure(): void {
  syncWindowMetrics();
  windowScrollRef.value?.measure();
}

const tableSelector = ":scope > .j3-data-table-table > .j3-scroll-area-viewport > .j3-scroll-area-content > .j3-table";
const dataBodySelector = `${tableSelector} > tbody:not(.j3-table-column-set)`;

function scrollToIndex(index: number, align: J3VirtualListAlign = "start"): void {
  if (!visibleEntries.value.length) return;
  if (!shouldWindow.value) {
    const rows = rootEl.value?.querySelectorAll<HTMLElement>(`${dataBodySelector} > tr`);
    const clamped = Math.min(visibleEntries.value.length - 1, Math.max(0, Number.isFinite(index) ? Math.trunc(index) : 0));
    rows?.[clamped]?.scrollIntoView?.({ block: align });
    return;
  }
  syncWindowMetrics();
  setWindowTop(tableRowIndexOffset(index, align, geometry()));
}

watch([shouldWindow, windowBodyRef], ([enabled, body], _, onCleanup) => {
  const view = windowScrollRef.value?.view;
  if (!enabled || !body || !view) return;
  syncWindowMetrics();
  if (typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(syncWindowMetrics);
  observer.observe(view);
  observer.observe(body);
  if (windowHeadRef.value) observer.observe(windowHeadRef.value);
  onCleanup(() => observer.disconnect());
}, { flush: "post" });

function focusToolbar(): void {
  rootEl.value?.querySelector<HTMLElement>(":scope > .j3-data-table-toolbar > .j3-switch")?.focus();
}

// Snapshot the logical columns alongside each rendered row order. A single parent
// update can replace the shell, move selection or numbering and reorder data columns.
const focusColumns = computed(() => [
  ...(numbersState.value ? [null] : []),
  ...(props.selectRows ? [SELECT_COLUMN_KEY] : []),
  ...sourceColumns.value.map(tableColumnKey),
]);

function survivingIndex(previous: IndexedTableRow): number {
  // A fallback belongs only to its source object. An explicit ID can also survive
  // an immutable refresh, but must never match a newly allocated fallback.
  const ownerKey = rowIdentity.value.currentKeyByRow.get(previous.owner);
  if (ownerKey === undefined && previous.fallback) return -1;
  const key = ownerKey ?? previous.key;
  const index = shouldWindow.value
    ? visibleIndexByKey.value.get(key) ?? -1
    : visibleEntries.value.findIndex((entry) => entry.key === key);
  return ownerKey === undefined && visibleEntries.value[index]?.fallback ? -1 : index;
}

watch([visibleEntries, useWindowShell, focusColumns], ([, shell, columns], [previous, oldShell, oldColumns]) => {
  if (shell !== oldShell) focusedRowKey.value = null;
  const root = rootEl.value;
  if (!root) return;
  const doc = root.ownerDocument;
  const active = doc.activeElement;
  if (!(active instanceof HTMLElement) || !root.contains(active)) return;
  // Follow the outer slot cell for focus handoff only. Nested controls still own their keys.
  const table = root.querySelector(tableSelector);
  let cell = active.closest<HTMLTableCellElement>("th, td");
  while (cell && cell.closest("table") !== table) {
    cell = cell.parentElement?.closest<HTMLTableCellElement>("th, td") ?? null;
  }
  const row = cell?.closest("tr");
  if (!row) return;
  const column = cell && oldColumns[cell.cellIndex];
  const cellIndex = column == null ? -1 : columns.indexOf(column);
  const canRestore = () => doc.activeElement === active || doc.activeElement === doc.body;
  const selection = (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) &&
    active.selectionStart !== null
    ? [active.selectionStart, active.selectionEnd, active.selectionDirection ?? undefined] as const
    : null;
  if (row.parentElement?.tagName === "THEAD") {
    const filter = row.classList.contains("j3-data-table-filters");
    const selector = filter ? ".j3-data-table-filters" : ":first-child";
    const selectorForControl = active.matches("input") ? "input" : "button";
    void nextTick(() => {
      if (!canRestore() || active.isConnected) return;
      const header = root.querySelector<HTMLTableRowElement>(`${tableSelector} > thead > tr${selector}`);
      const control = header?.cells[cellIndex]?.querySelector<HTMLElement>(selectorForControl);
      if (!control) return focusToolbar();
      control.focus();
      if (selection && control instanceof HTMLInputElement) control.setSelectionRange(...selection);
    });
    return;
  }
  if (row.parentElement !== root.querySelector(dataBodySelector)) return;
  // Moving a keyed row can blur its still-connected editor. Only refocus the
  // original node. A surviving nested table handles its own control removals.
  if (column !== SELECT_COLUMN_KEY) {
    const activeTable = active.closest(".j3-data-table");
    void nextTick(() => {
      if (!canRestore()) return;
      if (!active.isConnected) {
        if (activeTable === root || !activeTable?.isConnected) focusToolbar();
        return;
      }
      if (doc.activeElement === active || !cell?.contains(active)) return;
      active.focus({ preventScroll: true });
      if (selection && (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement)) {
        active.setSelectionRange(...selection);
      }
    });
    return;
  }
  const entry = previous[Number(row.dataset.rowIndex ?? row.sectionRowIndex)];
  if (!entry) return;
  const index = survivingIndex(entry);
  focusedRowKey.value = shell && index >= 0 ? visibleEntries.value[index]!.key : null;
  if (index >= 0 && shouldWindow.value && oldShell) {
    setWindowTop(tableRowIndexOffset(index, "nearest", geometry()));
  }
  void nextTick(() => {
    if (!canRestore()) return;
    if (index < 0 || !props.selectRows) return focusToolbar();
    if (shouldWindow.value) {
      scrollToIndex(index, "nearest");
      // A newly mounted window may still have the destination pinned outside
      // its initial range. Wait only when scrolling must render the row first.
      if (!windowBodyRef.value?.querySelector(`tr[data-row-index="${index}"]:not(.j3-data-table-row--pinned)`)) {
        void nextTick(() => {
          if (canRestore()) focusCheckbox(index);
        });
        return;
      }
    }
    focusCheckbox(index);
  });
});

function observeEditingContext() {
  editingObserver?.disconnect();
  checkEditingSurface();
  if (rootEl.value) editingObserver?.observe(rootEl.value, { attributeFilter: ["contenteditable"] });
  // Each parent reports a move of its direct child. Rebind after Teleport
  // or a wrapper move without watching changes inside the table.
  for (let parent = rootEl.value?.parentNode; parent; parent = parent.parentNode) {
    editingObserver?.observe(parent, { childList: true, attributeFilter: ["contenteditable"] });
  }
}

onMounted(() => {
  if (typeof MutationObserver !== "undefined") {
    editingObserver = new MutationObserver((changes) => {
      if (changes.some((change) => change.removedNodes.length)) observeEditingContext();
      else checkEditingSurface();
    });
  }
  observeEditingContext();
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    coarseQuery = window.matchMedia("(pointer: coarse)");
    refreshPhone();
    coarseQuery.addEventListener("change", refreshPhone);
  }
});

onBeforeUnmount(() => {
  editingObserver?.disconnect();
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

const cellKeys = computed(() => tableColumnDomKeys(tableColumns.value));
const windowedColumns = computed<NormalizedWindowColumn[]>(() =>
  tableColumns.value.map((raw) => {
    const obj = tableColumnObject(raw);
    return {
      raw,
      key: tableColumnKey(raw),
      label: tableColumnLabel(raw),
      numeric: Boolean(obj?.numeric),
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

function dataAttrs(attrs: Record<string, string | undefined>): Record<string, string | undefined> {
  return attrs;
}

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
  editingWindowFilter.value = useWindowShell.value;
  queryState.value = next;
  page.value = 1;
  resetWindowScroll();
  emit("update:query", next);
}

function setFilter(key: string, value: J3ChoiceValue): void {
  editingWindowFilter.value = useWindowShell.value;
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
  emitSelection(next);
}

function setPage(next: number, source?: "prev" | "next"): void {
  const clamped = Math.min(totalPages.value, Math.max(1, next));
  editingWindowFilter.value = false;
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
  const tr = target?.closest("tr");
  if (!tr || tr.parentElement !== windowBodyRef.value) return;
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

function focusCheckbox(index: number): void {
  const row = windowBodyRef.value
    ? windowBodyRef.value.querySelector<HTMLTableRowElement>(`tr[data-row-index="${index}"]`)
    : rootEl.value?.querySelectorAll<HTMLTableRowElement>(`${dataBodySelector} > tr`)[index];
  const checkbox = row?.cells[numbersState.value ? 1 : 0]?.querySelector<HTMLButtonElement>(".j3-checkbox-control");
  if (!checkbox || checkbox.disabled) return focusToolbar();
  checkbox.focus({ preventScroll: shouldWindow.value });
}

function onBodyKeydown(event: KeyboardEvent): void {
  if (!shouldWindow.value || event.defaultPrevented || event.isComposing || event.altKey || event.metaKey) return;
  const target = event.target as HTMLElement | null;
  if (!target?.classList.contains("j3-checkbox-control")) return;
  const tr = target.closest("tr");
  if (!tr || tr.parentElement !== windowBodyRef.value) return;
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
  const step = key === "ArrowUp" || key === "PageUp" || key === "End" ? -1 : 1;
  const jump = key === "PageUp" || key === "PageDown" ? pageStep : 1;
  const start = key === "Home" ? 0 : key === "End" ? count - 1 :
    Math.min(count - 1, Math.max(0, currentIdx + step * jump));
  const entries = visibleEntries.value;
  let index = start;
  while (entries[index]?.row.disabled) index += step;
  if (!entries[index]) {
    index = start;
    while (entries[index]?.row.disabled) index -= step;
  }
  const destination = entries[index];
  if (!destination) return;
  event.preventDefault();
  // Only focusin changes the pin. Keep the source mounted until focus moves.
  scrollToIndex(index, key === "Home" ? "start" : key === "End" ? "end" : "nearest");
  void nextTick(() => {
    if (document.activeElement === target && visibleEntries.value[index] === destination) focusCheckbox(index);
  });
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

// A contenteditable host can change text inside a mark or replace the whole
// subtree, even without an input event on the cell. Only re-highlight markup
// that still contains the text we rendered. A new owner mounts a fresh match.
const EditableMatch = defineComponent({
  props: { text: { type: String, required: true }, query: String },
  setup(p) {
    const match = shallowRef<InstanceType<typeof J3Match>>();
    let text = p.text;
    let query = p.query;
    onBeforeUpdate(() => {
      const el = match.value?.$el;
      if (el?.parentNode && el.textContent === text) {
        text = p.text;
        query = p.query;
      }
    });
    return () => h(J3Match, { ref: match, text, query, selectable: resolvedSelectable.value });
  },
});

function createHighlight(query: string): (value: unknown) => VNode {
  return (value: unknown) => {
    const text = value == null || value === "" ? "—" : String(value);
    return h(EditableMatch, { text, query });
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
  if (editable.value) return h(EditableMatch, { text: formatTableCellText(p.value), query: q });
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
        @click="emitSelection([])"
      >Clear selection</J3Button>
    </div>

    <J3ScrollArea
      v-if="useWindowShell"
      ref="windowScrollRef"
      class="j3-table-wrap j3-data-table-table j3-data-table-window"
      :both="shouldWindow"
      :horizontal="!shouldWindow"
      :label="label || 'Table'"
      :selectable="resolvedSelectable"
      :style="windowStyle"
    >
      <table
        v-table-rules
        class="j3-table j3-data-table-windowed"
        v-bind="dataAttrs({ 'data-fill': windowDataFillAttr, 'data-zebra': windowZebra ? 'true' : undefined })"
        :aria-label="label || 'Data'"
        :aria-rowcount="shouldWindow ? headerRowCount + Math.max(1, visibleEntries.length) : undefined"
        :data-j3-selectable="String(resolvedSelectable)"
      >
        <thead ref="windowHeadRef">
          <tr :aria-rowindex="shouldWindow ? 1 : undefined">
            <th
              v-if="numbersState"
              scope="col"
              class="j3-table-numeric"
              v-bind="dataAttrs({ 'data-flexible': isWindowFillCell(0) ? '' : undefined })"
            >#</th>
            <th
              v-for="(col, colIdx) in windowedColumns"
              :key="`${col.key}-${colIdx}`"
              scope="col"
              :style="col.widthStyle"
              :aria-sort="col.ariaSort"
              :class="{ 'j3-table-numeric': col.numeric }"
              v-bind="dataAttrs({ 'data-flexible': isWindowFillCell(windowColCellIndex(colIdx)) ? '' : undefined })"
            >
              <HeaderContent :column="col.raw" />
            </th>
          </tr>
          <FilterRow v-if="inlineFilters" :rowindex="shouldWindow ? 2 : undefined" />
        </thead>
        <tbody
          ref="windowBodyRef"
          contenteditable="false"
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
                v-bind="dataAttrs({ 'data-flexible': '' })"
                :style="{ height: `${windowState.topSpacer}px` }"
              />
            </tr>
            <tr
              v-for="item in renderedWindowEntries"
              :key="rowDomKey(item.entry)"
              :class="[
                'j3-data-table-row',
                {
                  'j3-data-table-row--even': item.logicalIndex % 2 === 1,
                  'j3-data-table-row--last': item.logicalIndex === visibleEntries.length - 1,
                  'j3-data-table-row--pinned': item.pinned,
                },
              ]"
              v-bind="dataAttrs({ 'data-row-index': String(item.logicalIndex) })"
              :aria-rowindex="shouldWindow ? headerRowCount + item.logicalIndex + 1 : undefined"
              :tabindex="shouldWindow ? -1 : undefined"
              :aria-selected="selectRows && activeSelectedSet.has(item.entry.key) ? 'true' : undefined"
              :aria-disabled="item.entry.row.disabled ? 'true' : undefined"
            >
              <td
                v-if="numbersState"
                class="j3-table-numeric"
                v-bind="dataAttrs({ 'data-flexible': isWindowFillCell(0) ? '' : undefined })"
              >{{ numberText(item.logicalIndex + 1) }}</td>
              <td
                v-for="(col, colIdx) in windowedColumns"
                :key="cellKeys[colIdx]"
                :class="{ 'j3-table-numeric': col.numeric }"
                v-bind="dataAttrs({
                  'data-column': col.key === SELECT_COLUMN_KEY ? 'Select' : col.label,
                  'data-flexible': isWindowFillCell(windowColCellIndex(colIdx)) ? '' : undefined,
                })"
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
                v-bind="dataAttrs({ 'data-flexible': '' })"
                :style="{ height: `${windowState.bottomSpacer}px` }"
              />
            </tr>
          </template>
          <tr v-else class="j3-table-empty-row" :aria-rowindex="shouldWindow ? headerRowCount + 1 : undefined">
            <td :colspan="totalTableColumns" v-bind="dataAttrs({ 'data-flexible': '' })">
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
              v-bind="dataAttrs({ 'data-flexible': isWindowFillCell(0) ? '' : undefined })"
            >{{ numberText(rowIdx + 1) }}</td>
            <td
              v-for="(col, colIdx) in windowedColumns"
              :key="`colset-${col.key}-${colIdx}`"
              :class="{ 'j3-table-numeric': col.numeric }"
              v-bind="dataAttrs({ 'data-flexible': isWindowFillCell(windowColCellIndex(colIdx)) ? '' : undefined })"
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
