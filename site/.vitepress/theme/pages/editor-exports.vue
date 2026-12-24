<script setup lang="ts">
import { J3Code, J3Link } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";
import { splitPortFiles } from "../../../lib/port-files.mjs";
import { data as sourceUrl } from "./editor-exports.data";

/* The files of each app port, and the colour of every syntax role. */
defineProps<{ model: DocPageModel }>();
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #body-targets="{ section }">
      <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
      <DocTable v-for="table in section.tables" :key="table.label" v-bind="table">
        <template #cell="{ column, value, row }">
          <template v-if="column === 'File'">
            <template v-for="{ shown, rest, total, folder } in [splitPortFiles(value)]" :key="folder">
              <div v-for="file in shown" :key="file" class="docs-file">{{ file }}</div>
              <J3Link v-if="rest" :href="sourceUrl + folder" :label="`and ${rest} more`" :aria-label="`and ${rest} more: all ${total} ${row[0]} files`" />
            </template>
          </template>
          <template v-else>{{ value }}</template>
        </template>
      </DocTable>
      <J3Code v-bind="section.code" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-file {
  white-space: nowrap;
}
</style>
