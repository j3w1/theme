<script setup lang="ts">
import { J3Tree } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Selected row (file icon, bold text, #0d0707 lift, aria-selected)</small>
      <div class="docs-state-render">
        <J3Tree :items="[{ label: 'Archive' }]" model-value="Archive" data-j3-component="J3Tree" data-j3-state="selected" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Hover row (#0d0707 lift)</small>
      <div class="docs-state-render docs-state-render--hover">
        <J3Tree :items="[{ label: 'Archive' }]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled node (38%)</small>
      <div class="docs-state-render">
        <J3Tree :items="[{ label: 'Archive', disabled: true }]" />
      </div>
    </div>
  </StateGrid>
</template>
