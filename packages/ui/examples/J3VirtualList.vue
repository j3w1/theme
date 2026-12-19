<script setup lang="ts">
import { ref } from "vue";
import { J3VirtualList, type J3VirtualListRange } from "@j3w1/ui";

const orders = Array.from({ length: 10000 }, (_, i) => `Order ${1001 + i}`);
const shown = ref<J3VirtualListRange>({ start: 0, end: 0 });
</script>

<template>
  <J3VirtualList :items="orders" label="Orders" :height="240" @range="shown = $event">
    <template #item="{ item, index }">{{ index + 1 }}. {{ item }}</template>
    <template #empty>No orders yet</template>
  </J3VirtualList>
  <p>Drawing rows {{ shown.start + 1 }} to {{ shown.end }} of {{ orders.length }}</p>
</template>
