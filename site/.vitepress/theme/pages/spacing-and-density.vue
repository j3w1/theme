<script setup lang="ts">
import { ref } from "vue";
import { J3Avatar, J3Button, J3Cluster, J3SearchField, J3Status, J3Switch } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* The spacing steps drawn 12 times their size, a pair of compact controls, and the round shapes among square ones. As
   in v1.38, the sentence about the steps is only in the page's Markdown. */
defineProps<{ model: DocPageModel }>();

const STEPS = [2, 4, 6, 8, 10, 12, 16, 20, 24];
const flag = ref(false);
const term = ref("");
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #body-spacing-steps>
      <div class="docs-steps">
        <div v-for="step in STEPS" :key="step">
          <code>--v5-size-space-{{ step }}</code><small>{{ step }} px</small>
          <!-- Twelve times the step. Where that does not fit, all bars shrink together and keep their proportions (A403). -->
          <i :style="{ width: `min(calc(var(--v5-size-space-${step}) * 12), ${step} / 24 * 100%)` }" />
        </div>
      </div>
    </template>
    <template #section-touch-hit-areas>
      <div class="docs-touch">
        <J3Switch v-model="flag" label="Auto" />
        <J3SearchField v-model="term" label="Search" placeholder="Find a record" />
      </div>
      <small class="docs-reach-note">Compact controls keep their size. Each answers across at least 24 × 24 px.</small>
    </template>
    <template #section-shapes>
      <J3Cluster>
        <J3Avatar name="Li" />
        <J3Button>Review</J3Button>
        <J3Switch v-model="flag" label="Notify" />
        <J3Status state="online" live />
      </J3Cluster>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-steps {
  display: grid;
  gap: var(--v5-size-space-12);
  max-width: 100%;
  overflow: hidden;
  padding: var(--v5-size-space-20) var(--v5-size-space-16);
  border: 1px solid var(--color-v5-control);
}

.docs-steps > div {
  display: grid;
  /* Room for the longest name, --v5-size-space-24, so it never runs into the size beside it. */
  grid-template-columns: 20ch 56px minmax(0, 1fr);
  align-items: center;
  column-gap: var(--v5-size-space-8);
  min-height: 24px;
}

.docs-steps code {
  justify-self: start;
  color: var(--color-v5-syntax-plain);
  font-size: var(--v5-type-font-panel);
  white-space: nowrap;
}

.docs-steps small {
  color: var(--color-v5-muted);
}

.docs-steps i {
  display: block;
  box-sizing: border-box;
  max-width: 100%;
  height: 14px;
  border: 1px solid var(--color-v5-control);
  background: var(--color-v5-primary);
}

.docs-reach-note.docs-reach-note {
  line-height: 1rem;
}

.docs-touch {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-24);
  min-height: 44px;
  padding-inline: var(--v5-size-space-10);
  border: 1px solid var(--color-v5-edge);
}
</style>
