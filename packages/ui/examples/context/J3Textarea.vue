<script setup lang="ts">
import { ref } from "vue";
import { J3Textarea } from "@j3w1/ui";

const notes = ref(
  "Line 1: Hover fields stay border-only.\nLine 2: Disabled drops to 38% opacity.\nLine 3: Busy buttons centre a 12 px 270° trackless arc.\nLine 4: Small scrollbars use 4 / 8 px states, 4 px clear, no arrows.\nLine 5: Scroll inside to reveal the 4 px indicator.",
);
</script>

<template>
  <div class="docs-textarea-grow">
    <J3Textarea v-model="notes" label="Release notes" :rows="4" :max-length="400" />
    <small>{{ notes.length }} / 400</small>
  </div>
</template>

<style scoped>
small {
  line-height: calc(1.230769rem * 0.8125);
  color: var(--color-v5-text);
}

.docs-textarea-grow {
  display: grid;
  gap: var(--v5-size-space-4);
  width: min(100%, 420px);
}
</style>
