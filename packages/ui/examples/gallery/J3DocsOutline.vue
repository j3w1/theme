<script setup lang="ts">
import { J3DocsOutline } from "@j3w1/ui/docs";

// The links lead to sections of the gallery page.
const items = [
  { id: "sample-j3docsoutline", text: "Usage" },
  { id: "sample-j3exampleframe", text: "Examples" },
  { id: "sample-j3apitable", text: "API" },
];
</script>

<template>
  <J3DocsOutline :items="items" active="sample-j3docsoutline" />
</template>
