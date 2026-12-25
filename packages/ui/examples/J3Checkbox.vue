<script setup lang="ts">
import { ref } from "vue";
import { J3Checkbox, J3Cluster } from "@j3w1/ui";

const editor = ref(false);
const terminal = ref(true);
const frame = "border: 1px solid var(--color-v5-line); padding: 8px 12px";
</script>

<template>
  <J3Cluster :gap="16">
    <div :style="frame"><J3Checkbox v-model="editor" label="Wrap long lines" /></div>
    <div :style="frame"><J3Checkbox v-model="terminal" label="Wrap long lines" /></div>
  </J3Cluster>
</template>
