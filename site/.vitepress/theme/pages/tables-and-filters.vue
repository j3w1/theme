<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, useTemplateRef, watch, type ComponentPublicInstance } from "vue";
import {
  J3Code, J3DataTable, J3FilterBar, J3Match, J3Segmented, J3Status, J3Table, J3Text,
  type J3ChoiceValue, type J3StatusState, type J3TableColumn, type J3TableRowKey, type J3TableSort,
} from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* One order list to filter, sort and select, and one small table that steps through its states. */
defineProps<{ model: DocPageModel }>();

const orders = [
  { id: "R14", label: "Red labels", count: 18, state: "review" },
  { id: "R15", label: "Packing slips", count: 8, state: "queued" },
  { id: "R16", label: "Shelf markers", count: 42, state: "ok" },
  { id: "R17", label: "Return labels", count: 6, state: "failed" },
  { id: "R18", label: "Receipt rolls", count: 21, state: "ok" },
];
const columns: J3TableColumn[] = [
  { key: "label", label: "Order" },
  { key: "count", label: "Items", numeric: true },
  { key: "state", label: "Status" },
];

const query = ref("");
const filter = ref<J3ChoiceValue | undefined>("All");
const selected = ref<J3TableRowKey[]>([]);
const sort = ref<J3TableSort>({ key: "count", direction: "desc" });
const reviewing = ref("");
watch(selected, () => { reviewing.value = ""; });
const matching = computed(() => {
  const words = query.value.trim().toLowerCase().split(/\s+/);
  return orders.filter((order) => (filter.value === "All" || order.state === String(filter.value).toLowerCase())
    && words.every((word) => Object.values(order).join(" ").toLowerCase().includes(word)));
});
const status = computed(() => reviewing.value || `${selected.value.length} selected ${selected.value.length === 1 ? "item" : "items"}`);

const state = ref<J3ChoiceValue>("Ready");
const states = useTemplateRef<ComponentPublicInstance>("states");
let timer: ReturnType<typeof setTimeout> | undefined;
const chosenState = () => (states.value?.$el as HTMLElement | undefined)?.querySelector<HTMLElement>('[aria-checked="true"]');
// Retry leaves the table with the error, so focus goes to the control that names the state, and follows it to Ready.
async function retry() {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const follow = document.activeElement === chosenState();
    state.value = "Ready";
    await nextTick();
    if (follow) chosenState()?.focus();
  }, 750);
  state.value = "Loading";
  await nextTick();
  chosenState()?.focus();
}
// Another choice ends the wait, so the sample stays on the state that was picked.
watch(state, (now) => { if (now !== "Loading") clearTimeout(timer); });
onUnmounted(() => clearTimeout(timer));

const tableCode = `const columns = [{ key: 'label', label: 'Order' }, { key: 'count', label: 'Items', numeric: true }, { key: 'state', label: 'Status' }]
const matching = computed(() => orderRows.filter(r => (filter.value === 'All' || r.state === filter.value.toLowerCase()) && r.label.toLowerCase().includes(q.value.toLowerCase())))

<J3DataTable :columns="columns" :rows="matching" row-key="id"
  select-rows v-model:selected="selectedIds" v-model:sort="sort"
  @bulk="review" />`;
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #section-sorting-and-filtering>
      <J3FilterBar v-model="query" v-model:active="filter" label="Find an order" :filters="['All', 'Review', 'Failed']" :count="matching.length" />
      <J3DataTable
        v-model:selected="selected"
        v-model:sort="sort"
        label="Order queue"
        :column-set="orders"
        :columns="columns"
        :rows="matching"
        :query="query"
        row-key="id"
        select-rows
        bulk-label="Review selected"
        empty="Clear the filter to see more orders."
        @bulk="reviewing = `Reviewing ${$event.join(', ')}`"
      >
        <template #cell="{ column, value }">
          <J3Status v-if="column.key === 'state'" :state="value as J3StatusState"><J3Match :text="String(value)" :query="query" /></J3Status>
          <J3Match v-else :text="String(value)" :query="query" />
        </template>
      </J3DataTable>
      <J3Text role="status" :text="status" />
      <J3Code lang="vue" label="vue · template" :text="tableCode" />
    </template>

    <template #body-empty-and-loading="{ section }">
      <J3Segmented ref="states" v-model="state" class="docs-start" label="Table state" :items="['Ready', 'Loading', 'Empty', 'Error']" />
      <J3Table
        label="Batch totals"
        :columns="columns.slice(0, 2)"
        :rows="state === 'Empty' ? [] : orders.slice(0, 2)"
        :loading="state === 'Loading'"
        :error="state === 'Error' ? 'The order service is unavailable.' : ''"
        empty="No orders match the filters."
        @retry="retry"
      />
      <p>{{ section.paragraphs[0] }}</p>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-start {
  justify-self: start;
}
</style>
