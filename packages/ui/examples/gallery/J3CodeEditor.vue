<script setup lang="ts">
import { ref } from "vue";
import { J3CodeEditor } from "@j3w1/ui";

const source = ref([
  "export function clamp(n: number, lo: number, hi: number) {",
  "  const val = Math.min(hi, Math.max(lo, n))",
  "  if (Number.isNaN(val)) return lo  // warning + other find match",
  "  return unknownSym  // error squiggle + gutter mark",
  "  // info hint · indent guide · whitespace",
  "}",
].join("\n"));
const last = ref("");
</script>

<template>
  <J3CodeEditor v-model="source" language="ts" label="clamp.ts" :rows="7" @save="last = 'Save requested'" />
  <small v-if="last" role="status">{{ last }}</small>
</template>
