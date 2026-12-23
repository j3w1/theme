<script setup lang="ts">
import { J3BalanceHero, J3QuickActions } from "@j3w1/ui";
</script>

<template>
  <J3BalanceHero
    label="Treasury balance"
    :amount="126480.5"
    currency="USD"
    :approx-amount="916793.9"
    approx-currency="CNY"
    :change="{ pct: 2.4, amount: 2960 }"
    :sparkline="[118200, 119450, 121300, 126480.5]"
    as-of="14:02"
  >
    <template #actions>
      <J3QuickActions />
    </template>
  </J3BalanceHero>
</template>
