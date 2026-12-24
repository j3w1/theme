<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3LoadingIndicator, J3Progress, J3Provider, J3Switch, J3Toast } from "@j3w1/ui";
import type { DocPageModel, DocPageTable } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";
import { data as durations } from "./motion.data";

/* The motion tokens with their durations, one live transition, and the still state of each animation. */
defineProps<{ model: DocPageModel }>();

const shown = ref(false);

/* The text names each token and its use; the duration between them comes from the tokens. */
const withDurations = ({ label, columns: [token, use], rows }: DocPageTable) => ({
  label,
  columns: [token, "Duration", use],
  rows: rows.map(([name, purpose]) => [name, durations[name], purpose]),
});
</script>

<template>
  <DocPageTemplate :model="model" class="docs-motion" related="links">
    <template #body-tokens="{ section }">
      <DocTable v-for="table in section.tables" :key="table.label" v-bind="withDurations(table)" />
    </template>
    <template #section-vue-transitions>
      <J3Switch v-model="shown" class="docs-motion-switch" label="Show confirmation" />
      <div class="docs-motion-box">
        <Transition name="docs-fade"><div v-if="shown"><J3Toast title="Draft saved" state="ok" /></div></Transition>
      </div>
    </template>
    <template #body-reduced-motion="{ section }">
      <J3Provider motion="reduce">
        <J3Cluster>
          <J3Button loading variant="primary">Save</J3Button>
          <J3LoadingIndicator label="Loading orders" />
          <div class="docs-motion-progress"><J3Progress :value="60" label="Review" /></div>
        </J3Cluster>
      </J3Provider>
      <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
      <DocTable v-for="table in section.tables" :key="table.label" v-bind="table" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-motion :deep(#allowed > ul) {
  padding-inline-start: 18px;
}

.docs-motion :deep(#allowed > ul > li + li) {
  margin-top: var(--v5-size-space-10);
}

.docs-motion-progress {
  width: min-content;
  white-space: nowrap;
}

.docs-motion-switch {
  justify-self: start;
}

.docs-motion-box {
  min-height: 38px;
}

.docs-fade-enter-active,
.docs-fade-leave-active {
  transition: opacity var(--v5-motion-motion-regular);
}

.docs-fade-enter-from,
.docs-fade-leave-to {
  opacity: 0;
}

.docs-app[data-j3-motion="reduce"] .docs-fade-enter-active,
.docs-app[data-j3-motion="reduce"] .docs-fade-leave-active {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .docs-fade-enter-active,
  .docs-fade-leave-active {
    transition: none;
  }
}
</style>
