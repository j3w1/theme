<script setup lang="ts">
import { computed, h, onBeforeUnmount, onMounted, ref, watch, type VNode } from "vue";
import { useSelectable } from "../config";
import { matches } from "../metadata/display";
import {
  dataTableDefaults,
  isTableMoneyCell,
  paginationTokens,
  resolveTableMoneyKind,
  SELECT_COLUMN_KEY,
  tableColumnKey,
  tableColumnLabel,
  tableColumnObject,
  tableRowId,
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

const props = withDefaults(defineProps<J3DataTableProps>(), dataTableDefaults);
const emit = defineEmits<J3DataTableEvents>();
const slots = defineSlots<J3DataTableSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);

// Coarse-pointer layout switches only after mount so SSR and initial hydration markup match identically.
const isPhone = ref(false);
let coarseQuery: MediaQueryList | null = null;
const refreshPhone = () => {
  isPhone.value = Boolean(coarseQuery?.matches);
};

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

const queryState = ref(props.query ?? "");
const page = ref(1);
const sortState = ref<J3TableSort | undefined>(props.sort ? { ...props.sort } : undefined);
const numbersState = ref(Boolean(props.showNumbers));
const filtersState = ref<Record<string, J3ChoiceValue>>({ ...(props.filters ?? {}) });

watch(() => props.query, (next) => {
  queryState.value = next ?? "";
  page.value = 1;
});
watch(() => props.sort, (next) => {
  sortState.value = next ? { ...next } : undefined;
});
watch(() => props.showNumbers, (next) => {
  numbersState.value = Boolean(next);
});
watch(() => props.filters, (next) => {
  filtersState.value = { ...(next ?? {}) };
  page.value = 1;
});

const sourceColumns = computed<readonly J3TableColumn[]>(() => props.columns ?? []);
const sourceRows = computed<readonly J3TableRow[]>(() => props.rows ?? []);
const selectedList = computed<readonly J3TableRowKey[]>(() => props.selected ?? []);

const inlineFilters = computed(() =>
  Boolean(props.filterable && sourceColumns.value.some((col) => Boolean(tableColumnObject(col)?.filter))),
);

const processedRows = computed<J3TableRow[]>(() => {
  let list = filterTableRows(sourceRows.value, queryState.value, (row) =>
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
        list = list.filter((row) => row[key] === filterValue || String(row[key] ?? "") === String(filterValue));
      } else {
        list = list.filter((row) => matches(String(row[key] ?? ""), String(filterValue), true));
      }
    }
  }

  const activeSort = sortState.value;
  if (activeSort?.key) {
    const sortKey = activeSort.key;
    const factor = activeSort.direction === "desc" ? -1 : 1;
    list = list.slice().sort((a, b) =>
      String(a[sortKey] ?? "").localeCompare(String(b[sortKey] ?? ""), undefined, { numeric: true }) * factor,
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
  validPageSize.value ? Math.max(1, Math.ceil(processedRows.value.length / validPageSize.value)) : 1,
);

watch(totalPages, (pagesCount) => {
  page.value = Math.min(Math.max(1, pagesCount), Math.max(1, page.value));
});

const visibleRows = computed<J3TableRow[]>(() => {
  if (!validPageSize.value) return processedRows.value;
  const start = isPhone.value ? 0 : (page.value - 1) * validPageSize.value;
  const end = page.value * validPageSize.value;
  return processedRows.value.slice(start, end);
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
  processedRows.value.flatMap((row, index) => (row.disabled ? [] : [tableRowId(row, props.rowKey, index)])),
);

const selectedEnabledCount = computed(() =>
  enabledRowIds.value.filter((id) => selectedList.value.includes(id)).length,
);

const allSelected = computed(
  () => enabledRowIds.value.length > 0 && selectedEnabledCount.value === enabledRowIds.value.length,
);

const someSelected = computed(
  () => selectedEnabledCount.value > 0 && selectedEnabledCount.value < enabledRowIds.value.length,
);

const bulkCountLabel = computed(() => tableCountText(selectedList.value.length, "selected item"));

// Private internal pagination tokens (v1.38 navigation.js:331-340; removal trigger: C2-09 #389 J3Pagination).
const showPagination = computed(() => !props.loading && !props.error && totalPages.value > 1);
const pageItems = computed(() => paginationTokens(page.value, totalPages.value));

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
  const next = checked
    ? [...new Set([...selectedList.value, ...keys])]
    : selectedList.value.filter((item) => !keys.includes(item));
  emit("update:selected", next);
}

function setPage(next: number): void {
  page.value = Math.min(totalPages.value, Math.max(1, next));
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
    class="j3-data-table"
    data-j3-cmp="J3DataTable"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <div class="j3-data-table-toolbar">
      <J3SearchField
        v-if="filterable && !inlineFilters"
        :model-value="queryState"
        label="Filter rows"
        placeholder="Filter rows"
        :count="processedRows.length"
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

    <div v-if="selectRows && selectedList.length" class="j3-data-table-bulk">
      <span class="j3-data-table-bulk-count">{{ bulkCountLabel }}</span>
      <slot name="bulk" :selected="selectedList">
        <J3Button
          class="j3-data-table-bulk-apply"
          :selectable="resolvedSelectable"
          @click="emit('bulk', [...selectedList])"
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
      :selected="selectRows ? selectedList : []"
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
          :model-value="selectedList.includes(tableRowId(row, rowKey, index))"
          :disabled="Boolean(row.disabled)"
          :label="String(tableRowId(row, rowKey, index))"
          :selectable="resolvedSelectable"
          @update:model-value="!row.disabled && choose($event, [tableRowId(row, rowKey, index)])"
        >
          <em v-if="inlineFilters" class="j3-table-sr">Select {{ tableRowId(row, rowKey, index) }}</em>
          <J3Match
            v-else-if="queryState"
            :text="String(tableRowId(row, rowKey, index))"
            :query="queryState"
            :selectable="resolvedSelectable"
          />
          <template v-else>{{ tableRowId(row, rowKey, index) }}</template>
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
      class="j3-data-table-pagination"
      aria-label="Pagination"
    >
      <J3Button
        variant="secondary"
        class="j3-data-table-page-prev"
        :disabled="page <= 1"
        :selectable="resolvedSelectable"
        @click="setPage(page - 1)"
      >Previous</J3Button>
      <span class="j3-data-table-page-numbers">
        <template v-for="(token, tokenIdx) in pageItems" :key="`${token}-${tokenIdx}`">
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
        @click="setPage(page + 1)"
      >Next</J3Button>
    </nav>
  </div>
</template>
