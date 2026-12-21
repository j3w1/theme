<script setup lang="ts">
import { ref } from "vue";
import { J3CodeEditor, type J3CodeEditorMarkers } from "@j3w1/ui";

const source = ref([
  "export function clamp(n: number, lo: number, hi: number) {",
  "  const val = Math.min(hi, Math.max(lo, n));",
  "  if (Number.isNaN(val)) return lo; // warning",
  "  return unknownSym; // error",
  "  // info hint",
  "}",
].join("\n"));

const markers: J3CodeEditorMarkers = {
  3: "warning",
  4: "error",
  5: "info",
};
</script>

<template>
  <J3CodeEditor
    v-model="source"
    language="ts"
    label="clamp.ts"
    :rows="7"
    :active-line="2"
    :markers="markers"
  />
</template>
