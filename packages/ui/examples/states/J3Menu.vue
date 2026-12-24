<script setup lang="ts">
import { J3Menu } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Hover (#0d0707 lift)</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--hover">
        <Stage class="docs-stage--panel docs-menu-state">
          <J3Menu label="Actions" open :items="[{ label: 'Rename', icon: 'edit', keys: ['F2'] }]" />
        </Stage>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render docs-state-render--hug">
        <Stage class="docs-stage--panel docs-menu-state">
          <J3Menu label="Actions" open :items="[{ label: 'Paste', icon: 'copy', keys: ['Ctrl', 'V'], disabled: true }]" />
        </Stage>
      </div>
    </div>
  </StateGrid>
</template>

<style>
.docs-menu-state .j3-menu-list {
  min-width: 150px;
}
</style>
