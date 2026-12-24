<script setup lang="ts">
import { J3FxConverter } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { fxRates } from "../parts/finance-samples";
</script>

<template>
  <ExampleGroup caption="Live swap, rate freshness &amp; desk fee breakdown">
    <J3FxConverter :amount="10000" from="USD" to="CNY" :rates="fxRates" :fee-pct="0.25" as-of="14:02" source="Desk quote" :age-minutes="3" />
  </ExampleGroup>
</template>
