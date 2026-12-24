<script setup lang="ts">
import { J3Cluster, J3CurrencyCoin } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
</script>

<template>
  <ExampleGroup caption="Single marks &amp; overlapping FX pairs (1:1 circles)">
    <J3Cluster :gap="14">
      <J3CurrencyCoin code="USD" :size="24" />
      <J3CurrencyCoin code="CNY" :size="24" />
      <J3CurrencyCoin code="USD" quote="CNY" :size="24" />
      <J3CurrencyCoin code="EUR" quote="PEN" :size="24" />
      <J3CurrencyCoin code="GBP" quote="JPY" :size="32" />
      <J3CurrencyCoin code="XTS" quote="XXX" :size="24" />
    </J3Cluster>
  </ExampleGroup>
</template>
