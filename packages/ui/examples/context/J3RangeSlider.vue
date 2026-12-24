<script setup lang="ts">
import { ref } from "vue";
import { J3RangeSlider } from "@j3w1/ui";

const latency = ref<readonly [number, number]>([250, 750]);
</script>

<template>
  <J3RangeSlider v-model="latency" label="Timeout (ms)" :min="0" :max="1000" :step="25" />
</template>
