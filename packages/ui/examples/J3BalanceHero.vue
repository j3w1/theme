<script setup lang="ts">
import { J3BalanceHero } from "@j3w1/ui";
</script>

<template>
  <J3BalanceHero
    label="Treasury balance"
    :amount="126480.5"
    currency="USD"
    :approx-amount="916793.9"
    approx-currency="CNY"
    :change="{ pct: 2.4, amount: 2960 }"
    :sparkline="[118200, 119450, 117100, 121300, 124250, 126480.5]"
    as-of="14:02"
  />
</template>
