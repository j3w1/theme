<script setup lang="ts">
import { ref } from "vue";
import { J3MonthPicker, J3Stack } from "@j3w1/ui";

const months = ref<string[]>(["2026-11", "2026-12"]);
</script>

<template>
  <J3Stack>
    <J3MonthPicker v-model="months" label="Billing months" />
  </J3Stack>
</template>
