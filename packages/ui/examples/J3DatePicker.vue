<script setup lang="ts">
import { ref } from "vue";
import { J3DatePicker, J3Stack } from "@j3w1/ui";

const releaseDate = ref("2026-12-12");
const windowDate = ref("2026-12-10");
const windowTime = ref("08:30");
</script>

<template>
  <J3Stack :gap="16">
    <J3DatePicker v-model="releaseDate" label="Release date" />
    <J3DatePicker
      v-model="windowDate"
      v-model:time="windowTime"
      label="Release window"
      min="2026-12-01"
      max="2026-12-31"
    />
  </J3Stack>
</template>
