<script setup lang="ts">
import { J3FxRate } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { freshRate, staleRate } from "../parts/finance-samples";
</script>

<template>
  <StateGrid subtle :min="316" style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Live · fresh</small>
      <div class="docs-state-render">
        <J3FxRate v-bind="freshRate" data-j3-component="J3FxRate" data-j3-state="live" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Stale (&gt; 15 min)</small>
      <div class="docs-state-render">
        <J3FxRate v-bind="staleRate" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3FxRate loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3FxRate empty />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3FxRate error="Interbank feed disconnected." />
      </div>
    </div>
  </StateGrid>
</template>
