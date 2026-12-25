<script setup lang="ts">
import { J3QuickActions } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle :min="316">
    <div class="docs-state-unit">
      <small>Default row</small>
      <div class="docs-state-render">
        <J3QuickActions data-j3-component="J3QuickActions" data-j3-state="default" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3QuickActions disabled />
      </div>
    </div>
  </StateGrid>
</template>
