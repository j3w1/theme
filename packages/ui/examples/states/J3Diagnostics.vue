<script setup lang="ts">
import { J3Diagnostics } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Error row</small>
      <div class="docs-state-render">
        <J3Diagnostics :items="[{ file: 'App.vue', line: 12, state: 'error', message: 'Missing label' }]" data-j3-component="J3Diagnostics" data-j3-state="error-row" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Warning row</small>
      <div class="docs-state-render">
        <J3Diagnostics :items="[{ file: 'App.vue', line: 12, state: 'warning', message: 'Unused role' }]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Clean (0 problems)</small>
      <div class="docs-state-render">
        <J3Diagnostics :items="[]" />
      </div>
    </div>
  </StateGrid>
</template>
