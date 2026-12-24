<script setup lang="ts">
import { J3DocsOutline } from "@j3w1/ui/docs";

const sections = [
  { id: "usage", text: "Usage" },
  { id: "examples", text: "Examples" },
  { id: "api", text: "API" },
];
</script>

<template>
  <div class="outline">
    <J3DocsOutline :items="sections" active="examples" />
  </div>
</template>

<style scoped>
/* v1.38's page gives the outline this room in a sample (reading.css:342). */
.outline {
  width: 100%;
  max-width: 220px;
  height: 152px;
}
</style>
