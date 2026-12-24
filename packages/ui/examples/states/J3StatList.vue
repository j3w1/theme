<script setup lang="ts">
import { J3StatList } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { treasuryFigures } from "../parts/finance-samples";
</script>

<template>
  <StateGrid subtle :min="316" style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Grouped figures</small>
      <div class="docs-state-render">
        <J3StatList title="Treasury snapshot" :items="treasuryFigures" data-j3-component="J3StatList" data-j3-state="grouped" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3StatList loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3StatList :items="[]" />
      </div>
    </div>
  </StateGrid>
</template>
