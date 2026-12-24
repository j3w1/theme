<script setup lang="ts">
import { J3Menu } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Hover (#0d0707 lift)</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--hover">
        <J3Menu label="Actions" :items="[{ label: 'Rename', icon: 'edit', keys: ['F2'] }]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Menu label="Actions" :items="[{ label: 'Paste', icon: 'copy', keys: ['Ctrl', 'V'], disabled: true }]" />
      </div>
    </div>
  </StateGrid>
</template>
