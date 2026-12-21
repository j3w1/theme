<script setup lang="ts">
import { J3FxRate } from "@j3w1/ui";
</script>

<template>
  <J3FxRate
    base="USD"
    quote="CNY"
    :rate="7.2485"
    :bid="7.2473"
    :ask="7.2497"
    :change-pct="0.42"
    as-of="14:02"
    source="Interbank mid"
    :age-minutes="2"
    :sparkline="[7.21, 7.22, 7.218, 7.232, 7.241, 7.239, 7.2485]"
  />
</template>
