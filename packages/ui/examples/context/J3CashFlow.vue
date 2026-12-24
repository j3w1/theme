<script setup lang="ts">
import { J3CashFlow } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { cashFlow } from "../parts/finance-samples";
</script>

<template>
  <ExampleGroup caption="6-month inflows &amp; outflows (green in, red out, zero blue)">
    <J3CashFlow title="6-month cash flow" currency="USD" :periods="cashFlow" />
  </ExampleGroup>
</template>
