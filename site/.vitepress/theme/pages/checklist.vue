<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Checkbox, J3Progress } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* Each check with a box to mark and the count so far. Nothing is stored: a reload clears the marks. */
defineProps<{ model: DocPageModel }>();

const done = ref<string[]>([]);
function mark(name: string, checked: boolean) {
  done.value = checked ? [...done.value, name] : done.value.filter((other) => other !== name);
}
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #body-gates="{ section }">
      <p>{{ section.paragraphs[0] }}</p>
      <div class="docs-checks">
        <div v-for="([name, rule], index) in section.tables[0].rows" :key="name" role="group" :aria-describedby="`check-${index}`">
          <J3Checkbox :model-value="done.includes(name)" :label="name" @update:model-value="mark(name, $event === true)" />
          <p :id="`check-${index}`">{{ rule }}</p>
        </div>
      </div>
      <J3Progress
        label="checked"
        :value="done.length"
        :max="section.tables[0].rows.length"
        :unit="` / ${section.tables[0].rows.length}`"
      />
      <J3Button class="docs-start" @click="done = []">Clear checks</J3Button>
      <p>{{ section.paragraphs[1] }}</p>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-checks > div {
  display: grid;
  gap: var(--v5-size-space-8);
  padding-block: var(--v5-size-space-8);
  border-bottom: 1px solid var(--color-v5-line);
}

.docs-checks p {
  max-width: 78ch;
  margin: 0;
}

.docs-start {
  justify-self: start;
}

/* On phones the explanation starts under its label, beside the box. */
@media (pointer: coarse), (max-width: 800px) {
  .docs-checks > div {
    gap: 0;
  }

  .docs-checks p {
    padding-inline-start: var(--v5-size-space-24);
  }
}
</style>
