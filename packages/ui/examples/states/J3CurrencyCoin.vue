<script setup lang="ts">
import { J3CurrencyCoin } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle>
    <div class="docs-state-unit">
      <small>Single · USD</small>
      <div class="docs-state-render">
        <J3CurrencyCoin code="USD" :size="24" data-j3-component="J3CurrencyCoin" data-j3-state="single" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Pair · USD / CNY</small>
      <div class="docs-state-render">
        <J3CurrencyCoin code="USD" quote="CNY" :size="24" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Code fallback · XTS / XXX</small>
      <div class="docs-state-render">
        <J3CurrencyCoin code="XTS" quote="XXX" :size="32" />
      </div>
    </div>
  </StateGrid>
</template>
