<script setup lang="ts">
import { computed } from "vue";
import { J3ScrollArea } from "@j3w1/ui";
import MarkedText from "./MarkedText.vue";

/* A table of a doc page, in the look J3Prose gives its own tables. The last text column takes the spare width and
   wraps; the others fit their content. `columnSet` holds every row the table can show, so its columns keep their
   widths when the rows change. */
const props = defineProps<{
  label: string;
  columns: readonly string[];
  rows: readonly (readonly string[])[];
  numeric?: readonly string[];
  columnSet?: readonly (readonly string[])[];
  /** Beside running text: the lines sit closer and the wide column may get narrower than in a reference table. */
  reading?: boolean;
  /** On phones, put the cells of a row under each other instead of scrolling sideways. */
  stacked?: boolean;
}>();

const wide = computed(() => {
  const last = props.columns.findLastIndex((column) => !props.numeric?.includes(column));
  return last < 0 ? props.columns.length - 1 : last;
});
/* Only running text needs room to wrap. Short values stay on one line and take no more room than they need, so the
   table scrolls only when it has something to show. */
const hasText = computed(() =>
  [...props.rows, ...(props.columnSet ?? [])].some((row) => (row[wide.value]?.length ?? 0) > 24));
/* The first column stays in view while the table scrolls sideways. A long one would cover the others on a phone. */
const longNames = computed(() => [...props.rows, ...(props.columnSet ?? [])].some((row) => (row[0]?.length ?? 0) > 24));
const cellClass = (column: string, index: number) => ({
  "is-numeric": props.numeric?.includes(column),
  "is-wide": index === wide.value,
});
</script>

<template>
  <div class="docs-table-fit">
    <J3ScrollArea horizontal class="j3-prose-table" :label="label">
      <!-- The roles keep it a table for screen readers where its rows are laid out as blocks. -->
      <table :role="stacked ? 'table' : undefined" :aria-label="label" :class="['docs-table', { 'is-reference': !reading, 'has-text': hasText, 'has-long-names': longNames, 'is-stacked': stacked }]">
        <thead>
          <tr>
            <th v-for="(column, cell) in columns" :key="cell" scope="col" :class="cellClass(column, cell)">{{ column }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, index) in rows" :key="index" :role="stacked ? 'row' : undefined">
            <td v-for="(column, cell) in columns" :key="cell" :role="stacked ? 'cell' : undefined" :class="cellClass(column, cell)">
              <slot name="cell" :column="column" :value="row[cell]" :row="row" :index="index"><MarkedText :text="row[cell]" /></slot>
            </td>
          </tr>
        </tbody>
        <tbody v-if="columnSet" aria-hidden="true" inert class="docs-column-set">
          <tr v-for="(row, index) in columnSet" :key="index">
            <td v-for="(column, cell) in columns" :key="cell" :class="cellClass(column, cell)">
              <slot name="cell" :column="column" :value="row[cell]" :row="row" :index="index"><MarkedText :text="row[cell]" /></slot>
            </td>
          </tr>
        </tbody>
      </table>
    </J3ScrollArea>
  </div>
</template>

<style scoped>
/* The table is as wide as the page column, so its wide column wraps on a phone. It scrolls only when the other
   columns leave that one less than its minimum. */
.docs-table-fit {
  container-type: inline-size;
}

.docs-table {
  width: 100cqi;
}

/* J3Prose already fits every column but the last, which it holds open for text. */
.docs-table :is(th, td):last-child:not(.is-wide) {
  width: 1px;
  min-width: 0;
  white-space: nowrap;
}

.docs-table .is-wide {
  box-sizing: border-box;
  width: auto;
  min-width: 10ch;
  white-space: normal;
  overflow-wrap: anywhere;
}

.docs-table .is-numeric {
  text-align: end;
}

.is-reference.has-text .is-wide {
  min-width: 24ch;
}

.is-reference:not(.has-text) .is-wide {
  min-width: 0;
  white-space: nowrap;
}

.is-reference td {
  font-size: 0.75rem;
  line-height: 1.125rem;
}

.is-reference th {
  line-height: 1rem;
}

/* On touch J3Prose lets the first column of its own tables wrap. A reference table keeps it on one line, as with a mouse. */
@media (pointer: coarse) {
  .is-reference:not(.is-stacked) :is(th, td):first-child:not(.is-wide) {
    width: 1px;
    min-width: 0;
    max-width: none;
    white-space: nowrap;
  }
}

/* A long first column scrolls away with the rest, so that the next columns can be read. */
@media (max-width: 700px) {
  .is-reference.has-long-names :is(th, td):first-child {
    position: relative;
    inset-inline-start: auto;
  }
}

/* On phones the rows of a reference table stand further apart. */
@media (max-width: 700px) {
  .is-reference td {
    padding-block: 14px;
  }
}

@media (max-width: 700px) {
  .is-stacked,
  .is-stacked :is(tbody, tr, td) {
    display: block;
  }

  .is-stacked thead {
    display: none;
  }

  .is-stacked tr {
    padding-block: 9px;
  }

  .is-stacked.is-stacked td {
    width: auto;
    min-width: 0;
    padding-block: var(--v5-size-space-6);
    white-space: normal;
  }

  .is-stacked td + td {
    margin-top: var(--v5-size-space-4);
  }
}

.docs-column-set {
  visibility: collapse;
  pointer-events: none;
}
</style>
