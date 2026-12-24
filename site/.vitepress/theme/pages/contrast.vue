<script setup lang="ts">
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";
import { data as contrast } from "./contrast.data";

/* The measured contrast of each colour pair, and of the two scrollbar thumbs on black. */
defineProps<{ model: DocPageModel }>();
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #body-pairs>
      <DocTable label="Text contrast" :columns="['Role', 'Ink', 'Surface', 'Ratio', 'Result']" :rows="contrast.pairs">
        <template #cell="{ column, value }">
          <code v-if="column === 'Ink' || column === 'Surface'">
            <i class="docs-swatch-dot" :style="{ background: value }" />{{ value }}
          </code>
          <template v-else>{{ value }}</template>
        </template>
      </DocTable>
    </template>
    <template #body-exceptions="{ section }">
      <p>{{ section.paragraphs[0] }}</p>
      <DocTable :label="section.tables[0].label" :columns="['Role', 'Colour', 'Ratio on black']" :rows="contrast.thumbs">
        <template #cell="{ column, value }">
          <code v-if="column === 'Colour'"><i class="docs-swatch-dot" :style="{ background: value }" />{{ value }}</code>
          <template v-else>{{ value }}</template>
        </template>
      </DocTable>
      <p>{{ section.paragraphs[1] }}</p>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
/* A colour's dot stays beside its value. */
code {
  white-space: nowrap;
}

.docs-swatch-dot {
  display: inline-block;
  width: 0.78em;
  height: 0.78em;
  margin-inline-end: 0.45em;
  border-radius: 2px;
}
</style>
