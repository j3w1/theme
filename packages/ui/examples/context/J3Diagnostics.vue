<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Diagnostics, J3Segmented, type J3ChoiceValue, type J3DiagnosticItem } from "@j3w1/ui";

const problems: J3DiagnosticItem[] = [
  { message: "Missing label", file: "list.vue", line: 12, state: "error" },
  { message: "Unused style", file: "list.vue", line: 32, state: "warning" },
];
const filter = ref<J3ChoiceValue>("All");
const shown = computed(() => problems.filter((problem) => filter.value === "All" || problem.state === "error"));
const note = ref("");
</script>

<template>
  <J3Segmented v-model="filter" :items="['All', 'Errors']" label="Filter diagnostics" />
  <J3Diagnostics :items="shown" @select="note = `Line ${$event.line}`" />
  <small v-if="note" role="status">{{ note }}</small>
</template>
