<script setup lang="ts">
import { computed, ref } from "vue";
import { J3LogViewer, J3Segmented, type J3ChoiceValue } from "@j3w1/ui";

const levels = ["ok", "warning", "error"] as const;
const records = Array.from({ length: 32 }, (_, index) => ({ level: levels[index % 3]!, text: `Record ${index + 1}` }));
const filter = ref<J3ChoiceValue>("All");
const shown = computed(() => records.filter((record) => filter.value === "All" || String(filter.value).toLowerCase() === record.level));
</script>

<template>
  <J3Segmented v-model="filter" label="Severity" :items="['All', 'Warning', 'Error']" />
  <J3LogViewer :items="shown" :height="130" />
</template>
