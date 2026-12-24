<script setup lang="ts">
import { J3Text, J3VirtualList } from "@j3w1/ui";

const queue = Array.from({ length: 1000 }, (_, index) => `Queue item ${index + 1}`);
</script>

<template>
  <J3VirtualList :items="queue" :height="156">
    <template #item="{ item }"><J3Text :text="String(item)" /></template>
  </J3VirtualList>
</template>
