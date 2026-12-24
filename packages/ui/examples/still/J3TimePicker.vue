<script setup lang="ts">
import { J3TimePicker } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-stage--beside docs-time-still">
    <J3TimePicker label="End time" model-value="09:30" :minute-step="30" />
  </Stage>
</template>

<style>
/* Both fields' labels are 18 px high here, and the open one is as wide as its list. */
.docs-example:has(> .docs-time-still) .j3-time-picker-label {
  line-height: 18px;
}

.docs-time-still :is(.j3-time-picker, .j3-popover, .j3-time-picker-trigger) {
  width: 176px;
}

@media (max-width: 600px) {
  .docs-example > .docs-example-live + .docs-time-still {
    margin-top: var(--v5-size-space-4);
  }
}
</style>
