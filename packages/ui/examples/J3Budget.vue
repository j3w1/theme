<script setup lang="ts">
import { J3Budget } from "@j3w1/ui";
</script>

<template>
  <J3Budget
    label="Monthly freight budget"
    :spent="13200"
    :limit="26000"
    currency="USD"
    :pace-pct="55"
  />
</template>
