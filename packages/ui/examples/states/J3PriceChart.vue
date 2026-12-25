<script setup lang="ts">
import { J3PriceChart } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { priceSeries } from "../parts/finance-samples";
</script>

<template>
  <StateGrid subtle single style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Live · green/red split</small>
      <div class="docs-state-render">
        <J3PriceChart range="1M" title="Treasury net value" currency="USD" :points="priceSeries" :baseline="119000" as-of="14:02" source="Desk mark" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Stale</small>
      <div class="docs-state-render">
        <J3PriceChart range="1M" title="Treasury net value" currency="USD" :points="priceSeries" as-of="13:15" stale />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3PriceChart loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3PriceChart title="Treasury net value" :points="[]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3PriceChart error="Series feed unavailable." />
      </div>
    </div>
  </StateGrid>
</template>
