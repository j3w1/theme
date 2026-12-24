<script setup lang="ts">
import { J3Ledger } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { ledgerItems } from "../parts/finance-samples";
</script>

<template>
  <StateGrid subtle single style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Grouped by day</small>
      <div class="docs-state-render">
        <J3Ledger :items="ledgerItems.slice(0, 4)" currency="USD" grouped data-j3-component="J3Ledger" data-j3-state="grouped" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3Ledger loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3Ledger :items="[]" empty="No settlements recorded yet" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3Ledger error="Ledger service unavailable." />
      </div>
    </div>
  </StateGrid>
</template>
