<script setup lang="ts">
import { ref } from "vue";
import { J3IconButton, J3Kbd, J3Tooltip } from "@j3w1/ui";

const pinned = ref(true);
</script>

<template>
  <div class="tip-example">
    <span class="hint">Pin window <J3Kbd>P</J3Kbd></span>
    <J3Tooltip text="Pin window (P)">
      <J3IconButton icon="pin" label="Pin window" :aria-pressed="pinned" @click="pinned = !pinned" />
    </J3Tooltip>
  </div>
</template>

<style scoped>
.tip-example {
  display: grid;
  gap: var(--v5-size-space-8);
  justify-items: start;
}

.hint {
  background: var(--color-v5-canvas);
  border: 1px solid var(--color-v5-line);
  font-size: var(--v5-type-font-caption);
  color: var(--color-v5-heading);
  padding: var(--v5-size-space-2) var(--v5-size-space-6);
  width: fit-content;
}
</style>
