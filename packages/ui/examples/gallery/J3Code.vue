<script setup lang="ts">
import { onMounted } from "vue";
import { J3Code } from "@j3w1/ui";

// Optional lazy syntax highlighting when the `shiki` peer is installed.
onMounted(() => {
  void import("@j3w1/ui/code");
});

const text = "const count = 24\nconst batches = Math.ceil(count / 4)";
</script>

<template>
  <J3Code lang="js" label="capacity.js" :text="text" line-numbers />
</template>
