<script setup lang="ts">
import { J3Avatar } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Small (24 px)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Avatar name="AN" :size="24" data-j3-component="J3Avatar" data-j3-state="small" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Medium (32 px)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Avatar name="AN" :size="32" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Alt tint</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Avatar class="alt" name="MK" :size="32" />
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.alt {
  border-color: var(--color-v5-bright);
  background: var(--color-v5-raised);
  color: var(--color-v5-bright);
}
</style>
