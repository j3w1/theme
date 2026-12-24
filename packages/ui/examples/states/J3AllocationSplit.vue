<script setup lang="ts">
import { J3AllocationSplit } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { allocation } from "../parts/finance-samples";
</script>

<template>
  <StateGrid subtle :min="316" style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Populated</small>
      <div class="docs-state-render">
        <J3AllocationSplit title="December settlement split" currency="USD" :items="allocation" data-j3-component="J3AllocationSplit" data-j3-state="populated" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3AllocationSplit loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3AllocationSplit title="December settlement split" :items="[]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3AllocationSplit error="Allocation breakdown unavailable." />
      </div>
    </div>
  </StateGrid>
</template>
