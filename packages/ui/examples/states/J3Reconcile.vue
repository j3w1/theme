<script setup lang="ts">
import { J3Reconcile } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { reconcileSamples } from "../parts/finance-samples";
</script>

<template>
  <StateGrid subtle single style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Matched ✓</small>
      <div class="docs-state-render">
        <J3Reconcile v-bind="reconcileSamples.matched" data-j3-component="J3Reconcile" data-j3-state="matched" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Partial ◐</small>
      <div class="docs-state-render">
        <J3Reconcile v-bind="reconcileSamples.partial" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Awaiting ○</small>
      <div class="docs-state-render">
        <J3Reconcile v-bind="reconcileSamples.awaiting" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Unmatched ✕</small>
      <div class="docs-state-render">
        <J3Reconcile v-bind="reconcileSamples.unmatched" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3Reconcile loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3Reconcile error="Reconciliation check failed." />
      </div>
    </div>
  </StateGrid>
</template>
