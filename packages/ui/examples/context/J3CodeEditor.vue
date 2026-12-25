<script setup lang="ts">
import { J3CodeEditor } from "@j3w1/ui";

const source = [
  "export interface Token { name: string; hex: string }",
  "export const accent = '#f73f35';",
  "// ≥ 7.00:1 contrast on #000",
].join("\n");
</script>

<template>
  <div class="snippet">
    <p>Read the highlighted line without changing the source.</p>
    <J3CodeEditor language="ts" label="Read-only source" :model-value="source" :active-line="2" :rows="3" readonly />
  </div>
</template>

<style scoped>
.snippet {
  display: grid;
  gap: var(--v5-size-space-8);
  max-width: 560px;
}

.snippet > p {
  max-width: none;
  margin: 0;
  color: var(--color-v5-muted);
  font-size: var(--v5-type-font-panel);
  line-height: 1.25rem;
}
</style>
