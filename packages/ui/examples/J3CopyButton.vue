<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3CopyButton, J3Stack } from "@j3w1/ui";

defineProps<{ markdown: string }>();

// Simulate a failed copy, then return to the resting button.
const state = ref<"error" | undefined>();
function fail() {
  state.value = "error";
  setTimeout(() => (state.value = undefined), 1600);
}
</script>

<template>
  <J3Stack :gap="6">
    <!-- value shows the text in a rail beside the button. -->
    <J3Cluster :gap="8">
      <J3CopyButton value="pnpm add @j3w1/ui" label="Copy install command" :state="state" />
      <J3Button variant="tertiary" @click="fail">Simulate failure</J3Button>
    </J3Cluster>
    <J3CopyButton :text="markdown" label="Copy page as Markdown" show-label />
  </J3Stack>
</template>
