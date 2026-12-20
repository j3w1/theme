<script setup lang="ts">
import { computed, ref } from "vue";
import { J3LogViewer, J3Segmented, type J3ChoiceValue, type J3LogViewerItem } from "@j3w1/ui";

const choice = ref<J3ChoiceValue>("All");
const follow = ref(true);
const logs: J3LogViewerItem[] = Array.from({ length: 18 }, (_, index) => ({
  id: index + 1,
  level: index % 5 === 0 ? "warning" : index % 7 === 0 ? "error" : "ok",
  text: `19:01:${String(12 + index).padStart(2, "0")}  Batch ${index + 1}`,
}));

const visible = computed(() =>
  logs.filter(
    (entry) =>
      typeof entry === "string" ||
      choice.value === "All" ||
      entry.level === "error" ||
      (choice.value === "Warn+" && entry.level === "warning"),
  ),
);
</script>

<template>
  <J3Segmented v-model="choice" :items="['All', 'Warn+', 'Error']" label="Severity" />
  <J3LogViewer v-model:follow="follow" :height="180" :items="visible" />
</template>
