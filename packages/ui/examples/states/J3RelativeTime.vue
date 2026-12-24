<script setup lang="ts">
import { onMounted, ref } from "vue";
import { J3RelativeTime, J3Text } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

// A fixed time for the server render; the reader's clock takes over once mounted.
const now = ref(Date.UTC(2026, 11, 12, 11, 2));
onMounted(() => {
  now.value = Date.now();
});
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Relative (recent)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3RelativeTime :time="now - 90_000" data-j3-component="J3RelativeTime" data-j3-state="recent" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Tooltip (short local time)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3RelativeTime :time="now - 90_000" />
        <J3Text class="tip-picture" kind="small" text="Fri 16:04" />
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.tip-picture {
  width: fit-content;
  padding: var(--v5-size-space-2) var(--v5-size-space-6);
  border: 1px solid var(--color-v5-line);
  background: var(--color-v5-canvas);
  color: var(--color-v5-text);
  font-size: var(--v5-type-font-caption);
  line-height: calc(1.230769rem * 0.8125);
}
</style>
