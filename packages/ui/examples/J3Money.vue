<script setup lang="ts">
import { J3Cluster, J3Money, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Cluster>
      <J3Money :amount="1240" signed />
      <J3Money :amount="-318.5" signed />
      <J3Money :amount="0" signed />
    </J3Cluster>
    <J3Money
      :amount="1234567.89"
      currency="CNY"
      size="hero"
      kind="balance"
      code
      :change="{ pct: 2.4, amount: 1240, currency: 'CNY' }"
      :sparkline="[118200, 119450, 121300, 126480.5]"
    />
  </J3Stack>
</template>
