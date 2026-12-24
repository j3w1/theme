<script setup lang="ts">
import { J3Multiselect } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-stage--panel docs-stage--desktop docs-multi-still">
    <J3Multiselect
      label="Topics"
      open
      searchable
      :options="['Releases', 'Components', 'Guides', 'App themes']"
      :model-value="['Releases', 'Guides']"
    />
  </Stage>
</template>

<style>
.docs-multi-still {
  max-width: 260px;
}

.docs-multi-still .j3-select-label {
  display: none;
}

.docs-multi-still :is(.j3-multiselect, .j3-popover, .j3-popover-panel) {
  width: 100%;
}
</style>
