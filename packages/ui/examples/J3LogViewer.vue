<script lang="ts">
import type { J3LogViewerItem } from "@j3w1/ui";

const levels = ["info", "ok", "warning", "error"] as const;
const events = ["Read design tokens", "Finished rendering", "Source unavailable", "Missing metadata"];
export const logs: J3LogViewerItem[] = Array.from({ length: 40 }, (_, index) => ({
  id: index + 1,
  level: levels[index % 4],
  text: `19:01:${12 + index}  ${events[index % 4]}`,
}));
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { J3LogViewer, J3Segmented, J3Stack, type J3ChoiceValue } from "@j3w1/ui";

const choice = ref<J3ChoiceValue>("All");
const follow = ref(true);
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
  <J3Stack>
    <J3Segmented v-model="choice" :items="['All', 'Warn+', 'Error']" label="Severity" />
    <J3LogViewer v-model:follow="follow" :height="180" :items="visible" />
  </J3Stack>
</template>
