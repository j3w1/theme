<script setup lang="ts">
import HeldNote from "../parts/HeldNote.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <!-- A tooltip shows only over its control, so each state is a picture of its bubble. -->
  <StateGrid>
    <div class="docs-state-unit">
      <small>Visible (#0d0707)</small>
      <div class="docs-state-render docs-state-render--hug"><span class="hint">Copy path</span></div>
    </div>
    <div class="docs-state-unit">
      <small>With shortcut</small>
      <div class="docs-state-render docs-state-render--hug"><span class="hint">Copy · Ctrl C</span></div>
    </div>
  </StateGrid>
  <HeldNote />
</template>

<style scoped>
.hint {
  background: var(--color-v5-canvas);
  border: 1px solid var(--color-v5-line);
  font-size: var(--v5-type-font-caption);
  color: var(--color-v5-heading);
  padding: var(--v5-size-space-2) var(--v5-size-space-6);
  width: fit-content;
}
</style>
