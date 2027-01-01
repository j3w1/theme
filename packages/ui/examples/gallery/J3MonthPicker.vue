<script setup lang="ts">
import { ref } from "vue";
import { J3MonthPicker } from "@j3w1/ui";

const months = ref<string[]>(["2026-10", "2026-11", "2026-12"]);
</script>

<template>
  <!-- Compact 12-month grid with multi-month, single and span selection, quick picks and inline year jump. -->
  <J3MonthPicker
    v-model="months"
    label="Billing months"
    min="2026-01"
    max="2027-12"
  />
</template>
