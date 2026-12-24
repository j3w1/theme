<script setup lang="ts">
import { ref } from "vue";
import { J3Diagnostics, type J3DiagnosticItem } from "@j3w1/ui";

const items: J3DiagnosticItem[] = [
  { state: "error", message: "Replace the native select.", file: "states.vue", line: 19 },
  { state: "warning", message: "Check the stylesheet budget.", file: "styles.css", line: 1 },
  { state: "info", message: "Inspect the keyboard path.", file: "menu.vue", line: 8 },
];
const last = ref("");
</script>

<template>
  <J3Diagnostics
    class="problems"
    :items="items"
    selectable
    @select="(item) => { last = `${item.file} · ${item.line}`; }"
  />
  <small v-if="last" role="status">{{ last }}</small>
</template>

<style scoped>
.problems {
  width: 100%;
}
</style>
