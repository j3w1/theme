<script setup lang="ts">
import { ref } from "vue";
import { J3TimeRange } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";

const range = ref<string | number>("1M");
</script>

<template>
  <ExampleGroup caption="Arrow keys move selection; wine fill with zero layout shift">
    <J3TimeRange v-model="range" />
  </ExampleGroup>
</template>
