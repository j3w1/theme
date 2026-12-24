<script setup lang="ts">
import { J3Code } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";
import MarkedText from "../components/MarkedText.vue";
import { data as roles } from "./editor-exports.data";

/* The files of each app port, and the colour of every syntax role. */
defineProps<{ model: DocPageModel }>();
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #body-targets="{ section }">
      <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
      <DocTable v-for="table in section.tables" :key="table.label" v-bind="table">
        <template #cell="{ column, value }">
          <template v-if="column === 'File'">
            <div v-for="file in value.split(', ')" :key="file" class="docs-file"><MarkedText :text="file" /></div>
          </template>
          <template v-else>{{ value }}</template>
        </template>
      </DocTable>
      <J3Code lang="json" label="Ember · resolved roles" :text="JSON.stringify(roles, null, 2)" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-file {
  white-space: nowrap;
}
</style>
