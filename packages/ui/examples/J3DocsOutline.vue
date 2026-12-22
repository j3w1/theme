<script setup lang="ts">
import { J3DocsOutline } from "@j3w1/ui/docs";

const items = [
  { id: "usage", text: "Usage" },
  { id: "examples", text: "Examples" },
  { id: "api", text: "API" },
];
</script>

<template>
  <J3DocsOutline :items="items" active="usage" prefix="j3docsoutline-" />
</template>
