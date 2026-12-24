<script setup lang="ts">
import { J3Code, J3Link } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";
import MarkedText from "../components/MarkedText.vue";
import { data } from "./editor-exports.data";

/* The files of each app port, and the colour of every syntax role. */
defineProps<{ model: DocPageModel }>();

// A port with more than five files shows its first four and a link to the folder that holds them all.
const filesOf = (cell: string) => {
  const files = cell.split(", ");
  const folder = files[0].replaceAll("`", "").split("/").slice(0, 3).join("/");
  return files.length > 5
    ? { shown: files.slice(0, 4), rest: files.length - 4, total: files.length, href: data.sourceUrl + folder }
    : { shown: files, rest: 0, total: files.length, href: "" };
};
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #body-targets="{ section }">
      <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
      <DocTable v-for="table in section.tables" :key="table.label" v-bind="table">
        <template #cell="{ column, value, row }">
          <template v-if="column === 'File'">
            <template v-for="{ shown, rest, total, href } in [filesOf(value)]" :key="href">
              <div v-for="file in shown" :key="file" class="docs-file"><MarkedText :text="file" /></div>
              <J3Link v-if="rest" :href="href" :label="`and ${rest} more`" :aria-label="`and ${rest} more: all ${total} ${row[0]} files`" />
            </template>
          </template>
          <template v-else>{{ value }}</template>
        </template>
      </DocTable>
      <J3Code lang="json" label="Ember · resolved roles" :text="JSON.stringify(data.roles, null, 2)" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-file {
  white-space: nowrap;
}
</style>
