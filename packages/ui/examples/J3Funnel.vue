<script setup lang="ts">
import { J3Funnel, type J3FunnelItem } from "@j3w1/ui";

const stages: J3FunnelItem[] = [
  { label: "Quoted", value: 240 },
  { label: "Confirmed", value: 186 },
  { label: "Packed", value: 143 },
  { label: "In transit", value: 102 },
  { label: "Delivered", value: 84 },
];
</script>

<template>
  <J3Funnel label="Order pipeline" :items="stages" />
</template>
