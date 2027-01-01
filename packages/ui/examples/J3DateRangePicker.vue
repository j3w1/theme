<script setup lang="ts">
import { ref } from "vue";
import { J3DateRangePicker, J3Stack, type J3DateRangeValue } from "@j3w1/ui";

const period = ref<J3DateRangeValue>({ start: "2026-12-10", end: "2026-12-16" });
</script>

<template>
  <J3Stack>
    <J3DateRangePicker v-model="period" label="Reporting period" />
  </J3Stack>
</template>
