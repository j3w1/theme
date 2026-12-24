<script setup lang="ts">
import { ref } from "vue";
import { J3DatePicker, J3Stack } from "@j3w1/ui";

const releaseDate = ref("2026-12-12");
</script>

<template>
  <J3Stack>
    <J3DatePicker v-model="releaseDate" label="Release date" />
  </J3Stack>
</template>
