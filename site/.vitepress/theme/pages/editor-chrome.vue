<script setup lang="ts">
import { ref } from "vue";
import { J3Code, J3CodeEditor } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* An editable file above the same text as highlighted output. */
const props = defineProps<{ model: DocPageModel }>();

const sample = props.model.sections[0].code!;
const source = ref(sample.text);
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #section-chrome-sample>
      <J3CodeEditor v-model="source" :language="sample.lang" :label="sample.label" :rows="4" />
      <J3Code :lang="sample.lang" label="Highlighted output" :text="source" line-numbers />
    </template>
  </DocPageTemplate>
</template>
