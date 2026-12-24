<script setup lang="ts">
import { J3Code } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* One highlighted sample for each language. */
defineProps<{ model: DocPageModel }>();
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template v-for="{ id, code } in model.sections" :key="id" #[`body-${id}`]>
      <J3Code v-bind="code" />
    </template>
  </DocPageTemplate>
</template>
