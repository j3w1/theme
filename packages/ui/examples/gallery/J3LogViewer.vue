<script setup lang="ts">
import { ref } from "vue";
import { J3LogViewer, type J3LogViewerItem } from "@j3w1/ui";

const levels = ["info", "ok", "warning", "error"] as const;
const events = ["Read design tokens", "Finished rendering", "Source unavailable", "Missing metadata"];
const logs: J3LogViewerItem[] = Array.from({ length: 40 }, (_, index) => ({
  id: index + 1,
  level: levels[index % 4],
  text: `19:01:${12 + index}  ${events[index % 4]}`,
}));
const follow = ref(false);
</script>

<template>
  <J3LogViewer v-model:follow="follow" :items="logs" :height="130" />
</template>
