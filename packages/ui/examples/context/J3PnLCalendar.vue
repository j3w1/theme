<script setup lang="ts">
import { J3PnLCalendar } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { pnlDays } from "../parts/finance-samples";
</script>

<template>
  <ExampleGroup caption="Daily profit &amp; loss heat map · select any day to inspect">
    <J3PnLCalendar month="Dec 2026" currency="USD" :days="pnlDays" :start-offset="2" />
  </ExampleGroup>
</template>
