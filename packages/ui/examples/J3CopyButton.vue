<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3CopyButton, J3Stack } from "@j3w1/ui";

defineProps<{ markdown: string }>();

// Simulate a failed copy, then return to the resting button.
const state = ref<"error" | undefined>();
function fail() {
  state.value = "error";
  setTimeout(() => (state.value = undefined), 1600);
}
</script>

<template>
  <J3Stack :gap="8">
    <!-- value shows the text in a rail beside the button. -->
    <div class="line">
      <J3CopyButton value="pnpm add @j3w1/ui" label="Copy install command" :state="state" />
      <J3Button variant="tertiary" @click="fail">Simulate failure</J3Button>
    </div>
    <J3CopyButton :text="markdown" label="Copy page as Markdown" show-label />
  </J3Stack>
</template>

<style scoped>
.line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-8);
}
</style>
