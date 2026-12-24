<script setup lang="ts">
import { J3Budget } from "@j3w1/ui";
</script>

<template>
  <J3Budget
    label="Monthly freight budget"
    :spent="18400"
    :limit="26000"
    currency="USD"
    period="Dec 2026 · day 14 of 31"
    :pace-pct="55"
  />
</template>
