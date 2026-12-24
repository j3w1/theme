<script setup lang="ts">
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* The release table, then the related pages as a plain row. */
defineProps<{ model: DocPageModel }>();
</script>

<template>
  <DocPageTemplate :model="model" related="links" />
</template>
