<script setup lang="ts">
import { ref } from "vue";
import { J3TimeRange } from "@j3w1/ui";

const selection = ref<string | number>("1M");
</script>

<template>
  <J3TimeRange v-model="selection" label="Time range" />
</template>
