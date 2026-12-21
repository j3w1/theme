<script setup lang="ts">
import { J3Button, J3Card, J3Grid } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="220">
    <J3Card title="Shipment 4471">Cleared customs on Friday.</J3Card>
    <J3Card title="All shipments" href="#shipments">Open the shipment list.</J3Card>
    <J3Card title="Delivery" loading>
      <template #actions><J3Button>Show result</J3Button></template>
      Delivery window confirmed.
    </J3Card>
  </J3Grid>
</template>
