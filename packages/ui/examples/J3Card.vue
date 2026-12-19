<script setup lang="ts">
import { J3Card, J3Grid } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="220">
    <J3Card>
      <template #header><h3>Shipment 4471</h3></template>
      <p>Cleared customs on Friday.</p>
    </J3Card>
    <J3Card href="#shipments">
      <template #header><h3>All shipments</h3></template>
      <p>Open the shipment list.</p>
    </J3Card>
    <J3Card loading>
      <template #header><h3>Delivery</h3></template>
      <p>Loading the delivery window.</p>
    </J3Card>
  </J3Grid>
</template>
