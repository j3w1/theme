<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3NumberField } from "@j3w1/ui";

const workspaces = ref(10);
const lowest = ref(1);
const highest = ref(20);
const share = ref(50);
</script>

<template>
  <!-- The minus button fades at the minimum and the plus button at the maximum. -->
  <J3Cluster :gap="16" align="start">
    <J3NumberField v-model="workspaces" label="Workspaces (1–20)" :min="1" :max="20" />
    <J3NumberField v-model="lowest" label="At minimum (1)" :min="1" :max="20" />
    <J3NumberField v-model="highest" label="At maximum (20)" :min="1" :max="20" />
    <J3NumberField v-model="share" label="Step 5 · Shift ×10 (0–100)" :min="0" :max="100" :step="5" />
  </J3Cluster>
</template>
