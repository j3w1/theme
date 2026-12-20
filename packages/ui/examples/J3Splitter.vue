<script setup lang="ts">
import { ref } from "vue";
import { J3Splitter } from "@j3w1/ui";

// The first pane's share of the width, in percent.
const split = ref(45);
</script>

<template>
  <J3Splitter v-model="split" label="Resize order list" :min="25" :max="70" stack>
    <template #first>Order 14</template>
    <template #second>18 labels · Dispatch today ({{ split }} %)</template>
  </J3Splitter>
</template>
