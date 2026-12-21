<script setup lang="ts">
import { ref } from "vue";
import { J3DocsSearch } from "@j3w1/ui/docs";

const open = ref(false);
const items = [
  { label: "Tokens", group: "Foundations", details: "Colours, typography and spacing" },
  { label: "J3Button", group: "Components", details: "Actions and forms" },
];
</script>

<template>
  <J3DocsSearch v-model:open="open" :items="items" title="Search docs" />
</template>
