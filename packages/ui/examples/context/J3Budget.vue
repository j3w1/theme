<script setup lang="ts">
import { J3Budget, J3Stack } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
</script>

<template>
  <ExampleGroup caption="Bar + ring, near limit &amp; over budget">
    <J3Stack :gap="10">
      <J3Budget label="Monthly freight budget" :spent="13200" :limit="26000" currency="USD" period="Dec 2026 · day 14 of 31" :pace-pct="55" />
      <J3Budget label="Customs brokerage" :spent="8400" :limit="9500" currency="USD" period="Dec 2026 · day 14 of 31" variant="bar" :pace-pct="60" />
    </J3Stack>
  </ExampleGroup>
</template>
