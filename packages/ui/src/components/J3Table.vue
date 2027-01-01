<script setup lang="ts">
import { computed, h, inject, type FunctionalComponent } from "vue";
import { useSelectable } from "../config";
import {
  DATA_TABLE_WINDOW,
  isTableMoneyCell,
  resolveTableMoneyKind,
  SELECT_COLUMN_KEY,
  TABLE_DATATABLE_CONTEXT_KEY,
  tableColumnKey,
  tableColumnLabel,
  tableColumnObject,
  tableColumnTracker,
  tableColumnWidth,
  tableDefaults,
  tableFillIndex,
  tableRowId,
  type J3TableAriaSort,
  type J3TableColumn,
  type J3TableEvents,
  type J3TableProps,
  type J3TableRow,
  type J3TableRowKey,
  type J3TableSlots,
} from "../metadata/tables";
import { numberText } from "../primitives/money";
import { useMultiSelect } from "../primitives/multi-select";
import J3SelectionBar from "../primitives/J3SelectionBar.vue";
import { formatTableCellText, vTableRules } from "../primitives/table-rules";
import J3Checkbox from "./J3Checkbox.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Money from "./J3Money.vue";
import J3ScrollArea from "./J3ScrollArea.vue";

defineOptions({ name: "J3Table", inheritAttrs: false });

const TableShell: FunctionalComponent<{ wrap: boolean }> = (shellProps, { slots, attrs }) =>
  shellProps.wrap ? h("div", { ...attrs, class: ["j3-table-ms-shell", attrs.class] }, slots.default?.()) : slots.default?.();

export type {
  J3TableAriaSort,
  J3TableColumn,
  J3TableColumnFilter,
  J3TableColumnObject,
  J3TableEvents,
  J3TableProps,
  J3TableRow,
  J3TableRowKey,
  J3TableSlots,
  J3TableSort,
  J3TableSortDirection,
} from "../metadata/tables";

interface NormalizedColumn {
  raw: J3TableColumn;
  key: string;
  renderKey: string;
  label: string;
  numeric: boolean;
  currency?: string;
  widthStyle?: { width: string };
  ariaSort?: J3TableAriaSort;
}

const props = withDefaults(defineProps<J3TableProps>(), tableDefaults);
const emit = defineEmits<J3TableEvents>();
const slots = defineSlots<J3TableSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const dataTableBridge = inject(TABLE_DATATABLE_CONTEXT_KEY, undefined);

const ownMultiSelect = computed(() => Boolean(props.multiSelect && !dataTableBridge?.value));
const rowEntries = computed<readonly J3TableRow[]>(() => props.rows ?? []);
const ownRowKeys = computed<J3TableRowKey[]>(() => rowEntries.value.map((row, index) => tableRowId(row, props.rowKey, index)));
const ownDisabledKeys = computed<ReadonlySet<J3TableRowKey>>(() => {
  const out = new Set<J3TableRowKey>();
  rowEntries.value.forEach((row, index) => {
    if (row.disabled) out.add(ownRowKeys.value[index]!);
  });
  return out;
});
const ms = useMultiSelect<J3TableRowKey>({
  enabled: () => ownMultiSelect.value,
  keys: () => ownRowKeys.value,
  disabledKeys: () => ownDisabledKeys.value,
  modelValue: () => props.selected,
  onChange: (next) => emit("update:selected", next),
});

const bridgeMs = computed(() => dataTableBridge?.value.multiSelect);
const effectiveMultiSelect = computed(() => ownMultiSelect.value || Boolean(bridgeMs.value?.enabled));
const effectiveSelecting = computed(() => (ownMultiSelect.value ? ms.selecting.value : Boolean(bridgeMs.value?.selecting)));

const effectiveColumns = computed<readonly J3TableColumn[]>(() => {
  const base = props.columns ?? [];
  return ownMultiSelect.value ? [{ key: SELECT_COLUMN_KEY, label: "" }, ...base] : base;
});

const trackColumns = tableColumnTracker();
const colEntries = computed<NormalizedColumn[]>(() => {
  const renderKeys = trackColumns(effectiveColumns.value);
  return effectiveColumns.value.map((raw, i) => {
    const obj = tableColumnObject(raw);
    return {
      raw,
      key: tableColumnKey(raw),
      renderKey: renderKeys[i]!,
      label: tableColumnLabel(raw),
      numeric: Boolean(obj?.numeric),
      currency: obj?.currency,
      widthStyle: tableColumnWidth(raw),
      ariaSort: obj?.ariaSort,
    };
  });
});

// J3DataTable supplies a window for a long table; without one every row renders.
const rowWindow = computed(() => (props.rows ? dataTableBridge?.value.windowFor(props.rows) : undefined));
const bodyRows = computed(() =>
  rowWindow.value?.rows ?? rowEntries.value.map((row, index) => ({ row, index, pinned: false })),
);
const columnSetEntries = computed<readonly J3TableRow[]>(() => props.columnSet ?? []);
const selectedSet = computed<ReadonlySet<J3TableRowKey>>(() =>
  ownMultiSelect.value ? ms.selectedSet.value : new Set(props.selected ?? []),
);

const totalColumns = computed(() => Math.max(1, colEntries.value.length + (props.showNumbers ? 1 : 0)));

const fillColIndex = computed(() => {
  if (!colEntries.value.length) return -1;
  const computedIndex = tableFillIndex(effectiveColumns.value, props.showNumbers);
  if (computedIndex >= 0) return computedIndex;
  // Fall back to the last non-numeric column, or the final column when all columns are numeric (v1.38 rules.js:66-67).
  const offset = props.showNumbers ? 1 : 0;
  for (let i = colEntries.value.length - 1; i >= 0; i -= 1) {
    if (!colEntries.value[i]!.numeric) return offset + i;
  }
  return offset + colEntries.value.length - 1;
});

const dataFillAttr = computed(() => (colEntries.value.length && fillColIndex.value >= 0 ? String(fillColIndex.value) : undefined));

const skeletonCols = computed(() => Math.max(2, colEntries.value.length * 2));
const skeletonCells = computed(() => {
  const widths = [78, 52, 40, 64] as const;
  return Array.from({ length: skeletonCols.value * 2 }, (_, index) => widths[index % 4]!);
});
const skeletonLabel = computed(() => `${props.label ? `${props.label}: ` : ""}loading rows`);

function dataAttrs(attrs: Record<string, string | undefined>): Record<string, string | undefined> {
  return attrs;
}

function colCellIndex(colIndex: number): number {
  return (props.showNumbers ? 1 : 0) + colIndex;
}

function isFillCell(cellIndex: number): boolean {
  return fillColIndex.value >= 0 && cellIndex === fillColIndex.value;
}

function rowId(row: J3TableRow, index: number): J3TableRowKey {
  const bridge = dataTableBridge?.value;
  if (bridge && bridge.rows === props.rows) {
    const bridged = bridge.rowKeys[index];
    if (bridged !== undefined) return bridged;
  }
  return tableRowId(row, props.rowKey, index);
}

function windowRowAttrs(index: number, pinned: boolean): Record<string, unknown> | undefined {
  const view = rowWindow.value;
  if (!view) return undefined;
  const even = view.rowCount >= DATA_TABLE_WINDOW.zebraFrom && index % 2 === 1;
  return {
    class: ["j3-data-table-row", { "j3-data-table-row--even": even, "j3-data-table-row--pinned": pinned }],
    "aria-rowindex": view.headerRows + index + 1,
    "data-row-index": index,
  };
}

function rowRenderKey(row: J3TableRow, index: number): PropertyKey {
  const bridge = dataTableBridge?.value;
  return (bridge && bridge.rows === props.rows ? bridge.renderKeys[index] : undefined) ?? rowId(row, index);
}

function isSelected(row: J3TableRow, index: number): boolean {
  if (!selectedSet.value.size) return false;
  return selectedSet.value.has(rowId(row, index));
}

function onRowClick(event: MouseEvent, row: J3TableRow, index: number): void {
  const key = rowId(row, index);
  if (ownMultiSelect.value) ms.onRowClick(event, key);
  else bridgeMs.value?.onRowClick(event, key);
}

function onRowKeydown(event: KeyboardEvent, row: J3TableRow, index: number): void {
  const key = rowId(row, index);
  if (ownMultiSelect.value) ms.onRowKeydown(event, key);
  else bridgeMs.value?.onRowKeydown(event, key);
}

function onRowPointerDown(event: PointerEvent, row: J3TableRow, index: number): void {
  const key = rowId(row, index);
  if (ownMultiSelect.value) ms.onRowPointerDown(event, key);
  else bridgeMs.value?.onRowPointerDown(event, key);
}

function onRowPointerMove(event: PointerEvent): void {
  if (ownMultiSelect.value) ms.onRowPointerMove(event);
  else bridgeMs.value?.onRowPointerMove(event);
}

function cancelHold(): void {
  if (ownMultiSelect.value) ms.cancelHold();
  else bridgeMs.value?.cancelHold();
}

function onRowContextMenu(event: Event): void {
  if (ownMultiSelect.value) ms.onRowContextMenu(event);
  else bridgeMs.value?.onRowContextMenu(event);
}

function resolveCurrency(col: NormalizedColumn, row: J3TableRow): string {
  if (typeof row.currency === "string" && row.currency) return row.currency;
  return col.currency || "USD";
}
</script>

<template>
  <div
    v-if="loading"
    v-bind="$attrs"
    class="j3-table--skeleton j3-table-skeleton"
    role="status"
    :aria-label="skeletonLabel"
    :style="{ '--_j3-table-cols': String(skeletonCols) }"
    data-j3-cmp="J3Table"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <i
      v-for="(width, index) in skeletonCells"
      :key="index"
      class="j3-table-skeleton-cell"
      :style="{ width: `${width}%` }"
      aria-hidden="true"
    />
  </div>
  <J3ErrorState
    v-else-if="error"
    v-bind="$attrs"
    class="j3-table-error"
    :message="error"
    retry
    :selectable="resolvedSelectable"
    data-j3-cmp="J3Table"
    @retry="emit('retry')"
  />
  <TableShell
    v-else
    :wrap="ownMultiSelect"
    v-bind="ownMultiSelect ? { ...$attrs, ...ms.containerAttrs(), 'data-j3-cmp': 'J3Table', 'data-j3-selectable': String(resolvedSelectable) } : undefined"
  >
    <J3SelectionBar
      v-if="ownMultiSelect"
      :open="ms.selecting.value"
      :count-label="ms.countLabel.value"
      :announcement="ms.announcement.value"
      :all-selected="ms.allSelected.value"
      :some-selected="ms.someSelected.value"
      :empty="!ms.selectableKeys.value.length"
      :selectable="resolvedSelectable"
      @toggle-all="ms.toggleAll"
      @done="ms.clear"
    >
      <slot v-if="slots.selectionActions" name="selectionActions" :selected="ms.selected.value" :clear="ms.clear" />
    </J3SelectionBar>
    <J3ScrollArea
      class="j3-table-wrap"
      :horizontal="!rowWindow"
      :both="Boolean(rowWindow)"
      :label="label || 'Table'"
      :selectable="resolvedSelectable"
      v-bind="ownMultiSelect ? undefined : { ...$attrs, 'data-j3-cmp': 'J3Table' }"
    >
    <table
      v-table-rules
      :class="[
        'j3-table',
        {
          'j3-table--stack': stack,
          'j3-data-table-windowed': rowWindow,
          'j3-table--multi-select': effectiveMultiSelect,
          'j3-table--selecting': effectiveSelecting,
        },
      ]"
      v-bind="dataAttrs({ 'data-fill': dataFillAttr })"
      :aria-label="label || 'Data'"
      :aria-rowcount="rowWindow && rowWindow.headerRows + rowWindow.rowCount"
      :data-j3-selectable="String(resolvedSelectable)"
    >
      <slot v-if="slots.default" />
      <template v-else>
        <thead>
          <tr :aria-rowindex="rowWindow && 1">
            <th
              v-if="showNumbers"
              scope="col"
              class="j3-table-numeric"
              v-bind="dataAttrs({ 'data-flexible': isFillCell(0) ? '' : undefined })"
            >#</th>
            <th
              v-for="(col, colIdx) in colEntries"
              :key="col.renderKey"
              scope="col"
              :style="col.widthStyle"
              :aria-sort="col.ariaSort"
              :class="{ 'j3-table-numeric': col.numeric }"
              v-bind="dataAttrs({ 'data-flexible': isFillCell(colCellIndex(colIdx)) ? '' : undefined })"
            >
              <template v-if="ownMultiSelect && col.key === SELECT_COLUMN_KEY" />
              <slot v-else name="header" :column="col.raw">{{ col.label }}</slot>
            </th>
          </tr>
          <slot name="filters" />
        </thead>
        <tbody>
          <template v-if="rowEntries.length">
            <tr v-if="rowWindow?.topSpacer" class="j3-data-table-spacer j3-data-table-spacer--top" aria-hidden="true">
              <td :colspan="totalColumns" :style="{ height: `${rowWindow.topSpacer}px` }" />
            </tr>
            <tr
              v-for="{ row, index: rowIdx, pinned } in bodyRows"
              :key="rowRenderKey(row, rowIdx)"
              v-bind="windowRowAttrs(rowIdx, pinned)"
              :aria-selected="isSelected(row, rowIdx) ? 'true' : undefined"
              :aria-disabled="row.disabled ? 'true' : undefined"
              @click="effectiveMultiSelect ? onRowClick($event, row, rowIdx) : undefined"
              @keydown="effectiveMultiSelect ? onRowKeydown($event, row, rowIdx) : undefined"
              @pointerdown.passive="effectiveMultiSelect ? onRowPointerDown($event, row, rowIdx) : undefined"
              @pointermove.passive="effectiveMultiSelect ? onRowPointerMove($event) : undefined"
              @pointerup="effectiveMultiSelect ? cancelHold() : undefined"
              @pointercancel="effectiveMultiSelect ? cancelHold() : undefined"
              @pointerleave="effectiveMultiSelect ? cancelHold() : undefined"
              @contextmenu="effectiveMultiSelect ? onRowContextMenu($event) : undefined"
            >
              <slot v-if="slots.row" name="row" :row="row" :index="rowIdx" />
              <template v-else>
                <td
                  v-if="showNumbers"
                  class="j3-table-numeric"
                  v-bind="dataAttrs({ 'data-flexible': isFillCell(0) ? '' : undefined })"
                >{{ numberText(rowIdx + 1) }}</td>
                <td
                  v-for="(col, colIdx) in colEntries"
                  :key="col.renderKey"
                  :class="{ 'j3-table-numeric': col.numeric }"
                  v-bind="dataAttrs({
                    'data-column': col.key === SELECT_COLUMN_KEY ? 'Select' : col.label,
                    'data-flexible': isFillCell(colCellIndex(colIdx)) ? '' : undefined,
                  })"
                >
                  <J3Checkbox
                    v-if="ownMultiSelect && col.key === SELECT_COLUMN_KEY"
                    class="j3-table-ms-check"
                    :aria-label="`Select row ${rowId(row, rowIdx)}`"
                    :model-value="ms.isSelected(rowId(row, rowIdx))"
                    :disabled="Boolean(row.disabled)"
                    :selectable="resolvedSelectable"
                    v-bind="ms.checkboxAttrs(rowId(row, rowIdx))"
                  />
                  <slot
                    v-else-if="slots.cell"
                    name="cell"
                    :row="row"
                    :column="col.raw"
                    :value="row[col.key]"
                    :index="rowIdx"
                  />
                  <J3Money
                    v-else-if="isTableMoneyCell(col.raw, row[col.key])"
                    :amount="Number(row[col.key])"
                    :currency="resolveCurrency(col, row)"
                    :disabled="Boolean(row.disabled)"
                    :kind="resolveTableMoneyKind(col.raw, row)"
                    :selectable="resolvedSelectable"
                  />
                  <template v-else>{{ formatTableCellText(row[col.key]) }}</template>
                </td>
              </template>
            </tr>
            <tr v-if="rowWindow?.bottomSpacer" class="j3-data-table-spacer j3-data-table-spacer--bottom" aria-hidden="true">
              <td :colspan="totalColumns" :style="{ height: `${rowWindow.bottomSpacer}px` }" />
            </tr>
          </template>
          <tr v-else class="j3-table-empty-row">
            <td :colspan="totalColumns" v-bind="dataAttrs({ 'data-flexible': '' })">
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
              v-if="showNumbers"
              class="j3-table-numeric"
              v-bind="dataAttrs({ 'data-flexible': isFillCell(0) ? '' : undefined })"
            >{{ numberText(rowIdx + 1) }}</td>
            <td
              v-for="(col, colIdx) in colEntries"
              :key="`colset-${col.key}-${colIdx}`"
              :class="{ 'j3-table-numeric': col.numeric }"
              v-bind="dataAttrs({ 'data-flexible': isFillCell(colCellIndex(colIdx)) ? '' : undefined })"
            >
              <template v-if="col.key === SELECT_COLUMN_KEY" />
              <J3Money
                v-else-if="isTableMoneyCell(col.raw, row[col.key])"
                :amount="Number(row[col.key])"
                :currency="resolveCurrency(col, row)"
                :disabled="Boolean(row.disabled)"
                :kind="resolveTableMoneyKind(col.raw, row)"
                :selectable="resolvedSelectable"
              />
              <template v-else>{{ formatTableCellText(row[col.key]) }}</template>
            </td>
          </tr>
        </tbody>
      </template>
    </table>
    </J3ScrollArea>
  </TableShell>
</template>
