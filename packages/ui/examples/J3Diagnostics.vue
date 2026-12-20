<script setup lang="ts">
import { ref } from "vue";
import { J3Diagnostics, type J3DiagnosticItem } from "@j3w1/ui";

const items: J3DiagnosticItem[] = [
  { state: "warning", message: "Check worker limit", file: "queue.js", line: 8 },
  { state: "error", message: "Missing label", file: "orders.js", line: 12 },
];
const last = ref("");
</script>

<template>
  <J3Diagnostics
    :items="items"
    selectable
    @select="(item) => { last = `${item.file} · ${item.line}`; }"
  />
</template>
