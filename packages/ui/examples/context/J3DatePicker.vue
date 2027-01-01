<script setup lang="ts">
import { ref } from "vue";
import { J3DatePicker, type J3DateRangeValue } from "@j3w1/ui";

const any = ref("");
const shipBy = ref("");
const release = ref("2026-12-10");
const windowRange = ref<J3DateRangeValue>({ start: "2026-12-10", end: "2026-12-14" });
const at = ref("08:30");
</script>

<template>
  <J3DatePicker v-model="any" label="All dates" />
  <h4 class="docs-date-heading">With limits</h4>
  <J3DatePicker v-model="release" v-model:time="at" label="Release window" min="2026-12-01" max="2026-12-31" />
  <h4 class="docs-date-heading">Explicit placeholder</h4>
  <J3DatePicker v-model="shipBy" label="Ship by" placeholder="Pick a ship date" />
  <h4 class="docs-date-heading">Range of dates</h4>
  <J3DatePicker v-model="windowRange" range label="Release span" />
</template>

<style scoped>
.docs-date-heading {
  margin: 0;
  color: var(--color-v5-heading);
}
</style>
