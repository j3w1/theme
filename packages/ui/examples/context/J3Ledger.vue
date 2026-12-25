<script setup lang="ts">
import { J3Ledger } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { ledgerItems } from "../parts/finance-samples";
</script>

<template>
  <ExampleGroup caption="Grouped by day with sticky headers, day net totals, evidence links &amp; pending/declined states">
    <J3Ledger :items="ledgerItems" currency="USD" :height="340" />
  </ExampleGroup>
</template>
