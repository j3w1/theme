<script setup lang="ts">
import { J3ScrollArea } from "@j3w1/ui";
import MarkedText from "./MarkedText.vue";

/* A table of a doc page, in the look J3Prose gives its own tables. `columnSet` holds every row the table can show,
   so its columns keep their widths when the rows change. */
defineProps<{
  label: string;
  columns: readonly string[];
  rows: readonly (readonly string[])[];
  numeric?: readonly string[];
  columnSet?: readonly (readonly string[])[];
}>();
</script>

<template>
  <J3ScrollArea horizontal class="j3-prose-table" :label="label">
    <table :aria-label="label">
      <thead>
        <tr>
          <th v-for="column in columns" :key="column" scope="col" :class="{ 'is-numeric': numeric?.includes(column) }">{{ column }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in rows" :key="row[0]">
          <td v-for="(column, cell) in columns" :key="column" :class="{ 'is-numeric': numeric?.includes(column) }">
            <slot name="cell" :column="column" :value="row[cell]" :row="row" :index="index"><MarkedText :text="row[cell]" /></slot>
          </td>
        </tr>
      </tbody>
      <tbody v-if="columnSet" aria-hidden="true" inert class="docs-column-set">
        <tr v-for="(row, index) in columnSet" :key="row[0]">
          <td v-for="(column, cell) in columns" :key="column">
            <slot name="cell" :column="column" :value="row[cell]" :row="row" :index="index"><MarkedText :text="row[cell]" /></slot>
          </td>
        </tr>
      </tbody>
    </table>
  </J3ScrollArea>
</template>

<style scoped>
.is-numeric {
  text-align: end;
}

.docs-column-set {
  visibility: collapse;
  pointer-events: none;
}
</style>
