<script setup lang="ts">
import { J3Cluster, J3CurrencyCoin } from "@j3w1/ui";
</script>

<template>
  <J3Cluster>
    <J3CurrencyCoin code="USD" :size="24" />
    <J3CurrencyCoin code="USD" quote="CNY" :size="24" />
    <J3CurrencyCoin code="XTS" quote="XXX" :size="32" />
  </J3Cluster>
</template>
