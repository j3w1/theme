<script setup lang="ts">
import { J3CashFlow } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { cashFlow } from "../parts/finance-samples";
</script>

<template>
  <StateGrid subtle :min="316" style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Six periods</small>
      <div class="docs-state-render">
        <J3CashFlow title="6-month cash flow" currency="USD" :periods="cashFlow" data-j3-component="J3CashFlow" data-j3-state="populated" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3CashFlow loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3CashFlow title="6-month cash flow" :periods="[]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3CashFlow error="Cash flow data timed out." />
      </div>
    </div>
  </StateGrid>
</template>
