<script setup lang="ts">
import { ref } from "vue";
import { J3FileBrowser } from "@j3w1/ui";

const current = ref<string | number>("tokens.css");
const items = [
  { id: "tokens.css", label: "tokens.css" },
  { id: "styles.css", label: "styles.css" },
];
</script>

<template>
  <J3FileBrowser v-model="current" :items="items" footer="2 items · 1 selected">
    <template #detail="{ id }">
      <span>{{ id }} · 18 KB</span>
    </template>
  </J3FileBrowser>
</template>
