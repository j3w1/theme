<script setup lang="ts">
import { J3FxConverter } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { fxRates } from "../parts/finance-samples";
</script>

<template>
  <StateGrid subtle :min="316" style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Ready</small>
      <div class="docs-state-render">
        <J3FxConverter :amount="10000" from="USD" to="CNY" :rates="fxRates" :fee-pct="0.25" as-of="14:02" source="Desk quote" data-j3-component="J3FxConverter" data-j3-state="ready" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Stale quote</small>
      <div class="docs-state-render">
        <J3FxConverter :amount="10000" from="USD" to="CNY" :rates="fxRates" :fee-pct="0.25" as-of="13:20" source="Desk quote" stale />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3FxConverter loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3FxConverter error="Desk quote timed out." />
      </div>
    </div>
  </StateGrid>
</template>
