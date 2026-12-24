<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3DatePicker } from "@j3w1/ui";

const any = ref("");
const shipBy = ref("");
const release = ref("2026-12-10");
const start = ref("2026-12-10");
const end = ref("2026-12-14");
const at = ref("08:30");
</script>

<template>
  <J3DatePicker v-model="any" label="All dates" />
  <h4 class="docs-date-heading">With limits</h4>
  <J3DatePicker v-model="release" v-model:time="at" label="Release window" min="2026-12-01" max="2026-12-31" />
  <h4 class="docs-date-heading">Explicit placeholder</h4>
  <J3DatePicker v-model="shipBy" label="Ship by" placeholder="Pick a ship date" />
  <h4 class="docs-date-heading">Range of dates</h4>
  <J3Cluster align="start">
    <J3DatePicker v-model="start" label="From" :max="end" />
    <J3DatePicker v-model="end" label="Through" :min="start" />
  </J3Cluster>
</template>

<style scoped>
.docs-date-heading {
  margin: 0;
  color: var(--color-v5-heading);
}
</style>
