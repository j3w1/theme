<script setup lang="ts">
import { ref } from "vue";
import { J3CodeEditor, J3Stack, J3Tabs, type J3ChoiceValue, type J3CodeEditorMarkers } from "@j3w1/ui";

const file = ref<J3ChoiceValue>("clamp.ts");
const source = ref([
  "export function clamp(n: number, lo: number, hi: number) {",
  "  const val = Math.min(hi, Math.max(lo, n))",
  "  if (Number.isNaN(val)) return lo  // warning + other find match",
  "  return unknownSym  // error squiggle + gutter mark",
  "  // info hint · indent guide · whitespace",
  "}",
].join("\n"));
const styles = ref(":root {\n  --canvas: #000000;\n  --text: #f4eeee;\n}");

const markers: J3CodeEditorMarkers = {
  3: "warning",
  4: "error",
  5: "info",
};
</script>

<template>
  <J3Stack :gap="12">
    <J3Tabs v-model="file" label="Open files" :items="['clamp.ts', 'tokens.css']" />
    <J3CodeEditor
      v-if="file === 'clamp.ts'"
      v-model="source"
      label="clamp.ts"
      :rows="9"
      :active-line="2"
      :markers="markers"
    />
    <J3CodeEditor v-else v-model="styles" label="tokens.css" :rows="7" />
  </J3Stack>
</template>
