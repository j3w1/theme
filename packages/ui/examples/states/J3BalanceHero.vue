<script setup lang="ts">
import { J3BalanceHero } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle :min="316" style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Live · with change &amp; sparkline</small>
      <div class="docs-state-render">
        <J3BalanceHero
          label="Treasury balance"
          :amount="126480.5"
          currency="USD"
          :approx-amount="916793.9"
          approx-currency="CNY"
          :change="{ pct: 2.4, amount: 2960 }"
          :sparkline="[118200, 119450, 121300, 126480.5]"
          as-of="14:02"
          data-j3-component="J3BalanceHero" data-j3-state="live"
        />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Stale</small>
      <div class="docs-state-render">
        <J3BalanceHero label="Treasury balance" :amount="126480.5" currency="USD" as-of="13:10" stale />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3BalanceHero loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3BalanceHero empty />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3BalanceHero error="Could not refresh balances." />
      </div>
    </div>
  </StateGrid>
</template>
