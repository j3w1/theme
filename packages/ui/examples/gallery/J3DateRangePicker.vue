<script setup lang="ts">
import { ref } from "vue";
import { J3DateRangePicker, type J3DateRangeValue } from "@j3w1/ui";

const windowRange = ref<J3DateRangeValue>({ start: "2026-12-10", end: "2026-12-16" });
</script>

<template>
  <!-- Two months side by side on wide screens, one month on phones, with quick picks and span summary. -->
  <J3DateRangePicker
    v-model="windowRange"
    label="Reporting period"
    min="2026-12-01"
    max="2027-01-31"
    :max-span="30"
  />
</template>
