<script setup lang="ts">
import { J3CashFlow, type J3CashFlowPeriod } from "@j3w1/ui";

const periods: readonly J3CashFlowPeriod[] = [
  { label: "Jul", in: 42100, out: 31400 },
  { label: "Aug", in: 48900, out: 35200 },
  { label: "Sep", in: 39400, out: 41800 },
  { label: "Oct", in: 56200, out: 38900 },
  { label: "Nov", in: 61800, out: 44100 },
  { label: "Dec", in: 53400, out: 32700 },
];
</script>

<template>
  <J3CashFlow title="6-month cash flow" currency="USD" :periods="periods" />
</template>
