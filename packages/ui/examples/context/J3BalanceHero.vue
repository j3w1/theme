<script setup lang="ts">
import { J3BalanceHero, J3QuickActions, J3Stack, J3StatList } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { treasuryFigures } from "../parts/finance-samples";
</script>

<template>
  <ExampleGroup caption="Session privacy eye masks every J3Money on the screen while preserving width">
    <J3Stack :gap="10">
      <J3BalanceHero
        label="Treasury balance"
        :amount="126480.5"
        currency="USD"
        :approx-amount="916793.9"
        approx-currency="CNY"
        :change="{ pct: 2.4, amount: 2960 }"
        :sparkline="[118200, 119450, 117100, 121300, 124250, 126480.5]"
        as-of="14:02"
      >
        <template #actions><J3QuickActions /></template>
      </J3BalanceHero>
      <J3StatList title="Linked balances (respond to privacy mode)" :items="treasuryFigures.slice(0, 3)" />
    </J3Stack>
  </ExampleGroup>
</template>
