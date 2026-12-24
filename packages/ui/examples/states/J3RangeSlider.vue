<script setup lang="ts">
import { J3RangeSlider } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Disabled</small>
      <div class="docs-state-render">
        <J3RangeSlider label="Reply delay" :model-value="[30, 70]" unit="s" disabled />
      </div>
    </div>
  </StateGrid>
</template>
