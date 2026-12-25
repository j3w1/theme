<script setup lang="ts">
import { J3AssetRow } from "@j3w1/ui";
</script>

<template>
  <J3AssetRow
    code="USD"
    name="US Dollar Reserve"
    subtitle="Alderstone Operating · USD"
    :amount="84240.5"
    currency="USD"
    :change-pct="1.84"
    :sparkline="[81200, 82100, 81950, 83100, 83800, 84240.5]"
    interactive
  />
</template>
