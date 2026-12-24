<script setup lang="ts">
import { ref } from "vue";
import { J3Chip, J3Cluster } from "@j3w1/ui";

const group = ref<"Navigation" | "Forms">("Navigation");
const message = ref("");
</script>

<template>
  <J3Cluster>
    <J3Chip label="Navigation" :pressed="group === 'Navigation'" @click="group = 'Navigation'" />
    <J3Chip label="Forms" :pressed="group === 'Forms'" @click="group = 'Forms'" />
    <J3Chip label="Violet" tone="violet" />
    <J3Chip label="Bright" tone="bright" />
    <J3Chip label="v5.0.0" removable @remove="message = 'Removal requested'" />
    {{ message }}
  </J3Cluster>
</template>
