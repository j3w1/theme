<script setup lang="ts">
import { J3PnLCalendar } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { pnlDays } from "../parts/finance-samples";
</script>

<template>
  <StateGrid subtle single style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Monthly heat map</small>
      <div class="docs-state-render">
        <J3PnLCalendar month="Dec 2026" currency="USD" :days="pnlDays" :start-offset="2" data-j3-component="J3PnLCalendar" data-j3-state="monthly" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3PnLCalendar loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3PnLCalendar month="Dec 2026" :days="[]" />
      </div>
    </div>
  </StateGrid>
</template>
