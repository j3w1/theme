<script setup lang="ts">
import { J3Status } from "@j3w1/ui";
</script>

<template>
  <div class="headline">
    <J3Status state="ok" label="live" />
    <J3Status state="review" label="in review" />
    <J3Status state="warning" label="warning" />
    <J3Status state="failed" label="failed" />
  </div>
</template>

<style scoped>
.headline {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-8) var(--v5-size-space-12);
  align-items: center;
  padding: var(--v5-size-space-8) var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
  font-size: var(--v5-type-font-panel);
  line-height: 20px;
}
</style>
