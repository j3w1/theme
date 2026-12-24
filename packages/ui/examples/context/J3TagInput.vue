<script setup lang="ts">
import { ref } from "vue";
import { J3TagInput } from "@j3w1/ui";

const tags = ref(["tokens", "ember", "scrollbar"]);
</script>

<template>
  <!-- The input already drops duplicates; the parent keeps at most three. -->
  <J3TagInput :model-value="tags" label="Project tags" @update:model-value="tags = $event.slice(0, 3)" />
  <small>{{ tags.length }} of 3 tags</small>
</template>

<style scoped>
small {
  color: var(--color-v5-text);
  line-height: calc(1.230769rem * 0.8125);
}
</style>
